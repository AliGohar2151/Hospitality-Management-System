import { DatabaseSync } from "node:sqlite"
import crypto from "node:crypto"
import { ensurePosSeeded } from "@workspace/database"
import type {
  PosMenuCategory,
  PosMenuItem,
  PosTable,
  PosOrder,
  PosOrderItem,
  PosOrderType,
  PosPaymentMethod,
  PosKdsTicket,
  PosKdsStatus,
  PosDailySalesSummary,
} from "@workspace/types"
import { CashieringService } from "./cashiering.service"

export interface CreatePosMenuItemInput {
  name: string
  category: PosMenuCategory
  price_pkr: number
  in_stock?: boolean
}

export interface UpdatePosMenuItemInput {
  name?: string
  category?: PosMenuCategory
  price_pkr?: number
  in_stock?: boolean
}

export interface SavePosTableOrderInput {
  guest_name?: string
  items: PosOrderItem[]
}

export interface HoldPosOrderInput {
  order_id?: string
  order_type: PosOrderType
  table_id?: string | null
  room_id?: string | null
  guest_name?: string
  items: PosOrderItem[]
  tax_rate?: number
  discount_amount?: number
}

export interface CheckoutPosOrderInput {
  order_id?: string
  order_type: PosOrderType
  table_id?: string | null
  room_id?: string | null
  guest_name?: string
  items: PosOrderItem[]
  tax_rate?: number
  discount_amount?: number
  payment_method: Exclude<PosPaymentMethod, "UNPAID">
  amount_tendered?: number
}

export interface SendToKitchenInput {
  order_id?: string | null
  order_number?: string
  order_type: PosOrderType
  table_id?: string | null
  room_id?: string | null
  guest_name?: string
  items: PosOrderItem[]
}

export class PosService {
  private cashiering: CashieringService

  constructor(private db: DatabaseSync) {
    ensurePosSeeded(db)
    this.cashiering = new CashieringService(db)
  }

  // ==========================================
  // MENU MANAGEMENT
  // ==========================================

  listMenu(): PosMenuItem[] {
    const rows = this.db
      .prepare("SELECT * FROM pos_menu_items ORDER BY created_at DESC, name ASC")
      .all() as any[]
    return rows.map(this.mapMenuItem)
  }

  createMenuItem(input: CreatePosMenuItemInput): PosMenuItem {
    const name = input.name?.trim()
    if (!name) {
      throw new Error("Menu item name is required.")
    }
    const price = Number(input.price_pkr)
    if (!Number.isFinite(price) || price <= 0) {
      throw new Error("Menu item price must be greater than zero.")
    }

    const id = `m-${crypto.randomUUID().slice(0, 8)}`
    const now = new Date().toISOString()
    const inStock = input.in_stock === false ? 0 : 1

    this.db
      .prepare(
        `INSERT INTO pos_menu_items (id, name, category, price_pkr, in_stock, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)`
      )
      .run(id, name, input.category || "Mains", price, inStock, now, now)

    const row = this.db.prepare("SELECT * FROM pos_menu_items WHERE id = ?").get(id) as any
    return this.mapMenuItem(row)
  }

  updateMenuItem(id: string, input: UpdatePosMenuItemInput): PosMenuItem {
    const existing = this.db.prepare("SELECT * FROM pos_menu_items WHERE id = ?").get(id) as any
    if (!existing) {
      throw new Error(`Menu item '${id}' not found.`)
    }

    const name = input.name !== undefined ? input.name.trim() : existing.name
    if (!name) {
      throw new Error("Menu item name cannot be empty.")
    }

    const category = input.category !== undefined ? input.category : existing.category
    const price =
      input.price_pkr !== undefined ? Number(input.price_pkr) : Number(existing.price_pkr)
    if (!Number.isFinite(price) || price <= 0) {
      throw new Error("Menu item price must be greater than zero.")
    }

    const inStock =
      input.in_stock !== undefined ? (input.in_stock ? 1 : 0) : existing.in_stock
    const now = new Date().toISOString()

    this.db
      .prepare(
        `UPDATE pos_menu_items
         SET name = ?, category = ?, price_pkr = ?, in_stock = ?, updated_at = ?
         WHERE id = ?`
      )
      .run(name, category, price, inStock, now, id)

    const row = this.db.prepare("SELECT * FROM pos_menu_items WHERE id = ?").get(id) as any
    return this.mapMenuItem(row)
  }

