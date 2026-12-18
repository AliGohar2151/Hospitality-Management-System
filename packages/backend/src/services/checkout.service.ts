import { DatabaseSync } from "node:sqlite"
import { GuestFolio, KeyLogEntry, PaymentMethod, Reservation, Room } from "@workspace/types"

export interface CheckOutGuestInput {
  reservation_id: string
  settlement_payment_method?: PaymentMethod
  cashier_id: string
  guest_signature_on_checkout?: string
  returned_to_agent: string
  key_return_notes?: string
}

export interface CheckOutResult {
  reservation: Reservation
  room: Room
  folio: GuestFolio
  keysReturned: KeyLogEntry[]
}

export class CheckOutService {
  constructor(private db: DatabaseSync) {}

  checkOutGuest(input: CheckOutGuestInput): CheckOutResult {
    // 1. Fetch reservation
    const resRow = this.db.prepare("SELECT * FROM reservations WHERE id = ?").get(input.reservation_id) as any
    if (!resRow) {
      throw new Error(`Reservation '${input.reservation_id}' not found.`)
    }
    if (resRow.status !== "CHECKED_IN") {
      throw new Error(`Cannot check out reservation with status '${resRow.status}'. Only CHECKED_IN guests can be checked out.`)
    }

    const roomId = resRow.assigned_room_id
    if (!roomId) {
      throw new Error("Reservation has no assigned room.")
    }

    // 2. Fetch Folio
    const folioRow = this.db.prepare("SELECT * FROM guest_folios WHERE reservation_id = ?").get(resRow.id) as any
    if (!folioRow) {
      throw new Error(`Folio not found for reservation '${resRow.id}'.`)
    }

    const now = new Date().toISOString()

    // 3. Check folio balance
    const outstanding = Number(folioRow.outstanding_balance)
    if (folioRow.status !== "SETTLED" && Math.abs(outstanding) > 0.001) {
      if (!input.settlement_payment_method) {
        throw new Error(
          `Cannot check out guest with outstanding folio balance of $${outstanding.toFixed(2)}. Settle folio first or provide settlement_payment_method.`
        )
      }
    }

    this.db.exec("BEGIN TRANSACTION;")
    try {
      // Step A: Settle folio if not already settled
      if (folioRow.status !== "SETTLED") {
        if (outstanding > 0.001 && input.settlement_payment_method) {
          // Post settlement transaction
          const txId = crypto.randomUUID()
          this.db
            .prepare(
              `INSERT INTO folio_transactions (
                id, folio_id, date_time, voucher_reference, category,
                description, type, amount, cashier_id, payment_method, created_at
              ) VALUES (?, ?, ?, 'SETTLE-CHKOUT', 'PAYMENT', 'Checkout Folio Settlement', 'CREDIT', ?, ?, ?, ?)`
            )
            .run(
              txId,
              folioRow.id,
              now,
              outstanding,
              input.cashier_id,
              input.settlement_payment_method,
              now
            )
        }

        // Recalculate totals
        const debitsRow = this.db
          .prepare("SELECT COALESCE(SUM(amount), 0) as total FROM folio_transactions WHERE folio_id = ? AND type = 'DEBIT'")
          .get(folioRow.id) as any
        const creditsRow = this.db
          .prepare("SELECT COALESCE(SUM(amount), 0) as total FROM folio_transactions WHERE folio_id = ? AND type = 'CREDIT'")
          .get(folioRow.id) as any

        const totalCharges = Number(debitsRow.total)
        const totalCredits = Number(creditsRow.total)
        const newBalance = totalCharges - totalCredits

        this.db
          .prepare(
            `UPDATE guest_folios SET 
              status = 'SETTLED',
              total_charges = ?,
              total_credits = ?,
              outstanding_balance = ?,
              settled_at = ?,
              settlement_payment_method = ?,
              guest_signature_on_checkout = COALESCE(?, guest_signature_on_checkout),
              updated_at = ?
            WHERE id = ?`
          )
          .run(
            totalCharges,
            totalCredits,
            newBalance,
            now,
            input.settlement_payment_method || "CREDIT_CARD",
            input.guest_signature_on_checkout || null,
            now,
            folioRow.id
          )
      }

      // Step B: Return Room Key(s) in Key Control Register (Individual Form 2)
      this.db
        .prepare(
          `UPDATE key_control_register SET 
            status = 'RETURNED',
            time_in = ?,
            returned_to_agent = ?,
            remarks_or_incidents = COALESCE(?, remarks_or_incidents),
            updated_at = ?
          WHERE room_id = ? AND status = 'ISSUED'`
        )
        .run(
          now,
          input.returned_to_agent,
          input.key_return_notes || "Returned upon checkout",
          now,
          roomId
        )

      // Step C: Update room to Vacant Dirty (VD) for Housekeeping
      this.db
        .prepare("UPDATE rooms SET pms_status = 'VD', updated_at = ? WHERE id = ?")
        .run(now, roomId)

      // Step D: Update reservation to CHECKED_OUT
      this.db
        .prepare(
          `UPDATE reservations SET 
            status = 'CHECKED_OUT',
            actual_check_out_at = ?,
            updated_at = ?
          WHERE id = ?`
        )
        .run(now, now, resRow.id)

      this.db.exec("COMMIT;")
    } catch (err) {
      this.db.exec("ROLLBACK;")
      throw err
    }

    // Refresh and return
    const updatedRes = this.db.prepare("SELECT * FROM reservations WHERE id = ?").get(resRow.id) as any
    const updatedRoom = this.db.prepare("SELECT * FROM rooms WHERE id = ?").get(roomId) as any
    const updatedFolio = this.db.prepare("SELECT * FROM guest_folios WHERE id = ?").get(folioRow.id) as any
    const returnedKeys = this.db
      .prepare("SELECT * FROM key_control_register WHERE room_id = ? AND status = 'RETURNED' AND time_in = ?")
      .all(roomId, now) as any[]

    return {
      reservation: updatedRes,
      room: {
        id: updatedRoom.id,
        room_number: updatedRoom.room_number,
        floor: updatedRoom.floor,
        room_type: updatedRoom.room_type,
        base_rate: Number(updatedRoom.base_rate),
        max_occupancy_adults: updatedRoom.max_occupancy_adults,
        max_occupancy_children: updatedRoom.max_occupancy_children,
        pms_status: updatedRoom.pms_status,
        features: JSON.parse(updatedRoom.features || "[]"),
        created_at: updatedRoom.created_at,
        updated_at: updatedRoom.updated_at,
      },
      folio: {
        id: updatedFolio.id,
        folio_number: updatedFolio.folio_number,
        reservation_id: updatedFolio.reservation_id,
        guest_id: updatedFolio.guest_id,
        room_id: updatedFolio.room_id,
        cashier_id: updatedFolio.cashier_id,
        status: updatedFolio.status,
        total_charges: Number(updatedFolio.total_charges),
        total_credits: Number(updatedFolio.total_credits),
        outstanding_balance: Number(updatedFolio.outstanding_balance),
        settled_at: updatedFolio.settled_at || undefined,
        settlement_payment_method: updatedFolio.settlement_payment_method || undefined,
        guest_signature_on_checkout: updatedFolio.guest_signature_on_checkout || undefined,
        created_at: updatedFolio.created_at,
        updated_at: updatedFolio.updated_at,
      },
      keysReturned: returnedKeys.map((k) => ({
        id: k.id,
        key_id: k.key_id,
        key_type: k.key_type,
        room_id: k.room_id || undefined,
        issued_to_name: k.issued_to_name,
        department_or_guest: k.department_or_guest,
        time_out: k.time_out,
        issued_by_agent: k.issued_by_agent,
        time_in: k.time_in || undefined,
        returned_to_agent: k.returned_to_agent || undefined,
        status: k.status,
        remarks_or_incidents: k.remarks_or_incidents || undefined,
        created_at: k.created_at,
        updated_at: k.updated_at,
      })),
    }
  }
}
