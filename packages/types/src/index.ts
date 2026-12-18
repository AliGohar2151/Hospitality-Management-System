// ============================================================================
// GRAND HOTEL & RESORT — ENTERPRISE SHARED DOMAIN TYPES
// ============================================================================

export type RoomType =
  | "STANDARD_SINGLE"
  | "DELUXE_DOUBLE"
  | "EXECUTIVE_SUITE"
  | "TWIN"

export type PmsStatus =
  | "VC"  // Vacant Clean: Room is inspected and ready to be assigned
  | "VD"  // Vacant Dirty: Checked out, requires housekeeping cleaning
  | "OC"  // Occupied Clean: Guest in-house, serviced by housekeeping
  | "OD"  // Occupied Dirty: Guest in-house, awaiting daily service
  | "OOO" // Out of Order: Blocked for maintenance/repairs

export interface Room {
  id: string
  room_number: string
  floor: number
  room_type: RoomType
  base_rate: number
  max_occupancy_adults: number
  max_occupancy_children: number
  pms_status: PmsStatus
  features: string[]
  created_at: string
  updated_at: string
}

export interface Guest {
  id: string
  title?: string
  full_name: string
  passport_or_cnic: string
  nationality: string
  date_of_birth?: string
  contact_number: string
  email: string
  permanent_address: string
  company_name?: string
  rank_or_designation?: string
  vip_status: boolean
  special_notes?: string
  created_at: string
  updated_at: string
}

export type BookingChannel =
  | "DIRECT_WALK_IN"
  | "PHONE"
  | "EMAIL"
  | "OFFICIAL_WEBSITE"
  | "OTA"
  | "CORPORATE"

export type MealPlan =
  | "EP"  // European Plan: Room Only
  | "CP"  // Continental Plan: Bed & Breakfast
  | "MAP" // Modified American Plan: Half Board (Breakfast + Dinner)
  | "AP"  // American Plan: Full Board / All Inclusive

export type PaymentMethod =
  | "CASH"
  | "CREDIT_CARD"
  | "BANK_TRANSFER"
  | "COMPANY_ACCOUNT"

export type ReservationStatus =
  | "CONFIRMED"
  | "CHECKED_IN"
  | "CHECKED_OUT"
  | "CANCELLED"
  | "NO_SHOW"

export interface Reservation {
  id: string
  booking_reference: string
  guest_id: string
  assigned_room_id: string | null
  room_type_requested: RoomType
  booking_channel: BookingChannel
  booking_date: string
  check_in_date: string
  check_out_date: string
  total_nights: number
  adults_count: number
  children_count: number
  agreed_room_rate: number
  total_accommodation_charge: number
  meal_plan: MealPlan
  deposit_amount: number
  deposit_payment_method: PaymentMethod | null
  expected_arrival_time?: string
  booked_by_name?: string
  booker_contact?: string
  logistics_requirements?: string
  guarantee_type?: "ADVANCE_DEPOSIT" | "OFFICIAL_LETTER_SIGNAL" | "CARD_GUARANTEE"
  deposit_receipt_no?: string
  special_requests?: string
  status: ReservationStatus
  actual_check_in_at?: string
  actual_check_out_at?: string
  created_by_agent: string
  created_at: string
  updated_at: string
  // Joins
  guest?: Guest
  room?: Room
}

export interface ReservationAmendment {
  id: string
  reservation_id: string
  transaction_type: "MODIFICATION" | "CANCELLATION"
  processing_date: string
  processed_by_agent: string
  original_arrival_date: string
  original_departure_date: string
  original_room_type: string
  original_rate: number
  new_arrival_date?: string
  new_departure_date?: string
  new_room_type?: string
  new_rate?: number
  reason: string
  cancellation_fee_applied: boolean
  cancellation_fee_amount: number
  supervisor_approval_name: string
  guest_signature_present: boolean
  created_at: string
}

export type BillingArrangement =
  | "DIRECT_GUEST"
  | "COMPANY_ACCOUNT"
  | "OTA_PREPAID_VCC"