  deleteMenuItem(id: string): { deleted: boolean } {
    const res = this.db.prepare("DELETE FROM pos_menu_items WHERE id = ?").run(id)
    if (Number(res.changes) === 0) {
      throw new Error(`Menu item '${id}' not found.`)
    }
    return { deleted: true }
  }

  // ==========================================
  // FLOOR PLAN & ACTIVE TABLE ORDERS
  // ==========================================

  listTables(): PosTable[] {
    const tables = this.db
      .prepare("SELECT * FROM pos_tables ORDER BY table_number ASC")
      .all() as any[]

    return tables.map((tbl) => {
      let guestName = ""
      let itemCount = 0
      let subtotal = 0
      let items: PosOrderItem[] = []

      if (tbl.active_order_id) {
        const orderRow = this.db
          .prepare("SELECT * FROM pos_orders WHERE id = ?")
          .get(tbl.active_order_id) as any
        if (orderRow) {
          guestName = orderRow.guest_name || ""
          items = this.getOrderItems(orderRow.id)
          itemCount = items.reduce((sum, i) => sum + Number(i.quantity), 0)
          subtotal = items.reduce((sum, i) => sum + Number(i.unit_price) * Number(i.quantity), 0)
        }
      }

      return {
        id: tbl.id,
        table_number: Number(tbl.table_number),
        capacity: Number(tbl.capacity),
        status: tbl.status,
        active_order_id: tbl.active_order_id || null,
        guest_name: guestName,
        item_count: itemCount,
        subtotal,
        items,
        updated_at: tbl.updated_at,
      }
    })
  }

  saveTableOrder(tableId: string, input: SavePosTableOrderInput): PosTable {
    const tableRow = this.db
      .prepare("SELECT * FROM pos_tables WHERE id = ? OR CAST(table_number AS TEXT) = ?")
      .get(tableId, tableId) as any

    if (!tableRow) {
      throw new Error(`Table '${tableId}' not found.`)
    }

    const items = (input.items || []).filter((i) => Number(i.quantity) > 0)
    if (items.length === 0) {
      return this.clearTableOrder(tableRow.id)
    }

    const now = new Date().toISOString()
    const guestName = (input.guest_name || "").trim() || "Walk-in Guest"
    const subtotal = items.reduce((s, i) => s + Number(i.unit_price) * Number(i.quantity), 0)

    this.db.exec("BEGIN TRANSACTION;")
    try {
      let orderId = tableRow.active_order_id as string | null

      if (orderId) {
        const existingOrder = this.db
          .prepare("SELECT id, status FROM pos_orders WHERE id = ?")
          .get(orderId) as any
        if (!existingOrder || existingOrder.status === "COMPLETED") {
          orderId = null
        }
      }

      if (!orderId) {
        orderId = crypto.randomUUID()
        const orderNumber = this.generateNextOrderNumber()
        this.db
          .prepare(
            `INSERT INTO pos_orders (
              id, order_number, order_type, table_id, room_id, guest_name,
              subtotal, tax_rate, tax_amount, discount_amount, grand_total,
              payment_method, amount_tendered, change_due, status, created_at
            ) VALUES (?, ?, 'DINE_IN', ?, NULL, ?, ?, 15, ?, 0, ?, 'UNPAID', 0, 0, 'OPEN', ?)`
          )
          .run(
            orderId,
            orderNumber,
            tableRow.id,
            guestName,
            subtotal,
            subtotal * 0.15,
            subtotal * 1.15,
            now
          )
      } else {
        this.db
          .prepare(
            `UPDATE pos_orders
             SET guest_name = ?, subtotal = ?, tax_amount = subtotal * (tax_rate / 100.0), grand_total = subtotal + (subtotal * (tax_rate / 100.0)) - discount_amount
             WHERE id = ?`
          )
          .run(guestName, subtotal, orderId)
        this.db.prepare("DELETE FROM pos_order_items WHERE order_id = ?").run(orderId)
      }

      this.insertOrderItems(orderId, items)

      const nextTableStatus = tableRow.status === "HELD" ? "HELD" : "OCCUPIED"
      this.db
        .prepare("UPDATE pos_tables SET status = ?, active_order_id = ?, updated_at = ? WHERE id = ?")
        .run(nextTableStatus, orderId, now, tableRow.id)

      this.db.exec("COMMIT;")
    } catch (err) {
      this.db.exec("ROLLBACK;")
      throw err
    }

    return this.listTables().find((t) => t.id === tableRow.id)!
  }

