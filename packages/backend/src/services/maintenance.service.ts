import { DatabaseSync } from "node:sqlite"
import crypto from "node:crypto"
import { ensureMaintenanceSeeded } from "@workspace/database"
import type {
  MaintenanceWorkOrder,
  MaintenancePriority,
  MaintenanceCategory,
  MaintAsset,
  MaintAssetCategory,
  MaintAssetCondition,
  MaintPmSchedule,
  MaintPmFrequency,
  MaintPmStatus,
  MaintUtilityLog,
  MaintSparePart,
  MaintDashboardSummary,
} from "@workspace/types"

export interface CreateMaintWorkOrderInput {
  requested_by_agent: string
  room_id?: string
  asset_id?: string
  location: string
  priority_level: MaintenancePriority
  category: MaintenanceCategory
  issue_description: string
  assigned_technician?: string
  mark_room_ooo?: boolean
}

export interface CompleteMaintWorkOrderInput {
  action_taken: string
  technician_signature?: string
  front_desk_acceptance?: string
  parts_used?: string
  cost_pkr?: number
  release_room_to_vd?: boolean
}

export interface CreateMaintAssetInput {
  asset_code?: string
  name: string
  category: MaintAssetCategory
  location: string
  manufacturer_model?: string
  serial_number?: string
  install_date?: string
  warranty_expiry?: string
  condition?: MaintAssetCondition
  last_service_date?: string
  notes?: string
}

export interface CreateMaintPmScheduleInput {
  schedule_code?: string
  asset_id?: string
  asset_name: string
  task_title: string
  category: MaintAssetCategory
  frequency: MaintPmFrequency
  assigned_technician: string
  next_due_date: string
  checklist_notes?: string
}

export interface CreateMaintUtilityLogInput {
  log_date?: string
  shift: "MORNING" | "EVENING" | "NIGHT"
  recorded_by: string
  grid_electricity_kwh: number
  solar_generation_kwh: number
  generator_runtime_hrs: number
  generator_fuel_liters: number
  water_tank_level_pct: number
  water_pump_pressure_psi: number
  chiller_supply_temp_c: number
  chiller_return_temp_c: number
  gas_units_consumed: number
  estimated_cost_pkr?: number
  remarks?: string
}

export interface CreateMaintSparePartInput {
  sku?: string
  item_name: string
  category: MaintAssetCategory
  unit: string
  current_stock: number
  min_par_level: number
  unit_cost_pkr: number
  storage_location: string
}

function computePmStatus(nextDueDate: string): MaintPmStatus {
  const todayStr = new Date().toISOString().slice(0, 10)
  const soonDate = new Date()
  soonDate.setDate(soonDate.getDate() + 3)
  const soonStr = soonDate.toISOString().slice(0, 10)
  if (nextDueDate < todayStr) return "OVERDUE"
  if (nextDueDate <= soonStr) return "DUE_SOON"
  return "SCHEDULED"
}

function advanceDueDate(fromDateStr: string, frequency: MaintPmFrequency): string {
  const d = new Date(`${fromDateStr}T00:00:00.000Z`)
  if (Number.isNaN(d.getTime())) {
    const fallback = new Date()
    fallback.setDate(fallback.getDate() + 30)
    return fallback.toISOString().slice(0, 10)
  }
  switch (frequency) {
    case "DAILY":
      d.setUTCDate(d.getUTCDate() + 1)
      break
    case "WEEKLY":
      d.setUTCDate(d.getUTCDate() + 7)
      break
    case "MONTHLY":
      d.setUTCMonth(d.getUTCMonth() + 1)
      break
    case "QUARTERLY":
      d.setUTCMonth(d.getUTCMonth() + 3)
      break
    case "ANNUAL":
      d.setUTCFullYear(d.getUTCFullYear() + 1)
      break
  }
  return d.toISOString().slice(0, 10)
}

export class MaintenanceService {
  constructor(private db: DatabaseSync) {
    ensureMaintenanceSeeded(this.db)
  }