export interface GuestRegistration {
  id: string
  reservation_id: string
  guest_id: string
  assigned_room_id: string
  arrival_datetime: string
  departure_date: string
  billing_arrangement: BillingArrangement
  credit_card_type?: string
  credit_card_masked?: string
  credit_card_expiry?: string
  pre_auth_amount: number
  pre_auth_receipt_no?: string
  accepted_terms: boolean
  in_room_safe_acknowledged: boolean
  non_smoking_agreed: boolean
  guest_digital_signature: string
  processed_by_agent_id: string
  supervisor_verified_by?: string
  key_card_issued: boolean
  purpose_of_visit?: "TRAINING_COURSE" | "OFFICIAL_DUTY" | "CONFERENCE" | "OTHER"
  vehicle_registration_no?: string
  rank_or_designation?: string
  organization_or_company?: string
  created_at: string
}

export type KeyType = "ROOM_KEY" | "MASTER" | "SUB_MASTER" | "SECTION_MASTER"
export type KeyStatus = "ISSUED" | "RETURNED" | "LOST" | "DAMAGED"

export interface KeyLogEntry {
  id: string
  key_id: string
  key_type: KeyType
  room_id?: string
  issued_to_name: string
  department_or_guest: string
  time_out: string
  issued_by_agent: string
  time_in?: string
  returned_to_agent?: string
  status: KeyStatus
  remarks_or_incidents?: string
  security_supervisor_review_date?: string
  created_at: string
  updated_at: string
}

export type LuggageStatus = "STORED" | "RETRIEVED" | "UNCLAIMED_DISPOSED"

export interface LeftLuggageTag {
  id: string
  claim_check_number: string
  guest_name: string
  room_number?: string
  number_of_pieces: number
  storage_location_rack: string
  date_time_deposited: string
  received_by_bellman: string
  condition_notes?: string
  date_time_retrieved?: string
  released_by_bellman?: string
  guest_signature_on_claim?: string
  status: LuggageStatus
  created_at: string
  updated_at: string
}

export type ShiftType = "MORNING" | "EVENING" | "NIGHT_AUDIT"
export type WakeUpStatus = "PENDING" | "COMPLETED" | "RING_BACK" | "FAILED" | "CANCELLED"

export interface WakeUpCall {
  id: string
  target_date: string
  shift: ShiftType
  room_id: string
  room_number?: string
  guest_name: string
  requested_time: string
  execution_time?: string
  status: WakeUpStatus
  executed_by_staff?: string
  remarks?: string
  duty_manager_signoff?: string
  created_at: string
  updated_at: string
}

export type FolioStatus = "OPEN" | "SETTLED" | "TRANSFERRED"

export type FolioCategory =
  | "ROOM_CHARGE"
  | "FOOD_AND_BEVERAGE"
  | "LAUNDRY"
  | "TELEPHONE"
  | "TRANSPORT_PAIDOUT"
  | "MISC_SERVICE"
  | "TAX_AND_SERVICE_FEE"
  | "ADVANCE_DEPOSIT"
  | "PAYMENT"
  | "ALLOWANCE_REBATE"

export interface FolioTransaction {
  id: string
  folio_id: string
  date_time: string
  voucher_reference?: string
  category: FolioCategory
  description: string
  type: "DEBIT" | "CREDIT"
  amount: number
  cashier_id: string
  payment_method?: PaymentMethod
  created_at: string
}

export interface GuestFolio {
  id: string
  folio_number: string
  reservation_id: string
  guest_id: string
  room_id: string
  cashier_id: string
  status: FolioStatus
  total_charges: number
  total_credits: number
  outstanding_balance: number
  settled_at?: string
  settlement_payment_method?: PaymentMethod
  guest_signature_on_checkout?: string
  created_at: string
  updated_at: string
  // Joins
  transactions?: FolioTransaction[]
  guest?: Guest
  room?: Room
}

export type PaidOutVoucherType = "PAID_OUT" | "MISC_SERVICE_CHARGE"

export interface PaidOutVoucher {
  id: string
  voucher_number: string
  voucher_type: PaidOutVoucherType
  date_time: string
  guest_name: string
  room_number: string
  service_description: string
  vendor_or_payee: string
  amount: number
  billing_instruction: "POST_TO_FOLIO" | "PAID_DIRECT_CASH"
  folio_id?: string
  disbursed_by_cashier: string
  guest_signature_acknowledged: boolean
  created_at: string
}

export type AllowanceAdjustmentType =
  | "RATE_CORRECTION"
  | "SERVICE_REFUND"
  | "MANAGERIAL_DISCOUNT"
  | "CHARGE_REVERSAL"

export interface AllowanceRebateVoucher {
  id: string
  voucher_number: string
  date: string
  guest_name: string
  room_number: string
  folio_id: string
  original_charge_reference: string
  original_amount: number
  adjustment_type: AllowanceAdjustmentType
  allowance_amount: number
  detailed_reason: string
  prepared_by_agent: string
  approved_by_manager: string
  created_at: string
}

