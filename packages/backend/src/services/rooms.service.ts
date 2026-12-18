import { DatabaseSync } from "node:sqlite"
import { PmsStatus, Room, RoomType } from "@workspace/types"
import crypto from "node:crypto"

export interface RoomRackSlipDTO {
  roomId: string
  roomNumber: string
  floor: number
  roomType: RoomType
  pmsStatus: PmsStatus
  baseRate: number
  guestName?: string
  checkInDate?: string
  checkOutDate?: string
  adultsCount?: number
  childrenCount?: number
  mealPlan?: string
  folioStatus?: string
  outstandingBalance?: number
  reservationId?: string
  folioId?: string
}

export class RoomService {
  constructor(private db: DatabaseSync) {}

  listRooms(filters?: { status?: PmsStatus; floor?: number; roomType?: RoomType }): Room[] {
    let sql = "SELECT * FROM rooms WHERE 1=1"
    const params: (string | number)[] = []

    if (filters?.status) {
      sql += " AND pms_status = ?"
      params.push(filters.status)
    }
    if (filters?.floor !== undefined) {
      sql += " AND floor = ?"
      params.push(filters.floor)
    }
    if (filters?.roomType) {
      sql += " AND room_type = ?"
      params.push(filters.roomType)
    }

    sql += " ORDER BY floor ASC, room_number ASC"
    const rows = this.db.prepare(sql).all(...params) as any[]

    return rows.map(this.mapRoom)
  }

  getRoomById(id: string): Room | null {
    const row = this.db.prepare("SELECT * FROM rooms WHERE id = ?").get(id) as any
    return row ? this.mapRoom(row) : null
  }

  getRoomByNumber(roomNumber: string): Room | null {
    const row = this.db.prepare("SELECT * FROM rooms WHERE room_number = ?").get(roomNumber) as any
    return row ? this.mapRoom(row) : null
  }