  getSummary(): MaintDashboardSummary {
    const mwoRow = this.db
      .prepare(
        `SELECT
          SUM(CASE WHEN status = 'OPEN' THEN 1 ELSE 0 END) as open_count,
          SUM(CASE WHEN status = 'IN_PROGRESS' THEN 1 ELSE 0 END) as progress_count,
          SUM(CASE WHEN priority_level = 'EMERGENCY' AND status IN ('OPEN', 'IN_PROGRESS') THEN 1 ELSE 0 END) as emergency_count,
          SUM(CASE WHEN status = 'COMPLETED' THEN 1 ELSE 0 END) as completed_count
         FROM maintenance_work_orders`
      )
      .get() as any

    const oooRow = this.db
      .prepare("SELECT COUNT(*) as c FROM rooms WHERE pms_status = 'OOO'")
      .get() as any

    const pmRows = this.db
      .prepare("SELECT next_due_date FROM maint_pm_schedules")
      .all() as Array<{ next_due_date: string }>
    let overduePm = 0
    let dueSoonPm = 0
    for (const r of pmRows) {
      const st = computePmStatus(r.next_due_date)
      if (st === "OVERDUE") overduePm += 1
      else if (st === "DUE_SOON") dueSoonPm += 1
    }

    const assetRow = this.db
      .prepare(
        `SELECT
          COUNT(*) as total,
          SUM(CASE WHEN condition = 'OPERATIONAL' THEN 1 ELSE 0 END) as operational
         FROM maint_assets`
      )
      .get() as any

    const lowPartsRow = this.db
      .prepare(
        "SELECT COUNT(*) as c FROM maint_spare_parts WHERE current_stock <= min_par_level"
      )
      .get() as any

    const latestUtil = this.db
      .prepare(
        `SELECT grid_electricity_kwh, generator_fuel_liters, chiller_supply_temp_c
         FROM maint_utility_logs
         ORDER BY log_date DESC, created_at DESC LIMIT 1`
      )
      .get() as any

    const totalUtilCostRow = this.db
      .prepare("SELECT COALESCE(SUM(estimated_cost_pkr), 0) as total_cost FROM maint_utility_logs")
      .get() as any

    return {
      open_work_orders: Number(mwoRow?.open_count || 0),
      in_progress_work_orders: Number(mwoRow?.progress_count || 0),
      emergency_work_orders: Number(mwoRow?.emergency_count || 0),
      completed_work_orders: Number(mwoRow?.completed_count || 0),
      ooo_rooms_count: Number(oooRow?.c || 0),
      overdue_pm_count: overduePm,
      due_soon_pm_count: dueSoonPm,
      operational_assets_count: Number(assetRow?.operational || 0),
      total_assets_count: Number(assetRow?.total || 0),
      low_stock_parts_count: Number(lowPartsRow?.c || 0),
      latest_grid_kwh: Number(latestUtil?.grid_electricity_kwh || 0),
      latest_generator_fuel_liters: Number(latestUtil?.generator_fuel_liters || 0),
      latest_chiller_supply_temp_c: Number(latestUtil?.chiller_supply_temp_c || 0),
      total_utility_cost_pkr: Number(totalUtilCostRow?.total_cost || 0),
    }
  }

  // ============================================================
  // WORK ORDERS & ROOM OOO WORKFLOW
  // ============================================================

  listWorkOrders(status?: string): MaintenanceWorkOrder[] {
    let sql = `
      SELECT m.*, r.room_number
      FROM maintenance_work_orders m
      LEFT JOIN rooms r ON m.room_id = r.id
    `
    const params: string[] = []
    if (status) {
      sql += " WHERE m.status = ?"
      params.push(status)
    }
    sql += " ORDER BY m.date_time DESC, m.created_at DESC"
    const rows = this.db.prepare(sql).all(...params) as any[]
    return rows.map(this.mapWorkOrder)
  }

  getWorkOrderById(id: string): MaintenanceWorkOrder | null {
    const row = this.db
      .prepare(
        `SELECT m.*, r.room_number
         FROM maintenance_work_orders m
         LEFT JOIN rooms r ON m.room_id = r.id
         WHERE m.id = ?`
      )
      .get(id) as any
    return row ? this.mapWorkOrder(row) : null
  }