export interface CashierShiftReport {
  id: string
  date: string
  shift: ShiftType
  cashier_name: string
  drawer_starting_float: number
  total_cash_collected: number
  total_credit_card_settlements: number
  total_foreign_currency_exchange: number
  total_paid_out_vouchers: number
  expected_drawer_balance: number
  actual_physical_drawer_count: number
  over_short_variance: number
  cashier_signed: boolean
  duty_manager_signoff: string
  created_at: string
}

export interface HousekeepingDiscrepancy {
  id: string
  report_date: string
  shift: "MORNING" | "EVENING"
  room_id: string
  room_number: string
  front_office_pms_status: PmsStatus
  housekeeping_physical_status: PmsStatus
  discrepancy_found: boolean
  resolution_action_taken?: string
  prepared_by: string
  verified_by?: string
  resolved_by?: string
  resolved_at?: string
  status: "OPEN" | "RESOLVED"
  created_at: string
}

export type MaintenancePriority = "ROUTINE" | "URGENT" | "EMERGENCY"
export type MaintenanceCategory =
  | "HVAC"
  | "PLUMBING"
  | "ELECTRICAL"
  | "FURNITURE_FIXTURE"
  | "OTHER"

export interface MaintenanceWorkOrder {
  id: string
  work_order_number: string
  date_time: string
  requested_by_agent: string
  room_id?: string
  room_number?: string
  asset_id?: string
  location: string
  priority_level: MaintenancePriority
  category: MaintenanceCategory
  issue_description: string
  assigned_technician?: string
  time_dispatched?: string
  time_completed?: string
  action_taken?: string
  parts_used?: string
  cost_pkr?: number
  technician_signature?: string
  front_desk_acceptance?: string
  status: "OPEN" | "IN_PROGRESS" | "COMPLETED" | "CANCELLED"
  created_at: string
  updated_at: string
}

export interface FrontOfficeLogBookEntry {
  id: string
  date: string
  outgoing_shift: ShiftType
  incoming_shift: ShiftType
  duty_manager_on_duty: string
  vip_arrivals_and_requests?: string
  pending_issues_and_adjustments?: string
  operational_and_security_incidents?: string
  handed_over_by: string
  handed_over_time: string
  taken_over_by: string
  taken_over_time: string
  created_at: string
}

export interface NightAuditRun {
  id: string
  audit_date: string
  run_timestamp: string
  auditor_name: string
  total_rooms: number
  occupied_rooms: number
  occupancy_rate_percent: number
  total_room_revenue: number
  average_daily_rate: number
  rev_par: number
  total_arrivals: number
  total_departures: number
  total_in_house_guests: number
  total_charges_posted: number
  trial_balance_status: "BALANCED" | "OUT_OF_BALANCE"
  notes?: string
  created_at: string
}

export interface ExecutiveKpiSummary {
  businessDate: string
  totalRooms: number
  occupiedRooms: number
  vacantCleanRooms: number
  vacantDirtyRooms: number
  outOfOrderRooms: number
  occupancyPercent: number
  inHouseGuests: number
  arrivalsToday: number
  departuresToday: number
  averageDailyRate: number
  revPar: number
}

// ==========================================
// FOOD & BEVERAGE / POS TYPES
// ==========================================

export type PosMenuCategory =
  | "Starters"
  | "Mains"
  | "Grill & BBQ"
  | "Fast Food"
  | "Beverages"
  | "Desserts"

export type PosOrderType = "DINE_IN" | "TAKEAWAY" | "DELIVERY" | "ROOM_SERVICE"

export type PosOrderStatus = "OPEN" | "HELD" | "COMPLETED" | "CANCELLED"

export type PosPaymentMethod =
  | "CASH"
  | "CARD"
  | "DIGITAL_WALLET"
  | "ROOM_CHARGE"
  | "UNPAID"

export type PosKdsStatus = "PENDING" | "PREPARING" | "READY" | "COMPLETED"

export type PosTableStatus = "AVAILABLE" | "OCCUPIED" | "HELD"

export interface PosMenuItem {
  id: string
  name: string
  category: PosMenuCategory
  price_pkr: number
  in_stock: boolean
  created_at: string
  updated_at: string
}

