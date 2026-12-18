import { DatabaseSync } from "node:sqlite"
import crypto from "node:crypto"
import { LeftLuggageTag, LuggageStatus } from "@workspace/types"

export interface DepositLuggageInput {
  guest_name: string
  room_number?: string
  number_of_pieces: number
  storage_location_rack: string
  received_by_bellman: string
  condition_notes?: string
}

export interface ClaimLuggageInput {
  id: string
  released_by_bellman: string
  guest_signature_on_claim?: string
}

export class LeftLuggageService {
  constructor(private db: DatabaseSync) {}

  generateClaimCheckNumber(): string {
    const row = this.db.prepare("SELECT COUNT(*) as count FROM left_luggage").get() as any
    const nextSeq = (row.count + 1).toString().padStart(6, "0")
    return `LL-${nextSeq}`
  }

  depositLuggage(input: DepositLuggageInput): LeftLuggageTag {
    const id = crypto.randomUUID()
    const claimCheckNumber = this.generateClaimCheckNumber()
    const now = new Date().toISOString()

    this.db
      .prepare(
        `INSERT INTO left_luggage (
          id, claim_check_number, guest_name, room_number,
          number_of_pieces, storage_location_rack, date_time_deposited,
          received_by_bellman, condition_notes, status, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'STORED', ?, ?)`
      )
      .run(
        id,
        claimCheckNumber,
        input.guest_name,
        input.room_number || null,
        input.number_of_pieces,
        input.storage_location_rack,
        now,
        input.received_by_bellman,
        input.condition_notes || null,
        now,
        now
      )

    return this.getLuggageTagById(id)!
  }

  claimLuggage(input: ClaimLuggageInput): LeftLuggageTag {
    const now = new Date().toISOString()
    const result = this.db
      .prepare(
        `UPDATE left_luggage SET
          status = 'RETRIEVED',
          date_time_retrieved = ?,
          released_by_bellman = ?,
          guest_signature_on_claim = COALESCE(?, guest_signature_on_claim),
          updated_at = ?
        WHERE id = ?`
      )
      .run(now, input.released_by_bellman, input.guest_signature_on_claim || "Signature Verified", now, input.id)

    if (result.changes === 0) {
      throw new Error(`Luggage tag '${input.id}' not found.`)
    }

    return this.getLuggageTagById(input.id)!
  }

  listLuggage(filters?: { status?: LuggageStatus; guestName?: string; roomNumber?: string }): LeftLuggageTag[] {
    let sql = "SELECT * FROM left_luggage WHERE 1=1"
    const params: string[] = []

    if (filters?.status) {
      sql += " AND status = ?"
      params.push(filters.status)
    }
    if (filters?.guestName) {
      sql += " AND guest_name LIKE ?"
      params.push(`%${filters.guestName}%`)
    }
    if (filters?.roomNumber) {
      sql += " AND room_number = ?"
      params.push(filters.roomNumber)
    }

    sql += " ORDER BY date_time_deposited DESC"
    const rows = this.db.prepare(sql).all(...params) as any[]
    return rows.map(this.mapLuggageTag)
  }

  getLuggageTagById(id: string): LeftLuggageTag | null {
    const row = this.db.prepare("SELECT * FROM left_luggage WHERE id = ?").get(id) as any
    return row ? this.mapLuggageTag(row) : null
  }

  getLuggageTagByClaimNumber(claimCheckNumber: string): LeftLuggageTag | null {
    const row = this.db.prepare("SELECT * FROM left_luggage WHERE claim_check_number = ?").get(claimCheckNumber) as any
    return row ? this.mapLuggageTag(row) : null
  }

  private mapLuggageTag(row: any): LeftLuggageTag {
    return {
      id: row.id,
      claim_check_number: row.claim_check_number,
      guest_name: row.guest_name,
      room_number: row.room_number || undefined,
      number_of_pieces: row.number_of_pieces,
      storage_location_rack: row.storage_location_rack,
      date_time_deposited: row.date_time_deposited,
      received_by_bellman: row.received_by_bellman,
      condition_notes: row.condition_notes || undefined,
      date_time_retrieved: row.date_time_retrieved || undefined,
      released_by_bellman: row.released_by_bellman || undefined,
      guest_signature_on_claim: row.guest_signature_on_claim || undefined,
      status: row.status,
      created_at: row.created_at,
      updated_at: row.updated_at,
    }
  }
}
