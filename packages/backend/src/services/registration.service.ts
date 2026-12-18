import { DatabaseSync } from "node:sqlite"
import crypto from "node:crypto"
import {
  BillingArrangement,
  GuestFolio,
  GuestRegistration,
  KeyLogEntry,
  Reservation,
  Room,
} from "@workspace/types"

export interface CheckInGuestInput {
  reservation_id: string
  room_id?: string
  assigned_room_id?: string
  billing_arrangement: BillingArrangement
  credit_card_type?: string
  credit_card_masked?: string
  credit_card_expiry?: string
  pre_auth_amount?: number
  pre_auth_receipt_no?: string
  accepted_terms: boolean
  in_room_safe_acknowledged: boolean
  non_smoking_agreed: boolean
  guest_digital_signature: string // data URL or signature string
  processed_by_agent_id: string
  supervisor_verified_by?: string
  key_card_code?: string
  advance_deposit_received?: number
  guest_name?: string
  passport_or_cnic?: string
  phone?: string
  email?: string
  nationality?: string
  rank_or_designation?: string
  company_name?: string
  purpose_of_visit?: string
  vehicle_registration_no?: string
}

export interface CheckInResult {
  registration: GuestRegistration
  reservation: Reservation
  room: Room
  folio: GuestFolio
  keyLog: KeyLogEntry
}

export class RegistrationService {
  constructor(private db: DatabaseSync) {}

