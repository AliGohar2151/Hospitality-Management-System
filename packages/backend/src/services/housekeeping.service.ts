import { DatabaseSync } from "node:sqlite"
import crypto from "node:crypto"
import { ensureHousekeepingSeeded } from "@workspace/database"
import type {
  HkShift,
  HkPhysicalStatus,
  HkAssignmentStatus,
  HkRoomAssignment,
  HkInspectionPurpose,
  HkReleaseStatus,
  HkInspectionCheckItem,
  HkRoomInspection,
  HkLaundrySpeed,
  HkLaundryStatus,
  HkLaundryItem,
  HkLaundryOrder,
  HkMinibarItem,
  HkMinibarSlip,
  HkLostFoundCategory,
  HkLostAndFoundItem,
  HkLinenExchangeLine,
  HkLinenExchange,
  HkLaundryDispatchLine,
  HkLaundryDispatch,
  HkMasterLinenItem,
  HkLinenCondemnation,
  HkStaffUniformLog,
  MaintenanceCategory,
  MaintenancePriority,
} from "@workspace/types"
import { CashieringService } from "./cashiering.service"

export interface CreateHkAssignmentInput {
  assignment_date?: string
  shift: HkShift
  floor_section?: string
  attendant_name: string
  master_key_card?: string
  room_id: string
  hk_status?: HkPhysicalStatus
  linen_changed?: string
  defects_remarks?: string
  supervisor_signoff?: string
}

export interface UpdateHkAssignmentInput {
  action?: "START" | "COMPLETE" | "MARK_DND" | "FLAG_DISCREPANCY"
  hk_status?: HkPhysicalStatus
  linen_changed?: string
  defects_remarks?: string
  assignment_status?: HkAssignmentStatus
  supervisor_signoff?: string
}

export interface CreateHkInspectionInput {
  room_id: string
  attendant_name: string
  inspection_date?: string
  purpose: HkInspectionPurpose
  checklist: HkInspectionCheckItem[]
  release_status: HkReleaseStatus
  supervisor_name: string
  oic_signoff?: string
  maintenance_category?: MaintenanceCategory
  maintenance_notes?: string
}

export interface ReportRoomDefectInput {
  room_id: string
  requested_by_agent: string
  priority_level: MaintenancePriority
  category: MaintenanceCategory
  issue_description: string
  mark_room_ooo?: boolean
}

export interface CreateHkLaundryOrderInput {
  room_id: string
  guest_name?: string
  service_speed: HkLaundrySpeed
  items: Array<{
    garment: string
    guest_count: number
    hotel_count?: number
    service_type: "WASH" | "DRY_CLEAN" | "PRESS"
    unit_price: number
  }>
  care_instructions?: string[]
  valet_name: string
  post_to_folio?: boolean
}

export interface CreateHkMinibarSlipInput {
  room_id: string
  guest_name?: string
  checked_by: string
  service_date?: string
  items: Array<{
    item_name: string
    stock_before: number
    stock_after: number
    unit_price: number
  }>
  post_to_folio?: boolean
}

export interface CreateHkLostFoundInput {
  date_found?: string
  time_found?: string
  location_found: string
  found_by_staff: string
  storage_locker: string
  last_occupant_name?: string
  last_occupant_contact?: string
  category: HkLostFoundCategory
  description: string
}

export interface CreateHkLinenExchangeInput {
  exchange_date?: string
  floor_wing: string
  shift: HkShift
  department_section: string
  items: HkLinenExchangeLine[]
  handed_over_by: string
  issued_by: string
  verified_by?: string
}

export interface CreateHkLaundryDispatchInput {
  dispatch_date?: string
  vendor_type: "IN_HOUSE" | "CONTRACTOR"
  vendor_name?: string
  items: Array<{
    article: string
    soiled_sent: number
    wash_cost_pkr: number
  }>
  dispatched_by: string
  collected_by?: string
}

export interface CreateHkCondemnationInput {
  inspection_date?: string
  department_section: string
  article_description: string
  quantity: number
  damage_cause: "TORN" | "STAINED" | "BURN" | "WORN_OUT"
  disposal_action: "CLEANING_DUSTERS" | "TAILOR_REPAIR" | "SCRAP_WRITEOFF"
  charge_or_writeoff: string
  inspected_by: string
  approved_by?: string
}

export interface CreateHkUniformInput {
  employee_name: string
  service_id: string
  designation: string
  department: "FO" | "HK" | "KITCHEN_FB" | "SECURITY_MAINT"
  garment_type: string
  size: string
  quantity: number
  issue_date?: string
  issued_by: string
}

export class HousekeepingService {
  private cashiering: CashieringService

  constructor(private db: DatabaseSync) {
    ensureHousekeepingSeeded(db)
    this.cashiering = new CashieringService(db)
  }

  // ==========================================
  // 1. ROOM CLEANING SCHEDULE & ASSIGNMENTS
  // ==========================================

  listAssignments(date?: string): HkRoomAssignment[] {
    let query = "SELECT * FROM hk_room_assignments"
    const params: any[] = []
    if (date) {
      query += " WHERE assignment_date = ?"
      params.push(date)
    }
    query += " ORDER BY created_at DESC, room_number ASC"
    const rows = this.db.prepare(query).all(...params) as any[]
    return rows.map(this.mapAssignment)
  }

