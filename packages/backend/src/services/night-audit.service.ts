import { DatabaseSync } from "node:sqlite"
import crypto from "node:crypto"
import { NightAuditRun } from "@workspace/types"

export interface ExecuteNightAuditInput {
  business_date: string // YYYY-MM-DD
  auditor_name: string
  tax_rate_percent?: number // e.g. 10 for 10%
  notes?: string
}

export class NightAuditService {
  constructor(private db: DatabaseSync) {}

  executeAudit(input: ExecuteNightAuditInput): NightAuditRun {
    const now = new Date().toISOString()
    const taxPercent = input.tax_rate_percent ?? 10.0

    // Check if audit has already been run for this date
    const existing = this.db.prepare("SELECT id FROM night_audit_runs WHERE audit_date = ?").get(input.business_date) as any
    if (existing) {
      throw new Error(`Night audit has already been executed for business date '${input.business_date}'.`)
    }

    // 1. Fetch total rooms
    const totalRoomsRow = this.db.prepare("SELECT COUNT(*) as count FROM rooms").get() as any
    const totalRooms = Number(totalRoomsRow.count)

    // 2. Fetch all currently checked in reservations
    const checkedInResRows = this.db
      .prepare(
        `SELECT res.id, res.agreed_room_rate, res.adults_count, res.children_count, res.assigned_room_id,
                f.id as folio_id, f.folio_number
         FROM reservations res
         JOIN guest_folios f ON f.reservation_id = res.id AND f.status = 'OPEN'
         WHERE res.status = 'CHECKED_IN'`
      )
      .all() as any[]

    const occupiedRooms = checkedInResRows.length
    const occupancyPercent = totalRooms > 0 ? (occupiedRooms / totalRooms) * 100 : 0

    let totalRoomRevenue = 0.0
    let totalChargesPosted = 0.0
    let totalInHouseGuests = 0

    this.db.exec("BEGIN TRANSACTION;")
    try {
      for (const res of checkedInResRows) {
        const rate = Number(res.agreed_room_rate)
        totalRoomRevenue += rate
        totalInHouseGuests += (res.adults_count || 1) + (res.children_count || 0)

        // Post Room Charge Debit
        const roomTxId = crypto.randomUUID()
        this.db
          .prepare(
            `INSERT INTO folio_transactions (
              id, folio_id, date_time, voucher_reference, category,
              description, type, amount, cashier_id, created_at
            ) VALUES (?, ?, ?, 'NA-ROOM', 'ROOM_CHARGE', ?, 'DEBIT', ?, ?, ?)`
          )
          .run(
            roomTxId,
            res.folio_id,
            now,
            `Nightly Accommodation Charge (${input.business_date})`,
            rate,
            input.auditor_name,
            now
          )
        totalChargesPosted += rate

        // Post Tax & Service Charge Debit
        if (taxPercent > 0) {
          const taxAmount = Math.round((rate * (taxPercent / 100)) * 100) / 100
          const taxTxId = crypto.randomUUID()
          this.db
            .prepare(
              `INSERT INTO folio_transactions (
                id, folio_id, date_time, voucher_reference, category,
                description, type, amount, cashier_id, created_at
              ) VALUES (?, ?, ?, 'NA-TAX', 'TAX_AND_SERVICE_FEE', ?, 'DEBIT', ?, ?, ?)`
            )
            .run(
              taxTxId,
              res.folio_id,
              now,
              `Government Tax & Service Fee (${taxPercent}%)`,
              taxAmount,
              input.auditor_name,
              now
            )
          totalChargesPosted += taxAmount
        }

        // Recalculate folio totals
        const debitsRow = this.db
          .prepare("SELECT COALESCE(SUM(amount), 0) as total FROM folio_transactions WHERE folio_id = ? AND type = 'DEBIT'")
          .get(res.folio_id) as any
        const creditsRow = this.db
          .prepare("SELECT COALESCE(SUM(amount), 0) as total FROM folio_transactions WHERE folio_id = ? AND type = 'CREDIT'")
          .get(res.folio_id) as any

        const totalCharges = Number(debitsRow.total)
        const totalCredits = Number(creditsRow.total)
        const newBalance = totalCharges - totalCredits

        this.db
          .prepare(
            `UPDATE guest_folios SET 
              total_charges = ?,
              total_credits = ?,
              outstanding_balance = ?,
              updated_at = ?
            WHERE id = ?`
          )
          .run(totalCharges, totalCredits, newBalance, now, res.folio_id)

        // Reconcile occupied room status: transition OC -> OD (daily housekeeping cycle)
        if (res.assigned_room_id) {
          this.db
            .prepare("UPDATE rooms SET pms_status = 'OD', updated_at = ? WHERE id = ? AND pms_status = 'OC'")
            .run(now, res.assigned_room_id)
        }
      }

      // 3. Arrivals & departures count for business date
      const arrRow = this.db
        .prepare("SELECT COUNT(*) as count FROM reservations WHERE check_in_date = ?")
        .get(input.business_date) as any
      const depRow = this.db
        .prepare("SELECT COUNT(*) as count FROM reservations WHERE check_out_date = ?")
        .get(input.business_date) as any

      const totalArrivals = Number(arrRow.count)
      const totalDepartures = Number(depRow.count)
      const adr = occupiedRooms > 0 ? totalRoomRevenue / occupiedRooms : 0.0
      const revPar = totalRooms > 0 ? totalRoomRevenue / totalRooms : 0.0

      // Trial balance check: sum of all folio balances matches debits - credits
      const trialCheck = this.db
        .prepare(
          `SELECT 
            (SELECT COALESCE(SUM(outstanding_balance), 0) FROM guest_folios) as totalBal,
            (SELECT COALESCE(SUM(amount), 0) FROM folio_transactions WHERE type = 'DEBIT') -
            (SELECT COALESCE(SUM(amount), 0) FROM folio_transactions WHERE type = 'CREDIT') as netDiff`
        )
        .get() as any

      const trialBalanceStatus: "BALANCED" | "OUT_OF_BALANCE" =
        Math.abs(Number(trialCheck.totalBal) - Number(trialCheck.netDiff)) < 0.01 ? "BALANCED" : "OUT_OF_BALANCE"

      // Record Night Audit Run
      const runId = crypto.randomUUID()
      this.db
        .prepare(
          `INSERT INTO night_audit_runs (
            id, audit_date, run_timestamp, auditor_name, total_rooms,
            occupied_rooms, occupancy_rate_percent, total_room_revenue,
            average_daily_rate, rev_par, total_arrivals, total_departures,
            total_in_house_guests, total_charges_posted, trial_balance_status,
            notes, created_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
        )
        .run(
          runId,
          input.business_date,
          now,
          input.auditor_name,
          totalRooms,
          occupiedRooms,
          occupancyPercent,
          totalRoomRevenue,
          adr,
          revPar,
          totalArrivals,
          totalDepartures,
          totalInHouseGuests,
          totalChargesPosted,
          trialBalanceStatus,
          input.notes || null,
          now
        )

      this.db.exec("COMMIT;")
    } catch (err) {
      this.db.exec("ROLLBACK;")
      throw err
    }

    const row = this.db.prepare("SELECT * FROM night_audit_runs WHERE audit_date = ?").get(input.business_date) as any
    return this.mapNightAudit(row)
  }

  listAuditHistory(): NightAuditRun[] {
    const rows = this.db.prepare("SELECT * FROM night_audit_runs ORDER BY audit_date DESC").all() as any[]
    return rows.map(this.mapNightAudit)
  }

  getAuditByDate(auditDate: string): NightAuditRun | null {
    const row = this.db.prepare("SELECT * FROM night_audit_runs WHERE audit_date = ?").get(auditDate) as any
    return row ? this.mapNightAudit(row) : null
  }

  private mapNightAudit(row: any): NightAuditRun {
    return {
      id: row.id,
      audit_date: row.audit_date,
      run_timestamp: row.run_timestamp,
      auditor_name: row.auditor_name,
      total_rooms: row.total_rooms,
      occupied_rooms: row.occupied_rooms,
      occupancy_rate_percent: Number(row.occupancy_rate_percent),
      total_room_revenue: Number(row.total_room_revenue),
      average_daily_rate: Number(row.average_daily_rate),
      rev_par: Number(row.rev_par),
      total_arrivals: row.total_arrivals,
      total_departures: row.total_departures,
      total_in_house_guests: row.total_in_house_guests,
      total_charges_posted: Number(row.total_charges_posted),
      trial_balance_status: row.trial_balance_status,
      notes: row.notes || undefined,
      created_at: row.created_at,
    }
  }
}