export interface PosOrderItem {
  id?: string
  menu_item_id: string
  item_name: string
  unit_price: number
  quantity: number
  kitchen_note?: string
}

export interface PosTable {
  id: string
  table_number: number
  capacity: number
  status: PosTableStatus
  active_order_id?: string | null
  guest_name?: string
  item_count?: number
  subtotal?: number
  items?: PosOrderItem[]
  updated_at: string
}

export interface PosOrder {
  id: string
  order_number: string
  order_type: PosOrderType
  table_id?: string | null
  table_number?: number | null
  room_id?: string | null
  room_number?: string | null
  guest_name: string
  subtotal: number
  tax_rate: number
  tax_amount: number
  discount_amount: number
  grand_total: number
  payment_method: PosPaymentMethod
  amount_tendered: number
  change_due: number
  status: PosOrderStatus
  folio_transaction_id?: string | null
  items: PosOrderItem[]
  created_at: string
  completed_at?: string | null
}

export interface PosKdsTicket {
  id: string
  ticket_number: string
  order_id?: string | null
  order_number: string
  order_type: PosOrderType
  table_number?: number | null
  room_number?: string | null
  guest_name: string
  items: PosOrderItem[]
  status: PosKdsStatus
  created_at: string
  updated_at: string
}

export interface PosDailySalesSummary {
  date: string
  total_revenue: number
  completed_orders: number
  average_order_value: number
  payment_split: Record<string, number>
  top_selling_items: Array<{
    menu_item_id: string
    item_name: string
    quantity_sold: number
    revenue: number
  }>
}

// ==========================================
// HOUSEKEEPING & LINEN TYPES
// ==========================================

export type HkShift = "MORNING" | "EVENING"

export type HkPhysicalStatus =
  | "VC"
  | "VCI"
  | "VD"
  | "OC"
  | "OD"
  | "DND"
  | "OOO"
  | "NL"
  | "SLP"

export type HkAssignmentStatus = "ASSIGNED" | "IN_PROGRESS" | "COMPLETED" | "DND"

export interface HkRoomAssignment {
  id: string
  assignment_date: string
  shift: HkShift
  floor_section: string
  attendant_name: string
  master_key_card?: string
  room_id: string
  room_number: string
  room_type: string
  fo_status: string
  hk_status: HkPhysicalStatus
  time_in?: string | null
  time_out?: string | null
  linen_changed: string
  defects_remarks?: string
  assignment_status: HkAssignmentStatus
  supervisor_signoff?: string
  created_at: string
  updated_at: string
}

export type HkInspectionPurpose =
  | "PRE_ARRIVAL"
  | "VIP_INSPECTION"
  | "POST_DEPARTURE"
  | "DEEP_CLEAN"

export type HkReleaseStatus =
  | "APPROVED_VC"
  | "HOLD_RECLEAN"
  | "BLOCKED_MAINTENANCE"

export interface HkInspectionCheckItem {
  area: string
  standard: string
  passed: boolean
  remarks?: string
}

export interface HkRoomInspection {
  id: string
  room_id: string
  room_number: string
  room_category: string
  attendant_name: string
  inspection_date: string
  purpose: HkInspectionPurpose
  checklist: HkInspectionCheckItem[]
  passed_count: number
  total_count: number
  release_status: HkReleaseStatus
  supervisor_name: string
  oic_signoff?: string
  maintenance_work_order_id?: string | null
  created_at: string
}

export type HkLaundrySpeed = "REGULAR" | "EXPRESS_50" | "PRESS_ONLY"
export type HkLaundryServiceType = "WASH" | "DRY_CLEAN" | "PRESS"
export type HkLaundryStatus = "COLLECTED" | "IN_LAUNDRY" | "DELIVERED"

export interface HkLaundryItem {
  garment: string
  guest_count: number
  hotel_count: number
  service_type: HkLaundryServiceType
  unit_price: number
  amount: number
}

export interface HkLaundryOrder {
  id: string
  slip_number: string
  room_id: string
  room_number: string
  guest_name: string
  collected_at: string
  service_speed: HkLaundrySpeed
  items: HkLaundryItem[]
  care_instructions: string[]
  subtotal: number
  surcharge: number
  total_amount: number
  status: HkLaundryStatus
  posted_to_folio: boolean
  folio_transaction_id?: string | null
  valet_name: string
  created_at: string
  updated_at: string
}

export interface HkMinibarItem {
  item_name: string
  stock_before: number
  stock_after: number
  qty_consumed: number
  unit_price: number
  total_charge: number
}