  createAssignment(input: CreateHkAssignmentInput): HkRoomAssignment {
    const room = this.db
      .prepare("SELECT * FROM rooms WHERE id = ?")
      .get(input.room_id) as any
    if (!room) {
      throw new Error(`Room '${input.room_id}' not found.`)
    }
    if (!input.attendant_name?.trim()) {
      throw new Error("Attendant name is required.")
    }

    const id = crypto.randomUUID()
    const now = new Date().toISOString()
    const assignmentDate = input.assignment_date || now.slice(0, 10)
    const foStatus = room.pms_status === "OC" || room.pms_status === "OD" ? "OCC" : "VAC"
    const hkStatus: HkPhysicalStatus = input.hk_status || (room.pms_status as HkPhysicalStatus) || "VD"

    this.db
      .prepare(
        `INSERT INTO hk_room_assignments (
          id, assignment_date, shift, floor_section, attendant_name, master_key_card,
          room_id, room_number, room_type, fo_status, hk_status, time_in, time_out,
          linen_changed, defects_remarks, assignment_status, supervisor_signoff,
          created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, NULL, ?, ?, 'ASSIGNED', ?, ?, ?)`
      )
      .run(
        id,
        assignmentDate,
        input.shift || "MORNING",
        input.floor_section || `Floor ${room.floor}`,
        input.attendant_name.trim(),
        input.master_key_card || "MK-FLR-01",
        room.id,
        room.room_number,
        room.room_type,
        foStatus,
        hkStatus,
        input.linen_changed || "Pending",
        input.defects_remarks || null,
        input.supervisor_signoff || null,
        now,
        now
      )

    const row = this.db
      .prepare("SELECT * FROM hk_room_assignments WHERE id = ?")
      .get(id) as any
    return this.mapAssignment(row)
  }

  updateAssignment(id: string, input: UpdateHkAssignmentInput): HkRoomAssignment {
    const existing = this.db
      .prepare("SELECT * FROM hk_room_assignments WHERE id = ?")
      .get(id) as any
    if (!existing) {
      throw new Error(`Room assignment '${id}' not found.`)
    }

    const room = this.db
      .prepare("SELECT * FROM rooms WHERE id = ?")
      .get(existing.room_id) as any

    const now = new Date().toISOString()
    const timeShort = now.slice(11, 16)

    let assignmentStatus: HkAssignmentStatus =
      input.assignment_status || existing.assignment_status
    let hkStatus: HkPhysicalStatus = input.hk_status || existing.hk_status
    let timeIn = existing.time_in
    let timeOut = existing.time_out
    const linenChanged =
      input.linen_changed !== undefined ? input.linen_changed : existing.linen_changed
    const defectsRemarks =
      input.defects_remarks !== undefined ? input.defects_remarks : existing.defects_remarks
    const supervisorSignoff =
      input.supervisor_signoff !== undefined
        ? input.supervisor_signoff
        : existing.supervisor_signoff

    this.db.exec("BEGIN TRANSACTION;")
    try {
      if (input.action === "START") {
        assignmentStatus = "IN_PROGRESS"
        timeIn = timeIn || timeShort
      } else if (input.action === "COMPLETE") {
        assignmentStatus = "COMPLETED"
        timeIn = timeIn || timeShort
        timeOut = timeShort
        if (!input.hk_status) {
          hkStatus = existing.fo_status === "OCC" ? "OC" : "VC"
        }
        // Reflect completion on Front Office room PMS status
        const nextPmsStatus = hkStatus === "OC" ? "OC" : hkStatus === "OOO" ? "OOO" : "VC"
        this.db
          .prepare("UPDATE rooms SET pms_status = ?, updated_at = ? WHERE id = ?")
          .run(nextPmsStatus, now, existing.room_id)
      } else if (input.action === "MARK_DND") {
        assignmentStatus = "DND"
        hkStatus = "DND"
      } else if (input.action === "FLAG_DISCREPANCY") {
        // Log into shared housekeeping_discrepancies table if NL (Skip) or SLP (Sleep) or mismatch
        const physicalMapped =
          hkStatus === "NL" ? "VD" : hkStatus === "SLP" ? "OC" : hkStatus === "DND" ? "OD" : hkStatus
        const validPhysical = ["VC", "VD", "OC", "OD", "OOO"].includes(physicalMapped)
          ? physicalMapped
          : "VD"
        const foPms = room?.pms_status || "VC"
        this.db
          .prepare(
            `INSERT INTO housekeeping_discrepancies (
              id, report_date, shift, room_id, room_number, front_office_pms_status,
              housekeeping_physical_status, discrepancy_found, resolution_action_taken,
              prepared_by, status, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?, ?, 'OPEN', ?)`
          )
          .run(
            crypto.randomUUID(),
            existing.assignment_date,
            existing.shift,
            existing.room_id,
            existing.room_number,
            foPms,
            validPhysical,
            defectsRemarks || `Reported during ${existing.shift} cleaning (${hkStatus})`,
            existing.attendant_name,
            now
          )
      }

      this.db
        .prepare(
          `UPDATE hk_room_assignments
           SET hk_status = ?, time_in = ?, time_out = ?, linen_changed = ?,
               defects_remarks = ?, assignment_status = ?, supervisor_signoff = ?,
               updated_at = ?
           WHERE id = ?`
        )
        .run(
          hkStatus,
          timeIn,
          timeOut,
          linenChanged,
          defectsRemarks,
          assignmentStatus,
          supervisorSignoff,
          now,
          id
        )

      this.db.exec("COMMIT;")
    } catch (err) {
      this.db.exec("ROLLBACK;")
      throw err
    }

    const updated = this.db
      .prepare("SELECT * FROM hk_room_assignments WHERE id = ?")
      .get(id) as any
    return this.mapAssignment(updated)
  }

  // ==========================================
  // 2. SUPERVISOR ROOM INSPECTIONS & DEFECTS
  // ==========================================

  listInspections(): HkRoomInspection[] {
    const rows = this.db
      .prepare("SELECT * FROM hk_room_inspections ORDER BY created_at DESC")
      .all() as any[]
    return rows.map(this.mapInspection)
  }

