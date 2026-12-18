-- ============================================================================
-- GRAND HOTEL & RESORT — FRONT OFFICE DEPARTMENT SQLITE SCHEMA
-- ============================================================================

PRAGMA foreign_keys = ON;

-- 1. ROOMS INVENTORY & PMS STATUS
CREATE TABLE IF NOT EXISTS rooms (
    id TEXT PRIMARY KEY,
    room_number TEXT UNIQUE NOT NULL,
    floor INTEGER NOT NULL,
    room_type TEXT NOT NULL CHECK(room_type IN ('STANDARD_SINGLE', 'DELUXE_DOUBLE', 'EXECUTIVE_SUITE', 'TWIN')),
    base_rate REAL NOT NULL,
    max_occupancy_adults INTEGER NOT NULL DEFAULT 2,
    max_occupancy_children INTEGER NOT NULL DEFAULT 1,
    pms_status TEXT NOT NULL DEFAULT 'VC' CHECK(pms_status IN ('VC', 'VD', 'OC', 'OD', 'OOO')),
    features TEXT NOT NULL DEFAULT '[]', -- JSON array
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_rooms_status ON rooms(pms_status);
CREATE INDEX IF NOT EXISTS idx_rooms_floor ON rooms(floor);
CREATE INDEX IF NOT EXISTS idx_rooms_type ON rooms(room_type);

-- 2. GUESTS DIRECTORY & LEGAL PROFILES
CREATE TABLE IF NOT EXISTS guests (
    id TEXT PRIMARY KEY,
    title TEXT,
    full_name TEXT NOT NULL,
    passport_or_cnic TEXT NOT NULL,
    nationality TEXT NOT NULL,
    date_of_birth TEXT,
    contact_number TEXT NOT NULL,
    email TEXT NOT NULL,
    permanent_address TEXT NOT NULL,
    company_name TEXT,
    rank_or_designation TEXT,
    vip_status INTEGER NOT NULL DEFAULT 0,
    special_notes TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_guests_name ON guests(full_name);
CREATE INDEX IF NOT EXISTS idx_guests_doc ON guests(passport_or_cnic);
CREATE INDEX IF NOT EXISTS idx_guests_email ON guests(email);

-- 3. RESERVATIONS & BOOKINGS (FORM 1)
CREATE TABLE IF NOT EXISTS reservations (
    id TEXT PRIMARY KEY,
    booking_reference TEXT UNIQUE NOT NULL,
    guest_id TEXT NOT NULL REFERENCES guests(id) ON DELETE RESTRICT,
    assigned_room_id TEXT REFERENCES rooms(id) ON DELETE SET NULL,
    room_type_requested TEXT NOT NULL CHECK(room_type_requested IN ('STANDARD_SINGLE', 'DELUXE_DOUBLE', 'EXECUTIVE_SUITE', 'TWIN')),
    booking_channel TEXT NOT NULL CHECK(booking_channel IN ('DIRECT_WALK_IN', 'PHONE', 'EMAIL', 'OFFICIAL_WEBSITE', 'OTA', 'CORPORATE')),
    booking_date TEXT NOT NULL,
    check_in_date TEXT NOT NULL,
    check_out_date TEXT NOT NULL,
    total_nights INTEGER NOT NULL,
    adults_count INTEGER NOT NULL DEFAULT 1,
    children_count INTEGER NOT NULL DEFAULT 0,
    agreed_room_rate REAL NOT NULL,
    total_accommodation_charge REAL NOT NULL,
    meal_plan TEXT NOT NULL DEFAULT 'EP' CHECK(meal_plan IN ('EP', 'CP', 'MAP', 'AP')),
    deposit_amount REAL NOT NULL DEFAULT 0.0,
    deposit_payment_method TEXT CHECK(deposit_payment_method IS NULL OR deposit_payment_method IN ('CASH', 'CREDIT_CARD', 'BANK_TRANSFER', 'COMPANY_ACCOUNT')),
    expected_arrival_time TEXT,
    booked_by_name TEXT,
    booker_contact TEXT,
    logistics_requirements TEXT,
    guarantee_type TEXT,
    deposit_receipt_no TEXT,
    special_requests TEXT,
    status TEXT NOT NULL DEFAULT 'CONFIRMED' CHECK(status IN ('CONFIRMED', 'CHECKED_IN', 'CHECKED_OUT', 'CANCELLED', 'NO_SHOW')),
    actual_check_in_at TEXT,
    actual_check_out_at TEXT,
    created_by_agent TEXT NOT NULL,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_res_status ON reservations(status);
CREATE INDEX IF NOT EXISTS idx_res_dates ON reservations(check_in_date, check_out_date);
CREATE INDEX IF NOT EXISTS idx_res_room ON reservations(assigned_room_id);
CREATE INDEX IF NOT EXISTS idx_res_guest ON reservations(guest_id);

-- 4. RESERVATION AMENDMENTS & CANCELLATIONS (FORM 3)
CREATE TABLE IF NOT EXISTS reservation_amendments (
    id TEXT PRIMARY KEY,
    reservation_id TEXT NOT NULL REFERENCES reservations(id) ON DELETE CASCADE,
    transaction_type TEXT NOT NULL CHECK(transaction_type IN ('MODIFICATION', 'CANCELLATION')),
    processing_date TEXT NOT NULL,
    processed_by_agent TEXT NOT NULL,
    original_arrival_date TEXT NOT NULL,
    original_departure_date TEXT NOT NULL,
    original_room_type TEXT NOT NULL,
    original_rate REAL NOT NULL,
    new_arrival_date TEXT,
    new_departure_date TEXT,
    new_room_type TEXT,
    new_rate REAL,
    reason TEXT NOT NULL,
    cancellation_fee_applied INTEGER NOT NULL DEFAULT 0,
    cancellation_fee_amount REAL NOT NULL DEFAULT 0.0,
    supervisor_approval_name TEXT NOT NULL,
    guest_signature_present INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_res_amendments_res ON reservation_amendments(reservation_id);

-- 5. GUEST REGISTRATION CARD / e-GRC (FORM 2)
CREATE TABLE IF NOT EXISTS guest_registrations (
    id TEXT PRIMARY KEY,
    reservation_id TEXT UNIQUE NOT NULL REFERENCES reservations(id) ON DELETE RESTRICT,
    guest_id TEXT NOT NULL REFERENCES guests(id) ON DELETE RESTRICT,
    assigned_room_id TEXT NOT NULL REFERENCES rooms(id) ON DELETE RESTRICT,
    arrival_datetime TEXT NOT NULL,
    departure_date TEXT NOT NULL,
    billing_arrangement TEXT NOT NULL CHECK(billing_arrangement IN ('DIRECT_GUEST', 'COMPANY_ACCOUNT', 'OTA_PREPAID_VCC')),
    credit_card_type TEXT,
    credit_card_masked TEXT,
    credit_card_expiry TEXT,
    pre_auth_amount REAL NOT NULL DEFAULT 0.0,
    pre_auth_receipt_no TEXT,
    accepted_terms INTEGER NOT NULL DEFAULT 1,
    in_room_safe_acknowledged INTEGER NOT NULL DEFAULT 1,
    non_smoking_agreed INTEGER NOT NULL DEFAULT 1,
    guest_digital_signature TEXT NOT NULL,
    processed_by_agent_id TEXT NOT NULL,
    supervisor_verified_by TEXT,
    key_card_issued INTEGER NOT NULL DEFAULT 1,
    purpose_of_visit TEXT,
    vehicle_registration_no TEXT,
    created_at TEXT NOT NULL
);

-- 6. KEY CONTROL REGISTER (INDIVIDUAL FORM 2)
CREATE TABLE IF NOT EXISTS key_control_register (
    id TEXT PRIMARY KEY,
    key_id TEXT NOT NULL,
    key_type TEXT NOT NULL CHECK(key_type IN ('ROOM_KEY', 'MASTER', 'SUB_MASTER', 'SECTION_MASTER')),
    room_id TEXT REFERENCES rooms(id) ON DELETE SET NULL,
    issued_to_name TEXT NOT NULL,
    department_or_guest TEXT NOT NULL,
    time_out TEXT NOT NULL,
    issued_by_agent TEXT NOT NULL,
    time_in TEXT,
    returned_to_agent TEXT,
    status TEXT NOT NULL DEFAULT 'ISSUED' CHECK(status IN ('ISSUED', 'RETURNED', 'LOST', 'DAMAGED')),
    remarks_or_incidents TEXT,
    security_supervisor_review_date TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_key_status ON key_control_register(status);
CREATE INDEX IF NOT EXISTS idx_key_id ON key_control_register(key_id);

-- 7. LEFT LUGGAGE / BELL DESK TAGS (INDIVIDUAL FORM 3)
CREATE TABLE IF NOT EXISTS left_luggage (
    id TEXT PRIMARY KEY,
    claim_check_number TEXT UNIQUE NOT NULL,
    guest_name TEXT NOT NULL,
    room_number TEXT,
    number_of_pieces INTEGER NOT NULL,
    storage_location_rack TEXT NOT NULL,
    date_time_deposited TEXT NOT NULL,
    received_by_bellman TEXT NOT NULL,
    condition_notes TEXT,
    date_time_retrieved TEXT,
    released_by_bellman TEXT,
    guest_signature_on_claim TEXT,
    status TEXT NOT NULL DEFAULT 'STORED' CHECK(status IN ('STORED', 'RETRIEVED', 'UNCLAIMED_DISPOSED')),
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_luggage_status ON left_luggage(status);
CREATE INDEX IF NOT EXISTS idx_luggage_claim ON left_luggage(claim_check_number);

-- 8. WAKE-UP CALL SHEET (INDIVIDUAL FORM 4)
CREATE TABLE IF NOT EXISTS wake_up_calls (
    id TEXT PRIMARY KEY,
    target_date TEXT NOT NULL,
    shift TEXT NOT NULL CHECK(shift IN ('MORNING', 'EVENING', 'NIGHT_AUDIT')),
    room_id TEXT NOT NULL REFERENCES rooms(id) ON DELETE RESTRICT,
    guest_name TEXT NOT NULL,
    requested_time TEXT NOT NULL,
    execution_time TEXT,
    status TEXT NOT NULL DEFAULT 'PENDING' CHECK(status IN ('PENDING', 'COMPLETED', 'RING_BACK', 'FAILED', 'CANCELLED')),
    executed_by_staff TEXT,
    remarks TEXT,
    duty_manager_signoff TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_wake_date_status ON wake_up_calls(target_date, status);

-- 9. GUEST FOLIOS / ACCOUNT STATEMENTS (FINANCIAL FORM 1)
CREATE TABLE IF NOT EXISTS guest_folios (
    id TEXT PRIMARY KEY,
    folio_number TEXT UNIQUE NOT NULL,
    reservation_id TEXT UNIQUE NOT NULL REFERENCES reservations(id) ON DELETE RESTRICT,
    guest_id TEXT NOT NULL REFERENCES guests(id) ON DELETE RESTRICT,
    room_id TEXT NOT NULL REFERENCES rooms(id) ON DELETE RESTRICT,
    cashier_id TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'OPEN' CHECK(status IN ('OPEN', 'SETTLED', 'TRANSFERRED')),
    total_charges REAL NOT NULL DEFAULT 0.0,
    total_credits REAL NOT NULL DEFAULT 0.0,
    outstanding_balance REAL NOT NULL DEFAULT 0.0,
    settled_at TEXT,
    settlement_payment_method TEXT CHECK(settlement_payment_method IS NULL OR settlement_payment_method IN ('CASH', 'CREDIT_CARD', 'BANK_TRANSFER', 'COMPANY_ACCOUNT')),
    guest_signature_on_checkout TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_folios_status ON guest_folios(status);
CREATE INDEX IF NOT EXISTS idx_folios_res ON guest_folios(reservation_id);

-- 10. FOLIO LINE-ITEM TRANSACTIONS
CREATE TABLE IF NOT EXISTS folio_transactions (
    id TEXT PRIMARY KEY,
    folio_id TEXT NOT NULL REFERENCES guest_folios(id) ON DELETE CASCADE,
    date_time TEXT NOT NULL,
    voucher_reference TEXT,
    category TEXT NOT NULL CHECK(category IN (
        'ROOM_CHARGE', 'FOOD_AND_BEVERAGE', 'LAUNDRY', 'TELEPHONE',
        'TRANSPORT_PAIDOUT', 'MISC_SERVICE', 'TAX_AND_SERVICE_FEE',
        'ADVANCE_DEPOSIT', 'PAYMENT', 'ALLOWANCE_REBATE'
    )),
    description TEXT NOT NULL,
    type TEXT NOT NULL CHECK(type IN ('DEBIT', 'CREDIT')),
    amount REAL NOT NULL,
    cashier_id TEXT NOT NULL,
    payment_method TEXT CHECK(payment_method IS NULL OR payment_method IN ('CASH', 'CREDIT_CARD', 'BANK_TRANSFER', 'COMPANY_ACCOUNT')),
    created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_transactions_folio ON folio_transactions(folio_id);
CREATE INDEX IF NOT EXISTS idx_transactions_date ON folio_transactions(date_time);

-- 11. PAID-OUT & MISCELLANEOUS VOUCHERS (FINANCIAL FORM 3)
CREATE TABLE IF NOT EXISTS paid_out_vouchers (
    id TEXT PRIMARY KEY,
    voucher_number TEXT UNIQUE NOT NULL,
    voucher_type TEXT NOT NULL CHECK(voucher_type IN ('PAID_OUT', 'MISC_SERVICE_CHARGE')),
    date_time TEXT NOT NULL,
    guest_name TEXT NOT NULL,
    room_number TEXT NOT NULL,
    service_description TEXT NOT NULL,
    vendor_or_payee TEXT NOT NULL,
    amount REAL NOT NULL,
    billing_instruction TEXT NOT NULL CHECK(billing_instruction IN ('POST_TO_FOLIO', 'PAID_DIRECT_CASH')),
    folio_id TEXT REFERENCES guest_folios(id) ON DELETE SET NULL,
    disbursed_by_cashier TEXT NOT NULL,
    guest_signature_acknowledged INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL
);

-- 12. ALLOWANCE & REBATE VOUCHERS (FINANCIAL FORM 4)
CREATE TABLE IF NOT EXISTS allowance_rebate_vouchers (
    id TEXT PRIMARY KEY,
    voucher_number TEXT UNIQUE NOT NULL,
    date TEXT NOT NULL,
    guest_name TEXT NOT NULL,
    room_number TEXT NOT NULL,
    folio_id TEXT NOT NULL REFERENCES guest_folios(id) ON DELETE RESTRICT,
    original_charge_reference TEXT NOT NULL,
    original_amount REAL NOT NULL,
    adjustment_type TEXT NOT NULL CHECK(adjustment_type IN ('RATE_CORRECTION', 'SERVICE_REFUND', 'MANAGERIAL_DISCOUNT', 'CHARGE_REVERSAL')),
    allowance_amount REAL NOT NULL,
    detailed_reason TEXT NOT NULL,
    prepared_by_agent TEXT NOT NULL,
    approved_by_manager TEXT NOT NULL,
    created_at TEXT NOT NULL
);

-- 13. CASHIER'S SHIFT REPORT / CASH SHEET (FINANCIAL FORM 2)
CREATE TABLE IF NOT EXISTS cashier_shift_reports (
    id TEXT PRIMARY KEY,
    date TEXT NOT NULL,
    shift TEXT NOT NULL CHECK(shift IN ('MORNING', 'EVENING', 'NIGHT_AUDIT')),
    cashier_name TEXT NOT NULL,
    drawer_starting_float REAL NOT NULL,
    total_cash_collected REAL NOT NULL DEFAULT 0.0,
    total_credit_card_settlements REAL NOT NULL DEFAULT 0.0,
    total_foreign_currency_exchange REAL NOT NULL DEFAULT 0.0,
    total_paid_out_vouchers REAL NOT NULL DEFAULT 0.0,
    expected_drawer_balance REAL NOT NULL,
    actual_physical_drawer_count REAL NOT NULL,
    over_short_variance REAL NOT NULL,
    cashier_signed INTEGER NOT NULL DEFAULT 1,
    duty_manager_signoff TEXT NOT NULL,
    created_at TEXT NOT NULL
);

-- 14. HOUSEKEEPING VS FRONT OFFICE DISCREPANCY (INTERDEPARTMENTAL FORM 1)
CREATE TABLE IF NOT EXISTS housekeeping_discrepancies (
    id TEXT PRIMARY KEY,
    report_date TEXT NOT NULL,
    shift TEXT NOT NULL CHECK(shift IN ('MORNING', 'EVENING')),
    room_id TEXT NOT NULL REFERENCES rooms(id) ON DELETE RESTRICT,
    room_number TEXT NOT NULL,
    front_office_pms_status TEXT NOT NULL CHECK(front_office_pms_status IN ('VC', 'VD', 'OC', 'OD', 'OOO')),
    housekeeping_physical_status TEXT NOT NULL CHECK(housekeeping_physical_status IN ('VC', 'VD', 'OC', 'OD', 'OOO')),
    discrepancy_found INTEGER NOT NULL DEFAULT 1,
    resolution_action_taken TEXT,
    prepared_by TEXT NOT NULL,
    verified_by TEXT,
    resolved_by TEXT,
    resolved_at TEXT,
    status TEXT NOT NULL DEFAULT 'OPEN' CHECK(status IN ('OPEN', 'RESOLVED')),
    created_at TEXT NOT NULL
);

-- 15. MAINTENANCE WORK ORDERS (INTERDEPARTMENTAL FORM 2)
CREATE TABLE IF NOT EXISTS maintenance_work_orders (
    id TEXT PRIMARY KEY,
    work_order_number TEXT UNIQUE NOT NULL,
    date_time TEXT NOT NULL,
    requested_by_agent TEXT NOT NULL,
    room_id TEXT REFERENCES rooms(id) ON DELETE SET NULL,
    location TEXT NOT NULL,
    priority_level TEXT NOT NULL CHECK(priority_level IN ('ROUTINE', 'URGENT', 'EMERGENCY')),
    category TEXT NOT NULL CHECK(category IN ('HVAC', 'PLUMBING', 'ELECTRICAL', 'FURNITURE_FIXTURE', 'OTHER')),
    issue_description TEXT NOT NULL,
    assigned_technician TEXT,
    time_dispatched TEXT,
    time_completed TEXT,
    action_taken TEXT,
    technician_signature TEXT,
    front_desk_acceptance TEXT,
    status TEXT NOT NULL DEFAULT 'OPEN' CHECK(status IN ('OPEN', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED')),
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
);

-- 16. FRONT OFFICE LOG BOOK (INTERDEPARTMENTAL FORM 3)
CREATE TABLE IF NOT EXISTS front_office_log_book (
    id TEXT PRIMARY KEY,
    date TEXT NOT NULL,
    outgoing_shift TEXT NOT NULL CHECK(outgoing_shift IN ('MORNING', 'EVENING', 'NIGHT_AUDIT')),
    incoming_shift TEXT NOT NULL CHECK(incoming_shift IN ('MORNING', 'EVENING', 'NIGHT_AUDIT')),
    duty_manager_on_duty TEXT NOT NULL,
    vip_arrivals_and_requests TEXT,
    pending_issues_and_adjustments TEXT,
    operational_and_security_incidents TEXT,
    handed_over_by TEXT NOT NULL,
    handed_over_time TEXT NOT NULL,
    taken_over_by TEXT NOT NULL,
    taken_over_time TEXT NOT NULL,
    created_at TEXT NOT NULL
);

-- 17. NIGHT AUDIT RUNS
CREATE TABLE IF NOT EXISTS night_audit_runs (
    id TEXT PRIMARY KEY,
    audit_date TEXT NOT NULL,
    run_timestamp TEXT NOT NULL,
    auditor_name TEXT NOT NULL,
    total_rooms INTEGER NOT NULL,
    occupied_rooms INTEGER NOT NULL,
    occupancy_rate_percent REAL NOT NULL,
    total_room_revenue REAL NOT NULL,
    average_daily_rate REAL NOT NULL,
    rev_par REAL NOT NULL,
    total_arrivals INTEGER NOT NULL,
    total_departures INTEGER NOT NULL,
    total_in_house_guests INTEGER NOT NULL,
    total_charges_posted REAL NOT NULL,
    trial_balance_status TEXT NOT NULL DEFAULT 'BALANCED',
    notes TEXT,
    created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_night_audit_date ON night_audit_runs(audit_date);

-- ==========================================
-- 18. FOOD & BEVERAGE POS MODULE TABLES
-- ==========================================

CREATE TABLE IF NOT EXISTS pos_menu_items (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    category TEXT NOT NULL,
    price_pkr REAL NOT NULL,
    in_stock INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS pos_tables (
    id TEXT PRIMARY KEY,
    table_number INTEGER UNIQUE NOT NULL,
    capacity INTEGER NOT NULL,
    status TEXT NOT NULL DEFAULT 'AVAILABLE' CHECK(status IN ('AVAILABLE', 'OCCUPIED', 'HELD')),
    active_order_id TEXT,
    updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS pos_orders (
    id TEXT PRIMARY KEY,
    order_number TEXT UNIQUE NOT NULL,
    order_type TEXT NOT NULL CHECK(order_type IN ('DINE_IN', 'TAKEAWAY', 'DELIVERY', 'ROOM_SERVICE')),
    table_id TEXT REFERENCES pos_tables(id) ON DELETE SET NULL,
    room_id TEXT REFERENCES rooms(id) ON DELETE SET NULL,
    guest_name TEXT NOT NULL DEFAULT 'Walk-in Guest',
    subtotal REAL NOT NULL DEFAULT 0,
    tax_rate REAL NOT NULL DEFAULT 15,
    tax_amount REAL NOT NULL DEFAULT 0,
    discount_amount REAL NOT NULL DEFAULT 0,
    grand_total REAL NOT NULL DEFAULT 0,
    payment_method TEXT NOT NULL DEFAULT 'UNPAID' CHECK(payment_method IN ('CASH', 'CARD', 'DIGITAL_WALLET', 'ROOM_CHARGE', 'UNPAID')),
    amount_tendered REAL NOT NULL DEFAULT 0,
    change_due REAL NOT NULL DEFAULT 0,
    status TEXT NOT NULL DEFAULT 'OPEN' CHECK(status IN ('OPEN', 'HELD', 'COMPLETED', 'CANCELLED')),
    folio_transaction_id TEXT,
    created_at TEXT NOT NULL,
    completed_at TEXT
);

CREATE TABLE IF NOT EXISTS pos_order_items (
    id TEXT PRIMARY KEY,
    order_id TEXT NOT NULL REFERENCES pos_orders(id) ON DELETE CASCADE,
    menu_item_id TEXT NOT NULL,
    item_name TEXT NOT NULL,
    unit_price REAL NOT NULL,
    quantity INTEGER NOT NULL,
    kitchen_note TEXT
);

CREATE TABLE IF NOT EXISTS pos_kds_tickets (
    id TEXT PRIMARY KEY,
    ticket_number TEXT UNIQUE NOT NULL,
    order_id TEXT REFERENCES pos_orders(id) ON DELETE SET NULL,
    order_number TEXT NOT NULL,
    order_type TEXT NOT NULL CHECK(order_type IN ('DINE_IN', 'TAKEAWAY', 'DELIVERY', 'ROOM_SERVICE')),
    table_number INTEGER,
    room_number TEXT,
    guest_name TEXT NOT NULL,
    items_json TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'PENDING' CHECK(status IN ('PENDING', 'PREPARING', 'READY', 'COMPLETED')),
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_pos_orders_status ON pos_orders(status);
CREATE INDEX IF NOT EXISTS idx_pos_orders_created_at ON pos_orders(created_at);
CREATE INDEX IF NOT EXISTS idx_pos_order_items_order ON pos_order_items(order_id);
CREATE INDEX IF NOT EXISTS idx_pos_kds_status ON pos_kds_tickets(status);

-- ==========================================
-- 19. HOUSEKEEPING & LINEN MODULE TABLES
-- ==========================================

CREATE TABLE IF NOT EXISTS hk_room_assignments (
    id TEXT PRIMARY KEY,
    assignment_date TEXT NOT NULL,
    shift TEXT NOT NULL CHECK(shift IN ('MORNING', 'EVENING')),
    floor_section TEXT NOT NULL,
    attendant_name TEXT NOT NULL,
    master_key_card TEXT,
    room_id TEXT NOT NULL REFERENCES rooms(id) ON DELETE CASCADE,
    room_number TEXT NOT NULL,
    room_type TEXT NOT NULL,
    fo_status TEXT NOT NULL,
    hk_status TEXT NOT NULL CHECK(hk_status IN ('VC', 'VCI', 'VD', 'OC', 'OD', 'DND', 'OOO', 'NL', 'SLP')),
    time_in TEXT,
    time_out TEXT,
    linen_changed TEXT NOT NULL DEFAULT '0 Sheets / 0 Towels',
    defects_remarks TEXT,
    assignment_status TEXT NOT NULL DEFAULT 'ASSIGNED' CHECK(assignment_status IN ('ASSIGNED', 'IN_PROGRESS', 'COMPLETED', 'DND')),
    supervisor_signoff TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS hk_room_inspections (
    id TEXT PRIMARY KEY,
    room_id TEXT NOT NULL REFERENCES rooms(id) ON DELETE CASCADE,
    room_number TEXT NOT NULL,
    room_category TEXT NOT NULL,
    attendant_name TEXT NOT NULL,
    inspection_date TEXT NOT NULL,
    purpose TEXT NOT NULL CHECK(purpose IN ('PRE_ARRIVAL', 'VIP_INSPECTION', 'POST_DEPARTURE', 'DEEP_CLEAN')),
    checklist_json TEXT NOT NULL,
    passed_count INTEGER NOT NULL,
    total_count INTEGER NOT NULL,
    release_status TEXT NOT NULL CHECK(release_status IN ('APPROVED_VC', 'HOLD_RECLEAN', 'BLOCKED_MAINTENANCE')),
    supervisor_name TEXT NOT NULL,
    oic_signoff TEXT,
    maintenance_work_order_id TEXT REFERENCES maintenance_work_orders(id) ON DELETE SET NULL,
    created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS hk_laundry_orders (
    id TEXT PRIMARY KEY,
    slip_number TEXT UNIQUE NOT NULL,
    room_id TEXT NOT NULL REFERENCES rooms(id) ON DELETE CASCADE,
    room_number TEXT NOT NULL,
    guest_name TEXT NOT NULL,
    collected_at TEXT NOT NULL,
    service_speed TEXT NOT NULL CHECK(service_speed IN ('REGULAR', 'EXPRESS_50', 'PRESS_ONLY')),
    items_json TEXT NOT NULL,
    care_instructions_json TEXT NOT NULL DEFAULT '[]',
    subtotal REAL NOT NULL DEFAULT 0,
    surcharge REAL NOT NULL DEFAULT 0,
    total_amount REAL NOT NULL DEFAULT 0,
    status TEXT NOT NULL DEFAULT 'COLLECTED' CHECK(status IN ('COLLECTED', 'IN_LAUNDRY', 'DELIVERED')),
    posted_to_folio INTEGER NOT NULL DEFAULT 0,
    folio_transaction_id TEXT,
    valet_name TEXT NOT NULL,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS hk_minibar_slips (
    id TEXT PRIMARY KEY,
    slip_number TEXT UNIQUE NOT NULL,
    room_id TEXT NOT NULL REFERENCES rooms(id) ON DELETE CASCADE,
    room_number TEXT NOT NULL,
    guest_name TEXT NOT NULL,
    checked_by TEXT NOT NULL,
    service_date TEXT NOT NULL,
    items_json TEXT NOT NULL,
    total_charge REAL NOT NULL DEFAULT 0,
    posted_to_folio INTEGER NOT NULL DEFAULT 0,
    folio_transaction_id TEXT,
    created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS hk_lost_and_found (
    id TEXT PRIMARY KEY,
    serial_number TEXT UNIQUE NOT NULL,
    date_found TEXT NOT NULL,
    time_found TEXT NOT NULL,
    location_found TEXT NOT NULL,
    found_by_staff TEXT NOT NULL,
    storage_locker TEXT NOT NULL,
    last_occupant_name TEXT,
    last_occupant_contact TEXT,
    category TEXT NOT NULL CHECK(category IN ('VALUABLES_ELECTRONICS', 'DOCUMENTS_ID', 'CLOTHING_PERSONAL', 'JEWELRY', 'OTHER')),
    description TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'UNCLAIMED' CHECK(status IN ('UNCLAIMED', 'CLAIMED', 'DISPOSED')),
    claimed_by_name TEXT,
    claimed_by_cnic TEXT,
    released_at TEXT,
    supervisor_sign TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS hk_linen_exchanges (
    id TEXT PRIMARY KEY,
    voucher_number TEXT UNIQUE NOT NULL,
    exchange_date TEXT NOT NULL,
    floor_wing TEXT NOT NULL,
    shift TEXT NOT NULL CHECK(shift IN ('MORNING', 'EVENING')),
    department_section TEXT NOT NULL,
    items_json TEXT NOT NULL,
    total_exchanged INTEGER NOT NULL DEFAULT 0,
    handed_over_by TEXT NOT NULL,
    issued_by TEXT NOT NULL,
    verified_by TEXT,
    created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS hk_laundry_dispatches (
    id TEXT PRIMARY KEY,
    challan_number TEXT UNIQUE NOT NULL,
    dispatch_date TEXT NOT NULL,
    receiving_date TEXT,
    vendor_type TEXT NOT NULL CHECK(vendor_type IN ('IN_HOUSE', 'CONTRACTOR')),
    vendor_name TEXT,
    items_json TEXT NOT NULL,
    total_sent INTEGER NOT NULL DEFAULT 0,
    total_received INTEGER NOT NULL DEFAULT 0,
    total_wash_cost REAL NOT NULL DEFAULT 0,
    status TEXT NOT NULL DEFAULT 'DISPATCHED' CHECK(status IN ('DISPATCHED', 'PARTIAL', 'RECEIVED')),
    dispatched_by TEXT NOT NULL,
    collected_by TEXT,
    checked_by TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS hk_master_linen_inventory (
    id TEXT PRIMARY KEY,
    article_name TEXT UNIQUE NOT NULL,
    par_multiplier INTEGER NOT NULL DEFAULT 4 CHECK(par_multiplier IN (3, 4)),
    required_par INTEGER NOT NULL DEFAULT 0,
    in_rooms INTEGER NOT NULL DEFAULT 0,
    in_linen_room INTEGER NOT NULL DEFAULT 0,
    in_laundry INTEGER NOT NULL DEFAULT 0,
    total_actual INTEGER NOT NULL DEFAULT 0,
    variance INTEGER NOT NULL DEFAULT 0,
    new_requisition INTEGER NOT NULL DEFAULT 0,
    updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS hk_linen_condemnations (
    id TEXT PRIMARY KEY,
    ref_number TEXT UNIQUE NOT NULL,
    inspection_date TEXT NOT NULL,
    department_section TEXT NOT NULL,
    article_description TEXT NOT NULL,
    quantity INTEGER NOT NULL,
    damage_cause TEXT NOT NULL CHECK(damage_cause IN ('TORN', 'STAINED', 'BURN', 'WORN_OUT')),
    disposal_action TEXT NOT NULL CHECK(disposal_action IN ('CLEANING_DUSTERS', 'TAILOR_REPAIR', 'SCRAP_WRITEOFF')),
    charge_or_writeoff TEXT NOT NULL,
    inspected_by TEXT NOT NULL,
    approved_by TEXT,
    created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS hk_staff_uniforms (
    id TEXT PRIMARY KEY,
    employee_name TEXT NOT NULL,
    service_id TEXT NOT NULL,
    designation TEXT NOT NULL,
    department TEXT NOT NULL CHECK(department IN ('FO', 'HK', 'KITCHEN_FB', 'SECURITY_MAINT')),
    garment_type TEXT NOT NULL,
    size TEXT NOT NULL,
    quantity INTEGER NOT NULL DEFAULT 1,
    issue_date TEXT NOT NULL,
    return_date TEXT,
    status TEXT NOT NULL DEFAULT 'ISSUED' CHECK(status IN ('ISSUED', 'RETURNED')),
    issued_by TEXT NOT NULL,
    created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_hk_assignments_date ON hk_room_assignments(assignment_date);
CREATE INDEX IF NOT EXISTS idx_hk_assignments_room ON hk_room_assignments(room_id);
CREATE INDEX IF NOT EXISTS idx_hk_inspections_room ON hk_room_inspections(room_id);
CREATE INDEX IF NOT EXISTS idx_hk_laundry_room ON hk_laundry_orders(room_id);
CREATE INDEX IF NOT EXISTS idx_hk_lf_status ON hk_lost_and_found(status);

-- ==========================================
-- 20. GENERAL MANAGEMENT, QMS & HR TABLES
-- ==========================================

CREATE TABLE IF NOT EXISTS mgmt_daily_reports (
    id TEXT PRIMARY KEY,
    report_date TEXT NOT NULL,
    duty_manager TEXT NOT NULL,
    active_courses_vips TEXT NOT NULL,
    facility_status TEXT NOT NULL DEFAULT 'NORMAL' CHECK(facility_status IN ('NORMAL', 'HIGH_ALERT')),
    checklist_json TEXT NOT NULL,
    handover_notes TEXT NOT NULL,
    compiled_by TEXT NOT NULL,
    reviewed_by TEXT,
    created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS mgmt_pnl_reviews (
    id TEXT PRIMARY KEY,
    review_period TEXT NOT NULL,
    fiscal_quarter TEXT NOT NULL,
    accounting_basis TEXT NOT NULL DEFAULT 'ACCRUAL' CHECK(accounting_basis IN ('ACCRUAL', 'CASH')),
    revenue_lines_json TEXT NOT NULL,
    expense_lines_json TEXT NOT NULL,
    gross_revenue_pkr REAL NOT NULL DEFAULT 0,
    total_expense_pkr REAL NOT NULL DEFAULT 0,
    net_surplus_pkr REAL NOT NULL DEFAULT 0,
    cash_bank_balance_pkr REAL NOT NULL DEFAULT 0,
    btc_receivables_pkr REAL NOT NULL DEFAULT 0,
    overdue_btc_pkr REAL NOT NULL DEFAULT 0,
    closing_store_value_pkr REAL NOT NULL DEFAULT 0,
    prepared_by TEXT NOT NULL,
    created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS mgmt_capex_proposals (
    id TEXT PRIMARY KEY,
    proposal_title TEXT NOT NULL,
    justification TEXT NOT NULL,
    department TEXT NOT NULL,
    estimated_cost_pkr REAL NOT NULL DEFAULT 0,
    decision TEXT NOT NULL DEFAULT 'PENDING' CHECK(decision IN ('PENDING', 'APPROVED', 'DEFERRED', 'REJECTED')),
    decided_by TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS mgmt_directives (
    id TEXT PRIMARY KEY,
    ref_code TEXT NOT NULL,
    directive_text TEXT NOT NULL,
    action_owner TEXT NOT NULL,
    target_date TEXT NOT NULL,
    priority TEXT NOT NULL DEFAULT 'HIGH' CHECK(priority IN ('HIGH', 'MEDIUM')),
    status TEXT NOT NULL DEFAULT 'OPEN' CHECK(status IN ('OPEN', 'IN_PROGRESS', 'COMPLETED')),
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS mgmt_quality_audits (
    id TEXT PRIMARY KEY,
    review_period TEXT NOT NULL,
    audit_date TEXT NOT NULL,
    overall_score_percent REAL NOT NULL,
    compliance_status TEXT NOT NULL CHECK(compliance_status IN ('SATISFACTORY', 'NEEDS_ACTION')),
    department_ratings_json TEXT NOT NULL,
    critical_risks TEXT,
    qa_officer TEXT NOT NULL,
    created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS mgmt_guest_feedback (
    id TEXT PRIMARY KEY,
    feedback_date TEXT NOT NULL,
    guest_name TEXT NOT NULL,
    source TEXT NOT NULL,
    rating INTEGER NOT NULL,
    feedback_type TEXT NOT NULL CHECK(feedback_type IN ('COMMENDATION', 'COMPLAINT')),
    category TEXT NOT NULL CHECK(category IN ('NOISE', 'SERVICE_SPEED', 'BILLING', 'ROOM_CLEANLINESS', 'OTHER')),
    comments TEXT NOT NULL,
    capa_action TEXT,
    status TEXT NOT NULL DEFAULT 'OPEN' CHECK(status IN ('OPEN', 'RESOLVED')),
    resolved_at TEXT,
    created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS mgmt_employees (
    id TEXT PRIMARY KEY,
    service_id TEXT UNIQUE NOT NULL,
    full_name TEXT NOT NULL,
    father_or_husband_name TEXT,
    cnic TEXT NOT NULL,
    mobile TEXT NOT NULL,
    emergency_contact TEXT,
    designation TEXT NOT NULL,
    pay_grade TEXT,
    gross_salary_pkr REAL NOT NULL DEFAULT 0,
    department TEXT NOT NULL CHECK(department IN ('FO', 'HK', 'POS_FB', 'STORE_ACCOUNTS', 'MAINT_ADMIN')),
    employment_category TEXT NOT NULL DEFAULT 'REGULAR' CHECK(employment_category IN ('REGULAR', 'CONTRACTUAL', 'DEPUTATION', 'DAILY_WAGE')),
    date_of_joining TEXT NOT NULL,
    bank_iban TEXT,
    security_vetting_json TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'ACTIVE' CHECK(status IN ('ACTIVE', 'ON_LEAVE', 'INACTIVE')),
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS mgmt_duty_rosters (
    id TEXT PRIMARY KEY,
    week_start TEXT NOT NULL,
    department TEXT NOT NULL CHECK(department IN ('FO', 'HK', 'POS_FB', 'STORE_ACCOUNTS', 'MAINT_ADMIN')),
    employee_id TEXT NOT NULL REFERENCES mgmt_employees(id) ON DELETE CASCADE,
    employee_name TEXT NOT NULL,
    designation TEXT NOT NULL,
    mon TEXT NOT NULL DEFAULT 'M',
    tue TEXT NOT NULL DEFAULT 'M',
    wed TEXT NOT NULL DEFAULT 'M',
    thu TEXT NOT NULL DEFAULT 'M',
    fri TEXT NOT NULL DEFAULT 'M',
    sat TEXT NOT NULL DEFAULT 'OFF',
    sun TEXT NOT NULL DEFAULT 'OFF',
    overtime_hours REAL NOT NULL DEFAULT 0,
    updated_at TEXT NOT NULL,
    UNIQUE(week_start, employee_id)
);

CREATE TABLE IF NOT EXISTS mgmt_leave_requests (
    id TEXT PRIMARY KEY,
    employee_id TEXT NOT NULL REFERENCES mgmt_employees(id) ON DELETE CASCADE,
    employee_name TEXT NOT NULL,
    department TEXT NOT NULL,
    leave_type TEXT NOT NULL CHECK(leave_type IN ('CL', 'AL', 'ML', 'C_OFF', 'SHORT_OUT_PASS')),
    from_date TEXT NOT NULL,
    to_date TEXT NOT NULL,
    total_days INTEGER NOT NULL DEFAULT 1,
    reliever_name TEXT,
    reason TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'PENDING' CHECK(status IN ('PENDING', 'APPROVED', 'REJECTED')),
    sanctioned_by TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS mgmt_staff_appraisals (
    id TEXT PRIMARY KEY,
    employee_id TEXT NOT NULL REFERENCES mgmt_employees(id) ON DELETE CASCADE,
    employee_name TEXT NOT NULL,
    department TEXT NOT NULL,
    review_period TEXT NOT NULL,
    turnout_score INTEGER NOT NULL,
    punctuality_score INTEGER NOT NULL,
    skill_sop_score INTEGER NOT NULL,
    courtesy_score INTEGER NOT NULL,
    average_score REAL NOT NULL,
    evaluator_name TEXT NOT NULL,
    remarks TEXT,
    created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_mgmt_emp_dept ON mgmt_employees(department);
CREATE INDEX IF NOT EXISTS idx_mgmt_leave_status ON mgmt_leave_requests(status);
CREATE INDEX IF NOT EXISTS idx_mgmt_dir_status ON mgmt_directives(status);
CREATE INDEX IF NOT EXISTS idx_mgmt_fb_status ON mgmt_guest_feedback(status);

-- ============================================================
-- MAINTENANCE & ENGINEERING MODULE TABLES
-- ============================================================

CREATE TABLE IF NOT EXISTS maint_assets (
    id TEXT PRIMARY KEY,
    asset_code TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    category TEXT NOT NULL CHECK(category IN ('HVAC', 'ELECTRICAL', 'PLUMBING', 'GENERATOR', 'ELEVATOR', 'FIRE_SAFETY', 'KITCHEN_EQUIPMENT', 'OTHER')),
    location TEXT NOT NULL,
    manufacturer_model TEXT,
    serial_number TEXT,
    install_date TEXT,
    warranty_expiry TEXT,
    condition TEXT NOT NULL DEFAULT 'OPERATIONAL' CHECK(condition IN ('OPERATIONAL', 'NEEDS_SERVICE', 'UNDER_REPAIR', 'DECOMMISSIONED')),
    last_service_date TEXT,
    notes TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS maint_pm_schedules (
    id TEXT PRIMARY KEY,
    schedule_code TEXT UNIQUE NOT NULL,
    asset_id TEXT REFERENCES maint_assets(id) ON DELETE SET NULL,
    asset_name TEXT NOT NULL,
    task_title TEXT NOT NULL,
    category TEXT NOT NULL CHECK(category IN ('HVAC', 'ELECTRICAL', 'PLUMBING', 'GENERATOR', 'ELEVATOR', 'FIRE_SAFETY', 'KITCHEN_EQUIPMENT', 'OTHER')),
    frequency TEXT NOT NULL CHECK(frequency IN ('DAILY', 'WEEKLY', 'MONTHLY', 'QUARTERLY', 'ANNUAL')),
    assigned_technician TEXT NOT NULL,
    last_completed_date TEXT,
    next_due_date TEXT NOT NULL,
    checklist_notes TEXT,
    last_remarks TEXT,
    status TEXT NOT NULL DEFAULT 'SCHEDULED' CHECK(status IN ('SCHEDULED', 'DUE_SOON', 'OVERDUE', 'COMPLETED')),
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS maint_utility_logs (
    id TEXT PRIMARY KEY,
    log_date TEXT NOT NULL,
    shift TEXT NOT NULL CHECK(shift IN ('MORNING', 'EVENING', 'NIGHT')),
    recorded_by TEXT NOT NULL,
    grid_electricity_kwh REAL NOT NULL DEFAULT 0,
    solar_generation_kwh REAL NOT NULL DEFAULT 0,
    generator_runtime_hrs REAL NOT NULL DEFAULT 0,
    generator_fuel_liters REAL NOT NULL DEFAULT 0,
    water_tank_level_pct REAL NOT NULL DEFAULT 0,
    water_pump_pressure_psi REAL NOT NULL DEFAULT 0,
    chiller_supply_temp_c REAL NOT NULL DEFAULT 0,
    chiller_return_temp_c REAL NOT NULL DEFAULT 0,
    gas_units_consumed REAL NOT NULL DEFAULT 0,
    estimated_cost_pkr REAL NOT NULL DEFAULT 0,
    remarks TEXT,
    created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS maint_spare_parts (
    id TEXT PRIMARY KEY,
    sku TEXT UNIQUE NOT NULL,
    item_name TEXT NOT NULL,
    category TEXT NOT NULL CHECK(category IN ('HVAC', 'ELECTRICAL', 'PLUMBING', 'GENERATOR', 'ELEVATOR', 'FIRE_SAFETY', 'KITCHEN_EQUIPMENT', 'OTHER')),
    unit TEXT NOT NULL,
    current_stock INTEGER NOT NULL DEFAULT 0,
    min_par_level INTEGER NOT NULL DEFAULT 5,
    unit_cost_pkr REAL NOT NULL DEFAULT 0,
    storage_location TEXT NOT NULL,
    last_restocked_at TEXT,
    updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_maint_pm_next_due ON maint_pm_schedules(next_due_date);
CREATE INDEX IF NOT EXISTS idx_maint_utility_log_date ON maint_utility_logs(log_date);
CREATE INDEX IF NOT EXISTS idx_maint_assets_condition ON maint_assets(condition);

-- ============================================================
-- ACCOUNTS & FINANCE MODULE TABLES
-- ============================================================

CREATE TABLE IF NOT EXISTS acc_btc_invoices (
    id TEXT PRIMARY KEY,
    invoice_number TEXT UNIQUE NOT NULL,
    invoice_date TEXT NOT NULL,
    city_ledger_account TEXT NOT NULL,
    due_date TEXT NOT NULL,
    sponsoring_org TEXT NOT NULL,
    authority_letter_ref TEXT NOT NULL,
    billing_address TEXT,
    attention_officer TEXT,
    billing_scope TEXT NOT NULL CHECK(billing_scope IN ('ROOM_ONLY', 'ROOM_AND_MEALS', 'ALL_INCLUSIVE', 'COURSE_EVENT')),
    has_authority_letter INTEGER NOT NULL DEFAULT 1,
    has_signed_grc INTEGER NOT NULL DEFAULT 1,
    has_signed_folio INTEGER NOT NULL DEFAULT 1,
    lines_json TEXT NOT NULL DEFAULT '[]',
    subtotal_pkr REAL NOT NULL DEFAULT 0,
    tax_pkr REAL NOT NULL DEFAULT 0,
    advance_deposit_pkr REAL NOT NULL DEFAULT 0,
    net_receivable_pkr REAL NOT NULL DEFAULT 0,
    paid_amount_pkr REAL NOT NULL DEFAULT 0,
    balance_due_pkr REAL NOT NULL DEFAULT 0,
    payment_reference TEXT,
    status TEXT NOT NULL DEFAULT 'ISSUED' CHECK(status IN ('ISSUED', 'PARTIAL', 'PAID', 'OVERDUE')),
    prepared_by TEXT NOT NULL,
    checked_by TEXT,
    approved_by TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS acc_payment_vouchers (
    id TEXT PRIMARY KEY,
    voucher_number TEXT UNIQUE NOT NULL,
    voucher_date TEXT NOT NULL,
    account_budget_code TEXT NOT NULL,
    payment_mode TEXT NOT NULL CHECK(payment_mode IN ('CHEQUE', 'IBFT', 'CASH')),
    payee_name TEXT NOT NULL,
    ntn_cnic TEXT,
    cheque_ibft_ref TEXT,
    invoice_grn_ref TEXT NOT NULL,
    description TEXT NOT NULL,
    po_matched INTEGER NOT NULL DEFAULT 1,
    grn_matched INTEGER NOT NULL DEFAULT 1,
    tax_invoice_matched INTEGER NOT NULL DEFAULT 1,
    gross_amount_pkr REAL NOT NULL DEFAULT 0,
    gst_pst_pkr REAL NOT NULL DEFAULT 0,
    wht_rate_pct REAL NOT NULL DEFAULT 0,
    wht_amount_pkr REAL NOT NULL DEFAULT 0,
    advance_retention_pkr REAL NOT NULL DEFAULT 0,
    net_payable_pkr REAL NOT NULL DEFAULT 0,
    status TEXT NOT NULL DEFAULT 'PENDING_AUDIT' CHECK(status IN ('PENDING_AUDIT', 'APPROVED', 'DISBURSED')),
    prepared_by TEXT NOT NULL,
    audited_by TEXT,
    approved_by TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS acc_cashier_remittances (
    id TEXT PRIMARY KEY,
    remittance_date TEXT NOT NULL,
    collection_point TEXT NOT NULL CHECK(collection_point IN ('FO_DESK', 'MESS_FB')),
    shift TEXT NOT NULL CHECK(shift IN ('AM', 'PM', 'NIGHT')),
    cashier_name TEXT NOT NULL,
    opening_float_pkr REAL NOT NULL DEFAULT 25000,
    cash_receipts_pkr REAL NOT NULL DEFAULT 0,
    pos_card_pkr REAL NOT NULL DEFAULT 0,
    btc_transfer_pkr REAL NOT NULL DEFAULT 0,
    paid_outs_pkr REAL NOT NULL DEFAULT 0,
    closing_float_pkr REAL NOT NULL DEFAULT 25000,
    notes_5000 INTEGER NOT NULL DEFAULT 0,
    notes_1000 INTEGER NOT NULL DEFAULT 0,
    notes_500 INTEGER NOT NULL DEFAULT 0,
    small_notes_coins_pkr REAL NOT NULL DEFAULT 0,
    net_physical_drop_pkr REAL NOT NULL DEFAULT 0,
    expected_drop_pkr REAL NOT NULL DEFAULT 0,
    variance_pkr REAL NOT NULL DEFAULT 0,
    handed_over_by TEXT NOT NULL,
    float_taken_by TEXT,
    verified_by_accounts TEXT,
    verified_status TEXT NOT NULL DEFAULT 'PENDING' CHECK(verified_status IN ('PENDING', 'VERIFIED')),
    created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS acc_petty_cash_vouchers (
    id TEXT PRIMARY KEY,
    pcv_number TEXT UNIQUE NOT NULL,
    voucher_date TEXT NOT NULL,
    requesting_department TEXT NOT NULL,
    expense_category TEXT NOT NULL CHECK(expense_category IN ('URGENT_BUY', 'GUEST_PAID_OUT')),
    particulars TEXT NOT NULL,
    cash_memo_ref TEXT,
    amount_pkr REAL NOT NULL DEFAULT 0,
    requested_by TEXT NOT NULL,
    approved_by TEXT,
    received_by TEXT,
    status TEXT NOT NULL DEFAULT 'PENDING' CHECK(status IN ('PENDING', 'APPROVED', 'DISBURSED')),
    created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS acc_tax_filings (
    id TEXT PRIMARY KEY,
    filing_period TEXT NOT NULL,
    tax_type TEXT NOT NULL CHECK(tax_type IN ('GST_PST', 'WHT_INCOME_TAX')),
    authority TEXT NOT NULL CHECK(authority IN ('PRA_FBR_GST', 'FBR_WHT')),
    taxable_base_pkr REAL NOT NULL DEFAULT 0,
    output_tax_pkr REAL NOT NULL DEFAULT 0,
    input_tax_pkr REAL NOT NULL DEFAULT 0,
    net_tax_payable_pkr REAL NOT NULL DEFAULT 0,
    cpr_challan_ref TEXT,
    due_date TEXT NOT NULL,
    filed_date TEXT,
    status TEXT NOT NULL DEFAULT 'PENDING' CHECK(status IN ('PENDING', 'FILED', 'PAID')),
    prepared_by TEXT NOT NULL,
    remarks TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_acc_btc_status ON acc_btc_invoices(status);
CREATE INDEX IF NOT EXISTS idx_acc_pv_status ON acc_payment_vouchers(status);
CREATE INDEX IF NOT EXISTS idx_acc_remit_date ON acc_cashier_remittances(remittance_date);
CREATE INDEX IF NOT EXISTS idx_acc_tax_period ON acc_tax_filings(filing_period);