  createWorkOrder(input: CreateMaintWorkOrderInput): MaintenanceWorkOrder {
    const id = crypto.randomUUID()
    const now = new Date().toISOString()
    const workOrderNumber = `MWO-${now.slice(0, 10).replace(/-/g, "")}-${crypto.randomBytes(2).toString("hex").toUpperCase()}`
    const initialStatus = input.assigned_technician?.trim() ? "IN_PROGRESS" : "OPEN"
    const dispatchedAt = input.assigned_technician?.trim() ? now : null

    this.db
      .prepare(
        `INSERT INTO maintenance_work_orders (
          id, work_order_number, date_time, requested_by_agent,
          room_id, asset_id, location, priority_level, category,
          issue_description, assigned_technician, time_dispatched,
          cost_pkr, status, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, ?)`
      )
      .run(
        id,
        workOrderNumber,
        now,
        input.requested_by_agent,
        input.room_id || null,
        input.asset_id || null,
        input.location,
        input.priority_level,
        input.category,
        input.issue_description,
        input.assigned_technician?.trim() || null,
        dispatchedAt,
        initialStatus,
        now,
        now
      )

    if (input.mark_room_ooo && input.room_id) {
      this.db
        .prepare("UPDATE rooms SET pms_status = 'OOO', updated_at = ? WHERE id = ?")
        .run(now, input.room_id)
    }

    return this.getWorkOrderById(id)!
  }

  dispatchWorkOrder(id: string, assignedTechnician: string): MaintenanceWorkOrder {
    const existing = this.getWorkOrderById(id)
    if (!existing) {
      throw new Error(`Work order '${id}' not found.`)
    }
    if (!assignedTechnician.trim()) {
      throw new Error("Assigned technician name is required.")
    }
    const now = new Date().toISOString()
    this.db
      .prepare(
        `UPDATE maintenance_work_orders SET
          assigned_technician = ?,
          time_dispatched = COALESCE(time_dispatched, ?),
          status = CASE WHEN status = 'OPEN' THEN 'IN_PROGRESS' ELSE status END,
          updated_at = ?
         WHERE id = ?`
      )
      .run(assignedTechnician.trim(), now, now, id)

    return this.getWorkOrderById(id)!
  }

  completeWorkOrder(id: string, input: CompleteMaintWorkOrderInput): MaintenanceWorkOrder {
    const existing = this.getWorkOrderById(id)
    if (!existing) {
      throw new Error(`Work order '${id}' not found.`)
    }
    if (!input.action_taken.trim()) {
      throw new Error("Action taken summary is required to complete a work order.")
    }
    const now = new Date().toISOString()
    const costPkr = Math.max(0, Number(input.cost_pkr ?? 0))

    this.db
      .prepare(
        `UPDATE maintenance_work_orders SET
          status = 'COMPLETED',
          time_completed = ?,
          action_taken = ?,
          parts_used = COALESCE(?, parts_used),
          cost_pkr = ?,
          technician_signature = COALESCE(?, technician_signature),
          front_desk_acceptance = COALESCE(?, front_desk_acceptance),
          updated_at = ?
         WHERE id = ?`
      )
      .run(
        now,
        input.action_taken.trim(),
        input.parts_used?.trim() || null,
        costPkr,
        input.technician_signature?.trim() || null,
        input.front_desk_acceptance?.trim() || null,
        now,
        id
      )

    if (input.release_room_to_vd && existing.room_id) {
      this.db
        .prepare("UPDATE rooms SET pms_status = 'VD', updated_at = ? WHERE id = ? AND pms_status = 'OOO'")
        .run(now, existing.room_id)
    }

    return this.getWorkOrderById(id)!
  }

  cancelWorkOrder(id: string, reason?: string): MaintenanceWorkOrder {
    const existing = this.getWorkOrderById(id)
    if (!existing) {
      throw new Error(`Work order '${id}' not found.`)
    }
    const now = new Date().toISOString()
    this.db
      .prepare(
        `UPDATE maintenance_work_orders SET
          status = 'CANCELLED',
          action_taken = COALESCE(?, action_taken),
          updated_at = ?
         WHERE id = ?`
      )
      .run(reason?.trim() || existing.action_taken || "Cancelled by engineering desk.", now, id)

    return this.getWorkOrderById(id)!
  }

  // ============================================================
  // EQUIPMENT & ASSET REGISTRY
  // ============================================================

  listAssets(): MaintAsset[] {
    const rows = this.db
      .prepare("SELECT * FROM maint_assets ORDER BY asset_code ASC")
      .all() as any[]
    return rows.map(this.mapAsset)
  }