  clearTableOrder(tableId: string): PosTable {
    const tableRow = this.db
      .prepare("SELECT * FROM pos_tables WHERE id = ? OR CAST(table_number AS TEXT) = ?")
      .get(tableId, tableId) as any

    if (!tableRow) {
      throw new Error(`Table '${tableId}' not found.`)
    }

    const now = new Date().toISOString()
    this.db.exec("BEGIN TRANSACTION;")
    try {
      if (tableRow.active_order_id) {
        this.db
          .prepare("DELETE FROM pos_orders WHERE id = ? AND status = 'OPEN'")
          .run(tableRow.active_order_id)
      }
      this.db
        .prepare("UPDATE pos_tables SET status = 'AVAILABLE', active_order_id = NULL, updated_at = ? WHERE id = ?")
        .run(now, tableRow.id)
      this.db.exec("COMMIT;")
    } catch (err) {
      this.db.exec("ROLLBACK;")
      throw err
    }

    return this.listTables().find((t) => t.id === tableRow.id)!
  }

  // ==========================================
  // ORDERS, HOLD, RESUME & CHECKOUT
  // ==========================================

  listOrders(status?: string): PosOrder[] {
    let query = `
      SELECT o.*, t.table_number, r.room_number
      FROM pos_orders o
      LEFT JOIN pos_tables t ON t.id = o.table_id
      LEFT JOIN rooms r ON r.id = o.room_id
    `
    const params: any[] = []
    if (status && status !== "ALL") {
      query += " WHERE o.status = ?"
      params.push(status)
    } else {
      query += " WHERE o.status IN ('COMPLETED', 'HELD')"
    }
    query += " ORDER BY o.created_at DESC"

    const rows = this.db.prepare(query).all(...params) as any[]
    return rows.map((row) => this.mapOrder(row, this.getOrderItems(row.id)))
  }

  holdOrder(input: HoldPosOrderInput): PosOrder {
    const items = (input.items || []).filter((i) => Number(i.quantity) > 0)
    if (items.length === 0) {
      throw new Error("Cannot hold an empty order.")
    }

    const now = new Date().toISOString()
    const guestName = (input.guest_name || "").trim() || "Walk-in Guest"
    const taxRate = Math.max(0, Number(input.tax_rate ?? 15))
    const subtotal = items.reduce((s, i) => s + Number(i.unit_price) * Number(i.quantity), 0)
    const taxAmount = Math.round(subtotal * (taxRate / 100) * 100) / 100
    const discountAmount = Math.min(subtotal + taxAmount, Math.max(0, Number(input.discount_amount || 0)))
    const grandTotal = Math.max(0, Math.round((subtotal + taxAmount - discountAmount) * 100) / 100)

    const resolvedTable =
      input.order_type === "DINE_IN" && input.table_id
        ? (this.db
            .prepare("SELECT * FROM pos_tables WHERE id = ? OR CAST(table_number AS TEXT) = ?")
            .get(input.table_id, input.table_id) as any)
        : null

    let targetOrderId = input.order_id || (resolvedTable?.active_order_id as string | null) || null

    this.db.exec("BEGIN TRANSACTION;")
    try {
      if (targetOrderId) {
        const existing = this.db
          .prepare("SELECT id, status FROM pos_orders WHERE id = ?")
          .get(targetOrderId) as any
        if (!existing || existing.status === "COMPLETED") {
          targetOrderId = null
        }
      }

      if (!targetOrderId) {
        targetOrderId = crypto.randomUUID()
        const orderNumber = this.generateNextOrderNumber()
        this.db
          .prepare(
            `INSERT INTO pos_orders (
              id, order_number, order_type, table_id, room_id, guest_name,
              subtotal, tax_rate, tax_amount, discount_amount, grand_total,
              payment_method, amount_tendered, change_due, status, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'UNPAID', 0, 0, 'HELD', ?)`
          )
          .run(
            targetOrderId,
            orderNumber,
            input.order_type,
            resolvedTable ? resolvedTable.id : null,
            input.room_id || null,
            guestName,
            subtotal,
            taxRate,
            taxAmount,
            discountAmount,
            grandTotal,
            now
          )
      } else {
        this.db
          .prepare(
            `UPDATE pos_orders
             SET order_type = ?, table_id = ?, room_id = ?, guest_name = ?,
                 subtotal = ?, tax_rate = ?, tax_amount = ?, discount_amount = ?, grand_total = ?,
                 payment_method = 'UNPAID', status = 'HELD'
             WHERE id = ?`
          )
          .run(
            input.order_type,
            resolvedTable ? resolvedTable.id : null,
            input.room_id || null,
            guestName,
            subtotal,
            taxRate,
            taxAmount,
            discountAmount,
            grandTotal,
            targetOrderId
          )
        this.db.prepare("DELETE FROM pos_order_items WHERE order_id = ?").run(targetOrderId)
      }

      this.insertOrderItems(targetOrderId, items)

      if (resolvedTable) {
        this.db
          .prepare("UPDATE pos_tables SET status = 'HELD', active_order_id = ?, updated_at = ? WHERE id = ?")
          .run(targetOrderId, now, resolvedTable.id)
      }

      this.db.exec("COMMIT;")
    } catch (err) {
      this.db.exec("ROLLBACK;")
      throw err
    }

    return this.getOrderById(targetOrderId!)!
  }