  createRoom(data: {
    room_number: string
    floor: number
    room_type: RoomType
    base_rate: number
    max_occupancy_adults?: number
    max_occupancy_children?: number
    pms_status?: PmsStatus
    features?: string[]
  }): Room {
    const id = crypto.randomUUID()
    const now = new Date().toISOString()
    const pms_status = data.pms_status || "VC"
    const featuresJson = JSON.stringify(data.features || [])

    this.db
      .prepare(
        `INSERT INTO rooms (
          id, room_number, floor, room_type, base_rate,
          max_occupancy_adults, max_occupancy_children, pms_status,
          features, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        id,
        data.room_number,
        data.floor,
        data.room_type,
        data.base_rate,
        data.max_occupancy_adults ?? 2,
        data.max_occupancy_children ?? 1,
        pms_status,
        featuresJson,
        now,
        now
      )

    return this.getRoomById(id)!
  }

  updateRoomStatus(roomId: string, newStatus: PmsStatus): Room {
    const now = new Date().toISOString()
    const result = this.db
      .prepare("UPDATE rooms SET pms_status = ?, updated_at = ? WHERE id = ?")
      .run(newStatus, now, roomId)

    if (result.changes === 0) {
      throw new Error(`Room with id '${roomId}' not found.`)
    }

    return this.getRoomById(roomId)!
  }

  // Individual Form 1: Live Room Rack Slip with occupancy & guest synchronization
  getRoomRack(): RoomRackSlipDTO[] {
    const sql = `
      SELECT 
        r.id as roomId,
        r.room_number as roomNumber,
        r.floor,
        r.room_type as roomType,
        r.pms_status as pmsStatus,
        r.base_rate as baseRate,
        g.full_name as guestName,
        res.id as reservationId,
        res.check_in_date as checkInDate,
        res.check_out_date as checkOutDate,
        res.adults_count as adultsCount,
        res.children_count as childrenCount,
        res.meal_plan as mealPlan,
        f.id as folioId,
        f.status as folioStatus,
        f.outstanding_balance as outstandingBalance
      FROM rooms r
      LEFT JOIN reservations res ON res.assigned_room_id = r.id AND res.status = 'CHECKED_IN'
      LEFT JOIN guests g ON g.id = res.guest_id
      LEFT JOIN guest_folios f ON f.reservation_id = res.id AND f.status = 'OPEN'
      ORDER BY r.floor ASC, r.room_number ASC
    `
    const rows = this.db.prepare(sql).all() as any[]
    return rows.map((row) => ({
      roomId: row.roomId,
      roomNumber: row.roomNumber,
      floor: row.floor,
      roomType: row.roomType,
      pmsStatus: row.pmsStatus,
      baseRate: Number(row.baseRate),
      guestName: row.guestName || undefined,
      reservationId: row.reservationId || undefined,
      checkInDate: row.checkInDate || undefined,
      checkOutDate: row.checkOutDate || undefined,
      adultsCount: row.adultsCount ?? undefined,
      childrenCount: row.childrenCount ?? undefined,
      mealPlan: row.mealPlan || undefined,
      folioId: row.folioId || undefined,
      folioStatus: row.folioStatus || undefined,
      outstandingBalance: row.outstandingBalance !== null ? Number(row.outstandingBalance) : undefined,
    }))
  }

  // Tape Chart Matrix query for a specific date window
  getTapeChartMatrix(startDate: string, daysCount: number = 14) {
    const start = new Date(startDate)
    const dates: string[] = []
    for (let i = 0; i < daysCount; i++) {
      const d = new Date(start)
      d.setDate(d.getDate() + i)
      dates.push(d.toISOString().slice(0, 10))
    }
    const endDate = dates[dates.length - 1] || startDate

    const rooms = this.listRooms()

    // Fetch overlapping bookings
    const bookingsSql = `
      SELECT 
        res.id,
        res.booking_reference,
        res.assigned_room_id,
        res.guest_id,
        res.check_in_date,
        res.check_out_date,
        res.total_nights,
        res.status,
        res.room_type_requested,
        res.agreed_room_rate,
        res.meal_plan,
        g.full_name as guest_name,
        g.contact_number,
        g.email
      FROM reservations res
      JOIN guests g ON g.id = res.guest_id
      WHERE res.assigned_room_id IS NOT NULL
        AND res.status IN ('CONFIRMED', 'CHECKED_IN')
        AND res.check_in_date < ?
        AND res.check_out_date > ?
    `
    // Next day of end date for strict interval intersection
    const nextDay = new Date(endDate)
    nextDay.setDate(nextDay.getDate() + 1)
    const nextDayStr = nextDay.toISOString().slice(0, 10)

    const bookings = this.db.prepare(bookingsSql).all(nextDayStr, startDate) as any[]

    return {
      startDate,
      endDate,
      dates,
      rooms,
      bookings: bookings.map((b) => ({
        id: b.id,
        bookingReference: b.booking_reference,
        roomId: b.assigned_room_id,
        guestId: b.guest_id,
        guestName: b.guest_name,
        contactNumber: b.contact_number,
        email: b.email,
        checkInDate: b.check_in_date,
        checkOutDate: b.check_out_date,
        totalNights: b.total_nights,
        status: b.status,
        roomType: b.room_type_requested,
        rate: Number(b.agreed_room_rate),
        mealPlan: b.meal_plan,
      })),
    }
  }

  private mapRoom(row: any): Room {
    return {
      id: row.id,
      room_number: row.room_number,
      floor: row.floor,
      room_type: row.room_type,
      base_rate: Number(row.base_rate),
      max_occupancy_adults: row.max_occupancy_adults,
      max_occupancy_children: row.max_occupancy_children,
      pms_status: row.pms_status,
      features: JSON.parse(row.features || "[]"),
      created_at: row.created_at,
      updated_at: row.updated_at,
    }
  }
}
