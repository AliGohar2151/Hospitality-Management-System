export * from "@workspace/types"

export type ActiveModal =
  | "CHECK_IN"
  | "CHECK_OUT"
  | "RESERVATION_DETAILS"
  | "NEW_RESERVATION"
  | "ISSUE_KEY"
  | "RETURN_KEY"
  | "DEPOSIT_LUGGAGE"
  | "CLAIM_LUGGAGE"
  | "SCHEDULE_WAKE_UP"
  | "POST_CHARGE"
  | "SETTLE_FOLIO"
  | "PAID_OUT_VOUCHER"
  | "ALLOWANCE_VOUCHER"
  | "CASHIER_SHIFT"
  | null

export interface TapeChartFilterState {
  startDate: string
  daysCount: number
  roomTypeFilter?: string
  floorFilter?: number
}