export interface HkMinibarSlip {
  id: string
  slip_number: string
  room_id: string
  room_number: string
  guest_name: string
  checked_by: string
  service_date: string
  items: HkMinibarItem[]
  total_charge: number
  posted_to_folio: boolean
  folio_transaction_id?: string | null
  created_at: string
}

export type HkLostFoundCategory =
  | "VALUABLES_ELECTRONICS"
  | "DOCUMENTS_ID"
  | "CLOTHING_PERSONAL"
  | "JEWELRY"
  | "OTHER"

export type HkLostFoundStatus = "UNCLAIMED" | "CLAIMED" | "DISPOSED"

export interface HkLostAndFoundItem {
  id: string
  serial_number: string
  date_found: string
  time_found: string
  location_found: string
  found_by_staff: string
  storage_locker: string
  last_occupant_name?: string
  last_occupant_contact?: string
  category: HkLostFoundCategory
  description: string
  status: HkLostFoundStatus
  claimed_by_name?: string | null
  claimed_by_cnic?: string | null
  released_at?: string | null
  supervisor_sign?: string | null
  created_at: string
  updated_at: string
}

export interface HkLinenExchangeLine {
  article: string
  floor_par: number
  soiled_in: number
  fresh_out: number
  short_owed: number
  stain_damage: number
}

export interface HkLinenExchange {
  id: string
  voucher_number: string
  exchange_date: string
  floor_wing: string
  shift: HkShift
  department_section: string
  items: HkLinenExchangeLine[]
  total_exchanged: number
  handed_over_by: string
  issued_by: string
  verified_by?: string
  created_at: string
}

export interface HkLaundryDispatchLine {
  article: string
  soiled_sent: number
  clean_received: number
  rewash: number
  pending_balance: number
  wash_cost_pkr: number
}

export interface HkLaundryDispatch {
  id: string
  challan_number: string
  dispatch_date: string
  receiving_date?: string | null
  vendor_type: "IN_HOUSE" | "CONTRACTOR"
  vendor_name?: string
  items: HkLaundryDispatchLine[]
  total_sent: number
  total_received: number
  total_wash_cost: number
  status: "DISPATCHED" | "PARTIAL" | "RECEIVED"
  dispatched_by: string
  collected_by?: string
  checked_by?: string | null
  created_at: string
  updated_at: string
}

export interface HkMasterLinenItem {
  id: string
  article_name: string
  par_multiplier: 3 | 4
  required_par: number
  in_rooms: number
  in_linen_room: number
  in_laundry: number
  total_actual: number
  variance: number
  new_requisition: number
  updated_at: string
}

export interface HkLinenCondemnation {
  id: string
  ref_number: string
  inspection_date: string
  department_section: string
  article_description: string
  quantity: number
  damage_cause: "TORN" | "STAINED" | "BURN" | "WORN_OUT"
  disposal_action: "CLEANING_DUSTERS" | "TAILOR_REPAIR" | "SCRAP_WRITEOFF"
  charge_or_writeoff: string
  inspected_by: string
  approved_by?: string
  created_at: string
}

export interface HkStaffUniformLog {
  id: string
  employee_name: string
  service_id: string
  designation: string
  department: "FO" | "HK" | "KITCHEN_FB" | "SECURITY_MAINT"
  garment_type: string
  size: string
  quantity: number
  issue_date: string
  return_date?: string | null
  status: "ISSUED" | "RETURNED"
  issued_by: string
  created_at: string
}

// ==========================================
// GENERAL MANAGEMENT, EXECUTIVE, QMS & HR TYPES
// ==========================================

export interface MgmtMarketSegment {
  tier: string
  room_nights: number
  mix_share_percent: number
  revenue_pkr: number
}

export interface MgmtExecutiveSummary {
  business_date: string
  total_rooms: number
  occupied_rooms: number
  occupancy_percent: number
  adr_pkr: number
  revpar_pkr: number
  room_revenue_pkr: number
  pos_revenue_pkr: number
  pos_completed_orders: number
  laundry_revenue_pkr: number
  combined_revenue_pkr: number
  hk_inspection_pass_rate: number
  hk_total_inspections: number
  open_maintenance_orders: number
  ooo_rooms: number
  active_staff_count: number
  pending_leave_requests: number
  avg_guest_satisfaction: number
  open_complaints: number
  segments: MgmtMarketSegment[]
}

