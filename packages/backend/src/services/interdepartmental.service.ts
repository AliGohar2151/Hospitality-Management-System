import { DatabaseSync } from "node:sqlite"
import crypto from "node:crypto"
import {
  FrontOfficeLogBookEntry,
  HousekeepingDiscrepancy,
  MaintenanceCategory,
  MaintenancePriority,
  MaintenanceWorkOrder,
  PmsStatus,
  ShiftType,
} from "@workspace/types"

export interface CreateDiscrepancyInput {
  report_date: string
  shift: "MORNING" | "EVENING"
  room_id: string
  front_office_pms_status: PmsStatus
  housekeeping_physical_status: PmsStatus
  prepared_by: string
  verified_by?: string
}

export interface ResolveDiscrepancyInput {
  id: string
  resolution_action_taken: string
  resolved_by: string
}

export interface CreateWorkOrderInput {
  requested_by_agent: string
  room_id?: string
  location: string
  priority_level: MaintenancePriority
  category: MaintenanceCategory
  issue_description: string
}

export interface UpdateWorkOrderInput {
  id: string
  assigned_technician?: string
  time_dispatched?: string
  time_completed?: string
  action_taken?: string
  technician_signature?: string
  front_desk_acceptance?: string
  status?: "OPEN" | "IN_PROGRESS" | "COMPLETED" | "CANCELLED"
}

export interface CreateLogBookInput {
  date: string
  outgoing_shift: ShiftType
  incoming_shift: ShiftType
  duty_manager_on_duty: string
  vip_arrivals_and_requests?: string
  pending_issues_and_adjustments?: string
  operational_and_security_incidents?: string
  handed_over_by: string
  handed_over_time: string
  taken_over_by: string
  taken_over_time: string
}

export class InterdepartmentalService {
  constructor(private db: DatabaseSync) {}

  // 1. Housekeeping vs Front Office Discrepancy (Form 1)
  createDiscrepancy(input: CreateDiscrepancyInput): HousekeepingDiscrepancy {
    const id = crypto.randomUUID()
    const now = new Date().toISOString()
    const roomRow = this.db.prepare("SELECT room_number FROM rooms WHERE id = ?").get(input.room_id) as any
    const roomNumber = roomRow ? roomRow.room_number : "Unknown"

    this.db
      .prepare(
        `INSERT INTO housekeeping_discrepancies (
          id, report_date, shift, room_id, room_number,
          front_office_pms_status, housekeeping_physical_status,
          discrepancy_found, prepared_by, verified_by, status, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?, ?, 'OPEN', ?)`
      )
      .run(
        id,
        input.report_date,
        input.shift,
        input.room_id,
        roomNumber,
        input.front_office_pms_status,
        input.housekeeping_physical_status,
        input.prepared_by,
        input.verified_by || null,
        now
      )

    return this.getDiscrepancyById(id)!
  }

  resolveDiscrepancy(input: ResolveDiscrepancyInput): HousekeepingDiscrepancy {
    const now = new Date().toISOString()
    const result = this.db
      .prepare(
        `UPDATE housekeeping_discrepancies SET 
          status = 'RESOLVED',
          resolution_action_taken = ?,
          resolved_by = ?,
          resolved_at = ?
        WHERE id = ?`
      )
      .run(input.resolution_action_taken, input.resolved_by, now, input.id)

    if (result.changes === 0) {
      throw new Error(`Discrepancy '${input.id}' not found.`)
    }

    return this.getDiscrepancyById(input.id)!
  }

  listDiscrepancies(status?: "OPEN" | "RESOLVED"): HousekeepingDiscrepancy[] {
    let sql = "SELECT * FROM housekeeping_discrepancies"
    const params: string[] = []
    if (status) {
      sql += " WHERE status = ?"
      params.push(status)
    }
    sql += " ORDER BY report_date DESC, created_at DESC"
    const rows = this.db.prepare(sql).all(...params) as any[]
    return rows.map(this.mapDiscrepancy)
  }

  getDiscrepancyById(id: string): HousekeepingDiscrepancy | null {
    const row = this.db.prepare("SELECT * FROM housekeeping_discrepancies WHERE id = ?").get(id) as any
    return row ? this.mapDiscrepancy(row) : null
  }

  // 2. Maintenance Work Order (Form 2)
  createWorkOrder(input: CreateWorkOrderInput): MaintenanceWorkOrder {
    const id = crypto.randomUUID()
    const now = new Date().toISOString()
    const workOrderNumber = `MWO-${now.slice(0, 10).replace(/-/g, "")}-${crypto.randomBytes(2).toString("hex").toUpperCase()}`

    this.db
      .prepare(
        `INSERT INTO maintenance_work_orders (
          id, work_order_number, date_time, requested_by_agent,
          room_id, location, priority_level, category,
          issue_description, status, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'OPEN', ?, ?)`
      )
      .run(
        id,
        workOrderNumber,
        now,
        input.requested_by_agent,
        input.room_id || null,
        input.location,
        input.priority_level,
        input.category,
        input.issue_description,
        now,
        now
      )

    return this.getWorkOrderById(id)!
  }