  createInspection(input: CreateHkInspectionInput): HkRoomInspection {
    const room = this.db
      .prepare("SELECT * FROM rooms WHERE id = ?")
      .get(input.room_id) as any
    if (!room) {
      throw new Error(`Room '${input.room_id}' not found.`)
    }

    const checklist = input.checklist || []
    const totalCount = checklist.length
    const passedCount = checklist.filter((item) => item.passed).length
    const id = crypto.randomUUID()
    const now = new Date().toISOString()
    const inspectionDate = input.inspection_date || now

    let maintenanceWorkOrderId: string | null = null

    this.db.exec("BEGIN TRANSACTION;")
    try {
      if (input.release_status === "APPROVED_VC") {
        this.db
          .prepare("UPDATE rooms SET pms_status = 'VC', updated_at = ? WHERE id = ?")
          .run(now, room.id)
      } else if (input.release_status === "HOLD_RECLEAN") {
        this.db
          .prepare("UPDATE rooms SET pms_status = 'VD', updated_at = ? WHERE id = ?")
          .run(now, room.id)
      } else if (input.release_status === "BLOCKED_MAINTENANCE") {
        this.db
          .prepare("UPDATE rooms SET pms_status = 'OOO', updated_at = ? WHERE id = ?")
          .run(now, room.id)

        const failedNotes = checklist
          .filter((c) => !c.passed)
          .map((c) => `${c.area}: ${c.remarks || "Failed check"}`)
          .join("; ")

        maintenanceWorkOrderId = crypto.randomUUID()
        const woNum = `MWO-${now.slice(0, 10).replace(/-/g, "")}-${maintenanceWorkOrderId
          .slice(0, 4)
          .toUpperCase()}`
        const mwoCategory: MaintenanceCategory = input.maintenance_category || "OTHER"

        this.db
          .prepare(
            `INSERT INTO maintenance_work_orders (
              id, work_order_number, date_time, requested_by_agent, room_id, location,
              priority_level, category, issue_description, status, created_at, updated_at
            ) VALUES (?, ?, ?, ?, ?, ?, 'URGENT', ?, ?, 'OPEN', ?, ?)`
          )
          .run(
            maintenanceWorkOrderId,
            woNum,
            now,
            input.supervisor_name || "Housekeeping Supervisor",
            room.id,
            `Room ${room.room_number} (${room.room_type})`,
            mwoCategory,
            input.maintenance_notes || failedNotes || "Blocked during supervisor room inspection",
            now,
            now
          )
      }

      this.db
        .prepare(
          `INSERT INTO hk_room_inspections (
            id, room_id, room_number, room_category, attendant_name, inspection_date,
            purpose, checklist_json, passed_count, total_count, release_status,
            supervisor_name, oic_signoff, maintenance_work_order_id, created_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
        )
        .run(
          id,
          room.id,
          room.room_number,
          room.room_type,
          input.attendant_name || "Housekeeping Staff",
          inspectionDate,
          input.purpose,
          JSON.stringify(checklist),
          passedCount,
          totalCount,
          input.release_status,
          input.supervisor_name || "Supervisor",
          input.oic_signoff || null,
          maintenanceWorkOrderId,
          now
        )

      this.db.exec("COMMIT;")
    } catch (err) {
      this.db.exec("ROLLBACK;")
      throw err
    }

    const row = this.db
      .prepare("SELECT * FROM hk_room_inspections WHERE id = ?")
      .get(id) as any
    return this.mapInspection(row)
  }

  reportRoomDefect(input: ReportRoomDefectInput): { work_order_number: string; id: string } {
    const room = this.db
      .prepare("SELECT * FROM rooms WHERE id = ?")
      .get(input.room_id) as any
    if (!room) {
      throw new Error(`Room '${input.room_id}' not found.`)
    }
    if (!input.issue_description?.trim()) {
      throw new Error("Defect description is required.")
    }

    const now = new Date().toISOString()
    const id = crypto.randomUUID()
    const workOrderNumber = `MWO-${now.slice(0, 10).replace(/-/g, "")}-${id
      .slice(0, 4)
      .toUpperCase()}`

    this.db.exec("BEGIN TRANSACTION;")
    try {
      this.db
        .prepare(
          `INSERT INTO maintenance_work_orders (
            id, work_order_number, date_time, requested_by_agent, room_id, location,
            priority_level, category, issue_description, status, created_at, updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'OPEN', ?, ?)`
        )
        .run(
          id,
          workOrderNumber,
          now,
          input.requested_by_agent || "Housekeeping Control Desk",
          room.id,
          `Room ${room.room_number} (Floor ${room.floor})`,
          input.priority_level || "ROUTINE",
          input.category || "OTHER",
          input.issue_description.trim(),
          now,
          now
        )

      if (input.mark_room_ooo) {
        this.db
          .prepare("UPDATE rooms SET pms_status = 'OOO', updated_at = ? WHERE id = ?")
          .run(now, room.id)
      }

      this.db.exec("COMMIT;")
    } catch (err) {
      this.db.exec("ROLLBACK;")
      throw err
    }

    return { id, work_order_number: workOrderNumber }
  }

  // ==========================================
  // 3. GUEST LAUNDRY & MINIBAR (FOLIO INTEGRATED)
  // ==========================================

  listLaundryOrders(): HkLaundryOrder[] {
    const rows = this.db
      .prepare("SELECT * FROM hk_laundry_orders ORDER BY created_at DESC")
      .all() as any[]
    return rows.map(this.mapLaundryOrder)
  }

  createLaundryOrder(input: CreateHkLaundryOrderInput): HkLaundryOrder {
    const room = this.db
      .prepare("SELECT * FROM rooms WHERE id = ?")
      .get(input.room_id) as any
    if (!room) {
      throw new Error(`Room '${input.room_id}' not found.`)
    }

    const normalizedItems: HkLaundryItem[] = (input.items || [])
      .filter((i) => Number(i.guest_count) > 0 || Number(i.hotel_count || 0) > 0)
      .map((i) => {
        const count = Number(i.hotel_count ?? i.guest_count) || 0
        const unitPrice = Number(i.unit_price) || 0
        return {
          garment: i.garment,
          guest_count: Number(i.guest_count) || count,
          hotel_count: count,
          service_type: i.service_type,
          unit_price: unitPrice,
          amount: Math.round(count * unitPrice * 100) / 100,
        }
      })

    if (normalizedItems.length === 0) {
      throw new Error("Add at least one garment item to create a laundry slip.")
    }

    const subtotal = normalizedItems.reduce((sum, i) => sum + i.amount, 0)
    const surcharge =
      input.service_speed === "EXPRESS_50" ? Math.round(subtotal * 0.5 * 100) / 100 : 0
    const totalAmount = Math.round((subtotal + surcharge) * 100) / 100

    const id = crypto.randomUUID()
    const slipNumber = `LND-${Date.now().toString().slice(-4)}-${id.slice(0, 3).toUpperCase()}`
    const now = new Date().toISOString()

    // Post charge BEFORE outer insert so SQLite avoids nested transactions
    let folioTxId: string | null = null
    let postedToFolio = 0
    let resolvedGuestName = (input.guest_name || "").trim() || "In-House Guest"

    const activeFolio = this.db
      .prepare(
        `SELECT f.id, g.full_name as guest_name
         FROM guest_folios f
         LEFT JOIN guests g ON g.id = f.guest_id
         WHERE f.room_id = ? AND f.status = 'OPEN'
         LIMIT 1`
      )
      .get(room.id) as any

    if (activeFolio?.guest_name && !input.guest_name?.trim()) {
      resolvedGuestName = activeFolio.guest_name
    }

    if (input.post_to_folio) {
      if (!activeFolio) {
        throw new Error(
          `No open Guest Folio found for Room ${room.room_number}. Check the guest in first or uncheck immediate folio posting.`
        )
      }
      const tx = this.cashiering.postCharge({
        folio_id: activeFolio.id,
        category: "LAUNDRY",
        description: `Guest Laundry Slip ${slipNumber} (${input.service_speed.replace(/_/g, " ")})`,
        amount: totalAmount,
        voucher_reference: slipNumber,
        cashier_id: input.valet_name || "HK-VALET-01",
      })
      folioTxId = tx.id
      postedToFolio = 1
    }

    this.db
      .prepare(
        `INSERT INTO hk_laundry_orders (
          id, slip_number, room_id, room_number, guest_name, collected_at,
          service_speed, items_json, care_instructions_json, subtotal, surcharge,
          total_amount, status, posted_to_folio, folio_transaction_id, valet_name,
          created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'COLLECTED', ?, ?, ?, ?, ?)`
      )
      .run(
        id,
        slipNumber,
        room.id,
        room.room_number,
        resolvedGuestName,
        now,
        input.service_speed,
        JSON.stringify(normalizedItems),
        JSON.stringify(input.care_instructions || []),
        subtotal,
        surcharge,
        totalAmount,
        postedToFolio,
        folioTxId,
        input.valet_name || "Valet Attendant",
        now,
        now
      )

    const row = this.db
      .prepare("SELECT * FROM hk_laundry_orders WHERE id = ?")
      .get(id) as any
    return this.mapLaundryOrder(row)
  }

  updateLaundryStatus(id: string, status: HkLaundryStatus): HkLaundryOrder {
    const existing = this.db
      .prepare("SELECT * FROM hk_laundry_orders WHERE id = ?")
      .get(id) as any
    if (!existing) {
      throw new Error(`Laundry order '${id}' not found.`)
    }
    const now = new Date().toISOString()
    this.db
      .prepare("UPDATE hk_laundry_orders SET status = ?, updated_at = ? WHERE id = ?")
      .run(status, now, id)

    const row = this.db
      .prepare("SELECT * FROM hk_laundry_orders WHERE id = ?")
      .get(id) as any
    return this.mapLaundryOrder(row)
  }

  postLaundryToFolio(id: string): HkLaundryOrder {
    const orderRow = this.db
      .prepare("SELECT * FROM hk_laundry_orders WHERE id = ?")
      .get(id) as any
    if (!orderRow) {
      throw new Error(`Laundry order '${id}' not found.`)
    }
    if (orderRow.posted_to_folio) {
      return this.mapLaundryOrder(orderRow)
    }

    const activeFolio = this.db
      .prepare("SELECT id FROM guest_folios WHERE room_id = ? AND status = 'OPEN' LIMIT 1")
      .get(orderRow.room_id) as any
    if (!activeFolio) {
      throw new Error(
        `No open Guest Folio found for Room ${orderRow.room_number}. Ensure the guest is checked in.`
      )
    }

    const tx = this.cashiering.postCharge({
      folio_id: activeFolio.id,
      category: "LAUNDRY",
      description: `Guest Laundry Slip ${orderRow.slip_number} (${String(orderRow.service_speed).replace(/_/g, " ")})`,
      amount: Number(orderRow.total_amount),
      voucher_reference: orderRow.slip_number,
      cashier_id: orderRow.valet_name || "HK-VALET-01",
    })

    const now = new Date().toISOString()
    this.db
      .prepare(
        "UPDATE hk_laundry_orders SET posted_to_folio = 1, folio_transaction_id = ?, updated_at = ? WHERE id = ?"
      )
      .run(tx.id, now, id)

    const updated = this.db
      .prepare("SELECT * FROM hk_laundry_orders WHERE id = ?")
      .get(id) as any
    return this.mapLaundryOrder(updated)
  }

  listMinibarSlips(): HkMinibarSlip[] {
    const rows = this.db
      .prepare("SELECT * FROM hk_minibar_slips ORDER BY created_at DESC")
      .all() as any[]
    return rows.map(this.mapMinibarSlip)
  }

  createMinibarSlip(input: CreateHkMinibarSlipInput): HkMinibarSlip {
    const room = this.db
      .prepare("SELECT * FROM rooms WHERE id = ?")
      .get(input.room_id) as any
    if (!room) {
      throw new Error(`Room '${input.room_id}' not found.`)
    }

    const normalizedItems: HkMinibarItem[] = (input.items || [])
      .map((i) => {
        const before = Math.max(0, Number(i.stock_before) || 0)
        const after = Math.max(0, Math.min(before, Number(i.stock_after) || 0))
        const qtyConsumed = Math.max(0, before - after)
        const unitPrice = Math.max(0, Number(i.unit_price) || 0)
        return {
          item_name: i.item_name,
          stock_before: before,
          stock_after: after,
          qty_consumed: qtyConsumed,
          unit_price: unitPrice,
          total_charge: Math.round(qtyConsumed * unitPrice * 100) / 100,
        }
      })
      .filter((i) => i.qty_consumed > 0)

    if (normalizedItems.length === 0) {
      throw new Error("Record at least one consumed minibar item.")
    }

    const totalCharge = normalizedItems.reduce((sum, i) => sum + i.total_charge, 0)
    const id = crypto.randomUUID()
    const slipNumber = `MB-${Date.now().toString().slice(-4)}-${id.slice(0, 3).toUpperCase()}`
    const now = new Date().toISOString()
    const serviceDate = input.service_date || now.slice(0, 10)

    const activeFolio = this.db
      .prepare(
        `SELECT f.id, g.full_name as guest_name
         FROM guest_folios f
         LEFT JOIN guests g ON g.id = f.guest_id
         WHERE f.room_id = ? AND f.status = 'OPEN'
         LIMIT 1`
      )
      .get(room.id) as any

    const resolvedGuestName =
      (input.guest_name || "").trim() || activeFolio?.guest_name || "In-House Guest"

    let folioTxId: string | null = null
    let postedToFolio = 0

    if (input.post_to_folio && totalCharge > 0) {
      if (!activeFolio) {
        throw new Error(
          `No open Guest Folio found for Room ${room.room_number}. Uncheck folio posting or verify guest check-in.`
        )
      }
      const tx = this.cashiering.postCharge({
        folio_id: activeFolio.id,
        category: "FOOD_AND_BEVERAGE",
        description: `Minibar Replenishment ${slipNumber} (Room ${room.room_number})`,
        amount: totalCharge,
        voucher_reference: slipNumber,
        cashier_id: input.checked_by || "HK-ATTENDANT",
      })
      folioTxId = tx.id
      postedToFolio = 1
    }

    this.db
      .prepare(
        `INSERT INTO hk_minibar_slips (
          id, slip_number, room_id, room_number, guest_name, checked_by,
          service_date, items_json, total_charge, posted_to_folio, folio_transaction_id,
          created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        id,
        slipNumber,
        room.id,
        room.room_number,
        resolvedGuestName,
        input.checked_by || "Room Attendant",
        serviceDate,
        JSON.stringify(normalizedItems),
        totalCharge,
        postedToFolio,
        folioTxId,
        now
      )

    const row = this.db
      .prepare("SELECT * FROM hk_minibar_slips WHERE id = ?")
      .get(id) as any
    return this.mapMinibarSlip(row)
  }

  // ==========================================
  // 4. LOST & FOUND PROPERTY REGISTER
  // ==========================================

  listLostAndFound(): HkLostAndFoundItem[] {
    const rows = this.db
      .prepare("SELECT * FROM hk_lost_and_found ORDER BY created_at DESC")
      .all() as any[]
    return rows.map(this.mapLostAndFound)
  }

  createLostAndFound(input: CreateHkLostFoundInput): HkLostAndFoundItem {
    if (!input.description?.trim() || !input.location_found?.trim()) {
      throw new Error("Location found and item description are required.")
    }
    const id = crypto.randomUUID()
    const now = new Date().toISOString()
    const countRow = this.db.prepare("SELECT COUNT(*) as count FROM hk_lost_and_found").get() as any
    const seq = Number(countRow?.count || 0) + 1
    const serialNumber = `L&F-${now.slice(0, 4)}-${String(seq).padStart(3, "0")}-${id.slice(0, 2).toUpperCase()}`

    this.db
      .prepare(
        `INSERT INTO hk_lost_and_found (
          id, serial_number, date_found, time_found, location_found, found_by_staff,
          storage_locker, last_occupant_name, last_occupant_contact, category, description,
          status, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'UNCLAIMED', ?, ?)`
      )
      .run(
        id,
        serialNumber,
        input.date_found || now.slice(0, 10),
        input.time_found || now.slice(11, 16),
        input.location_found.trim(),
        input.found_by_staff || "Housekeeping Staff",
        input.storage_locker || "Locker A-01",
        input.last_occupant_name || null,
        input.last_occupant_contact || null,
        input.category || "OTHER",
        input.description.trim(),
        now,
        now
      )

    const row = this.db
      .prepare("SELECT * FROM hk_lost_and_found WHERE id = ?")
      .get(id) as any
    return this.mapLostAndFound(row)
  }

  claimLostAndFound(
    id: string,
    payload: { claimed_by_name: string; claimed_by_cnic: string; supervisor_sign?: string }
  ): HkLostAndFoundItem {
    const existing = this.db
      .prepare("SELECT * FROM hk_lost_and_found WHERE id = ?")
      .get(id) as any
    if (!existing) {
      throw new Error(`Lost & Found record '${id}' not found.`)
    }
    if (!payload.claimed_by_name?.trim() || !payload.claimed_by_cnic?.trim()) {
      throw new Error("Claimant name and CNIC/Passport ID verification are required.")
    }

    const now = new Date().toISOString()
    this.db
      .prepare(
        `UPDATE hk_lost_and_found
         SET status = 'CLAIMED', claimed_by_name = ?, claimed_by_cnic = ?,
             released_at = ?, supervisor_sign = ?, updated_at = ?
         WHERE id = ?`
      )
      .run(
        payload.claimed_by_name.trim(),
        payload.claimed_by_cnic.trim(),
        now,
        payload.supervisor_sign || "HK Supervisor",
        now,
        id
      )

    const row = this.db
      .prepare("SELECT * FROM hk_lost_and_found WHERE id = ?")
      .get(id) as any
    return this.mapLostAndFound(row)
  }

  disposeLostAndFound(id: string, supervisorSign?: string): HkLostAndFoundItem {
    const existing = this.db
      .prepare("SELECT * FROM hk_lost_and_found WHERE id = ?")
      .get(id) as any
    if (!existing) {
      throw new Error(`Lost & Found record '${id}' not found.`)
    }

    const now = new Date().toISOString()
    this.db
      .prepare(
        `UPDATE hk_lost_and_found
         SET status = 'DISPOSED', released_at = ?, supervisor_sign = ?, updated_at = ?
         WHERE id = ?`
      )
      .run(now, supervisorSign || "HK Supervisor", now, id)

    const row = this.db
      .prepare("SELECT * FROM hk_lost_and_found WHERE id = ?")
      .get(id) as any
    return this.mapLostAndFound(row)
  }

  // ==========================================
  // 5. LINEN ROOM & UNIFORM CONTROL
  // ==========================================

  listLinenExchanges(): HkLinenExchange[] {
    const rows = this.db
      .prepare("SELECT * FROM hk_linen_exchanges ORDER BY created_at DESC")
      .all() as any[]
    return rows.map(this.mapLinenExchange)
  }

  createLinenExchange(input: CreateHkLinenExchangeInput): HkLinenExchange {
    const items = (input.items || []).filter(
      (i) => Number(i.soiled_in) > 0 || Number(i.fresh_out) > 0 || Number(i.stain_damage) > 0
    )
    if (items.length === 0) {
      throw new Error("Enter quantities for at least one linen article.")
    }

    const normalized = items.map((i) => ({
      article: i.article,
      floor_par: Number(i.floor_par) || 0,
      soiled_in: Number(i.soiled_in) || 0,
      fresh_out: Number(i.fresh_out) || 0,
      short_owed: (Number(i.soiled_in) || 0) - (Number(i.fresh_out) || 0),
      stain_damage: Number(i.stain_damage) || 0,
    }))
    const totalExchanged = normalized.reduce((s, i) => s + i.fresh_out, 0)
    const id = crypto.randomUUID()
    const voucherNumber = `EXCH-${Date.now().toString().slice(-4)}-${id.slice(0, 2).toUpperCase()}`
    const now = new Date().toISOString()

    this.db
      .prepare(
        `INSERT INTO hk_linen_exchanges (
          id, voucher_number, exchange_date, floor_wing, shift, department_section,
          items_json, total_exchanged, handed_over_by, issued_by, verified_by, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        id,
        voucherNumber,
        input.exchange_date || now.slice(0, 10),
        input.floor_wing || "Guest Room Floors",
        input.shift || "MORNING",
        input.department_section || "Guest Room Floors",
        JSON.stringify(normalized),
        totalExchanged,
        input.handed_over_by || "Room Attendant",
        input.issued_by || "Linen Keeper",
        input.verified_by || null,
        now
      )

    const row = this.db
      .prepare("SELECT * FROM hk_linen_exchanges WHERE id = ?")
      .get(id) as any
    return this.mapLinenExchange(row)
  }

  listLaundryDispatches(): HkLaundryDispatch[] {
    const rows = this.db
      .prepare("SELECT * FROM hk_laundry_dispatches ORDER BY created_at DESC")
      .all() as any[]
    return rows.map(this.mapLaundryDispatch)
  }

  createLaundryDispatch(input: CreateHkLaundryDispatchInput): HkLaundryDispatch {
    const normalized: HkLaundryDispatchLine[] = (input.items || [])
      .filter((i) => Number(i.soiled_sent) > 0)
      .map((i) => ({
        article: i.article,
        soiled_sent: Number(i.soiled_sent) || 0,
        clean_received: 0,
        rewash: 0,
        pending_balance: Number(i.soiled_sent) || 0,
        wash_cost_pkr: Number(i.wash_cost_pkr) || 0,
      }))

    if (normalized.length === 0) {
      throw new Error("Add at least one linen/uniform batch quantity to dispatch.")
    }

    const totalSent = normalized.reduce((s, i) => s + i.soiled_sent, 0)
    const totalWashCost = normalized.reduce((s, i) => s + i.wash_cost_pkr, 0)
    const id = crypto.randomUUID()
    const challanNumber = `CHN-${Date.now().toString().slice(-4)}-${id.slice(0, 2).toUpperCase()}`
    const now = new Date().toISOString()

    this.db
      .prepare(
        `INSERT INTO hk_laundry_dispatches (
          id, challan_number, dispatch_date, receiving_date, vendor_type, vendor_name,
          items_json, total_sent, total_received, total_wash_cost, status,
          dispatched_by, collected_by, checked_by, created_at, updated_at
        ) VALUES (?, ?, ?, NULL, ?, ?, ?, ?, 0, ?, 'DISPATCHED', ?, ?, NULL, ?, ?)`
      )
      .run(
        id,
        challanNumber,
        input.dispatch_date || now,
        input.vendor_type || "IN_HOUSE",
        input.vendor_name || "On-Premise Central Laundry",
        JSON.stringify(normalized),
        totalSent,
        totalWashCost,
        input.dispatched_by || "Linen Keeper",
        input.collected_by || "Laundry Van",
        now,
        now
      )

    const row = this.db
      .prepare("SELECT * FROM hk_laundry_dispatches WHERE id = ?")
      .get(id) as any
    return this.mapLaundryDispatch(row)
  }

  receiveLaundryDispatch(
    id: string,
    payload: { items?: HkLaundryDispatchLine[]; checked_by?: string }
  ): HkLaundryDispatch {
    const existing = this.db
      .prepare("SELECT * FROM hk_laundry_dispatches WHERE id = ?")
      .get(id) as any
    if (!existing) {
      throw new Error(`Laundry dispatch challan '${id}' not found.`)
    }

    const currentItems: HkLaundryDispatchLine[] = JSON.parse(existing.items_json || "[]")
    const updatedItems = (payload.items || currentItems).map((item) => {
      const sent = Number(item.soiled_sent) || 0
      const clean =
        payload.items !== undefined ? Number(item.clean_received) || 0 : sent
      const rewash = Number(item.rewash) || 0
      const pending = Math.max(0, sent - clean)
      return {
        ...item,
        soiled_sent: sent,
        clean_received: clean,
        rewash,
        pending_balance: pending,
      }
    })

    const totalSent = updatedItems.reduce((s, i) => s + i.soiled_sent, 0)
    const totalReceived = updatedItems.reduce((s, i) => s + i.clean_received, 0)
    const status = totalReceived >= totalSent ? "RECEIVED" : "PARTIAL"
    const now = new Date().toISOString()

    this.db
      .prepare(
        `UPDATE hk_laundry_dispatches
         SET items_json = ?, total_received = ?, status = ?, receiving_date = ?,
             checked_by = ?, updated_at = ?
         WHERE id = ?`
      )
      .run(
        JSON.stringify(updatedItems),
        totalReceived,
        status,
        now,
        payload.checked_by || "Linen Room Supervisor",
        now,
        id
      )

    const row = this.db
      .prepare("SELECT * FROM hk_laundry_dispatches WHERE id = ?")
      .get(id) as any
    return this.mapLaundryDispatch(row)
  }

  listMasterLinenInventory(): HkMasterLinenItem[] {
    const rows = this.db
      .prepare("SELECT * FROM hk_master_linen_inventory ORDER BY article_name ASC")
      .all() as any[]
    return rows.map(this.mapMasterLinen)
  }

  updateMasterLinenItem(
    id: string,
    input: Partial<
      Pick<
        HkMasterLinenItem,
        "par_multiplier" | "required_par" | "in_rooms" | "in_linen_room" | "in_laundry" | "new_requisition"
      >
    >
  ): HkMasterLinenItem {
    const existing = this.db
      .prepare("SELECT * FROM hk_master_linen_inventory WHERE id = ?")
      .get(id) as any
    if (!existing) {
      throw new Error(`Linen inventory item '${id}' not found.`)
    }

    const parMultiplier = input.par_multiplier ?? existing.par_multiplier
    const requiredPar =
      input.required_par !== undefined ? Number(input.required_par) : Number(existing.required_par)
    const inRooms =
      input.in_rooms !== undefined ? Number(input.in_rooms) : Number(existing.in_rooms)
    const inLinenRoom =
      input.in_linen_room !== undefined
        ? Number(input.in_linen_room)
        : Number(existing.in_linen_room)
    const inLaundry =
      input.in_laundry !== undefined ? Number(input.in_laundry) : Number(existing.in_laundry)
    const totalActual = inRooms + inLinenRoom + inLaundry
    const variance = totalActual - requiredPar
    const newReq =
      input.new_requisition !== undefined
        ? Number(input.new_requisition)
        : Math.max(0, -variance)
    const now = new Date().toISOString()

    this.db
      .prepare(
        `UPDATE hk_master_linen_inventory
         SET par_multiplier = ?, required_par = ?, in_rooms = ?, in_linen_room = ?,
             in_laundry = ?, total_actual = ?, variance = ?, new_requisition = ?,
             updated_at = ?
         WHERE id = ?`
      )
      .run(
        parMultiplier,
        requiredPar,
        inRooms,
        inLinenRoom,
        inLaundry,
        totalActual,
        variance,
        newReq,
        now,
        id
      )

    const row = this.db
      .prepare("SELECT * FROM hk_master_linen_inventory WHERE id = ?")
      .get(id) as any
    return this.mapMasterLinen(row)
  }

  listCondemnations(): HkLinenCondemnation[] {
    const rows = this.db
      .prepare("SELECT * FROM hk_linen_condemnations ORDER BY created_at DESC")
      .all() as any[]
    return rows.map(this.mapCondemnation)
  }

  createCondemnation(input: CreateHkCondemnationInput): HkLinenCondemnation {
    if (!input.article_description?.trim() || Number(input.quantity) <= 0) {
      throw new Error("Article description and quantity > 0 are required.")
    }

    const id = crypto.randomUUID()
    const refNumber = `CND-${Date.now().toString().slice(-4)}-${id.slice(0, 2).toUpperCase()}`
    const now = new Date().toISOString()

    this.db
      .prepare(
        `INSERT INTO hk_linen_condemnations (
          id, ref_number, inspection_date, department_section, article_description,
          quantity, damage_cause, disposal_action, charge_or_writeoff, inspected_by,
          approved_by, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        id,
        refNumber,
        input.inspection_date || now.slice(0, 10),
        input.department_section || "Housekeeping",
        input.article_description.trim(),
        Number(input.quantity),
        input.damage_cause || "WORN_OUT",
        input.disposal_action || "CLEANING_DUSTERS",
        input.charge_or_writeoff || "Write-Off",
        input.inspected_by || "Linen Keeper",
        input.approved_by || null,
        now
      )

    const row = this.db
      .prepare("SELECT * FROM hk_linen_condemnations WHERE id = ?")
      .get(id) as any
    return this.mapCondemnation(row)
  }

  listStaffUniforms(): HkStaffUniformLog[] {
    const rows = this.db
      .prepare("SELECT * FROM hk_staff_uniforms ORDER BY created_at DESC")
      .all() as any[]
    return rows.map(this.mapUniform)
  }

  createStaffUniform(input: CreateHkUniformInput): HkStaffUniformLog {
    if (!input.employee_name?.trim() || !input.garment_type?.trim()) {
      throw new Error("Employee name and garment type are required.")
    }
    const id = crypto.randomUUID()
    const now = new Date().toISOString()

    this.db
      .prepare(
        `INSERT INTO hk_staff_uniforms (
          id, employee_name, service_id, designation, department, garment_type,
          size, quantity, issue_date, return_date, status, issued_by, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, 'ISSUED', ?, ?)`
      )
      .run(
        id,
        input.employee_name.trim(),
        input.service_id || "STAFF-01",
        input.designation || "Staff Member",
        input.department || "HK",
        input.garment_type.trim(),
        input.size || "L",
        Math.max(1, Number(input.quantity) || 1),
        input.issue_date || now.slice(0, 10),
        input.issued_by || "Uniform Room Attendant",
        now
      )

    const row = this.db
      .prepare("SELECT * FROM hk_staff_uniforms WHERE id = ?")
      .get(id) as any
    return this.mapUniform(row)
  }

  returnStaffUniform(id: string): HkStaffUniformLog {
    const existing = this.db
      .prepare("SELECT * FROM hk_staff_uniforms WHERE id = ?")
      .get(id) as any
    if (!existing) {
      throw new Error(`Uniform record '${id}' not found.`)
    }
    const now = new Date().toISOString()
    this.db
      .prepare("UPDATE hk_staff_uniforms SET status = 'RETURNED', return_date = ? WHERE id = ?")
      .run(now.slice(0, 10), id)

    const row = this.db
      .prepare("SELECT * FROM hk_staff_uniforms WHERE id = ?")
      .get(id) as any
    return this.mapUniform(row)
  }

  // ==========================================
  // MAPPERS
  // ==========================================

  private mapAssignment(row: any): HkRoomAssignment {
    return {
      id: row.id,
      assignment_date: row.assignment_date,
      shift: row.shift,
      floor_section: row.floor_section,
      attendant_name: row.attendant_name,
      master_key_card: row.master_key_card || undefined,
      room_id: row.room_id,
      room_number: row.room_number,
      room_type: row.room_type,
      fo_status: row.fo_status,
      hk_status: row.hk_status,
      time_in: row.time_in || null,
      time_out: row.time_out || null,
      linen_changed: row.linen_changed,
      defects_remarks: row.defects_remarks || undefined,
      assignment_status: row.assignment_status,
      supervisor_signoff: row.supervisor_signoff || undefined,
      created_at: row.created_at,
      updated_at: row.updated_at,
    }
  }

  private mapInspection(row: any): HkRoomInspection {
    return {
      id: row.id,
      room_id: row.room_id,
      room_number: row.room_number,
      room_category: row.room_category,
      attendant_name: row.attendant_name,
      inspection_date: row.inspection_date,
      purpose: row.purpose,
      checklist: JSON.parse(row.checklist_json || "[]"),
      passed_count: Number(row.passed_count),
      total_count: Number(row.total_count),
      release_status: row.release_status,
      supervisor_name: row.supervisor_name,
      oic_signoff: row.oic_signoff || undefined,
      maintenance_work_order_id: row.maintenance_work_order_id || null,
      created_at: row.created_at,
    }
  }

  private mapLaundryOrder(row: any): HkLaundryOrder {
    return {
      id: row.id,
      slip_number: row.slip_number,
      room_id: row.room_id,
      room_number: row.room_number,
      guest_name: row.guest_name,
      collected_at: row.collected_at,
      service_speed: row.service_speed,
      items: JSON.parse(row.items_json || "[]"),
      care_instructions: JSON.parse(row.care_instructions_json || "[]"),
      subtotal: Number(row.subtotal),
      surcharge: Number(row.surcharge),
      total_amount: Number(row.total_amount),
      status: row.status,
      posted_to_folio: Boolean(row.posted_to_folio),
      folio_transaction_id: row.folio_transaction_id || null,
      valet_name: row.valet_name,
      created_at: row.created_at,
      updated_at: row.updated_at,
    }
  }

  private mapMinibarSlip(row: any): HkMinibarSlip {
    return {
      id: row.id,
      slip_number: row.slip_number,
      room_id: row.room_id,
      room_number: row.room_number,
      guest_name: row.guest_name,
      checked_by: row.checked_by,
      service_date: row.service_date,
      items: JSON.parse(row.items_json || "[]"),
      total_charge: Number(row.total_charge),
      posted_to_folio: Boolean(row.posted_to_folio),
      folio_transaction_id: row.folio_transaction_id || null,
      created_at: row.created_at,
    }
  }

  private mapLostAndFound(row: any): HkLostAndFoundItem {
    return {
      id: row.id,
      serial_number: row.serial_number,
      date_found: row.date_found,
      time_found: row.time_found,
      location_found: row.location_found,
      found_by_staff: row.found_by_staff,
      storage_locker: row.storage_locker,
      last_occupant_name: row.last_occupant_name || undefined,
      last_occupant_contact: row.last_occupant_contact || undefined,
      category: row.category,
      description: row.description,
      status: row.status,
      claimed_by_name: row.claimed_by_name || null,
      claimed_by_cnic: row.claimed_by_cnic || null,
      released_at: row.released_at || null,
      supervisor_sign: row.supervisor_sign || null,
      created_at: row.created_at,
      updated_at: row.updated_at,
    }
  }

  private mapLinenExchange(row: any): HkLinenExchange {
    return {
      id: row.id,
      voucher_number: row.voucher_number,
      exchange_date: row.exchange_date,
      floor_wing: row.floor_wing,
      shift: row.shift,
      department_section: row.department_section,
      items: JSON.parse(row.items_json || "[]"),
      total_exchanged: Number(row.total_exchanged),
      handed_over_by: row.handed_over_by,
      issued_by: row.issued_by,
      verified_by: row.verified_by || undefined,
      created_at: row.created_at,
    }
  }

  private mapLaundryDispatch(row: any): HkLaundryDispatch {
    return {
      id: row.id,
      challan_number: row.challan_number,
      dispatch_date: row.dispatch_date,
      receiving_date: row.receiving_date || null,
      vendor_type: row.vendor_type,
      vendor_name: row.vendor_name || undefined,
      items: JSON.parse(row.items_json || "[]"),
      total_sent: Number(row.total_sent),
      total_received: Number(row.total_received),
      total_wash_cost: Number(row.total_wash_cost),
      status: row.status,
      dispatched_by: row.dispatched_by,
      collected_by: row.collected_by || undefined,
      checked_by: row.checked_by || null,
      created_at: row.created_at,
      updated_at: row.updated_at,
    }
  }

  private mapMasterLinen(row: any): HkMasterLinenItem {
    return {
      id: row.id,
      article_name: row.article_name,
      par_multiplier: Number(row.par_multiplier) as 3 | 4,
      required_par: Number(row.required_par),
      in_rooms: Number(row.in_rooms),
      in_linen_room: Number(row.in_linen_room),
      in_laundry: Number(row.in_laundry),
      total_actual: Number(row.total_actual),
      variance: Number(row.variance),
      new_requisition: Number(row.new_requisition),
      updated_at: row.updated_at,
    }
  }

  private mapCondemnation(row: any): HkLinenCondemnation {
    return {
      id: row.id,
      ref_number: row.ref_number,
      inspection_date: row.inspection_date,
      department_section: row.department_section,
      article_description: row.article_description,
      quantity: Number(row.quantity),
      damage_cause: row.damage_cause,
      disposal_action: row.disposal_action,
      charge_or_writeoff: row.charge_or_writeoff,
      inspected_by: row.inspected_by,
      approved_by: row.approved_by || undefined,
      created_at: row.created_at,
    }
  }

  private mapUniform(row: any): HkStaffUniformLog {
    return {
      id: row.id,
      employee_name: row.employee_name,
      service_id: row.service_id,
      designation: row.designation,
      department: row.department,
      garment_type: row.garment_type,
      size: row.size,
      quantity: Number(row.quantity),
      issue_date: row.issue_date,
      return_date: row.return_date || null,
      status: row.status,
      issued_by: row.issued_by,
      created_at: row.created_at,
    }
  }
}