  checkInGuest(input: CheckInGuestInput): CheckInResult {
    // 1. Verify reservation
    const resRow = this.db.prepare("SELECT * FROM reservations WHERE id = ?").get(input.reservation_id) as any
    if (!resRow) {
      throw new Error(`Reservation '${input.reservation_id}' not found.`)
    }
    if (resRow.status === "CHECKED_IN") {
      throw new Error(`Reservation is already checked in.`)
    }
    if (resRow.status === "CANCELLED" || resRow.status === "CHECKED_OUT") {
      throw new Error(`Cannot check in reservation with status '${resRow.status}'.`)
    }

    // 2. Verify room
    const effectiveRoomId = (input.room_id || input.assigned_room_id) as string
    if (!effectiveRoomId) {
      throw new Error("Room ID must be specified for check-in.")
    }
    const roomRow = this.db.prepare("SELECT * FROM rooms WHERE id = ?").get(effectiveRoomId) as any
    if (!roomRow) {
      throw new Error(`Room with id '${effectiveRoomId}' not found.`)
    }
    if (roomRow.pms_status === "OOO") {
      throw new Error(`Room ${roomRow.room_number} is Out of Order and cannot be assigned.`)
    }
    if (roomRow.pms_status === "OC" || roomRow.pms_status === "OD") {
      throw new Error(`Room ${roomRow.room_number} is already occupied.`)
    }

    const now = new Date().toISOString()
    const regId = crypto.randomUUID()
    const folioId = crypto.randomUUID()
    const keyLogId = crypto.randomUUID()
    const keyId = input.key_card_code || `KEY-${roomRow.room_number}`
    const folioNumber = `FOL-${now.slice(0, 10).replace(/-/g, "")}-${crypto.randomBytes(2).toString("hex").toUpperCase()}`

    // 3. Execute atomic cascade within a transaction
    this.db.exec("BEGIN TRANSACTION;")
    try {
      // Step 0: Update guest verification details if provided
      if (input.guest_name || input.passport_or_cnic || input.phone || input.email || input.nationality || input.rank_or_designation || input.company_name) {
        this.db.prepare(
          `UPDATE guests SET 
            full_name = COALESCE(?, full_name),
            passport_or_cnic = COALESCE(?, passport_or_cnic),
            contact_number = COALESCE(?, contact_number),
            email = COALESCE(?, email),
            nationality = COALESCE(?, nationality),
            rank_or_designation = COALESCE(?, rank_or_designation),
            company_name = COALESCE(?, company_name),
            updated_at = ?
          WHERE id = ?`
        ).run(
          input.guest_name || null,
          input.passport_or_cnic || null,
          (input.phone || (input as any).contact_number) || null,
          input.email || null,
          input.nationality || null,
          input.rank_or_designation || null,
          input.company_name || null,
          now,
          resRow.guest_id
        )
      }

      // Step A: Insert e-GRC Registration Record
      this.db
        .prepare(
          `INSERT INTO guest_registrations (
            id, reservation_id, guest_id, assigned_room_id, arrival_datetime,
            departure_date, billing_arrangement, credit_card_type,
            credit_card_masked, credit_card_expiry, pre_auth_amount,
            pre_auth_receipt_no, accepted_terms, in_room_safe_acknowledged,
            non_smoking_agreed, guest_digital_signature, processed_by_agent_id,
            supervisor_verified_by, key_card_issued, created_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)`
        )
        .run(
          regId,
          resRow.id,
          resRow.guest_id,
          effectiveRoomId,
          now,
          resRow.check_out_date,
          input.billing_arrangement,
          input.credit_card_type || null,
          input.credit_card_masked || null,
          input.credit_card_expiry || null,
          input.pre_auth_amount ?? 0,
          input.pre_auth_receipt_no || null,
          input.accepted_terms ? 1 : 0,
          input.in_room_safe_acknowledged ? 1 : 0,
          input.non_smoking_agreed ? 1 : 0,
          input.guest_digital_signature,
          input.processed_by_agent_id,
          input.supervisor_verified_by || null,
          now
        )

      // Step B: Update room to Occupied Clean (OC)
      this.db
        .prepare("UPDATE rooms SET pms_status = 'OC', updated_at = ? WHERE id = ?")
        .run(now, effectiveRoomId)

      // Step C: Update reservation to CHECKED_IN
      this.db
        .prepare(
          `UPDATE reservations SET 
            status = 'CHECKED_IN',
            assigned_room_id = ?,
            actual_check_in_at = ?,
            updated_at = ?
          WHERE id = ?`
        )
        .run(effectiveRoomId, now, now, resRow.id)

      // Step D: Open Master Guest Folio
      let initialCredits = Number(resRow.deposit_amount) || 0
      if (input.advance_deposit_received) {
        initialCredits += input.advance_deposit_received
      }
      const initialBalance = -initialCredits // credit creates negative or zero initial balance

      this.db
        .prepare(
          `INSERT INTO guest_folios (
            id, folio_number, reservation_id, guest_id, room_id,
            cashier_id, status, total_charges, total_credits,
            outstanding_balance, created_at, updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, 'OPEN', 0.0, ?, ?, ?, ?)`
        )
        .run(
          folioId,
          folioNumber,
          resRow.id,
          resRow.guest_id,
          effectiveRoomId,
          input.processed_by_agent_id,
          initialCredits,
          initialBalance,
          now,
          now
        )

      // Step E: If advance deposit was credited, post line-item transaction
      if (initialCredits > 0) {
        const txId = crypto.randomUUID()
        this.db
          .prepare(
            `INSERT INTO folio_transactions (
              id, folio_id, date_time, voucher_reference, category,
              description, type, amount, cashier_id, payment_method, created_at
            ) VALUES (?, ?, ?, ?, 'ADVANCE_DEPOSIT', 'Advance Deposit at Check-In / Booking', 'CREDIT', ?, ?, ?, ?)`
          )
          .run(
            txId,
            folioId,
            now,
            input.pre_auth_receipt_no || "DEP-CHECKIN",
            initialCredits,
            input.processed_by_agent_id,
            resRow.deposit_payment_method || "CREDIT_CARD",
            now
          )
      }

      // Step F: Issue key card in Key Control Register (Individual Form 2)
      const guestRow = this.db.prepare("SELECT full_name FROM guests WHERE id = ?").get(resRow.guest_id) as any
      const guestName = guestRow ? guestRow.full_name : "In-House Guest"

      this.db
        .prepare(
          `INSERT INTO key_control_register (
            id, key_id, key_type, room_id, issued_to_name, department_or_guest,
            time_out, issued_by_agent, status, remarks_or_incidents, created_at, updated_at
          ) VALUES (?, ?, 'ROOM_KEY', ?, ?, ?, ?, ?, 'ISSUED', 'Issued at Check-In', ?, ?)`
        )
        .run(
          keyLogId,
          keyId,
          effectiveRoomId,
          guestName,
          `Room Guest (${roomRow.room_number})`,
          now,
          input.processed_by_agent_id,
          now,
          now
        )

      this.db.exec("COMMIT;")
    } catch (err) {
      this.db.exec("ROLLBACK;")
      throw err
    }

    // Fetch refreshed objects to return
    const reg = this.db.prepare("SELECT * FROM guest_registrations WHERE id = ?").get(regId) as any
    const updatedRes = this.db.prepare("SELECT * FROM reservations WHERE id = ?").get(resRow.id) as any
    const updatedRoom = this.db.prepare("SELECT * FROM rooms WHERE id = ?").get(effectiveRoomId) as any
    const folio = this.db.prepare("SELECT * FROM guest_folios WHERE id = ?").get(folioId) as any
    const keyLog = this.db.prepare("SELECT * FROM key_control_register WHERE id = ?").get(keyLogId) as any

    return {
      registration: {
        id: reg.id,
        reservation_id: reg.reservation_id,
        guest_id: reg.guest_id,
        assigned_room_id: reg.assigned_room_id,
        arrival_datetime: reg.arrival_datetime,
        departure_date: reg.departure_date,
        billing_arrangement: reg.billing_arrangement,
        credit_card_type: reg.credit_card_type || undefined,
        credit_card_masked: reg.credit_card_masked || undefined,
        credit_card_expiry: reg.credit_card_expiry || undefined,
        pre_auth_amount: Number(reg.pre_auth_amount),
        pre_auth_receipt_no: reg.pre_auth_receipt_no || undefined,
        accepted_terms: Boolean(reg.accepted_terms),
        in_room_safe_acknowledged: Boolean(reg.in_room_safe_acknowledged),
        non_smoking_agreed: Boolean(reg.non_smoking_agreed),
        guest_digital_signature: reg.guest_digital_signature,
        processed_by_agent_id: reg.processed_by_agent_id,
        supervisor_verified_by: reg.supervisor_verified_by || undefined,
        key_card_issued: Boolean(reg.key_card_issued),
        created_at: reg.created_at,
      },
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
        id: folio.id,
        folio_number: folio.folio_number,
        reservation_id: folio.reservation_id,
        guest_id: folio.guest_id,
        room_id: folio.room_id,
        cashier_id: folio.cashier_id,
        status: folio.status,
        total_charges: Number(folio.total_charges),
        total_credits: Number(folio.total_credits),
        outstanding_balance: Number(folio.outstanding_balance),
        created_at: folio.created_at,
        updated_at: folio.updated_at,
      },
      keyLog: {
        id: keyLog.id,
        key_id: keyLog.key_id,
        key_type: keyLog.key_type,
        room_id: keyLog.room_id || undefined,
        issued_to_name: keyLog.issued_to_name,
        department_or_guest: keyLog.department_or_guest,
        time_out: keyLog.time_out,
        issued_by_agent: keyLog.issued_by_agent,
        status: keyLog.status,
        remarks_or_incidents: keyLog.remarks_or_incidents || undefined,
        created_at: keyLog.created_at,
        updated_at: keyLog.updated_at,
      },
    }
  }

  getRegistrationByReservationId(reservationId: string): GuestRegistration | null {
    const row = this.db.prepare("SELECT * FROM guest_registrations WHERE reservation_id = ?").get(reservationId) as any
    if (!row) return null
    return {
      id: row.id,
      reservation_id: row.reservation_id,
      guest_id: row.guest_id,
      assigned_room_id: row.assigned_room_id,
      arrival_datetime: row.arrival_datetime,
      departure_date: row.departure_date,
      billing_arrangement: row.billing_arrangement,
      credit_card_type: row.credit_card_type || undefined,
      credit_card_masked: row.credit_card_masked || undefined,
      credit_card_expiry: row.credit_card_expiry || undefined,
      pre_auth_amount: Number(row.pre_auth_amount),
      pre_auth_receipt_no: row.pre_auth_receipt_no || undefined,
      accepted_terms: Boolean(row.accepted_terms),
      in_room_safe_acknowledged: Boolean(row.in_room_safe_acknowledged),
      non_smoking_agreed: Boolean(row.non_smoking_agreed),
      guest_digital_signature: row.guest_digital_signature,
      processed_by_agent_id: row.processed_by_agent_id,
      supervisor_verified_by: row.supervisor_verified_by || undefined,
      key_card_issued: Boolean(row.key_card_issued),
      created_at: row.created_at,
    }
  }
  listRegistrations(): any[] {
    const rows = this.db.prepare(`
      SELECT 
        gr.*,
        g.full_name as guest_name,
        g.passport_or_cnic as guest_cnic,
        g.contact_number as guest_phone,
        g.email as guest_email,
        g.nationality as guest_nationality,
        g.rank_or_designation as guest_rank,
        g.company_name as guest_organization,
        res.expected_arrival_time,
        res.logistics_requirements,
        r.room_number,
        r.room_type,
        r.floor,
        r.base_rate,
        res.booking_reference,
        res.check_in_date,
        res.check_out_date,
        res.total_nights,
        res.deposit_amount,
        f.id as folio_id,
        f.folio_number,
        f.outstanding_balance
      FROM guest_registrations gr
      JOIN guests g ON gr.guest_id = g.id
      JOIN rooms r ON gr.assigned_room_id = r.id
      JOIN reservations res ON gr.reservation_id = res.id
      LEFT JOIN guest_folios f ON f.reservation_id = res.id
      ORDER BY gr.arrival_datetime DESC
    `).all() as any[]

    return rows.map((row) => ({
      ...row,
      pre_auth_amount: Number(row.pre_auth_amount),
      base_rate: Number(row.base_rate),
      deposit_amount: Number(row.deposit_amount),
      outstanding_balance: row.outstanding_balance !== null ? Number(row.outstanding_balance) : 0,
      accepted_terms: Boolean(row.accepted_terms),
      in_room_safe_acknowledged: Boolean(row.in_room_safe_acknowledged),
      non_smoking_agreed: Boolean(row.non_smoking_agreed),
      key_card_issued: Boolean(row.key_card_issued),
    }))
  }

  getRegistrationById(id: string): any | null {
    const row = this.db.prepare(`
      SELECT 
        gr.*,
        g.full_name as guest_name,
        g.passport_or_cnic as guest_cnic,
        g.contact_number as guest_phone,
        g.email as guest_email,
        g.nationality as guest_nationality,
        g.rank_or_designation as guest_rank,
        g.company_name as guest_organization,
        res.expected_arrival_time,
        res.logistics_requirements,
        r.room_number,
        r.room_type,
        r.floor,
        r.base_rate,
        res.booking_reference,
        res.check_in_date,
        res.check_out_date,
        res.total_nights,
        res.deposit_amount,
        f.id as folio_id,
        f.folio_number,
        f.outstanding_balance
      FROM guest_registrations gr
      JOIN guests g ON gr.guest_id = g.id
      JOIN rooms r ON gr.assigned_room_id = r.id
      JOIN reservations res ON gr.reservation_id = res.id
      LEFT JOIN guest_folios f ON f.reservation_id = res.id
      WHERE gr.id = ?
    `).get(id) as any

    if (!row) return null

    return {
      ...row,
      pre_auth_amount: Number(row.pre_auth_amount),
      base_rate: Number(row.base_rate),
      deposit_amount: Number(row.deposit_amount),
      outstanding_balance: row.outstanding_balance !== null ? Number(row.outstanding_balance) : 0,
      accepted_terms: Boolean(row.accepted_terms),
      in_room_safe_acknowledged: Boolean(row.in_room_safe_acknowledged),
      non_smoking_agreed: Boolean(row.non_smoking_agreed),
      key_card_issued: Boolean(row.key_card_issued),
    }
  }
}
