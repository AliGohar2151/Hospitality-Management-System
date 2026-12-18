import test from "node:test"
import assert from "node:assert/strict"
import { DatabaseSync } from "node:sqlite"
import { initializeDatabase } from "@workspace/database"
import { FrontOfficeBackend } from "../src/services/index"

test("Food & Beverage POS Department — Complete Integration Suite", async (t) => {
  const db = new DatabaseSync(":memory:")
  db.exec("PRAGMA foreign_keys = ON;")
  initializeDatabase(db)
  const fo = new FrontOfficeBackend(db)

  await t.test("1. Idempotent Seeding (20 menu items & 12 tables)", () => {
    const menu = fo.pos.listMenu()
    assert.equal(menu.length, 20)

    const tables = fo.pos.listTables()
    assert.equal(tables.length, 12)

    const table3 = tables.find((tbl) => tbl.table_number === 3)
    assert.ok(table3)
    assert.equal(table3.status, "OCCUPIED")
    assert.equal(table3.item_count, 4)

    const kds = fo.pos.listKdsTickets()
    assert.equal(kds.length, 1)
    assert.equal(kds[0]!.status, "PREPARING")
  })

  let createdMenuId = ""

  await t.test("2. Menu Manager CRUD", () => {
    const created = fo.pos.createMenuItem({
      name: "Special Mutton Handi",
      category: "Mains",
      price_pkr: 2450,
    })
    createdMenuId = created.id
    assert.equal(created.name, "Special Mutton Handi")
    assert.equal(created.price_pkr, 2450)
    assert.equal(created.in_stock, true)

    const updated = fo.pos.updateMenuItem(createdMenuId, {
      price_pkr: 2600,
      in_stock: false,
    })
    assert.equal(updated.price_pkr, 2600)
    assert.equal(updated.in_stock, false)

    const deleted = fo.pos.deleteMenuItem(createdMenuId)
    assert.equal(deleted.deleted, true)
  })

  await t.test("3. Floor Plan Table Order Sync & KDS Progression", () => {
    const savedTable = fo.pos.saveTableOrder("table-5", {
      guest_name: "Bilal Raza",
      items: [
        {
          menu_item_id: "m11",
          item_name: "Crispy Zinger Burger",
          unit_price: 680,
          quantity: 2,
          kitchen_note: "Extra spicy",
        },
      ],
    })
    assert.equal(savedTable.status, "OCCUPIED")
    assert.equal(savedTable.subtotal, 1360)

    const ticket = fo.pos.sendToKitchen({
      order_id: savedTable.active_order_id,
      order_type: "DINE_IN",
      table_id: "table-5",
      guest_name: "Bilal Raza",
      items: savedTable.items || [],
    })
    assert.equal(ticket.status, "PENDING")
    assert.equal(ticket.table_number, 5)

    const prep = fo.pos.updateKdsStatus(ticket.id, "PREPARING")
    assert.equal(prep.status, "PREPARING")

    const ready = fo.pos.updateKdsStatus(ticket.id, "READY")
    assert.equal(ready.status, "READY")

    const done = fo.pos.updateKdsStatus(ticket.id, "COMPLETED")
    assert.equal(done.status, "COMPLETED")
  })

  await t.test("4. Hold & Resume Order Workflow", () => {
    const held = fo.pos.holdOrder({
      order_type: "DINE_IN",
      table_id: "table-6",
      guest_name: "Nadia Tariq",
      items: [
        {
          menu_item_id: "m6",
          item_name: "Chicken Alfredo Pasta",
          unit_price: 1250,
          quantity: 1,
        },
      ],
      tax_rate: 15,
      discount_amount: 0,
    })
    assert.equal(held.status, "HELD")
    assert.equal(held.grand_total, 1437.5)

    const tables = fo.pos.listTables()
    const table6 = tables.find((tbl) => tbl.table_number === 6)
    assert.equal(table6?.status, "HELD")

    const resumed = fo.pos.resumeOrder(held.id)
    assert.equal(resumed.status, "OPEN")
  })

  await t.test("5. Cash Checkout & Frees Dining Table", () => {
    const completed = fo.pos.checkoutOrder({
      order_type: "DINE_IN",
      table_id: "table-5",
      guest_name: "Bilal Raza",
      items: [
        {
          menu_item_id: "m11",
          item_name: "Crispy Zinger Burger",
          unit_price: 680,
          quantity: 2,
        },
      ],
      tax_rate: 15,
      discount_amount: 64,
      payment_method: "CASH",
      amount_tendered: 2000,
    })
    assert.equal(completed.status, "COMPLETED")
    assert.equal(completed.grand_total, 1500)
    assert.equal(completed.change_due, 500)

    const table5 = fo.pos.listTables().find((tbl) => tbl.table_number === 5)
    assert.equal(table5?.status, "AVAILABLE")
    assert.equal(table5?.active_order_id, null)
  })

  await t.test("6. Room Charge Checkout Posts FOOD_AND_BEVERAGE Debit to Guest Folio", () => {
    const room = fo.rooms.createRoom({
      room_number: "205",
      floor: 2,
      room_type: "DELUXE_DOUBLE",
      base_rate: 28000,
      features: ["King Bed"],
    })
    const res = fo.reservations.createReservation({
      guest: {
        title: "Mr.",
        full_name: "Usman Khan",
        passport_or_cnic: "42101-5555555-1",
        nationality: "Pakistani",
        contact_number: "+92 300 0000000",
        email: "usman@example.com",
        permanent_address: "Islamabad",
        vip_status: false,
      },
      room_type_requested: "DELUXE_DOUBLE",
      assigned_room_id: room.id,
      check_in_date: "2026-12-18",
      check_out_date: "2026-12-20",
      adults_count: 1,
      children_count: 0,
      agreed_room_rate: 28000,
      booking_channel: "DIRECT_WALK_IN",
      deposit_amount: 0,
      created_by_agent: "FO_AGENT_01",
    })
    const checkInResult = fo.registration.checkInGuest({
      reservation_id: res.id,
      room_id: room.id,
      billing_arrangement: "DIRECT_GUEST",
      accepted_terms: true,
      in_room_safe_acknowledged: true,
      non_smoking_agreed: true,
      guest_digital_signature: "Usman Khan",
      processed_by_agent_id: "FO_AGENT_01",
      supervisor_verified_by: "Duty Manager",
    })

    const roomOrder = fo.pos.checkoutOrder({
      order_type: "ROOM_SERVICE",
      room_id: room.id,
      guest_name: "Usman Khan",
      items: [
        {
          menu_item_id: "m5",
          item_name: "Mutton Karahi (Half)",
          unit_price: 2200,
          quantity: 1,
        },
      ],
      tax_rate: 15,
      discount_amount: 0,
      payment_method: "ROOM_CHARGE",
    })
    assert.equal(roomOrder.status, "COMPLETED")
    assert.ok(roomOrder.folio_transaction_id)

    const updatedFolio = fo.cashiering.getFolioById(checkInResult.folio.id)!
    assert.equal(updatedFolio.total_charges, 2530)
    const fbTx = updatedFolio.transactions?.find(
      (tx) => tx.id === roomOrder.folio_transaction_id
    )
    assert.ok(fbTx)
    assert.equal(fbTx.category, "FOOD_AND_BEVERAGE")
    assert.equal(fbTx.amount, 2530)
  })

  await t.test("7. Daily Sales Summary Aggregation", () => {
    const summary = fo.pos.getDailySalesSummary("all")
    assert.equal(summary.completed_orders, 3) // seeded #1000 + Cash #1002 + Room Charge
    assert.ok(summary.total_revenue > 6000)
    assert.ok((summary.payment_split.CASH || 0) >= 1500)
    assert.ok((summary.payment_split.ROOM_CHARGE || 0) >= 2530)
    assert.ok(summary.top_selling_items.length > 0)
  })
})
