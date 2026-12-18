import { DatabaseSync } from "node:sqlite"
import crypto from "node:crypto"
import {
  BookingChannel,
  MealPlan,
  PaymentMethod,
  Reservation,
  ReservationAmendment,
  ReservationStatus,
  RoomType,
} from "@workspace/types"

export interface CreateReservationInput {
  guest: {
    title?: string
    full_name: string
    passport_or_cnic: string
    nationality: string
    date_of_birth?: string
    contact_number: string
    email: string
    permanent_address: string
    company_name?: string
    vip_status?: boolean
    special_notes?: string
  }
  assigned_room_id?: string | null
  room_type_requested: RoomType
  booking_channel: BookingChannel
  check_in_date: string // YYYY-MM-DD
  check_out_date: string // YYYY-MM-DD
  adults_count?: number
  children_count?: number
  agreed_room_rate: number
  meal_plan?: MealPlan
  deposit_amount?: number
  deposit_payment_method?: PaymentMethod | null
  special_requests?: string
  created_by_agent: string
}

export interface AmendReservationInput {
  new_status?: ReservationStatus;
  reservation_id: string
  new_arrival_date?: string
  new_departure_date?: string
  new_room_type?: RoomType
  new_rate?: number
  new_assigned_room_id?: string | null
  reason?: string
  processed_by_agent?: string
  supervisor_approval_name?: string
  guest_signature_present?: boolean
  guest?: {
    full_name?: string
    contact_number?: string
    email?: string
    passport_or_cnic?: string
    nationality?: string
    permanent_address?: string
    company_name?: string
    rank_or_designation?: string
  }
  meal_plan?: MealPlan
  special_requests?: string
  adults_count?: number
  children_count?: number
}

export interface CancelReservationInput {
  reservation_id: string
  reason: string
  processed_by_agent: string
  supervisor_approval_name: string
  cancellation_fee_applied?: boolean
  cancellation_fee_amount?: number
  guest_signature_present?: boolean
}

export class ReservationService {
  constructor(private db: DatabaseSync) {}

  generateBookingReference(): string {
    const today = new Date().toISOString().slice(0, 10).replace(/-/g, "")
    const randomHex = crypto.randomBytes(3).toString("hex").toUpperCase()
    return `GH-${today}-${randomHex}`
  }

  isRoomAvailable(roomId: string, checkInDate: string, checkOutDate: string, excludeReservationId?: string): boolean {
    let sql = `
      SELECT COUNT(*) as count 
      FROM reservations 
      WHERE assigned_room_id = ?
        AND status IN ('CONFIRMED', 'CHECKED_IN')
        AND check_in_date < ?
        AND check_out_date > ?
    `
    const params: string[] = [roomId, checkOutDate, checkInDate]
    if (excludeReservationId) {
      sql += " AND id != ?"
      params.push(excludeReservationId)
    }

    const row = this.db.prepare(sql).get(...params) as any
    return row.count === 0
  }