  resumeOrder(orderId: string): PosOrder {
    const order = this.getOrderById(orderId)
    if (!order) {
      throw new Error(`Order '${orderId}' not found.`)
    }
    if (order.status !== "HELD") {
      throw new Error(`Order '${order.order_number}' is not held.`)
    }

    const now = new Date().toISOString()
    this.db.exec("BEGIN TRANSACTION;")
    try {
      this.db.prepare("UPDATE pos_orders SET status = 'OPEN' WHERE id = ?").run(orderId)
      if (order.order_type === "DINE_IN" && order.table_id) {
        this.db
          .prepare("UPDATE pos_tables SET status = 'OCCUPIED', active_order_id = ?, updated_at = ? WHERE id = ?")
          .run(orderId, now, order.table_id)
      }
      this.db.exec("COMMIT;")
    } catch (err) {
      this.db.exec("ROLLBACK;")
      throw err
    }

    return this.getOrderById(orderId)!
  }

  checkoutOrder(input: CheckoutPosOrderInput): PosOrder {
    const items = (input.items || []).filter((i) => Number(i.quantity) > 0)
    if (items.length === 0) {
      throw new Error("Add at least one item before checking out.")
    }

    const now = new Date().toISOString()
    const guestName = (input.guest_name || "").trim() || "Walk-in Guest"
    const taxRate = Math.max(0, Number(input.tax_rate ?? 15))
    const subtotal = items.reduce((s, i) => s + Number(i.unit_price) * Number(i.quantity), 0)
    const taxAmount = Math.round(subtotal * (taxRate / 100) * 100) / 100
    const discountAmount = Math.min(subtotal + taxAmount, Math.max(0, Number(input.discount_amount || 0)))
    const grandTotal = Math.max(0, Math.round((subtotal + taxAmount - discountAmount) * 100) / 100)

    let tendered = grandTotal
    let changeDue = 0

    if (input.payment_method === "CASH") {
      tendered = Number(input.amount_tendered ?? grandTotal)
      if (tendered < grandTotal - 1) {
        throw new Error("Cash tendered is less than the grand total.")
      }
      changeDue = Math.max(0, Math.round((tendered - grandTotal) * 100) / 100)
    }

    const resolvedTable =
      input.order_type === "DINE_IN" && input.table_id
        ? (this.db
            .prepare("SELECT * FROM pos_tables WHERE id = ? OR CAST(table_number AS TEXT) = ?")
            .get(input.table_id, input.table_id) as any)
        : null

    let targetOrderId = input.order_id || (resolvedTable?.active_order_id as string | null) || null
    let orderNumber = ""

    if (targetOrderId) {
      const existing = this.db
        .prepare("SELECT id, order_number, status FROM pos_orders WHERE id = ?")
        .get(targetOrderId) as any
      if (existing && existing.status !== "COMPLETED") {
        orderNumber = existing.order_number
      } else {
        targetOrderId = null
      }
    }

    if (!orderNumber) {
      orderNumber = this.generateNextOrderNumber()
    }

    // Room folio charge is posted before the POS order transaction so SQLite does not hit nested transactions
    let folioTransactionId: string | null = null
    if (input.payment_method === "ROOM_CHARGE") {
      if (!input.room_id) {
        throw new Error("Select an occupied hotel room to post a Room Charge.")
      }
      const openFolio = this.db
        .prepare("SELECT id, folio_number FROM guest_folios WHERE room_id = ? AND status = 'OPEN' LIMIT 1")
        .get(input.room_id) as any
      if (!openFolio) {
        throw new Error("No open Guest Folio found for the selected room. Ensure the guest is checked in.")
      }
      const roomRow = this.db
        .prepare("SELECT room_number FROM rooms WHERE id = ?")
        .get(input.room_id) as any
      const roomNum = roomRow?.room_number || ""

      const tx = this.cashiering.postCharge({
        folio_id: openFolio.id,
        category: "FOOD_AND_BEVERAGE",
        description: `Restaurant POS ${orderNumber} (${input.order_type.replace(/_/g, " ")}${roomNum ? ` - Room ${roomNum}` : ""})`,
        amount: grandTotal,
        voucher_reference: `POS-${orderNumber.replace("#", "")}`,
        cashier_id: "POS-CASHIER-01",
      })
      folioTransactionId = tx.id
    }

    this.db.exec("BEGIN TRANSACTION;")
    try {
      if (!targetOrderId) {
        targetOrderId = crypto.randomUUID()
        this.db
          .prepare(
            `INSERT INTO pos_orders (
              id, order_number, order_type, table_id, room_id, guest_name,
              subtotal, tax_rate, tax_amount, discount_amount, grand_total,
              payment_method, amount_tendered, change_due, status, folio_transaction_id,
              created_at, completed_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'COMPLETED', ?, ?, ?)`
          )
          .run(
            targetOrderId,
            orderNumber,
            input.order_type,
            resolvedTable ? resolvedTable.id : null,
            input.room_id || null,
            guestName,
            subtotal,
            taxRate,
            taxAmount,
            discountAmount,
            grandTotal,
            input.payment_method,
            tendered,
            changeDue,
            folioTransactionId,
            now,
            now
          )
      } else {
        this.db
          .prepare(
            `UPDATE pos_orders
             SET order_type = ?, table_id = ?, room_id = ?, guest_name = ?,
                 subtotal = ?, tax_rate = ?, tax_amount = ?, discount_amount = ?, grand_total = ?,
                 payment_method = ?, amount_tendered = ?, change_due = ?,
                 status = 'COMPLETED', folio_transaction_id = ?, completed_at = ?
             WHERE id = ?`
          )
          .run(
            input.order_type,
            resolvedTable ? resolvedTable.id : null,
            input.room_id || null,
            guestName,
            subtotal,
            taxRate,
            taxAmount,
            discountAmount,
            grandTotal,
            input.payment_method,
            tendered,
            changeDue,
            folioTransactionId,
            now,
            targetOrderId
          )
        this.db.prepare("DELETE FROM pos_order_items WHERE order_id = ?").run(targetOrderId)
      }

      this.insertOrderItems(targetOrderId, items)

      if (resolvedTable) {
        this.db
          .prepare("UPDATE pos_tables SET status = 'AVAILABLE', active_order_id = NULL, updated_at = ? WHERE id = ?")
          .run(now, resolvedTable.id)
      }

      this.db.exec("COMMIT;")
    } catch (err) {
      this.db.exec("ROLLBACK;")
      throw err
    }

    return this.getOrderById(targetOrderId!)!
  }