  updateWorkOrder(input: UpdateWorkOrderInput): MaintenanceWorkOrder {
    const now = new Date().toISOString()
    const current = this.getWorkOrderById(input.id)
    if (!current) {
      throw new Error(`Work order '${input.id}' not found.`)
    }

    this.db
      .prepare(
        `UPDATE maintenance_work_orders SET
          assigned_technician = COALESCE(?, assigned_technician),
          time_dispatched = COALESCE(?, time_dispatched),
          time_completed = COALESCE(?, time_completed),
          action_taken = COALESCE(?, action_taken),
          technician_signature = COALESCE(?, technician_signature),
          front_desk_acceptance = COALESCE(?, front_desk_acceptance),
          status = COALESCE(?, status),
          updated_at = ?
        WHERE id = ?`
      )
      .run(
        input.assigned_technician || null,
        input.time_dispatched || null,
        input.time_completed || null,
        input.action_taken || null,
        input.technician_signature || null,
        input.front_desk_acceptance || null,
        input.status || null,
        now,
        input.id
      )

    return this.getWorkOrderById(input.id)!
  }

  listWorkOrders(status?: "OPEN" | "IN_PROGRESS" | "COMPLETED" | "CANCELLED"): MaintenanceWorkOrder[] {
    let sql = "SELECT * FROM maintenance_work_orders"
    const params: string[] = []
    if (status) {
      sql += " WHERE status = ?"
      params.push(status)
    }
    sql += " ORDER BY date_time DESC"
    const rows = this.db.prepare(sql).all(...params) as any[]
    return rows.map(this.mapWorkOrder)
  }

  getWorkOrderById(id: string): MaintenanceWorkOrder | null {
    const row = this.db.prepare("SELECT * FROM maintenance_work_orders WHERE id = ?").get(id) as any
    return row ? this.mapWorkOrder(row) : null
  }

  // 3. Front Office Shift Handover Log Book (Form 3)
  createLogBookEntry(input: CreateLogBookInput): FrontOfficeLogBookEntry {
    const id = crypto.randomUUID()
    const now = new Date().toISOString()

    this.db
      .prepare(
        `INSERT INTO front_office_log_book (
          id, date, outgoing_shift, incoming_shift, duty_manager_on_duty,
          vip_arrivals_and_requests, pending_issues_and_adjustments,
          operational_and_security_incidents, handed_over_by,
          handed_over_time, taken_over_by, taken_over_time, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        id,
        input.date,
        input.outgoing_shift,
        input.incoming_shift,
        input.duty_manager_on_duty,
        input.vip_arrivals_and_requests || null,
        input.pending_issues_and_adjustments || null,
        input.operational_and_security_incidents || null,
        input.handed_over_by,
        input.handed_over_time,
        input.taken_over_by,
        input.taken_over_time,
        now
      )

    const row = this.db.prepare("SELECT * FROM front_office_log_book WHERE id = ?").get(id) as any
    return this.mapLogBookEntry(row)
  }

  listLogBookEntries(date?: string): FrontOfficeLogBookEntry[] {
    let sql = "SELECT * FROM front_office_log_book"
    const params: string[] = []
    if (date) {
      sql += " WHERE date = ?"
      params.push(date)
    }
    sql += " ORDER BY date DESC, created_at DESC"
    const rows = this.db.prepare(sql).all(...params) as any[]
    return rows.map(this.mapLogBookEntry)
  }

  private mapDiscrepancy(row: any): HousekeepingDiscrepancy {
    return {
      id: row.id,
      report_date: row.report_date,
      shift: row.shift,
      room_id: row.room_id,
      room_number: row.room_number,
      front_office_pms_status: row.front_office_pms_status,
      housekeeping_physical_status: row.housekeeping_physical_status,
      discrepancy_found: Boolean(row.discrepancy_found),
      resolution_action_taken: row.resolution_action_taken || undefined,
      prepared_by: row.prepared_by,
      verified_by: row.verified_by || undefined,
      resolved_by: row.resolved_by || undefined,
      resolved_at: row.resolved_at || undefined,
      status: row.status,
      created_at: row.created_at,
    }
  }

  private mapWorkOrder(row: any): MaintenanceWorkOrder {
    return {
      id: row.id,
      work_order_number: row.work_order_number,
      date_time: row.date_time,
      requested_by_agent: row.requested_by_agent,
      room_id: row.room_id || undefined,
      location: row.location,
      priority_level: row.priority_level,
      category: row.category,
      issue_description: row.issue_description,
      assigned_technician: row.assigned_technician || undefined,
      time_dispatched: row.time_dispatched || undefined,
      time_completed: row.time_completed || undefined,
      action_taken: row.action_taken || undefined,
      technician_signature: row.technician_signature || undefined,
      front_desk_acceptance: row.front_desk_acceptance || undefined,
      status: row.status,
      created_at: row.created_at,
      updated_at: row.updated_at,
    }
  }

  private mapLogBookEntry(row: any): FrontOfficeLogBookEntry {
    return {
      id: row.id,
      date: row.date,
      outgoing_shift: row.outgoing_shift,
      incoming_shift: row.incoming_shift,
      duty_manager_on_duty: row.duty_manager_on_duty,
      vip_arrivals_and_requests: row.vip_arrivals_and_requests || undefined,
      pending_issues_and_adjustments: row.pending_issues_and_adjustments || undefined,
      operational_and_security_incidents: row.operational_and_security_incidents || undefined,
      handed_over_by: row.handed_over_by,
      handed_over_time: row.handed_over_time,
      taken_over_by: row.taken_over_by,
      taken_over_time: row.taken_over_time,
      created_at: row.created_at,
    }
  }
}
