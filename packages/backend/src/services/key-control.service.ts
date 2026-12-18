import { DatabaseSync } from "node:sqlite"
import crypto from "node:crypto"
import { KeyLogEntry, KeyStatus, KeyType } from "@workspace/types"

export interface IssueKeyInput {
  key_id: string
  key_type: KeyType
  room_id?: string
  issued_to_name: string
  department_or_guest: string
  issued_by_agent: string
  remarks_or_incidents?: string
}

export interface ReturnKeyInput {
  log_id: string
  returned_to_agent: string
  status?: "RETURNED" | "LOST" | "DAMAGED"
  remarks_or_incidents?: string
}

export class KeyControlService {
  constructor(private db: DatabaseSync) {}

  issueKey(input: IssueKeyInput): KeyLogEntry {
    const id = crypto.randomUUID()
    const now = new Date().toISOString()

    this.db
      .prepare(
        `INSERT INTO key_control_register (
          id, key_id, key_type, room_id, issued_to_name,
          department_or_guest, time_out, issued_by_agent,
          status, remarks_or_incidents, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'ISSUED', ?, ?, ?)`
      )
      .run(
        id,
        input.key_id,
        input.key_type,
        input.room_id || null,
        input.issued_to_name,
        input.department_or_guest,
        now,
        input.issued_by_agent,
        input.remarks_or_incidents || null,
        now,
        now
      )

    return this.getKeyLogById(id)!
  }

  returnKey(input: ReturnKeyInput): KeyLogEntry {
    const now = new Date().toISOString()
    const status = input.status || "RETURNED"

    const result = this.db
      .prepare(
        `UPDATE key_control_register SET
          status = ?,
          time_in = ?,
          returned_to_agent = ?,
          remarks_or_incidents = COALESCE(?, remarks_or_incidents),
          updated_at = ?
        WHERE id = ?`
      )
      .run(status, now, input.returned_to_agent, input.remarks_or_incidents || null, now, input.log_id)

    if (result.changes === 0) {
      throw new Error(`Key log entry '${input.log_id}' not found.`)
    }

    return this.getKeyLogById(input.log_id)!
  }

  signOffSecurityAudit(date: string): number {
    const result = this.db
      .prepare(
        `UPDATE key_control_register SET 
          security_supervisor_review_date = ? 
        WHERE security_supervisor_review_date IS NULL`
      )
      .run(date)

    return Number(result.changes)
  }

  listKeyLogs(filters?: { status?: KeyStatus; keyType?: KeyType; roomId?: string }): KeyLogEntry[] {
    let sql = "SELECT * FROM key_control_register WHERE 1=1"
    const params: string[] = []

    if (filters?.status) {
      sql += " AND status = ?"
      params.push(filters.status)
    }
    if (filters?.keyType) {
      sql += " AND key_type = ?"
      params.push(filters.keyType)
    }
    if (filters?.roomId) {
      sql += " AND room_id = ?"
      params.push(filters.roomId)
    }

    sql += " ORDER BY time_out DESC"
    const rows = this.db.prepare(sql).all(...params) as any[]
    return rows.map(this.mapKeyLog)
  }

  getKeyLogById(id: string): KeyLogEntry | null {
    const row = this.db.prepare("SELECT * FROM key_control_register WHERE id = ?").get(id) as any
    return row ? this.mapKeyLog(row) : null
  }

  private mapKeyLog(row: any): KeyLogEntry {
    return {
      id: row.id,
      key_id: row.key_id,
      key_type: row.key_type,
      room_id: row.room_id || undefined,
      issued_to_name: row.issued_to_name,
      department_or_guest: row.department_or_guest,
      time_out: row.time_out,
      issued_by_agent: row.issued_by_agent,
      time_in: row.time_in || undefined,
      returned_to_agent: row.returned_to_agent || undefined,
      status: row.status,
      remarks_or_incidents: row.remarks_or_incidents || undefined,
      security_supervisor_review_date: row.security_supervisor_review_date || undefined,
      created_at: row.created_at,
      updated_at: row.updated_at,
    }
  }
}