  // ==========================================
  // KITCHEN DISPLAY SYSTEM (KDS)
  // ==========================================

  listKdsTickets(includeCompleted: boolean = false): PosKdsTicket[] {
    const query = includeCompleted
      ? "SELECT * FROM pos_kds_tickets ORDER BY created_at DESC"
      : "SELECT * FROM pos_kds_tickets WHERE status != 'COMPLETED' ORDER BY created_at ASC"
    const rows = this.db.prepare(query).all() as any[]
    return rows.map(this.mapKdsTicket)
  }

  sendToKitchen(input: SendToKitchenInput): PosKdsTicket {
    const items = (input.items || []).filter((i) => Number(i.quantity) > 0)
    if (items.length === 0) {
      throw new Error("Add items to the order before sending to kitchen.")
    }

    const now = new Date().toISOString()
    const id = crypto.randomUUID()
    const ticketNumber = `KOT-${Date.now().toString().slice(-4)}-${crypto.randomUUID().slice(0, 2).toUpperCase()}`

    let tableNumber: number | null = null
    if (input.order_type === "DINE_IN" && input.table_id) {
      const tbl = this.db
        .prepare("SELECT table_number FROM pos_tables WHERE id = ? OR CAST(table_number AS TEXT) = ?")
        .get(input.table_id, input.table_id) as any
      tableNumber = tbl ? Number(tbl.table_number) : null
    }

    let roomNumber: string | null = null
    if (input.room_id) {
      const rm = this.db.prepare("SELECT room_number FROM rooms WHERE id = ?").get(input.room_id) as any
      roomNumber = rm ? rm.room_number : null
    }

    let orderNumber = input.order_number || ""
    if (!orderNumber && input.order_id) {
      const ord = this.db.prepare("SELECT order_number FROM pos_orders WHERE id = ?").get(input.order_id) as any
      orderNumber = ord?.order_number || ""
    }
    if (!orderNumber && tableNumber) {
      const activeTbl = this.db
        .prepare("SELECT o.order_number FROM pos_tables t JOIN pos_orders o ON o.id = t.active_order_id WHERE t.table_number = ?")
        .get(tableNumber) as any
      orderNumber = activeTbl?.order_number || ""
    }
    if (!orderNumber) {
      orderNumber = this.peekNextOrderNumber()
    }

    this.db
      .prepare(
        `INSERT INTO pos_kds_tickets (
          id, ticket_number, order_id, order_number, order_type, table_number, room_number,
          guest_name, items_json, status, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'PENDING', ?, ?)`
      )
      .run(
        id,
        ticketNumber,
        input.order_id || null,
        orderNumber,
        input.order_type,
        tableNumber,
        roomNumber,
        (input.guest_name || "").trim() || "Walk-in Guest",
        JSON.stringify(items),
        now,
        now
      )

    const row = this.db.prepare("SELECT * FROM pos_kds_tickets WHERE id = ?").get(id) as any
    return this.mapKdsTicket(row)
  }

