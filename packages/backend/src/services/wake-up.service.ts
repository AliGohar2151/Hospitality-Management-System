import { DatabaseSync } from "node:sqlite"
import crypto from "node:crypto"
import { ShiftType, WakeUpCall, WakeUpStatus } from "@workspace/types"

export interface ScheduleWakeUpInput {
  target_date: string // YYYY-MM-DD
  shift: ShiftType
  room_id: string
  guest_name: string
  requested_time: string // HH:MM
  remarks?: string
}

export interface RecordWakeUpExecutionInput {
  id: string
  execution_time: string // HH:MM
  status: "COMPLETED" | "RING_BACK" | "FAILED" | "CANCELLED"
  executed_by_staff: string
  remarks?: string
  duty_manager_signoff?: string
}

export class WakeUpCallService {
  constructor(private db: DatabaseSync) {}

  scheduleCall(input: ScheduleWakeUpInput): WakeUpCall {
    const id = crypto.randomUUID()
    const now = new Date().toISOString()

    this.db
      .prepare(
        `INSERT INTO wake_up_calls (
          id, target_date, shift, room_id, guest_name,
          requested_time, status, remarks, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, 'PENDING', ?, ?, ?)`
      )
      .run(
        id,
        input.target_date,
        input.shift,
        input.room_id,
        input.guest_name,
        input.requested_time,
        input.remarks || null,
        now,
        now
      )

    return this.getWakeUpCallById(id)!
  }

  recordExecution(input: RecordWakeUpExecutionInput): WakeUpCall {
    const now = new Date().toISOString()
    const result = this.db
      .prepare(
        `UPDATE wake_up_calls SET
          execution_time = ?,
          status = ?,
          executed_by_staff = ?,
          remarks = COALESCE(?, remarks),
          duty_manager_signoff = COALESCE(?, duty_manager_signoff),
          updated_at = ?
        WHERE id = ?`
      )
      .run(
        input.execution_time,
        input.status,
        input.executed_by_staff,
        input.remarks || null,
        input.duty_manager_signoff || null,
        now,
        input.id
      )

    if (result.changes === 0) {
      throw new Error(`Wake-up call '${input.id}' not found.`)
    }

    return this.getWakeUpCallById(input.id)!
  }

  listCalls(filters?: { targetDate?: string; shift?: ShiftType; status?: WakeUpStatus; roomId?: string }): WakeUpCall[] {
    let sql = `
      SELECT w.*, r.room_number 
      FROM wake_up_calls w
      JOIN rooms r ON r.id = w.room_id
      WHERE 1=1
    `
    const params: string[] = []

    if (filters?.targetDate) {
      sql += " AND w.target_date = ?"
      params.push(filters.targetDate)
    }
    if (filters?.shift) {
      sql += " AND w.shift = ?"
      params.push(filters.shift)
    }
    if (filters?.status) {
      sql += " AND w.status = ?"
      params.push(filters.status)
    }
    if (filters?.roomId) {
      sql += " AND w.room_id = ?"
      params.push(filters.roomId)
    }

    sql += " ORDER BY w.target_date ASC, w.requested_time ASC"
    const rows = this.db.prepare(sql).all(...params) as any[]
    return rows.map(this.mapWakeUpCall)
  }

  getWakeUpCallById(id: string): WakeUpCall | null {
    const row = this.db
      .prepare(
        `SELECT w.*, r.room_number 
         FROM wake_up_calls w
         JOIN rooms r ON r.id = w.room_id
         WHERE w.id = ?`
      )
      .get(id) as any

    return row ? this.mapWakeUpCall(row) : null
  }

  private mapWakeUpCall(row: any): WakeUpCall {
    return {
      id: row.id,
      target_date: row.target_date,
      shift: row.shift,
      room_id: row.room_id,
      room_number: row.room_number || undefined,
      guest_name: row.guest_name,
      requested_time: row.requested_time,
      execution_time: row.execution_time || undefined,
      status: row.status,
      executed_by_staff: row.executed_by_staff || undefined,
      remarks: row.remarks || undefined,
      duty_manager_signoff: row.duty_manager_signoff || undefined,
      created_at: row.created_at,
      updated_at: row.updated_at,
    }
  }
}