  createAsset(input: CreateMaintAssetInput): MaintAsset {
    const id = crypto.randomUUID()
    const now = new Date().toISOString()
    const assetCode =
      input.asset_code?.trim() ||
      `AST-${input.category.slice(0, 3)}-${crypto.randomBytes(2).toString("hex").toUpperCase()}`

    this.db
      .prepare(
        `INSERT INTO maint_assets (
          id, asset_code, name, category, location, manufacturer_model,
          serial_number, install_date, warranty_expiry, condition,
          last_service_date, notes, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        id,
        assetCode,
        input.name.trim(),
        input.category,
        input.location.trim(),
        input.manufacturer_model?.trim() || null,
        input.serial_number?.trim() || null,
        input.install_date || null,
        input.warranty_expiry || null,
        input.condition || "OPERATIONAL",
        input.last_service_date || null,
        input.notes?.trim() || null,
        now,
        now
      )

    const row = this.db.prepare("SELECT * FROM maint_assets WHERE id = ?").get(id) as any
    return this.mapAsset(row)
  }

  updateAssetCondition(
    id: string,
    input: { condition: MaintAssetCondition; last_service_date?: string; notes?: string }
  ): MaintAsset {
    const existing = this.db.prepare("SELECT * FROM maint_assets WHERE id = ?").get(id) as any
    if (!existing) {
      throw new Error(`Asset '${id}' not found.`)
    }
    const now = new Date().toISOString()
    this.db
      .prepare(
        `UPDATE maint_assets SET
          condition = ?,
          last_service_date = COALESCE(?, last_service_date),
          notes = COALESCE(?, notes),
          updated_at = ?
         WHERE id = ?`
      )
      .run(
        input.condition,
        input.last_service_date || null,
        input.notes !== undefined ? input.notes : null,
        now,
        id
      )

    const updated = this.db.prepare("SELECT * FROM maint_assets WHERE id = ?").get(id) as any
    return this.mapAsset(updated)
  }

  // ============================================================
  // PREVENTIVE MAINTENANCE (PM) SCHEDULES
  // ============================================================

  listPmSchedules(): MaintPmSchedule[] {
    const rows = this.db
      .prepare("SELECT * FROM maint_pm_schedules ORDER BY next_due_date ASC")
      .all() as any[]
    return rows.map((row) => ({
      ...this.mapPmSchedule(row),
      status: computePmStatus(row.next_due_date),
    }))
  }

  createPmSchedule(input: CreateMaintPmScheduleInput): MaintPmSchedule {
    const id = crypto.randomUUID()
    const now = new Date().toISOString()
    const scheduleCode =
      input.schedule_code?.trim() ||
      `PM-${input.category.slice(0, 3)}-${crypto.randomBytes(2).toString("hex").toUpperCase()}`
    const status = computePmStatus(input.next_due_date)

    this.db
      .prepare(
        `INSERT INTO maint_pm_schedules (
          id, schedule_code, asset_id, asset_name, task_title, category,
          frequency, assigned_technician, next_due_date, checklist_notes,
          status, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        id,
        scheduleCode,
        input.asset_id || null,
        input.asset_name.trim(),
        input.task_title.trim(),
        input.category,
        input.frequency,
        input.assigned_technician.trim(),
        input.next_due_date,
        input.checklist_notes?.trim() || null,
        status,
        now,
        now
      )

    const row = this.db.prepare("SELECT * FROM maint_pm_schedules WHERE id = ?").get(id) as any
    return {
      ...this.mapPmSchedule(row),
      status: computePmStatus(row.next_due_date),
    }
  }

  completePmSchedule(
    id: string,
    input: { completed_by: string; remarks?: string }
  ): MaintPmSchedule {
    const existing = this.db
      .prepare("SELECT * FROM maint_pm_schedules WHERE id = ?")
      .get(id) as any
    if (!existing) {
      throw new Error(`PM schedule '${id}' not found.`)
    }
    const now = new Date().toISOString()
    const todayStr = now.slice(0, 10)
    const nextDue = advanceDueDate(todayStr, existing.frequency as MaintPmFrequency)
    const nextStatus = computePmStatus(nextDue)
    const remarks = input.remarks?.trim()
      ? `${input.remarks.trim()} (Completed by ${input.completed_by.trim()})`
      : `Completed by ${input.completed_by.trim()}`

    this.db
      .prepare(
        `UPDATE maint_pm_schedules SET
          last_completed_date = ?,
          next_due_date = ?,
          last_remarks = ?,
          status = ?,
          updated_at = ?
         WHERE id = ?`
      )
      .run(todayStr, nextDue, remarks, nextStatus, now, id)

    if (existing.asset_id) {
      this.db
        .prepare(
          `UPDATE maint_assets SET
            last_service_date = ?,
            condition = CASE WHEN condition = 'NEEDS_SERVICE' THEN 'OPERATIONAL' ELSE condition END,
            updated_at = ?
           WHERE id = ?`
        )
        .run(todayStr, now, existing.asset_id)
    }

    const updated = this.db
      .prepare("SELECT * FROM maint_pm_schedules WHERE id = ?")
      .get(id) as any
    return {
      ...this.mapPmSchedule(updated),
      status: computePmStatus(updated.next_due_date),
    }
  }

  // ============================================================
  // HVAC, ENERGY & UTILITY LOGS
  // ============================================================

  listUtilityLogs(): MaintUtilityLog[] {
    const rows = this.db
      .prepare("SELECT * FROM maint_utility_logs ORDER BY log_date DESC, created_at DESC")
      .all() as any[]
    return rows.map(this.mapUtilityLog)
  }

  createUtilityLog(input: CreateMaintUtilityLogInput): MaintUtilityLog {
    const id = crypto.randomUUID()
    const now = new Date().toISOString()
    const logDate = input.log_date || now.slice(0, 10)
    const estimatedCost =
      input.estimated_cost_pkr !== undefined && input.estimated_cost_pkr > 0
        ? Number(input.estimated_cost_pkr)
        : Math.round(
            Number(input.grid_electricity_kwh || 0) * 55 +
              Number(input.generator_fuel_liters || 0) * 280 +
              Number(input.gas_units_consumed || 0) * 120
          )

    this.db
      .prepare(
        `INSERT INTO maint_utility_logs (
          id, log_date, shift, recorded_by, grid_electricity_kwh, solar_generation_kwh,
          generator_runtime_hrs, generator_fuel_liters, water_tank_level_pct,
          water_pump_pressure_psi, chiller_supply_temp_c, chiller_return_temp_c,
          gas_units_consumed, estimated_cost_pkr, remarks, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        id,
        logDate,
        input.shift,
        input.recorded_by.trim(),
        Number(input.grid_electricity_kwh || 0),
        Number(input.solar_generation_kwh || 0),
        Number(input.generator_runtime_hrs || 0),
        Number(input.generator_fuel_liters || 0),
        Number(input.water_tank_level_pct || 0),
        Number(input.water_pump_pressure_psi || 0),
        Number(input.chiller_supply_temp_c || 0),
        Number(input.chiller_return_temp_c || 0),
        Number(input.gas_units_consumed || 0),
        estimatedCost,
        input.remarks?.trim() || null,
        now
      )

    const row = this.db.prepare("SELECT * FROM maint_utility_logs WHERE id = ?").get(id) as any
    return this.mapUtilityLog(row)
  }

  // ============================================================
  // ENGINEERING SPARE PARTS INVENTORY
  // ============================================================

  listSpareParts(): MaintSparePart[] {
    const rows = this.db
      .prepare("SELECT * FROM maint_spare_parts ORDER BY sku ASC")
      .all() as any[]
    return rows.map(this.mapSparePart)
  }

  createSparePart(input: CreateMaintSparePartInput): MaintSparePart {
    const id = crypto.randomUUID()
    const now = new Date().toISOString()
    const sku =
      input.sku?.trim() ||
      `SP-${input.category.slice(0, 4)}-${crypto.randomBytes(2).toString("hex").toUpperCase()}`

    this.db
      .prepare(
        `INSERT INTO maint_spare_parts (
          id, sku, item_name, category, unit, current_stock,
          min_par_level, unit_cost_pkr, storage_location, last_restocked_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        id,
        sku,
        input.item_name.trim(),
        input.category,
        input.unit.trim(),
        Math.max(0, Math.round(Number(input.current_stock || 0))),
        Math.max(1, Math.round(Number(input.min_par_level || 5))),
        Math.max(0, Number(input.unit_cost_pkr || 0)),
        input.storage_location.trim(),
        now,
        now
      )

    const row = this.db.prepare("SELECT * FROM maint_spare_parts WHERE id = ?").get(id) as any
    return this.mapSparePart(row)
  }

  adjustSparePartStock(id: string, delta: number): MaintSparePart {
    const existing = this.db
      .prepare("SELECT * FROM maint_spare_parts WHERE id = ?")
      .get(id) as any
    if (!existing) {
      throw new Error(`Spare part '${id}' not found.`)
    }
    const nextStock = Number(existing.current_stock) + Math.round(delta)
    if (nextStock < 0) {
      throw new Error(
        `Insufficient stock for ${existing.item_name}: only ${existing.current_stock} ${existing.unit} available.`
      )
    }
    const now = new Date().toISOString()
    this.db
      .prepare(
        `UPDATE maint_spare_parts SET
          current_stock = ?,
          last_restocked_at = CASE WHEN ? > 0 THEN ? ELSE last_restocked_at END,
          updated_at = ?
         WHERE id = ?`
      )
      .run(nextStock, delta, now, now, id)

    const updated = this.db
      .prepare("SELECT * FROM maint_spare_parts WHERE id = ?")
      .get(id) as any
    return this.mapSparePart(updated)
  }

  // ============================================================
  // MAPPERS
  // ============================================================

  private mapWorkOrder = (row: any): MaintenanceWorkOrder => ({
    id: row.id,
    work_order_number: row.work_order_number,
    date_time: row.date_time,
    requested_by_agent: row.requested_by_agent,
    room_id: row.room_id ?? undefined,
    room_number: row.room_number ?? undefined,
    asset_id: row.asset_id ?? undefined,
    location: row.location,
    priority_level: row.priority_level,
    category: row.category,
    issue_description: row.issue_description,
    assigned_technician: row.assigned_technician ?? undefined,
    time_dispatched: row.time_dispatched ?? undefined,
    time_completed: row.time_completed ?? undefined,
    action_taken: row.action_taken ?? undefined,
    parts_used: row.parts_used ?? undefined,
    cost_pkr: row.cost_pkr !== null && row.cost_pkr !== undefined ? Number(row.cost_pkr) : 0,
    technician_signature: row.technician_signature ?? undefined,
    front_desk_acceptance: row.front_desk_acceptance ?? undefined,
    status: row.status,
    created_at: row.created_at,
    updated_at: row.updated_at,
  })

  private mapAsset = (row: any): MaintAsset => ({
    id: row.id,
    asset_code: row.asset_code,
    name: row.name,
    category: row.category,
    location: row.location,
    manufacturer_model: row.manufacturer_model ?? undefined,
    serial_number: row.serial_number ?? undefined,
    install_date: row.install_date ?? undefined,
    warranty_expiry: row.warranty_expiry ?? undefined,
    condition: row.condition,
    last_service_date: row.last_service_date ?? undefined,
    notes: row.notes ?? undefined,
    created_at: row.created_at,
    updated_at: row.updated_at,
  })

  private mapPmSchedule = (row: any): MaintPmSchedule => ({
    id: row.id,
    schedule_code: row.schedule_code,
    asset_id: row.asset_id ?? undefined,
    asset_name: row.asset_name,
    task_title: row.task_title,
    category: row.category,
    frequency: row.frequency,
    assigned_technician: row.assigned_technician,
    last_completed_date: row.last_completed_date ?? undefined,
    next_due_date: row.next_due_date,
    checklist_notes: row.checklist_notes ?? undefined,
    last_remarks: row.last_remarks ?? undefined,
    status: row.status,
    created_at: row.created_at,
    updated_at: row.updated_at,
  })

  private mapUtilityLog = (row: any): MaintUtilityLog => ({
    id: row.id,
    log_date: row.log_date,
    shift: row.shift,
    recorded_by: row.recorded_by,
    grid_electricity_kwh: Number(row.grid_electricity_kwh),
    solar_generation_kwh: Number(row.solar_generation_kwh),
    generator_runtime_hrs: Number(row.generator_runtime_hrs),
    generator_fuel_liters: Number(row.generator_fuel_liters),
    water_tank_level_pct: Number(row.water_tank_level_pct),
    water_pump_pressure_psi: Number(row.water_pump_pressure_psi),
    chiller_supply_temp_c: Number(row.chiller_supply_temp_c),
    chiller_return_temp_c: Number(row.chiller_return_temp_c),
    gas_units_consumed: Number(row.gas_units_consumed),
    estimated_cost_pkr: Number(row.estimated_cost_pkr),
    remarks: row.remarks ?? undefined,
    created_at: row.created_at,
  })

  private mapSparePart = (row: any): MaintSparePart => ({
    id: row.id,
    sku: row.sku,
    item_name: row.item_name,
    category: row.category,
    unit: row.unit,
    current_stock: Number(row.current_stock),
    min_par_level: Number(row.min_par_level),
    unit_cost_pkr: Number(row.unit_cost_pkr),
    storage_location: row.storage_location,
    last_restocked_at: row.last_restocked_at ?? undefined,
    updated_at: row.updated_at,
  })
}