  updateKdsStatus(ticketId: string, status: PosKdsStatus): PosKdsTicket {
    const existing = this.db.prepare("SELECT * FROM pos_kds_tickets WHERE id = ?").get(ticketId) as any
    if (!existing) {
      throw new Error(`Kitchen ticket '${ticketId}' not found.`)
    }

    const now = new Date().toISOString()
    this.db
      .prepare("UPDATE pos_kds_tickets SET status = ?, updated_at = ? WHERE id = ?")
      .run(status, now, ticketId)

    const row = this.db.prepare("SELECT * FROM pos_kds_tickets WHERE id = ?").get(ticketId) as any
    return this.mapKdsTicket(row)
  }

  // ==========================================
  // DAILY SALES SUMMARY
  // ==========================================

  getDailySalesSummary(date?: string): PosDailySalesSummary {
    const targetDate = date || new Date().toISOString().slice(0, 10)
    const completedRows = this.db
      .prepare("SELECT * FROM pos_orders WHERE status = 'COMPLETED' ORDER BY completed_at DESC")
      .all() as any[]

    // Match selected date if specified, otherwise aggregate completed orders on that date (or all if 'all')
    const filteredRows =
      targetDate === "all"
        ? completedRows
        : completedRows.filter((r) => (r.completed_at || r.created_at || "").startsWith(targetDate))

    const rowsToAggregate = filteredRows.length > 0 || date ? filteredRows : completedRows

    const totalRevenue = rowsToAggregate.reduce((s, r) => s + Number(r.grand_total || 0), 0)
    const completedOrders = rowsToAggregate.length
    const averageOrderValue = completedOrders > 0 ? totalRevenue / completedOrders : 0

    const paymentSplit: Record<string, number> = {
      CASH: 0,
      CARD: 0,
      DIGITAL_WALLET: 0,
      ROOM_CHARGE: 0,
    }
    const itemStats = new Map<
      string,
      { menu_item_id: string; item_name: string; quantity_sold: number; revenue: number }
    >()

    for (const row of rowsToAggregate) {
      const pm = row.payment_method || "CASH"
      paymentSplit[pm] = (paymentSplit[pm] || 0) + Number(row.grand_total || 0)

      const items = this.getOrderItems(row.id)
      for (const item of items) {
        const key = item.item_name
        const current = itemStats.get(key) || {
          menu_item_id: item.menu_item_id,
          item_name: item.item_name,
          quantity_sold: 0,
          revenue: 0,
        }
        current.quantity_sold += Number(item.quantity)
        current.revenue += Number(item.unit_price) * Number(item.quantity)
        itemStats.set(key, current)
      }
    }

    const topSellingItems = Array.from(itemStats.values())
      .sort((a, b) => b.quantity_sold - a.quantity_sold)
      .slice(0, 8)

    return {
      date: targetDate,
      total_revenue: Math.round(totalRevenue * 100) / 100,
      completed_orders: completedOrders,
      average_order_value: Math.round(averageOrderValue * 100) / 100,
      payment_split: paymentSplit,
      top_selling_items: topSellingItems,
    }
  }

