import { DatabaseSync } from "node:sqlite"
import { ExecutiveKpiSummary } from "@workspace/types"

export class KpiService {
  constructor(private db: DatabaseSync) {}

  getExecutiveKpis(businessDate?: string): ExecutiveKpiSummary {
    const today = businessDate || new Date().toISOString().slice(0, 10)

    // Total rooms & breakdowns by PMS status
    const roomCounts = this.db
      .prepare(
        `SELECT 
          COUNT(*) as total,
          SUM(CASE WHEN pms_status IN ('OC', 'OD') THEN 1 ELSE 0 END) as occupied,
          SUM(CASE WHEN pms_status = 'VC' THEN 1 ELSE 0 END) as vacant_clean,
          SUM(CASE WHEN pms_status = 'VD' THEN 1 ELSE 0 END) as vacant_dirty,
          SUM(CASE WHEN pms_status = 'OOO' THEN 1 ELSE 0 END) as out_of_order
        FROM rooms`
      )
      .get() as any

    const totalRooms = Number(roomCounts.total) || 0
    const occupiedRooms = Number(roomCounts.occupied) || 0
    const vacantCleanRooms = Number(roomCounts.vacant_clean) || 0
    const vacantDirtyRooms = Number(roomCounts.vacant_dirty) || 0
    const outOfOrderRooms = Number(roomCounts.out_of_order) || 0

    const occupancyPercent = totalRooms > 0 ? (occupiedRooms / totalRooms) * 100 : 0

    // In-house guests and room revenue from active check-ins
    const inHouseRes = this.db
      .prepare(
        `SELECT 
          COALESCE(SUM(adults_count + children_count), 0) as guests,
          COALESCE(SUM(agreed_room_rate), 0) as revenue
        FROM reservations 
        WHERE status = 'CHECKED_IN'`
      )
      .get() as any

    const inHouseGuests = Number(inHouseRes.guests) || 0
    const totalRevenue = Number(inHouseRes.revenue) || 0
    const averageDailyRate = occupiedRooms > 0 ? totalRevenue / occupiedRooms : 0
    const revPar = totalRooms > 0 ? totalRevenue / totalRooms : 0

    // Arrivals and Departures today
    const arrCount = this.db
      .prepare("SELECT COUNT(*) as count FROM reservations WHERE check_in_date = ? AND status != 'CANCELLED'")
      .get(today) as any
    const depCount = this.db
      .prepare("SELECT COUNT(*) as count FROM reservations WHERE check_out_date = ? AND status != 'CANCELLED'")
      .get(today) as any

    return {
      businessDate: today,
      totalRooms,
      occupiedRooms,
      vacantCleanRooms,
      vacantDirtyRooms,
      outOfOrderRooms,
      occupancyPercent: Math.round(occupancyPercent * 10) / 10,
      inHouseGuests,
      arrivalsToday: Number(arrCount.count) || 0,
      departuresToday: Number(depCount.count) || 0,
      averageDailyRate: Math.round(averageDailyRate * 100) / 100,
      revPar: Math.round(revPar * 100) / 100,
    }
  }
}