export interface MgmtFacilityCheckItem {
  area: string
  inspection_point: string
  status: "OK" | "ISSUE"
  action_taken?: string
}

export interface MgmtDailyExecutiveReport {
  id: string
  report_date: string
  duty_manager: string
  active_courses_vips: string
  facility_status: "NORMAL" | "HIGH_ALERT"
  checklist: MgmtFacilityCheckItem[]
  handover_notes: string
  compiled_by: string
  reviewed_by?: string
  created_at: string
}

export interface MgmtPnlLine {
  stream: string
  budgeted_pkr: number
  actual_pkr: number
  remarks?: string
}

export interface MgmtPnlReview {
  id: string
  review_period: string
  fiscal_quarter: string
  accounting_basis: "ACCRUAL" | "CASH"
  revenue_lines: MgmtPnlLine[]
  expense_lines: MgmtPnlLine[]
  gross_revenue_pkr: number
  total_expense_pkr: number
  net_surplus_pkr: number
  cash_bank_balance_pkr: number
  btc_receivables_pkr: number
  overdue_btc_pkr: number
  closing_store_value_pkr: number
  prepared_by: string
  created_at: string
}

export type MgmtCapexDecision = "PENDING" | "APPROVED" | "DEFERRED" | "REJECTED"

export interface MgmtCapexProposal {
  id: string
  proposal_title: string
  justification: string
  department: string
  estimated_cost_pkr: number
  decision: MgmtCapexDecision
  decided_by?: string
  created_at: string
  updated_at: string
}

export type MgmtDirectiveStatus = "OPEN" | "IN_PROGRESS" | "COMPLETED"

export interface MgmtExecutiveDirective {
  id: string
  ref_code: string
  directive_text: string
  action_owner: string
  target_date: string
  priority: "HIGH" | "MEDIUM"
  status: MgmtDirectiveStatus
  created_at: string
  updated_at: string
}

export interface MgmtDeptAuditRating {
  department: string
  indicators: string
  grade: "A" | "B" | "C"
  bottleneck_or_achievement?: string
}

export interface MgmtQualityAudit {
  id: string
  review_period: string
  audit_date: string
  overall_score_percent: number
  compliance_status: "SATISFACTORY" | "NEEDS_ACTION"
  department_ratings: MgmtDeptAuditRating[]
  critical_risks?: string
  qa_officer: string
  created_at: string
}

export interface MgmtGuestFeedback {
  id: string
  feedback_date: string
  guest_name: string
  source: string
  rating: number
  feedback_type: "COMMENDATION" | "COMPLAINT"
  category: "NOISE" | "SERVICE_SPEED" | "BILLING" | "ROOM_CLEANLINESS" | "OTHER"
  comments: string
  capa_action?: string
  status: "OPEN" | "RESOLVED"
  resolved_at?: string | null
  created_at: string
}

export interface MgmtSecurityVetting {
  base_security_pass: "CLEARED" | "PENDING"
  police_verification: "VERIFIED" | "PENDING"
  medical_fitness: "FIT" | "UNFIT" | "PENDING"
  certificates_on_file: "ON_FILE" | "PENDING"
  uniform_biometric_issued: "ISSUED" | "PENDING"
}

export type MgmtEmployeeDept =
  | "FO"
  | "HK"
  | "POS_FB"
  | "STORE_ACCOUNTS"
  | "MAINT_ADMIN"

export interface MgmtEmployee {
  id: string
  service_id: string
  full_name: string
  father_or_husband_name?: string
  cnic: string
  mobile: string
  emergency_contact?: string
  designation: string
  pay_grade?: string
  gross_salary_pkr: number
  department: MgmtEmployeeDept
  employment_category: "REGULAR" | "CONTRACTUAL" | "DEPUTATION" | "DAILY_WAGE"
  date_of_joining: string
  bank_iban?: string
  security_vetting: MgmtSecurityVetting
  status: "ACTIVE" | "ON_LEAVE" | "INACTIVE"
  created_at: string
  updated_at: string
}

export type MgmtShiftCode =
  | "M"
  | "E"
  | "N"
  | "G"
  | "SP"
  | "OFF"
  | "CL"
  | "AL"
  | "ML"
  | "ABS"