  // ==========================================
  // PRIVATE HELPERS
  // ==========================================

  private getOrderById(orderId: string): PosOrder | null {
    const row = this.db
      .prepare(
        `SELECT o.*, t.table_number, r.room_number
         FROM pos_orders o
         LEFT JOIN pos_tables t ON t.id = o.table_id
         LEFT JOIN rooms r ON r.id = o.room_id
         WHERE o.id = ?`
      )
      .get(orderId) as any
    if (!row) return null
    return this.mapOrder(row, this.getOrderItems(row.id))
  }

  private getOrderItems(orderId: string): PosOrderItem[] {
    const rows = this.db
      .prepare("SELECT * FROM pos_order_items WHERE order_id = ?")
      .all(orderId) as any[]
    return rows.map((r) => ({
      id: r.id,
      menu_item_id: r.menu_item_id,
      item_name: r.item_name,
      unit_price: Number(r.unit_price),
      quantity: Number(r.quantity),
      kitchen_note: r.kitchen_note || undefined,
    }))
  }

  private insertOrderItems(orderId: string, items: PosOrderItem[]) {
    const stmt = this.db.prepare(
      `INSERT INTO pos_order_items (id, order_id, menu_item_id, item_name, unit_price, quantity, kitchen_note)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    )
    for (const item of items) {
      stmt.run(
        crypto.randomUUID(),
        orderId,
        item.menu_item_id,
        item.item_name,
        Number(item.unit_price),
        Number(item.quantity),
        item.kitchen_note ? item.kitchen_note.trim() : null
      )
    }
  }

  private generateNextOrderNumber(): string {
    const rows = this.db.prepare("SELECT order_number FROM pos_orders").all() as any[]
    let maxNum = 1000
    for (const r of rows) {
      const parsed = parseInt(String(r.order_number || "").replace(/\D/g, ""), 10)
      if (Number.isFinite(parsed) && parsed > maxNum) {
        maxNum = parsed
      }
    }
    return `#${maxNum + 1}`
  }

  private peekNextOrderNumber(): string {
    return this.generateNextOrderNumber()
  }

  private mapMenuItem(row: any): PosMenuItem {
    return {
      id: row.id,
      name: row.name,
      category: row.category,
      price_pkr: Number(row.price_pkr),
      in_stock: Boolean(row.in_stock),
      created_at: row.created_at,
      updated_at: row.updated_at,
    }
  }

  private mapOrder(row: any, items: PosOrderItem[]): PosOrder {
    return {
      id: row.id,
      order_number: row.order_number,
      order_type: row.order_type,
      table_id: row.table_id || null,
      table_number: row.table_number !== null && row.table_number !== undefined ? Number(row.table_number) : null,
      room_id: row.room_id || null,
      room_number: row.room_number || null,
      guest_name: row.guest_name,
      subtotal: Number(row.subtotal),
      tax_rate: Number(row.tax_rate),
      tax_amount: Number(row.tax_amount),
      discount_amount: Number(row.discount_amount),
      grand_total: Number(row.grand_total),
      payment_method: row.payment_method,
      amount_tendered: Number(row.amount_tendered),
      change_due: Number(row.change_due),
      status: row.status,
      folio_transaction_id: row.folio_transaction_id || null,
      items,
      created_at: row.created_at,
      completed_at: row.completed_at || null,
    }
  }

  private mapKdsTicket(row: any): PosKdsTicket {
    let items: PosOrderItem[] = []
    try {
      items = JSON.parse(row.items_json || "[]")
    } catch {
      items = []
    }
    return {
      id: row.id,
      ticket_number: row.ticket_number,
      order_id: row.order_id || null,
      order_number: row.order_number,
      order_type: row.order_type,
      table_number: row.table_number !== null && row.table_number !== undefined ? Number(row.table_number) : null,
      room_number: row.room_number || null,
      guest_name: row.guest_name,
      items,
      status: row.status,
      created_at: row.created_at,
      updated_at: row.updated_at,
    }
  }
}