  createReservation(input: CreateReservationInput): Reservation {
    const checkIn = new Date(input.check_in_date)
    const checkOut = new Date(input.check_out_date)
    const diffTime = checkOut.getTime() - checkIn.getTime()
    const totalNights = Math.max(1, Math.round(diffTime / (1000 * 60 * 60 * 24)))

    if (totalNights <= 0) {
      throw new Error("Check-out date must be strictly after check-in date.")
    }

    if (input.assigned_room_id) {
      const available = this.isRoomAvailable(input.assigned_room_id, input.check_in_date, input.check_out_date)
      if (!available) {
        throw new Error(`Room is already booked for the selected date range.`)
      }
    }

    // 1. Find or create guest
    let guestId: string
    const existingGuest = this.db
      .prepare("SELECT id FROM guests WHERE passport_or_cnic = ? OR email = ?")
      .get(input.guest.passport_or_cnic, input.guest.email) as any

    const now = new Date().toISOString()

    if (existingGuest) {
      guestId = existingGuest.id
      this.db
        .prepare(
          `UPDATE guests SET 
            full_name = ?, contact_number = ?, permanent_address = ?,
            company_name = COALESCE(?, company_name), updated_at = ?
          WHERE id = ?`
        )
        .run(
          input.guest.full_name,
          input.guest.contact_number,
          input.guest.permanent_address,
          input.guest.company_name || null,
          now,
          guestId
        )
    } else {
      guestId = crypto.randomUUID()
      this.db
        .prepare(
          `INSERT INTO guests (
            id, title, full_name, passport_or_cnic, nationality,
            date_of_birth, contact_number, email, permanent_address,
            company_name, vip_status, special_notes, created_at, updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
        )
        .run(
          guestId,
          input.guest.title || null,
          input.guest.full_name,
          input.guest.passport_or_cnic,
          input.guest.nationality,
          input.guest.date_of_birth || null,
          input.guest.contact_number,
          input.guest.email,
          input.guest.permanent_address,
          input.guest.company_name || null,
          input.guest.vip_status ? 1 : 0,
          input.guest.special_notes || null,
          now,
          now
        )
    }

    // 2. Create reservation
    const reservationId = crypto.randomUUID()
    const bookingRef = this.generateBookingReference()
    const totalAccommodationCharge = input.agreed_room_rate * totalNights

    this.db
      .prepare(
        `INSERT INTO reservations (
          id, booking_reference, guest_id, assigned_room_id, room_type_requested,
          booking_channel, booking_date, check_in_date, check_out_date,
          total_nights, adults_count, children_count, agreed_room_rate,
          total_accommodation_charge, meal_plan, deposit_amount,
          deposit_payment_method, special_requests, status,
          created_by_agent, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'CONFIRMED', ?, ?, ?)`
      )
      .run(
        reservationId,
        bookingRef,
        guestId,
        input.assigned_room_id || null,
        input.room_type_requested,
        input.booking_channel,
        now.slice(0, 10),
        input.check_in_date,
        input.check_out_date,
        totalNights,
        input.adults_count ?? 1,
        input.children_count ?? 0,
        input.agreed_room_rate,
        totalAccommodationCharge,
        input.meal_plan || "EP",
        input.deposit_amount ?? 0,
        input.deposit_payment_method || null,
        input.special_requests || null,
        input.created_by_agent,
        now,
        now
      )

    return this.getReservationById(reservationId)!
  }

  getReservationById(id: string): Reservation | null {
    const row = this.db.prepare("SELECT * FROM reservations WHERE id = ?").get(id) as any
    if (!row) return null

    const res = this.mapReservation(row)
    const guestRow = this.db.prepare("SELECT * FROM guests WHERE id = ?").get(res.guest_id) as any
    if (guestRow) {
      res.guest = {
        id: guestRow.id,
        title: guestRow.title || undefined,
        full_name: guestRow.full_name,
        passport_or_cnic: guestRow.passport_or_cnic,
        nationality: guestRow.nationality,
        date_of_birth: guestRow.date_of_birth || undefined,
        contact_number: guestRow.contact_number,
        email: guestRow.email,
        permanent_address: guestRow.permanent_address,
        company_name: guestRow.company_name || undefined,
        rank_or_designation: guestRow.rank_or_designation || undefined,
        vip_status: Boolean(guestRow.vip_status),
        special_notes: guestRow.special_notes || undefined,
        created_at: guestRow.created_at,
        updated_at: guestRow.updated_at,
      }
    }

    if (res.assigned_room_id) {
      const roomRow = this.db.prepare("SELECT * FROM rooms WHERE id = ?").get(res.assigned_room_id) as any
      if (roomRow) {
        res.room = {
          id: roomRow.id,
          room_number: roomRow.room_number,
          floor: roomRow.floor,
          room_type: roomRow.room_type,
          base_rate: Number(roomRow.base_rate),
          max_occupancy_adults: roomRow.max_occupancy_adults,
          max_occupancy_children: roomRow.max_occupancy_children,
          pms_status: roomRow.pms_status,
          features: JSON.parse(roomRow.features || "[]"),
          created_at: roomRow.created_at,
          updated_at: roomRow.updated_at,
        }
      }
    }

    return res
  }

  listReservations(filters?: {
    status?: ReservationStatus
    startDate?: string
    endDate?: string
    guestName?: string
  }): Reservation[] {
    let sql = `
      SELECT r.* 
      FROM reservations r
      JOIN guests g ON g.id = r.guest_id
      WHERE 1=1
    `
    const params: (string | number)[] = []

    if (filters?.status) {
      sql += " AND r.status = ?"
      params.push(filters.status)
    }
    if (filters?.startDate) {
      sql += " AND r.check_out_date >= ?"
      params.push(filters.startDate)
    }
    if (filters?.endDate) {
      sql += " AND r.check_in_date <= ?"
      params.push(filters.endDate)
    }
    if (filters?.guestName) {
      sql += " AND g.full_name LIKE ?"
      params.push(`%${filters.guestName}%`)
    }

    sql += " ORDER BY r.check_in_date ASC, r.created_at DESC"
    const rows = this.db.prepare(sql).all(...params) as any[]
    return rows.map((r) => this.getReservationById(r.id)!)
  }

  // Form 3: Modification / Amendment Slip
  amendReservation(input: AmendReservationInput): { reservation: Reservation; amendment: ReservationAmendment } {
    const current = this.getReservationById(input.reservation_id)
    if (!current) {
      throw new Error(`Reservation '${input.reservation_id}' not found.`)
    }
    if (current.status === "CHECKED_OUT") {
      throw new Error(`Cannot amend reservation with status 'CHECKED_OUT'. The stay has already concluded.`)
    }

    const newArrival = input.new_arrival_date || current.check_in_date
    const newDeparture = input.new_departure_date || current.check_out_date
    const newRoomType = input.new_room_type || current.room_type_requested
    const newRate = input.new_rate !== undefined ? input.new_rate : current.agreed_room_rate
    const assignedRoomId = input.new_assigned_room_id !== undefined ? input.new_assigned_room_id : current.assigned_room_id

    const checkIn = new Date(newArrival)
    const checkOut = new Date(newDeparture)
    const totalNights = Math.max(1, Math.round((checkOut.getTime() - checkIn.getTime()) / (1000 * 60 * 60 * 24)))

    if (assignedRoomId) {
      const isAvailable = this.isRoomAvailable(assignedRoomId, newArrival, newDeparture, current.id)
      if (!isAvailable) {
        throw new Error("Assigned room is not available for the updated dates.")
      }
    }

    const totalAccomCharge = newRate * totalNights
    const now = new Date().toISOString()
    const amendmentId = crypto.randomUUID()

    const reason = input.reason || "Reservation details modified"
    const processedBy = input.processed_by_agent || "Front Desk Agent"
    const supervisor = input.supervisor_approval_name || "Duty Manager"

    // Update guest record if guest data provided
    if (input.guest && current.guest_id) {
      this.db
        .prepare(
          `UPDATE guests SET
            full_name = COALESCE(?, full_name),
            contact_number = COALESCE(?, contact_number),
            email = COALESCE(?, email),
            passport_or_cnic = COALESCE(?, passport_or_cnic),
            nationality = COALESCE(?, nationality),
            permanent_address = COALESCE(?, permanent_address),
            updated_at = ?
          WHERE id = ?`
        )
        .run(
          input.guest.full_name || null,
          input.guest.contact_number || null,
          input.guest.email || null,
          input.guest.passport_or_cnic || null,
          input.guest.nationality || null,
          input.guest.permanent_address || null,
          now,
          current.guest_id
        )
    }

    // Record Amendment slip
    this.db
      .prepare(
        `INSERT INTO reservation_amendments (
          id, reservation_id, transaction_type, processing_date, processed_by_agent,
          original_arrival_date, original_departure_date, original_room_type, original_rate,
          new_arrival_date, new_departure_date, new_room_type, new_rate,
          reason, cancellation_fee_applied, cancellation_fee_amount,
          supervisor_approval_name, guest_signature_present, created_at
        ) VALUES (?, ?, 'MODIFICATION', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 0, ?, ?, ?)`
      )
      .run(
        amendmentId,
        current.id,
        now.slice(0, 10),
        processedBy,
        current.check_in_date,
        current.check_out_date,
        current.room_type_requested,
        current.agreed_room_rate,
        newArrival,
        newDeparture,
        newRoomType,
        newRate,
        reason,
        supervisor,
        input.guest_signature_present ? 1 : 0,
        now
      )

    const targetStatus = input.new_status || current.status;
    // Update reservation
    const newMealPlan = input.meal_plan || current.meal_plan || "EP"
    const newSpecialReq = input.special_requests !== undefined ? input.special_requests : current.special_requests
    const newAdults = input.adults_count !== undefined ? input.adults_count : current.adults_count
    const newChildren = input.children_count !== undefined ? input.children_count : current.children_count

    this.db
      .prepare(
        `UPDATE reservations SET
          status = ?, check_in_date = ?, check_out_date = ?, total_nights = ?,
          room_type_requested = ?, agreed_room_rate = ?, total_accommodation_charge = ?,
          assigned_room_id = ?, meal_plan = ?, special_requests = ?,
          adults_count = ?, children_count = ?, updated_at = ?
        WHERE id = ?`
      )
      .run(
        targetStatus,
        newArrival,
        newDeparture,
        totalNights,
        newRoomType,
        newRate,
        totalAccomCharge,
        assignedRoomId,
        newMealPlan,
        (newSpecialReq ?? null),
        newAdults,
        newChildren,
        now,
        current.id
      )

    const updatedRes = this.getReservationById(current.id)!
    const amendment = this.db.prepare("SELECT * FROM reservation_amendments WHERE id = ?").get(amendmentId) as any

    return {
      reservation: updatedRes,
      amendment: {
        id: amendment.id,
        reservation_id: amendment.reservation_id,
        transaction_type: amendment.transaction_type,
        processing_date: amendment.processing_date,
        processed_by_agent: amendment.processed_by_agent,
        original_arrival_date: amendment.original_arrival_date,
        original_departure_date: amendment.original_departure_date,
        original_room_type: amendment.original_room_type,
        original_rate: Number(amendment.original_rate),
        new_arrival_date: amendment.new_arrival_date || undefined,
        new_departure_date: amendment.new_departure_date || undefined,
        new_room_type: amendment.new_room_type || undefined,
        new_rate: amendment.new_rate ? Number(amendment.new_rate) : undefined,
        reason: amendment.reason,
        cancellation_fee_applied: Boolean(amendment.cancellation_fee_applied),
        cancellation_fee_amount: Number(amendment.cancellation_fee_amount),
        supervisor_approval_name: amendment.supervisor_approval_name,
        guest_signature_present: Boolean(amendment.guest_signature_present),
        created_at: amendment.created_at,
      },
    }
  }

  // Form 3: Cancellation Slip
  cancelReservation(input: CancelReservationInput): { reservation: Reservation; cancellationSlip: ReservationAmendment } {
    const current = this.getReservationById(input.reservation_id)
    if (!current) {
      throw new Error(`Reservation '${input.reservation_id}' not found.`)
    }
    if (current.status !== "CONFIRMED") {
      throw new Error(`Cannot cancel reservation with status '${current.status}'.`)
    }

    const now = new Date().toISOString()
    const amendmentId = crypto.randomUUID()
    const feeApplied = input.cancellation_fee_applied ? 1 : 0
    const feeAmount = input.cancellation_fee_amount ?? 0

    // Record Cancellation slip
    this.db
      .prepare(
        `INSERT INTO reservation_amendments (
          id, reservation_id, transaction_type, processing_date, processed_by_agent,
          original_arrival_date, original_departure_date, original_room_type, original_rate,
          reason, cancellation_fee_applied, cancellation_fee_amount,
          supervisor_approval_name, guest_signature_present, created_at
        ) VALUES (?, ?, 'CANCELLATION', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        amendmentId,
        current.id,
        now.slice(0, 10),
        input.processed_by_agent,
        current.check_in_date,
        current.check_out_date,
        current.room_type_requested,
        current.agreed_room_rate,
        input.reason,
        feeApplied,
        feeAmount,
        input.supervisor_approval_name,
        input.guest_signature_present ? 1 : 0,
        now
      )

    // Update reservation status to CANCELLED
    this.db
      .prepare("UPDATE reservations SET status = 'CANCELLED', updated_at = ? WHERE id = ?")
      .run(now, current.id)

    const updatedRes = this.getReservationById(current.id)!
    const slip = this.db.prepare("SELECT * FROM reservation_amendments WHERE id = ?").get(amendmentId) as any

    return {
      reservation: updatedRes,
      cancellationSlip: {
        id: slip.id,
        reservation_id: slip.reservation_id,
        transaction_type: slip.transaction_type,
        processing_date: slip.processing_date,
        processed_by_agent: slip.processed_by_agent,
        original_arrival_date: slip.original_arrival_date,
        original_departure_date: slip.original_departure_date,
        original_room_type: slip.original_room_type,
        original_rate: Number(slip.original_rate),
        reason: slip.reason,
        cancellation_fee_applied: Boolean(slip.cancellation_fee_applied),
        cancellation_fee_amount: Number(slip.cancellation_fee_amount),
        supervisor_approval_name: slip.supervisor_approval_name,
        guest_signature_present: Boolean(slip.guest_signature_present),
        created_at: slip.created_at,
      },
    }
  }

  private mapReservation(row: any): Reservation {
    return {
      id: row.id,
      booking_reference: row.booking_reference,
      guest_id: row.guest_id,
      assigned_room_id: row.assigned_room_id || null,
      room_type_requested: row.room_type_requested,
      booking_channel: row.booking_channel,
      booking_date: row.booking_date,
      check_in_date: row.check_in_date,
      check_out_date: row.check_out_date,
      total_nights: row.total_nights,
      adults_count: row.adults_count,
      children_count: row.children_count,
      agreed_room_rate: Number(row.agreed_room_rate),
      total_accommodation_charge: Number(row.total_accommodation_charge),
      meal_plan: row.meal_plan,
      deposit_amount: Number(row.deposit_amount),
      deposit_payment_method: row.deposit_payment_method || null,
      expected_arrival_time: row.expected_arrival_time || undefined,
      booked_by_name: row.booked_by_name || undefined,
      booker_contact: row.booker_contact || undefined,
      logistics_requirements: row.logistics_requirements || undefined,
      guarantee_type: row.guarantee_type || undefined,
      deposit_receipt_no: row.deposit_receipt_no || undefined,
      special_requests: row.special_requests || undefined,
      status: row.status,
      actual_check_in_at: row.actual_check_in_at || undefined,
      actual_check_out_at: row.actual_check_out_at || undefined,
      created_by_agent: row.created_by_agent,
      created_at: row.created_at,
      updated_at: row.updated_at,
    }
  }
}