export interface MgmtDutyRosterEntry {
  id: string
  week_start: string
  department: MgmtEmployeeDept
  employee_id: string
  employee_name: string
  designation: string
  mon: MgmtShiftCode
  tue: MgmtShiftCode
  wed: MgmtShiftCode
  thu: MgmtShiftCode
  fri: MgmtShiftCode
  sat: MgmtShiftCode
  sun: MgmtShiftCode
  overtime_hours: number
  updated_at: string
}

export type MgmtLeaveType = "CL" | "AL" | "ML" | "C_OFF" | "SHORT_OUT_PASS"

export interface MgmtLeaveRequest {
  id: string
  employee_id: string
  employee_name: string
  department: MgmtEmployeeDept
  leave_type: MgmtLeaveType
  from_date: string
  to_date: string
  total_days: number
  reliever_name?: string
  reason: string
  status: "PENDING" | "APPROVED" | "REJECTED"
  sanctioned_by?: string
  created_at: string
  updated_at: string
}

export interface MgmtStaffAppraisal {
  id: string
  employee_id: string
  employee_name: string
  department: MgmtEmployeeDept
  review_period: string
  turnout_score: number
  punctuality_score: number
  skill_sop_score: number
  courtesy_score: number
  average_score: number
  evaluator_name: string
  remarks?: string
  created_at: string
}

// ============================================================
// MAINTENANCE & ENGINEERING MODULE
// ============================================================

export type MaintAssetCategory =
  | "HVAC"
  | "ELECTRICAL"
  | "PLUMBING"
  | "GENERATOR"
  | "ELEVATOR"
  | "FIRE_SAFETY"
  | "KITCHEN_EQUIPMENT"
  | "OTHER"

export type MaintAssetCondition =
  | "OPERATIONAL"
  | "NEEDS_SERVICE"
  | "UNDER_REPAIR"
  | "DECOMMISSIONED"

export interface MaintAsset {
  id: string
  asset_code: string
  name: string
  category: MaintAssetCategory
  location: string
  manufacturer_model?: string
  serial_number?: string
  install_date?: string
  warranty_expiry?: string
  condition: MaintAssetCondition
  last_service_date?: string
  notes?: string
  created_at: string
  updated_at: string
}

export type MaintPmFrequency =
  | "DAILY"
  | "WEEKLY"
  | "MONTHLY"
  | "QUARTERLY"
  | "ANNUAL"

export type MaintPmStatus =
  | "SCHEDULED"
  | "DUE_SOON"
  | "OVERDUE"
  | "COMPLETED"

export interface MaintPmSchedule {
  id: string
  schedule_code: string
  asset_id?: string
  asset_name: string
  task_title: string
  category: MaintAssetCategory
  frequency: MaintPmFrequency
  assigned_technician: string
  last_completed_date?: string
  next_due_date: string
  checklist_notes?: string
  last_remarks?: string
  status: MaintPmStatus
  created_at: string
  updated_at: string
}

export interface MaintUtilityLog {
  id: string
  log_date: string
  shift: "MORNING" | "EVENING" | "NIGHT"
  recorded_by: string
  grid_electricity_kwh: number
  solar_generation_kwh: number
  generator_runtime_hrs: number
  generator_fuel_liters: number
  water_tank_level_pct: number
  water_pump_pressure_psi: number
  chiller_supply_temp_c: number
  chiller_return_temp_c: number
  gas_units_consumed: number
  estimated_cost_pkr: number
  remarks?: string
  created_at: string
}

export interface MaintSparePart {
  id: string
  sku: string
  item_name: string
  category: MaintAssetCategory
  unit: string
  current_stock: number
  min_par_level: number
  unit_cost_pkr: number
  storage_location: string
  last_restocked_at?: string
  updated_at: string
}

export interface MaintDashboardSummary {
  open_work_orders: number
  in_progress_work_orders: number
  emergency_work_orders: number
  completed_work_orders: number
  ooo_rooms_count: number
  overdue_pm_count: number
  due_soon_pm_count: number
  operational_assets_count: number
  total_assets_count: number
  low_stock_parts_count: number
  latest_grid_kwh: number
  latest_generator_fuel_liters: number
  latest_chiller_supply_temp_c: number
  total_utility_cost_pkr: number
}

// ============================================================
// ACCOUNTS & FINANCE MODULE
// ============================================================

export type AccBtcBillingScope =
  | "ROOM_ONLY"
  | "ROOM_AND_MEALS"
  | "ALL_INCLUSIVE"
  | "COURSE_EVENT"

export type AccBtcInvoiceStatus = "ISSUED" | "PARTIAL" | "PAID" | "OVERDUE"

export interface AccBtcLineItem {
  folio_number: string
  guest_name: string
  room_number: string
  stay_period: string
  room_rent_pkr: number
  fb_mess_pkr: number
  total_pkr: number
}

export interface AccBtcInvoice {
  id: string
  invoice_number: string
  invoice_date: string
  city_ledger_account: string
  due_date: string
  sponsoring_org: string
  authority_letter_ref: string
  billing_address?: string
  attention_officer?: string
  billing_scope: AccBtcBillingScope
  has_authority_letter: boolean
  has_signed_grc: boolean
  has_signed_folio: boolean
  lines: AccBtcLineItem[]
  subtotal_pkr: number
  tax_pkr: number
  advance_deposit_pkr: number
  net_receivable_pkr: number
  paid_amount_pkr: number
  balance_due_pkr: number
  payment_reference?: string
  status: AccBtcInvoiceStatus
  prepared_by: string
  checked_by?: string
  approved_by?: string
  created_at: string
  updated_at: string
}

export type AccPaymentMode = "CHEQUE" | "IBFT" | "CASH"
export type AccPaymentVoucherStatus = "PENDING_AUDIT" | "APPROVED" | "DISBURSED"

export interface AccPaymentVoucher {
  id: string
  voucher_number: string
  voucher_date: string
  account_budget_code: string
  payment_mode: AccPaymentMode
  payee_name: string
  ntn_cnic?: string
  cheque_ibft_ref?: string
  invoice_grn_ref: string
  description: string
  po_matched: boolean
  grn_matched: boolean
  tax_invoice_matched: boolean
  gross_amount_pkr: number
  gst_pst_pkr: number
  wht_rate_pct: number
  wht_amount_pkr: number
  advance_retention_pkr: number
  net_payable_pkr: number
  status: AccPaymentVoucherStatus
  prepared_by: string
  audited_by?: string
  approved_by?: string
  created_at: string
  updated_at: string
}

export interface AccCashierRemittance {
  id: string
  remittance_date: string
  collection_point: "FO_DESK" | "MESS_FB"
  shift: "AM" | "PM" | "NIGHT"
  cashier_name: string
  opening_float_pkr: number
  cash_receipts_pkr: number
  pos_card_pkr: number
  btc_transfer_pkr: number
  paid_outs_pkr: number
  closing_float_pkr: number
  notes_5000: number
  notes_1000: number
  notes_500: number
  small_notes_coins_pkr: number
  net_physical_drop_pkr: number
  expected_drop_pkr: number
  variance_pkr: number
  handed_over_by: string
  float_taken_by?: string
  verified_by_accounts?: string
  verified_status: "PENDING" | "VERIFIED"
  created_at: string
}

export interface AccPettyCashVoucher {
  id: string
  pcv_number: string
  voucher_date: string
  requesting_department: string
  expense_category: "URGENT_BUY" | "GUEST_PAID_OUT"
  particulars: string
  cash_memo_ref?: string
  amount_pkr: number
  requested_by: string
  approved_by?: string
  received_by?: string
  status: "PENDING" | "APPROVED" | "DISBURSED"
  created_at: string
}

export interface AccTaxFiling {
  id: string
  filing_period: string
  tax_type: "GST_PST" | "WHT_INCOME_TAX"
  authority: "PRA_FBR_GST" | "FBR_WHT"
  taxable_base_pkr: number
  output_tax_pkr: number
  input_tax_pkr: number
  net_tax_payable_pkr: number
  cpr_challan_ref?: string
  due_date: string
  filed_date?: string
  status: "PENDING" | "FILED" | "PAID"
  prepared_by: string
  remarks?: string
  created_at: string
  updated_at: string
}

export interface AccTrialBalanceRow {
  account_code: string
  department: string
  account_name: string
  debit_pkr: number
  credit_pkr: number
  net_balance_pkr: number
}

export interface AccFinanceSummary {
  total_ar_outstanding_pkr: number
  overdue_ar_count: number
  open_ar_count: number
  total_ar_collected_pkr: number
  total_ap_disbursed_pkr: number
  pending_ap_count: number
  live_folio_revenue_pkr: number
  live_pos_revenue_pkr: number
  open_guest_folios_balance_pkr: number
  imprest_float_limit_pkr: number
  imprest_remaining_pkr: number
  output_gst_pkr: number
  input_gst_pkr: number
  wht_deducted_pkr: number
  net_tax_liability_pkr: number
}
