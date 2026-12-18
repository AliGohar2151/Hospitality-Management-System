import { DatabaseSync } from "node:sqlite"
import { getDb, initializeDatabase } from "./connection"
import crypto from "node:crypto"

export function seedDatabase(db: DatabaseSync) {
  initializeDatabase(db)

  db.exec(`
    DELETE FROM acc_tax_filings;
    DELETE FROM acc_petty_cash_vouchers;
    DELETE FROM acc_cashier_remittances;
    DELETE FROM acc_payment_vouchers;
    DELETE FROM acc_btc_invoices;
    DELETE FROM maint_pm_schedules;
    DELETE FROM maint_assets;
    DELETE FROM maint_utility_logs;
    DELETE FROM maint_spare_parts;
    DELETE FROM mgmt_staff_appraisals;
    DELETE FROM mgmt_leave_requests;
    DELETE FROM mgmt_duty_rosters;
    DELETE FROM mgmt_employees;
    DELETE FROM mgmt_guest_feedback;
    DELETE FROM mgmt_quality_audits;
    DELETE FROM mgmt_directives;
    DELETE FROM mgmt_capex_proposals;
    DELETE FROM mgmt_pnl_reviews;
    DELETE FROM mgmt_daily_reports;
    DELETE FROM hk_staff_uniforms;
    DELETE FROM hk_linen_condemnations;
    DELETE FROM hk_master_linen_inventory;
    DELETE FROM hk_laundry_dispatches;
    DELETE FROM hk_linen_exchanges;
    DELETE FROM hk_lost_and_found;
    DELETE FROM hk_minibar_slips;
    DELETE FROM hk_laundry_orders;
    DELETE FROM hk_room_inspections;
    DELETE FROM hk_room_assignments;
    DELETE FROM pos_kds_tickets;
    DELETE FROM pos_order_items;
    DELETE FROM pos_orders;
    DELETE FROM pos_tables;
    DELETE FROM pos_menu_items;
    DELETE FROM night_audit_runs;
    DELETE FROM front_office_log_book;
    DELETE FROM maintenance_work_orders;
    DELETE FROM housekeeping_discrepancies;
    DELETE FROM cashier_shift_reports;
    DELETE FROM allowance_rebate_vouchers;
    DELETE FROM paid_out_vouchers;
    DELETE FROM folio_transactions;
    DELETE FROM guest_folios;
    DELETE FROM wake_up_calls;
    DELETE FROM left_luggage;
    DELETE FROM key_control_register;
    DELETE FROM guest_registrations;
    DELETE FROM reservation_amendments;
    DELETE FROM reservations;
    DELETE FROM guests;
    DELETE FROM rooms;
  `)

  console.log("Seeding Grand Hotel & Resort Database (Core Schema with PKR Currency)...")

  const now = new Date().toISOString()
  const todayStr = now.slice(0, 10)

  const tomorrow = new Date()
  tomorrow.setDate(tomorrow.getDate() + 1)
  const tomorrowStr = tomorrow.toISOString().slice(0, 10)

  const in2Days = new Date()
  in2Days.setDate(in2Days.getDate() + 2)
  const in2DaysStr = in2Days.toISOString().slice(0, 10)

  const in3Days = new Date()
  in3Days.setDate(in3Days.getDate() + 3)
  const in3DaysStr = in3Days.toISOString().slice(0, 10)

  const in5Days = new Date()
  in5Days.setDate(in5Days.getDate() + 5)
  const in5DaysStr = in5Days.toISOString().slice(0, 10)

  const in6Days = new Date()
  in6Days.setDate(in6Days.getDate() + 6)
  const in6DaysStr = in6Days.toISOString().slice(0, 10)

  // 1. Insert Rooms with PKR Base Rates
  const roomsData = [
    { num: "101", floor: 1, type: "STANDARD_SINGLE", rate: 18000, status: "VC", features: ["Single Bed", "Garden View", "High-speed WiFi"] },
    { num: "102", floor: 1, type: "STANDARD_SINGLE", rate: 18000, status: "VC", features: ["Single Bed", "Quiet Courtyard", "Work Desk"] },
    { num: "103", floor: 1, type: "TWIN", rate: 22000, status: "VC", features: ["Two Twin Beds", "Garden View", "Coffee Station"] },
    { num: "104", floor: 1, type: "TWIN", rate: 22000, status: "VD", features: ["Two Twin Beds", "Street View"] },

    { num: "201", floor: 2, type: "DELUXE_DOUBLE", rate: 28000, status: "OC", features: ["King Bed", "Balcony", "Smart TV", "Mini Bar"] },
    { num: "202", floor: 2, type: "DELUXE_DOUBLE", rate: 28000, status: "VC", features: ["King Bed", "Pool View", "Mini Fridge"] },
    { num: "203", floor: 2, type: "DELUXE_DOUBLE", rate: 28000, status: "VC", features: ["Queen Bed", "Sea Breeze Balcony"] },
    { num: "204", floor: 2, type: "TWIN", rate: 22000, status: "VC", features: ["Two Twin Beds", "City View"] },

    { num: "301", floor: 3, type: "EXECUTIVE_SUITE", rate: 55000, status: "OC", features: ["King Bed", "Living Room", "Ocean Panoramic View", "Jacuzzi"] },
    { num: "302", floor: 3, type: "EXECUTIVE_SUITE", rate: 55000, status: "VC", features: ["King Bed", "Private Terrace", "Meeting Lounge"] },
    { num: "303", floor: 3, type: "DELUXE_DOUBLE", rate: 30000, status: "VC", features: ["King Bed", "High Floor Sunset View"] },
    { num: "304", floor: 3, type: "DELUXE_DOUBLE", rate: 30000, status: "VC", features: ["King Bed", "Penthouse Level Access"] },
  ]

  const roomIds: Record<string, string> = {}
  const getRoomId = (num: string): string => roomIds[num] || ""
  const insertRoom = db.prepare(`
    INSERT INTO rooms (id, room_number, floor, room_type, base_rate, max_occupancy_adults, max_occupancy_children, pms_status, features, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, 2, 1, ?, ?, ?, ?)
  `)

  for (const r of roomsData) {
    const id = crypto.randomUUID()
    roomIds[r.num] = id
    insertRoom.run(id, r.num, r.floor, r.type, r.rate, r.status, JSON.stringify(r.features), now, now)
  }

  // 2. Insert Guests
  const guest1Id = crypto.randomUUID()
  db.prepare(`
    INSERT INTO guests (id, title, full_name, passport_or_cnic, nationality, contact_number, email, permanent_address, company_name, vip_status, created_at, updated_at)
    VALUES (?, 'Mr.', 'Robert Thorne', 'GB88349211', 'British', '+44 7911 123456', 'r.thorne@apex-corp.co.uk', '14 Kensington Church St, London, UK', 'Apex Global UK', 1, ?, ?)
  `).run(guest1Id, now, now)

  const guest2Id = crypto.randomUUID()
  db.prepare(`
    INSERT INTO guests (id, title, full_name, passport_or_cnic, nationality, contact_number, email, permanent_address, company_name, vip_status, created_at, updated_at)
    VALUES (?, 'Dr.', 'Elena Rostova', 'DE94810238', 'German', '+49 30 901820', 'elena.rostova@charite.de', 'Unter den Linden 42, Berlin, Germany', 'Charite Berlin', 1, ?, ?)
  `).run(guest2Id, now, now)

  const guest3Id = crypto.randomUUID()
  db.prepare(`
    INSERT INTO guests (id, title, full_name, passport_or_cnic, nationality, contact_number, email, permanent_address, vip_status, created_at, updated_at)
    VALUES (?, 'Ms.', 'Sarah Jenkins', 'AU12984102', 'Australian', '+61 2 9210 5000', 'sarah.jenkins@sydney-arts.org', '18 George St, Sydney, Australia', 0, ?, ?)
  `).run(guest3Id, now, now)

  const guest4Id = crypto.randomUUID()
  db.prepare(`
    INSERT INTO guests (id, title, full_name, passport_or_cnic, nationality, contact_number, email, permanent_address, vip_status, created_at, updated_at)
    VALUES (?, 'Mr.', 'Tariq Mehmood', '42201-8931201-3', 'Pakistani', '+92 300 8291024', 'tariq.mehmood@karachitrade.pk', 'Clifton Block 4, Karachi, Pakistan', 1, ?, ?)
  `).run(guest4Id, now, now)

  const guest5Id = crypto.randomUUID()
  db.prepare(`
    INSERT INTO guests (id, title, full_name, passport_or_cnic, nationality, contact_number, email, permanent_address, vip_status, created_at, updated_at)
    VALUES (?, 'Mrs.', 'Zainab Ali', '61101-1938210-2', 'Pakistani', '+92 321 5192831', 'zainab.ali@isb-venture.com', 'F-7/2 Islamabad, Pakistan', 0, ?, ?)
  `).run(guest5Id, now, now)

  // 3. Reservations & Checked-in folios

  // Booking 1: Robert Thorne in 201 (Checked In: today -> in 3 days)
  const res1Id = crypto.randomUUID()
  const ref1 = `GH-${todayStr.replace(/-/g, "")}-A101`
  db.prepare(`
    INSERT INTO reservations (
      id, booking_reference, guest_id, assigned_room_id, room_type_requested,
      booking_channel, booking_date, check_in_date, check_out_date, total_nights,
      adults_count, children_count, agreed_room_rate, total_accommodation_charge,
      meal_plan, deposit_amount, deposit_payment_method, status, actual_check_in_at,
      created_by_agent, created_at, updated_at
    ) VALUES (?, ?, ?, ?, 'DELUXE_DOUBLE', 'CORPORATE', ?, ?, ?, 3, 1, 0, 28000, 84000, 'MAP', 28000, 'CREDIT_CARD', 'CHECKED_IN', ?, 'FO_AGENT_01', ?, ?)
  `).run(res1Id, ref1, guest1Id, getRoomId("201"), todayStr, todayStr, in3DaysStr, now, now, now)

  const reg1Id = crypto.randomUUID()
  db.prepare(`
    INSERT INTO guest_registrations (
      id, reservation_id, guest_id, assigned_room_id, arrival_datetime, departure_date,
      billing_arrangement, pre_auth_amount, accepted_terms, in_room_safe_acknowledged,
      non_smoking_agreed, guest_digital_signature, processed_by_agent_id, key_card_issued, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, 'COMPANY_ACCOUNT', 50000, 1, 1, 1, 'Robert Thorne', 'FO_AGENT_01', 1, ?)
  `).run(reg1Id, res1Id, guest1Id, getRoomId("201"), now, in3DaysStr, now)

  const folio1Id = crypto.randomUUID()
  const folioNum1 = `FOL-${todayStr.replace(/-/g, "")}-001`
  db.prepare(`
    INSERT INTO guest_folios (id, folio_number, reservation_id, guest_id, room_id, cashier_id, status, total_charges, total_credits, outstanding_balance, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, 'CASHIER_01', 'OPEN', 8500.0, 28000.0, -19500.0, ?, ?)
  `).run(folio1Id, folioNum1, res1Id, guest1Id, getRoomId("201"), now, now)

  db.prepare(`
    INSERT INTO folio_transactions (id, folio_id, date_time, voucher_reference, category, description, type, amount, cashier_id, payment_method, created_at)
    VALUES (?, ?, ?, 'DEP-001', 'ADVANCE_DEPOSIT', 'Advance Deposit at Check-In', 'CREDIT', 28000.0, 'CASHIER_01', 'CREDIT_CARD', ?)
  `).run(crypto.randomUUID(), folio1Id, now, now)

  db.prepare(`
    INSERT INTO folio_transactions (id, folio_id, date_time, voucher_reference, category, description, type, amount, cashier_id, created_at)
    VALUES (?, ?, ?, 'FB-00441', 'FOOD_AND_BEVERAGE', 'Dinner at Grand Panorama Restaurant', 'DEBIT', 8500.0, 'CASHIER_REST_01', ?)
  `).run(crypto.randomUUID(), folio1Id, now, now)

  // Booking 2: Dr. Elena Rostova in 301 (Checked In: today -> in 5 days)
  const res2Id = crypto.randomUUID()
  const ref2 = `GH-${todayStr.replace(/-/g, "")}-E301`
  db.prepare(`
    INSERT INTO reservations (
      id, booking_reference, guest_id, assigned_room_id, room_type_requested,
      booking_channel, booking_date, check_in_date, check_out_date, total_nights,
      adults_count, children_count, agreed_room_rate, total_accommodation_charge,
      meal_plan, deposit_amount, deposit_payment_method, status, actual_check_in_at,
      created_by_agent, created_at, updated_at
    ) VALUES (?, ?, ?, ?, 'EXECUTIVE_SUITE', 'OFFICIAL_WEBSITE', ?, ?, ?, 5, 2, 0, 55000, 275000, 'AP', 55000, 'CREDIT_CARD', 'CHECKED_IN', ?, 'FO_AGENT_01', ?, ?)
  `).run(res2Id, ref2, guest2Id, getRoomId("301"), todayStr, todayStr, in5DaysStr, now, now, now)

  const folio2Id = crypto.randomUUID()
  const folioNum2 = `FOL-${todayStr.replace(/-/g, "")}-002`
  db.prepare(`
    INSERT INTO guest_folios (id, folio_number, reservation_id, guest_id, room_id, cashier_id, status, total_charges, total_credits, outstanding_balance, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, 'CASHIER_01', 'OPEN', 12000.0, 55000.0, -43000.0, ?, ?)
  `).run(folio2Id, folioNum2, res2Id, guest2Id, getRoomId("301"), now, now)

  db.prepare(`
    INSERT INTO folio_transactions (id, folio_id, date_time, voucher_reference, category, description, type, amount, cashier_id, payment_method, created_at)
    VALUES (?, ?, ?, 'DEP-002', 'ADVANCE_DEPOSIT', 'Advance Deposit Suite 301', 'CREDIT', 55000.0, 'CASHIER_01', 'CREDIT_CARD', ?)
  `).run(crypto.randomUUID(), folio2Id, now, now)

  db.prepare(`
    INSERT INTO folio_transactions (id, folio_id, date_time, voucher_reference, category, description, type, amount, cashier_id, created_at)
    VALUES (?, ?, ?, 'SPA-0012', 'MISC_SERVICE', 'Executive Wellness & Spa Package', 'DEBIT', 12000.0, 'CASHIER_SPA_01', ?)
  `).run(crypto.randomUUID(), folio2Id, now, now)

  // Booking 3: Sarah Jenkins in 202 (Confirmed: tomorrow -> in 5 days)
  const res3Id = crypto.randomUUID()
  const ref3 = `GH-${todayStr.replace(/-/g, "")}-B202`
  db.prepare(`
    INSERT INTO reservations (
      id, booking_reference, guest_id, assigned_room_id, room_type_requested,
      booking_channel, booking_date, check_in_date, check_out_date, total_nights,
      adults_count, children_count, agreed_room_rate, total_accommodation_charge,
      meal_plan, deposit_amount, deposit_payment_method, status,
      created_by_agent, created_at, updated_at
    ) VALUES (?, ?, ?, ?, 'DELUXE_DOUBLE', 'OTA', ?, ?, ?, 4, 2, 1, 28000, 112000, 'CP', 28000, 'CREDIT_CARD', 'CONFIRMED', 'OTA_INTEGRATION', ?, ?)
  `).run(res3Id, ref3, guest3Id, getRoomId("202"), todayStr, tomorrowStr, in5DaysStr, now, now)

  // Booking 4: Tariq Mehmood in 101 (Confirmed: in 3 days -> in 6 days)
  const res4Id = crypto.randomUUID()
  const ref4 = `GH-${todayStr.replace(/-/g, "")}-T101`
  db.prepare(`
    INSERT INTO reservations (
      id, booking_reference, guest_id, assigned_room_id, room_type_requested,
      booking_channel, booking_date, check_in_date, check_out_date, total_nights,
      adults_count, children_count, agreed_room_rate, total_accommodation_charge,
      meal_plan, deposit_amount, deposit_payment_method, status,
      created_by_agent, created_at, updated_at
    ) VALUES (?, ?, ?, ?, 'STANDARD_SINGLE', 'CORPORATE', ?, ?, ?, 3, 1, 0, 18000, 54000, 'CP', 18000, 'BANK_TRANSFER', 'CONFIRMED', 'FO_AGENT_01', ?, ?)
  `).run(res4Id, ref4, guest4Id, getRoomId("101"), todayStr, in3DaysStr, in6DaysStr, now, now)

  // Booking 5: Zainab Ali in 103 (Confirmed: in 2 days -> in 5 days)
  const res5Id = crypto.randomUUID()
  const ref5 = `GH-${todayStr.replace(/-/g, "")}-Z103`
  db.prepare(`
    INSERT INTO reservations (
      id, booking_reference, guest_id, assigned_room_id, room_type_requested,
      booking_channel, booking_date, check_in_date, check_out_date, total_nights,
      adults_count, children_count, agreed_room_rate, total_accommodation_charge,
      meal_plan, deposit_amount, deposit_payment_method, status,
      created_by_agent, created_at, updated_at
    ) VALUES (?, ?, ?, ?, 'TWIN', 'PHONE', ?, ?, ?, 3, 2, 1, 22000, 66000, 'MAP', 22000, 'CASH', 'CONFIRMED', 'FO_AGENT_02', ?, ?)
  `).run(res5Id, ref5, guest5Id, getRoomId("103"), todayStr, in2DaysStr, in5DaysStr, now, now)

  // Key issued for 201 & 301
  db.prepare(`
    INSERT INTO key_control_register (id, key_id, key_type, room_id, issued_to_name, department_or_guest, time_out, issued_by_agent, status, remarks_or_incidents, created_at, updated_at)
    VALUES (?, 'K-201-A', 'ROOM_KEY', ?, 'Robert Thorne', 'Room Guest (201)', ?, 'FO_AGENT_01', 'ISSUED', 'Issued at Check-In', ?, ?)
  `).run(crypto.randomUUID(), getRoomId("201"), now, now, now)

  db.prepare(`
    INSERT INTO key_control_register (id, key_id, key_type, room_id, issued_to_name, department_or_guest, time_out, issued_by_agent, status, remarks_or_incidents, created_at, updated_at)
    VALUES (?, 'K-301-A', 'ROOM_KEY', ?, 'Dr. Elena Rostova', 'Suite Guest (301)', ?, 'FO_AGENT_01', 'ISSUED', 'VIP Executive Suite Key', ?, ?)
  `).run(crypto.randomUUID(), getRoomId("301"), now, now, now)

  // Master key
  db.prepare(`
    INSERT INTO key_control_register (id, key_id, key_type, issued_to_name, department_or_guest, time_out, issued_by_agent, status, remarks_or_incidents, created_at, updated_at)
    VALUES (?, 'MASTER-01', 'MASTER', 'Maria Santos', 'Housekeeping Floor 2 & 3', ?, 'FO_AGENT_01', 'ISSUED', 'Morning shift master key', ?, ?)
  `).run(crypto.randomUUID(), now, now, now)

  // Luggage deposit
  db.prepare(`
    INSERT INTO left_luggage (id, claim_check_number, guest_name, room_number, number_of_pieces, storage_location_rack, date_time_deposited, received_by_bellman, condition_notes, status, created_at, updated_at)
    VALUES (?, 'LL-000001', 'Tariq Mehmood', '101', 2, 'Bell Desk Rack A-02', ?, 'James Wilson (Bellman #4)', 'Hard suitcase, briefcase', 'STORED', ?, ?)
  `).run(crypto.randomUUID(), now, now, now)

  // Wake-up call
  db.prepare(`
    INSERT INTO wake_up_calls (id, target_date, shift, room_id, guest_name, requested_time, status, remarks, created_at, updated_at)
    VALUES (?, ?, 'MORNING', ?, 'Dr. Elena Rostova', '06:30', 'PENDING', 'Early departure for keynote address', ?, ?)
  `).run(crypto.randomUUID(), tomorrowStr, getRoomId("301"), now, now)

  // Maintenance Work Order
  db.prepare(`
    INSERT INTO maintenance_work_orders (id, work_order_number, date_time, requested_by_agent, room_id, location, priority_level, category, issue_description, status, created_at, updated_at)
    VALUES (?, 'MWO-20261108-01', ?, 'FO_AGENT_01', ?, 'Room 302 - Executive Suite', 'ROUTINE', 'HVAC', 'Thermostat calibration check', 'OPEN', ?, ?)
  `).run(crypto.randomUUID(), now, getRoomId("302"), now, now)

  // Discrepancy report
  db.prepare(`
    INSERT INTO housekeeping_discrepancies (id, report_date, shift, room_id, room_number, front_office_pms_status, housekeeping_physical_status, discrepancy_found, prepared_by, status, created_at)
    VALUES (?, ?, 'MORNING', ?, '104', 'VD', 'VD', 1, 'Housekeeping Supervisor Amina', 'OPEN', ?)
  `).run(crypto.randomUUID(), todayStr, getRoomId("104"), now)

  // Shift handover logbook
  db.prepare(`
    INSERT INTO front_office_log_book (id, date, outgoing_shift, incoming_shift, duty_manager_on_duty, vip_arrivals_and_requests, pending_issues_and_adjustments, operational_and_security_incidents, handed_over_by, handed_over_time, taken_over_by, taken_over_time, created_at)
    VALUES (?, ?, 'MORNING', 'EVENING', 'Marcus Vance', 'Robert Thorne VIP in 201, Dr. Elena Rostova in Suite 301', 'Room 104 in turnaround', 'All keys logged in register', 'Agent Sarah M.', '15:00', 'Agent Kevin P.', '15:00', ?)
  `).run(crypto.randomUUID(), todayStr, now)

  ensurePosSeeded(db)
  ensureHousekeepingSeeded(db)
  ensureManagementSeeded(db)
  ensureMaintenanceSeeded(db)
  ensureAccountsSeeded(db)

  console.log("Database seeded successfully with PKR currency.")
}

const DEFAULT_POS_MENU = [
  { id: "m1", name: "Chicken Corn Soup", category: "Starters", price_pkr: 450, in_stock: 1 },
  { id: "m2", name: "Dynamite Prawns", category: "Starters", price_pkr: 1150, in_stock: 1 },
  { id: "m3", name: "Loaded Cheese Fries", category: "Starters", price_pkr: 550, in_stock: 1 },
  { id: "m4", name: "Chicken Biryani", category: "Mains", price_pkr: 650, in_stock: 1 },
  { id: "m5", name: "Mutton Karahi (Half)", category: "Mains", price_pkr: 2200, in_stock: 1 },
  { id: "m6", name: "Chicken Alfredo Pasta", category: "Mains", price_pkr: 1250, in_stock: 1 },
  { id: "m7", name: "Garlic Naan", category: "Mains", price_pkr: 120, in_stock: 1 },
  { id: "m8", name: "Chicken Tikka (Leg)", category: "Grill & BBQ", price_pkr: 480, in_stock: 1 },
  { id: "m9", name: "Beef Seekh Kabab (4 pcs)", category: "Grill & BBQ", price_pkr: 850, in_stock: 1 },
  { id: "m10", name: "Malai Boti Platter", category: "Grill & BBQ", price_pkr: 1100, in_stock: 1 },
  { id: "m11", name: "Crispy Zinger Burger", category: "Fast Food", price_pkr: 680, in_stock: 1 },
  { id: "m12", name: "Smoky Club Sandwich", category: "Fast Food", price_pkr: 750, in_stock: 1 },
  { id: "m13", name: 'Margherita Pizza (12")', category: "Fast Food", price_pkr: 1450, in_stock: 1 },
  { id: "m14", name: "Mint Margarita", category: "Beverages", price_pkr: 320, in_stock: 1 },
  { id: "m15", name: "Fresh Lime Soda", category: "Beverages", price_pkr: 220, in_stock: 1 },
  { id: "m16", name: "Iced Caramel Latte", category: "Beverages", price_pkr: 580, in_stock: 1 },
  { id: "m17", name: "Mineral Water (L)", category: "Beverages", price_pkr: 120, in_stock: 1 },
  { id: "m18", name: "Hot Gulab Jamun (3 pcs)", category: "Desserts", price_pkr: 380, in_stock: 1 },
  { id: "m19", name: "Chocolate Lava Cake", category: "Desserts", price_pkr: 690, in_stock: 1 },
  { id: "m20", name: "Shahi Kheer", category: "Desserts", price_pkr: 350, in_stock: 1 },
]

const DEFAULT_POS_TABLES = [
  { id: "table-1", table_number: 1, capacity: 2 },
  { id: "table-2", table_number: 2, capacity: 2 },
  { id: "table-3", table_number: 3, capacity: 4 },
  { id: "table-4", table_number: 4, capacity: 4 },
  { id: "table-5", table_number: 5, capacity: 4 },
  { id: "table-6", table_number: 6, capacity: 4 },
  { id: "table-7", table_number: 7, capacity: 6 },
  { id: "table-8", table_number: 8, capacity: 6 },
  { id: "table-9", table_number: 9, capacity: 6 },
  { id: "table-10", table_number: 10, capacity: 8 },
  { id: "table-11", table_number: 11, capacity: 8 },
  { id: "table-12", table_number: 12, capacity: 4 },
]

export function ensurePosSeeded(db: DatabaseSync) {
  const now = new Date().toISOString()

  const menuCountRow = db.prepare("SELECT COUNT(*) as count FROM pos_menu_items").get() as any
  if (Number(menuCountRow?.count || 0) === 0) {
    const insertMenu = db.prepare(
      `INSERT INTO pos_menu_items (id, name, category, price_pkr, in_stock, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    )
    for (const item of DEFAULT_POS_MENU) {
      insertMenu.run(item.id, item.name, item.category, item.price_pkr, item.in_stock, now, now)
    }
  }

  const tablesCountRow = db.prepare("SELECT COUNT(*) as count FROM pos_tables").get() as any
  if (Number(tablesCountRow?.count || 0) === 0) {
    const insertTable = db.prepare(
      `INSERT INTO pos_tables (id, table_number, capacity, status, active_order_id, updated_at)
       VALUES (?, ?, ?, 'AVAILABLE', NULL, ?)`
    )
    for (const tbl of DEFAULT_POS_TABLES) {
      insertTable.run(tbl.id, tbl.table_number, tbl.capacity, now)
    }
  }

  const ordersCountRow = db.prepare("SELECT COUNT(*) as count FROM pos_orders").get() as any
  if (Number(ordersCountRow?.count || 0) === 0) {
    const table3Row = db.prepare("SELECT id FROM pos_tables WHERE table_number = 3").get() as any
    const table3Id = table3Row?.id || "table-3"

    // 1. Sample Completed Takeaway Order (#1000)
    const completedOrderId = crypto.randomUUID()
    const pastIso = new Date(Date.now() - 45 * 60000).toISOString()
    db.prepare(
      `INSERT INTO pos_orders (
        id, order_number, order_type, table_id, room_id, guest_name,
        subtotal, tax_rate, tax_amount, discount_amount, grand_total,
        payment_method, amount_tendered, change_due, status, created_at, completed_at
      ) VALUES (?, '#1000', 'TAKEAWAY', NULL, NULL, 'Sara Ali', 1910, 15, 286.5, 0, 2196.5, 'CARD', 2196.5, 0, 'COMPLETED', ?, ?)`
    ).run(completedOrderId, pastIso, pastIso)

    const insertItem = db.prepare(
      `INSERT INTO pos_order_items (id, order_id, menu_item_id, item_name, unit_price, quantity, kitchen_note)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    )
    insertItem.run(crypto.randomUUID(), completedOrderId, "m11", "Crispy Zinger Burger", 680, 2, "No onions")
    insertItem.run(crypto.randomUUID(), completedOrderId, "m3", "Loaded Cheese Fries", 550, 1, null)

    // 2. Sample Open Dine-In Order on Table 3 (#1001) + KDS Ticket
    const activeOrderId = crypto.randomUUID()
    const kotTimeIso = new Date(Date.now() - 8 * 60000).toISOString()
    db.prepare(
      `INSERT INTO pos_orders (
        id, order_number, order_type, table_id, room_id, guest_name,
        subtotal, tax_rate, tax_amount, discount_amount, grand_total,
        payment_method, amount_tendered, change_due, status, created_at, completed_at
      ) VALUES (?, '#1001', 'DINE_IN', ?, NULL, 'Ahmed Khan', 1940, 15, 291, 0, 2231, 'UNPAID', 0, 0, 'OPEN', ?, NULL)`
    ).run(activeOrderId, table3Id, kotTimeIso)

    insertItem.run(crypto.randomUUID(), activeOrderId, "m4", "Chicken Biryani", 650, 2, "Extra raita")
    insertItem.run(crypto.randomUUID(), activeOrderId, "m14", "Mint Margarita", 320, 2, null)

    db.prepare(
      `UPDATE pos_tables SET status = 'OCCUPIED', active_order_id = ?, updated_at = ? WHERE id = ?`
    ).run(activeOrderId, kotTimeIso, table3Id)

    db.prepare(
      `INSERT INTO pos_kds_tickets (
        id, ticket_number, order_id, order_number, order_type, table_number, room_number,
        guest_name, items_json, status, created_at, updated_at
      ) VALUES (?, 'KOT-1001', ?, '#1001', 'DINE_IN', 3, NULL, 'Ahmed Khan', ?, 'PREPARING', ?, ?)`
    ).run(
      crypto.randomUUID(),
      activeOrderId,
      JSON.stringify([
        { menu_item_id: "m4", item_name: "Chicken Biryani", unit_price: 650, quantity: 2, kitchen_note: "Extra raita" },
        { menu_item_id: "m14", item_name: "Mint Margarita", unit_price: 320, quantity: 2, kitchen_note: "" },
      ]),
      kotTimeIso,
      kotTimeIso
    )
  }
}

const DEFAULT_MASTER_LINEN = [
  { id: "ln-1", article: "Bed Sheet — King / Double", req: 48, rooms: 12, linen: 22, laundry: 14, reqNew: 0 },
  { id: "ln-2", article: "Bed Sheet — Single", req: 48, rooms: 10, linen: 24, laundry: 12, reqNew: 2 },
  { id: "ln-3", article: "Duvet Cover — Double / Single", req: 48, rooms: 12, linen: 20, laundry: 16, reqNew: 0 },
  { id: "ln-4", article: "Duvet Insert / Quilt", req: 36, rooms: 12, linen: 18, laundry: 6, reqNew: 0 },
  { id: "ln-5", article: "Pillow Case (Standard)", req: 96, rooms: 24, linen: 44, laundry: 24, reqNew: 4 },
  { id: "ln-6", article: "Pillow (Microfiber / Foam)", req: 48, rooms: 24, linen: 22, laundry: 0, reqNew: 2 },
  { id: "ln-7", article: "Mattress Protector", req: 36, rooms: 12, linen: 16, laundry: 8, reqNew: 0 },
  { id: "ln-8", article: "Bath Towel (Large)", req: 96, rooms: 24, linen: 40, laundry: 28, reqNew: 4 },
  { id: "ln-9", article: "Hand Towel / Face Towel", req: 96, rooms: 24, linen: 42, laundry: 30, reqNew: 0 },
  { id: "ln-10", article: "Bath Mat", req: 48, rooms: 12, linen: 24, laundry: 12, reqNew: 0 },
  { id: "ln-11", article: "Mess Table Cloth / Napkins", req: 120, rooms: 0, linen: 80, laundry: 35, reqNew: 5 },
]

export function ensureHousekeepingSeeded(db: DatabaseSync) {
  const now = new Date().toISOString()
  const todayStr = now.slice(0, 10)

  // 1. Master Linen Inventory
  const linenCountRow = db.prepare("SELECT COUNT(*) as count FROM hk_master_linen_inventory").get() as any
  if (Number(linenCountRow?.count || 0) === 0) {
    const insertLinen = db.prepare(
      `INSERT INTO hk_master_linen_inventory (
        id, article_name, par_multiplier, required_par, in_rooms, in_linen_room,
        in_laundry, total_actual, variance, new_requisition, updated_at
      ) VALUES (?, ?, 4, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    for (const ln of DEFAULT_MASTER_LINEN) {
      const totalActual = ln.rooms + ln.linen + ln.laundry
      const variance = totalActual - ln.req
      insertLinen.run(
        ln.id,
        ln.article,
        ln.req,
        ln.rooms,
        ln.linen,
        ln.laundry,
        totalActual,
        variance,
        ln.reqNew,
        now
      )
    }
  }

  // 2. Room Assignments (only if rooms exist and assignments are empty)
  const assignCountRow = db.prepare("SELECT COUNT(*) as count FROM hk_room_assignments").get() as any
  if (Number(assignCountRow?.count || 0) === 0) {
    const existingRooms = db.prepare("SELECT * FROM rooms ORDER BY room_number ASC LIMIT 4").all() as any[]
    const insertAssign = db.prepare(
      `INSERT INTO hk_room_assignments (
        id, assignment_date, shift, floor_section, attendant_name, master_key_card,
        room_id, room_number, room_type, fo_status, hk_status, time_in, time_out,
        linen_changed, defects_remarks, assignment_status, supervisor_signoff, created_at, updated_at
      ) VALUES (?, ?, 'MORNING', ?, ?, 'MK-FLR-01', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Supervisor Amina', ?, ?)`
    )
    existingRooms.slice(0, 3).forEach((rm, idx) => {
      const isClean = rm.pms_status === "VC" || rm.pms_status === "OC"
      const foStatus = rm.pms_status === "OC" || rm.pms_status === "OD" ? "OCC" : "VAC"
      insertAssign.run(
        crypto.randomUUID(),
        todayStr,
        `Floor ${rm.floor}`,
        idx === 0 ? "Sajid Mehmood" : idx === 1 ? "Maria Santos" : "Imran Ali",
        rm.id,
        rm.room_number,
        rm.room_type,
        foStatus,
        rm.pms_status,
        isClean ? "08:30" : null,
        isClean ? "09:10" : null,
        isClean ? "2 Sheets / 4 Towels" : "Pending",
        isClean ? "Standard morning refresh completed" : "Scheduled for immediate turnaround",
        isClean ? "COMPLETED" : "ASSIGNED",
        now,
        now
      )
    })

    // Seed 1 sample inspection on the first clean room if available
    const firstRoom = existingRooms[0]
    if (firstRoom) {
      const inspCountRow = db.prepare("SELECT COUNT(*) as count FROM hk_room_inspections").get() as any
      if (Number(inspCountRow?.count || 0) === 0) {
        const defaultChecklist = [
          { area: "Entrance & Door", standard: "Door lock, key card slot, peephole, fire exit map", passed: true, remarks: "" },
          { area: "Bed & Linen", standard: "Crisp sheets, pillow cases, mattress pad, bedspread", passed: true, remarks: "" },
          { area: "Furniture & Desk", standard: "Dust-free surfaces, stationery kit, chair condition", passed: true, remarks: "" },
          { area: "Wardrobe & Safe", standard: "Hangers count, laundry bag & slip, extra blanket, safe", passed: true, remarks: "" },
          { area: "Lighting & HVAC", standard: "All bulbs working, AC/Heater thermostat, curtains", passed: true, remarks: "" },
          { area: "Electronics", standard: "TV & remote, intercom phone, Wi-Fi info, electric kettle", passed: true, remarks: "" },
          { area: "Tea / Hospitality Tray", standard: "Water bottles, tea/coffee sachets, clean mugs & spoons", passed: true, remarks: "" },
          { area: "Bathroom Fixtures", standard: "WC sanitized, vanity mirror, shower pressure, hot water", passed: true, remarks: "" },
          { area: "Towels & Amenities", standard: "Bath & hand towels, bath mat, soap, shampoo, dental kit", passed: true, remarks: "" },
          { area: "Floor & Fragrance", standard: "Carpet vacuumed / tiles mopped, fresh room ambiance", passed: true, remarks: "" },
        ]
        db.prepare(
          `INSERT INTO hk_room_inspections (
            id, room_id, room_number, room_category, attendant_name, inspection_date,
            purpose, checklist_json, passed_count, total_count, release_status,
            supervisor_name, oic_signoff, maintenance_work_order_id, created_at
          ) VALUES (?, ?, ?, ?, 'Sajid Mehmood', ?, 'PRE_ARRIVAL', ?, 10, 10, 'APPROVED_VC', 'Supervisor Amina', 'OIC Housekeeping', NULL, ?)`
        ).run(
          crypto.randomUUID(),
          firstRoom.id,
          firstRoom.room_number,
          firstRoom.room_type,
          now,
          JSON.stringify(defaultChecklist),
          now
        )
      }
    }
  }

  // 3. Lost & Found sample item
  const lfCountRow = db.prepare("SELECT COUNT(*) as count FROM hk_lost_and_found").get() as any
  if (Number(lfCountRow?.count || 0) === 0) {
    db.prepare(
      `INSERT INTO hk_lost_and_found (
        id, serial_number, date_found, time_found, location_found, found_by_staff,
        storage_locker, last_occupant_name, last_occupant_contact, category, description,
        status, created_at, updated_at
      ) VALUES (?, 'L&F-2026-001', ?, '11:20', 'Room 201 (Under Bedside Table)', 'Maria Santos', 'Locker B-04', 'Robert Thorne', '+44 7911 123456', 'VALUABLES_ELECTRONICS', 'Apple AirPods Pro charging case (White)', 'UNCLAIMED', ?, ?)`
    ).run(crypto.randomUUID(), todayStr, now, now)
  }

  // 4. Laundry Dispatch Challan sample
  const dispCountRow = db.prepare("SELECT COUNT(*) as count FROM hk_laundry_dispatches").get() as any
  if (Number(dispCountRow?.count || 0) === 0) {
    const sampleItems = [
      { article: "Bed Sheet — Large / Double", soiled_sent: 18, clean_received: 0, rewash: 0, pending_balance: 18, wash_cost_pkr: 1440 },
      { article: "Bath Towel / Hand Towel", soiled_sent: 36, clean_received: 0, rewash: 0, pending_balance: 36, wash_cost_pkr: 1800 },
      { article: "Pillow Case / Protector", soiled_sent: 24, clean_received: 0, rewash: 0, pending_balance: 24, wash_cost_pkr: 720 },
    ]
    db.prepare(
      `INSERT INTO hk_laundry_dispatches (
        id, challan_number, dispatch_date, vendor_type, vendor_name, items_json,
        total_sent, total_received, total_wash_cost, status, dispatched_by, collected_by,
        created_at, updated_at
      ) VALUES (?, 'CHN-2026-001', ?, 'IN_HOUSE', 'On-Premise Central Laundry', ?, 78, 0, 3960, 'DISPATCHED', 'Linen Keeper Tariq', 'Laundry Van #1', ?, ?)`
    ).run(crypto.randomUUID(), now, JSON.stringify(sampleItems), now, now)
  }

  // 5. Staff Uniform Logs sample
  const uniCountRow = db.prepare("SELECT COUNT(*) as count FROM hk_staff_uniforms").get() as any
  if (Number(uniCountRow?.count || 0) === 0) {
    const insertUni = db.prepare(
      `INSERT INTO hk_staff_uniforms (
        id, employee_name, service_id, designation, department, garment_type,
        size, quantity, issue_date, status, issued_by, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'ISSUED', 'Linen Keeper Tariq', ?)`
    )
    insertUni.run(crypto.randomUUID(), "Sajid Mehmood", "HK-104", "Senior Room Attendant", "HK", "Tunic & Trousers Set", "L", 2, todayStr, now)
    insertUni.run(crypto.randomUUID(), "Bilal Ahmed", "FO-201", "Front Desk Agent", "FO", "Blazer & Trouser Suit", "M", 1, todayStr, now)
  }
}

export function ensureManagementSeeded(db: DatabaseSync) {
  const now = new Date().toISOString()
  const todayStr = now.slice(0, 10)

  // 1. Employees & Security Vetting
  const empCountRow = db.prepare("SELECT COUNT(*) as count FROM mgmt_employees").get() as any
  if (Number(empCountRow?.count || 0) === 0) {
    const defaultEmployees = [
      {
        id: "emp-1",
        service_id: "FO-101",
        full_name: "Bilal Ahmed",
        father_or_husband_name: "Muhammad Akram",
        cnic: "37101-4421890-1",
        mobile: "+92 300 4120987",
        designation: "Senior Front Desk Officer",
        pay_grade: "BPS-14",
        gross_salary_pkr: 68000,
        department: "FO",
        employment_category: "REGULAR",
        vetting: {
          base_security_pass: "CLEARED",
          police_verification: "VERIFIED",
          medical_fitness: "FIT",
          certificates_on_file: "ON_FILE",
          uniform_biometric_issued: "ISSUED",
        },
        roster: ["M", "M", "M", "M", "M", "OFF", "M"],
      },
      {
        id: "emp-2",
        service_id: "HK-104",
        full_name: "Sajid Mehmood",
        father_or_husband_name: "Abdul Rashid",
        cnic: "37102-8812340-3",
        mobile: "+92 312 5541209",
        designation: "Senior Room Attendant",
        pay_grade: "BPS-10",
        gross_salary_pkr: 46000,
        department: "HK",
        employment_category: "REGULAR",
        vetting: {
          base_security_pass: "CLEARED",
          police_verification: "VERIFIED",
          medical_fitness: "FIT",
          certificates_on_file: "ON_FILE",
          uniform_biometric_issued: "ISSUED",
        },
        roster: ["M", "M", "M", "M", "M", "M", "OFF"],
      },
      {
        id: "emp-3",
        service_id: "HK-108",
        full_name: "Maria Santos",
        father_or_husband_name: "Victor Santos",
        cnic: "61101-7721904-2",
        mobile: "+92 321 9087123",
        designation: "Floor Supervisor",
        pay_grade: "BPS-12",
        gross_salary_pkr: 56000,
        department: "HK",
        employment_category: "CONTRACTUAL",
        vetting: {
          base_security_pass: "CLEARED",
          police_verification: "VERIFIED",
          medical_fitness: "FIT",
          certificates_on_file: "ON_FILE",
          uniform_biometric_issued: "ISSUED",
        },
        roster: ["M", "M", "OFF", "M", "M", "M", "M"],
      },
      {
        id: "emp-4",
        service_id: "POS-201",
        full_name: "Kamran Qureshi",
        father_or_husband_name: "Tariq Qureshi",
        cnic: "37405-1182930-5",
        mobile: "+92 333 8812904",
        designation: "Head Cashier & Mess Steward",
        pay_grade: "BPS-14",
        gross_salary_pkr: 64000,
        department: "POS_FB",
        employment_category: "REGULAR",
        vetting: {
          base_security_pass: "CLEARED",
          police_verification: "VERIFIED",
          medical_fitness: "FIT",
          certificates_on_file: "ON_FILE",
          uniform_biometric_issued: "ISSUED",
        },
        roster: ["E", "E", "E", "E", "OFF", "E", "E"],
      },
      {
        id: "emp-5",
        service_id: "MNT-302",
        full_name: "Asif Nawaz",
        father_or_husband_name: "Ghulam Nawaz",
        cnic: "37101-6643210-7",
        mobile: "+92 345 7710293",
        designation: "HVAC & Electrical Technician",
        pay_grade: "BPS-11",
        gross_salary_pkr: 52000,
        department: "MAINT_ADMIN",
        employment_category: "CONTRACTUAL",
        vetting: {
          base_security_pass: "CLEARED",
          police_verification: "PENDING",
          medical_fitness: "FIT",
          certificates_on_file: "ON_FILE",
          uniform_biometric_issued: "ISSUED",
        },
        roster: ["G", "G", "G", "G", "G", "G", "OFF"],
      },
      {
        id: "emp-6",
        service_id: "ACC-401",
        full_name: "Usama Farooq",
        father_or_husband_name: "Farooq Ahmad",
        cnic: "61101-9920182-1",
        mobile: "+92 301 6671829",
        designation: "Night Auditor & Accounts Officer",
        pay_grade: "BPS-15",
        gross_salary_pkr: 78000,
        department: "STORE_ACCOUNTS",
        employment_category: "DEPUTATION",
        vetting: {
          base_security_pass: "CLEARED",
          police_verification: "VERIFIED",
          medical_fitness: "FIT",
          certificates_on_file: "ON_FILE",
          uniform_biometric_issued: "ISSUED",
        },
        roster: ["N", "N", "N", "N", "N", "OFF", "OFF"],
      },
    ]

    const insertEmp = db.prepare(
      `INSERT INTO mgmt_employees (
        id, service_id, full_name, father_or_husband_name, cnic, mobile,
        designation, pay_grade, gross_salary_pkr, department, employment_category,
        date_of_joining, security_vetting_json, status, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'ACTIVE', ?, ?)`
    )
    const insertRoster = db.prepare(
      `INSERT INTO mgmt_duty_rosters (
        id, week_start, department, employee_id, employee_name, designation,
        mon, tue, wed, thu, fri, sat, sun, overtime_hours, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?)`
    )

    const weekStart = todayStr
    for (const emp of defaultEmployees) {
      insertEmp.run(
        emp.id,
        emp.service_id,
        emp.full_name,
        emp.father_or_husband_name,
        emp.cnic,
        emp.mobile,
        emp.designation,
        emp.pay_grade,
        emp.gross_salary_pkr,
        emp.department,
        emp.employment_category,
        "2026-01-15",
        JSON.stringify(emp.vetting),
        now,
        now
      )
      insertRoster.run(
        crypto.randomUUID(),
        weekStart,
        emp.department,
        emp.id,
        emp.full_name,
        emp.designation,
        emp.roster[0] ?? "M",
        emp.roster[1] ?? "M",
        emp.roster[2] ?? "M",
        emp.roster[3] ?? "M",
        emp.roster[4] ?? "M",
        emp.roster[5] ?? "OFF",
        emp.roster[6] ?? "M",
        now
      )
    }

    // 2. Leave Requests
    const insertLeave = db.prepare(
      `INSERT INTO mgmt_leave_requests (
        id, employee_id, employee_name, department, leave_type, from_date, to_date,
        total_days, reliever_name, reason, status, sanctioned_by, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    insertLeave.run(
      crypto.randomUUID(),
      "emp-2",
      "Sajid Mehmood",
      "HK",
      "CL",
      todayStr,
      todayStr,
      2,
      "Imran Ali",
      "Family medical appointment",
      "PENDING",
      null,
      now,
      now
    )
    insertLeave.run(
      crypto.randomUUID(),
      "emp-4",
      "Kamran Qureshi",
      "POS_FB",
      "AL",
      "2026-12-01",
      "2026-12-03",
      3,
      "Bilal Ahmed",
      "Annual family leave",
      "APPROVED",
      "OIC AMSC",
      now,
      now
    )

    // 3. Staff Appraisal
    db.prepare(
      `INSERT INTO mgmt_staff_appraisals (
        id, employee_id, employee_name, department, review_period,
        turnout_score, punctuality_score, skill_sop_score, courtesy_score,
        average_score, evaluator_name, remarks, created_at
      ) VALUES (?, 'emp-1', 'Bilal Ahmed', 'FO', 'Q4 2026', 5, 5, 5, 4, 4.75, 'Duty Manager', 'Exemplary VIP guest check-in handling.', ?)`
    ).run(crypto.randomUUID(), now)
  }

  // 4. QMS Audits & Guest Feedback
  const auditCountRow = db.prepare("SELECT COUNT(*) as count FROM mgmt_quality_audits").get() as any
  if (Number(auditCountRow?.count || 0) === 0) {
    const deptRatings = [
      { department: "Front Office", indicators: "Check-in speed, folio accuracy, zero discrepancy", grade: "A", bottleneck_or_achievement: "100% digital e-GRC adoption" },
      { department: "Housekeeping", indicators: "VCI inspection pass rate, deep cleaning", grade: "A", bottleneck_or_achievement: "Consistent 10-point room audits" },
      { department: "Linen & Laundry", indicators: "4-Par stock integrity, rewash %, uniform turnout", grade: "A", bottleneck_or_achievement: "4-Par variance tracked daily" },
      { department: "Kitchen & F&B", indicators: "Food cost %, HACCP temp logs, buffet quality", grade: "A", bottleneck_or_achievement: "POS + KDS workflow active" },
      { department: "Central Store", indicators: "GRN inspection, FIFO compliance", grade: "B", bottleneck_or_achievement: "Weekly par audit scheduled" },
      { department: "HR & Security", indicators: "Staff attendance, base security passes", grade: "A", bottleneck_or_achievement: "Base vetting 100% tracked" },
    ]
    db.prepare(
      `INSERT INTO mgmt_quality_audits (
        id, review_period, audit_date, overall_score_percent, compliance_status,
        department_ratings_json, critical_risks, qa_officer, created_at
      ) VALUES (?, ?, ?, 94, 'SATISFACTORY', ?, 'Monitor HVAC standby generator fuel weekly.', 'QA Officer Tariq', ?)`
    ).run(crypto.randomUUID(), now.slice(0, 7), todayStr, JSON.stringify(deptRatings), now)
  }

  const fbCountRow = db.prepare("SELECT COUNT(*) as count FROM mgmt_guest_feedback").get() as any
  if (Number(fbCountRow?.count || 0) === 0) {
    const insertFb = db.prepare(
      `INSERT INTO mgmt_guest_feedback (
        id, feedback_date, guest_name, source, rating, feedback_type, category,
        comments, capa_action, status, resolved_at, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    insertFb.run(
      crypto.randomUUID(),
      todayStr,
      "Robert Thorne",
      "Executive Suite Card",
      5,
      "COMMENDATION",
      "ROOM_CLEANLINESS",
      "Immaculate room preparation and fast e-GRC check-in.",
      "Shared appreciation with Front Office & HK morning shift.",
      "RESOLVED",
      now,
      now
    )
    insertFb.run(
      crypto.randomUUID(),
      todayStr,
      "Dr. Elena Rostova",
      "Duty Manager Desk",
      4,
      "COMPLAINT",
      "SERVICE_SPEED",
      "Room 301 thermostat took 20 mins to stabilize after check-in.",
      null,
      "OPEN",
      null,
      now
    )
  }

  // 5. CAPEX Proposals & Executive Directives
  const capexCountRow = db.prepare("SELECT COUNT(*) as count FROM mgmt_capex_proposals").get() as any
  if (Number(capexCountRow?.count || 0) === 0) {
    const insertCapex = db.prepare(
      `INSERT INTO mgmt_capex_proposals (
        id, proposal_title, justification, department, estimated_cost_pkr,
        decision, decided_by, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    insertCapex.run(
      crypto.randomUUID(),
      "Inverter HVAC Compressor Replacement (Floor 3)",
      "Prevent peak-summer cooling outage in Executive Suites",
      "Maintenance & Engineering",
      420000,
      "PENDING",
      null,
      now,
      now
    )
    insertCapex.run(
      crypto.randomUUID(),
      "4-Par Egyptian Cotton Linen Replenishment Set",
      "Maintain 4-Par stock levels across 12 rooms",
      "Housekeeping & Linen",
      185000,
      "APPROVED",
      "Commandant / OIC AMSC",
      now,
      now
    )
  }

  const dirCountRow = db.prepare("SELECT COUNT(*) as count FROM mgmt_directives").get() as any
  if (Number(dirCountRow?.count || 0) === 0) {
    const insertDir = db.prepare(
      `INSERT INTO mgmt_directives (
        id, ref_code, directive_text, action_owner, target_date, priority, status, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    insertDir.run(
      crypto.randomUUID(),
      "A-1",
      "Enforce zero FO-vs-HK discrepancy before 23:00 Night Audit rollover.",
      "Front Office & HK Supervisors",
      todayStr,
      "HIGH",
      "IN_PROGRESS",
      now,
      now
    )
    insertDir.run(
      crypto.randomUUID(),
      "A-2",
      "Complete pending police verification for newly onboarded technical staff.",
      "HR & Base Security Liaison",
      "2026-12-31",
      "HIGH",
      "OPEN",
      now,
      now
    )
  }

  // 6. P&L Financial Review & Daily Executive Report
  const pnlCountRow = db.prepare("SELECT COUNT(*) as count FROM mgmt_pnl_reviews").get() as any
  if (Number(pnlCountRow?.count || 0) === 0) {
    const revLines = [
      { stream: "Guest Rooms & Suites Tariff", budgeted_pkr: 1800000, actual_pkr: 1450000, remarks: "Strong defense delegation occupancy" },
      { stream: "Messing, Dining & Room Service (POS)", budgeted_pkr: 650000, actual_pkr: 580000, remarks: "Includes mess courses" },
      { stream: "Guest Laundry & Valet Services", budgeted_pkr: 120000, actual_pkr: 95000, remarks: "Express valet active" },
    ]
    const expLines = [
      { stream: "Kitchen Food & Ration Cost (COGS)", budgeted_pkr: 320000, actual_pkr: 285000, remarks: "Within 49% target" },
      { stream: "Housekeeping, Amenities & Laundry", budgeted_pkr: 140000, actual_pkr: 118000, remarks: "In-house laundry savings" },
      { stream: "HR Payroll, Overtime & Welfare", budgeted_pkr: 420000, actual_pkr: 364000, remarks: "6 regular/contractual staff" },
      { stream: "Utilities & Preventive Maintenance", budgeted_pkr: 210000, actual_pkr: 195000, remarks: "Generator fuel & HVAC" },
    ]
    db.prepare(
      `INSERT INTO mgmt_pnl_reviews (
        id, review_period, fiscal_quarter, accounting_basis, revenue_lines_json,
        expense_lines_json, gross_revenue_pkr, total_expense_pkr, net_surplus_pkr,
        cash_bank_balance_pkr, btc_receivables_pkr, overdue_btc_pkr,
        closing_store_value_pkr, prepared_by, created_at
      ) VALUES (?, ?, 'Q4 FY2026', 'ACCRUAL', ?, ?, 2125000, 962000, 1163000, 845000, 310000, 45000, 290000, 'Chief Accountant', ?)`
    ).run(crypto.randomUUID(), now.slice(0, 7), JSON.stringify(revLines), JSON.stringify(expLines), now)
  }

  const drCountRow = db.prepare("SELECT COUNT(*) as count FROM mgmt_daily_reports").get() as any
  if (Number(drCountRow?.count || 0) === 0) {
    const checklist = [
      { area: "Power, HVAC & Utilities", inspection_point: "Standby generator fuel, boilers/geysers, water tanks", status: "OK", action_taken: "Verified 85% diesel reserve" },
      { area: "Safety, Fire & CCTV", inspection_point: "Fire alarm panel, extinguishers, perimeter CCTV active", status: "OK", action_taken: "All 16 cameras online" },
      { area: "VIP & Guest Feedback", inspection_point: "Guest complaints resolved, VIP protocol compliance", status: "OK", action_taken: "VIP amenities placed in Suite 301" },
      { area: "FO vs. HK Reconciliation", inspection_point: "Zero room status discrepancies; night audit balanced", status: "OK", action_taken: "Reconciled prior to handover" },
    ]
    db.prepare(
      `INSERT INTO mgmt_daily_reports (
        id, report_date, duty_manager, active_courses_vips, facility_status,
        checklist_json, handover_notes, compiled_by, reviewed_by, created_at
      ) VALUES (?, ?, 'Duty Manager Marcus Vance', '2 VIP Guests & Senior Aerospace Delegation', 'NORMAL', ?, 'All departments operating smoothly across morning shift.', 'Duty Manager Marcus Vance', 'OIC AMSC', ?)`
    ).run(crypto.randomUUID(), todayStr, JSON.stringify(checklist), now)
  }
}

export function ensureMaintenanceSeeded(db: DatabaseSync) {
  const now = new Date().toISOString()
  const todayStr = now.slice(0, 10)
  const addDays = (days: number) => {
    const d = new Date()
    d.setDate(d.getDate() + days)
    return d.toISOString().slice(0, 10)
  }

  // Safely extend existing maintenance_work_orders table if columns are missing
  const mwoCols = (
    db.prepare("PRAGMA table_info(maintenance_work_orders)").all() as Array<{ name: string }>
  ).map((c) => c.name)
  if (!mwoCols.includes("asset_id")) {
    db.exec("ALTER TABLE maintenance_work_orders ADD COLUMN asset_id TEXT")
  }
  if (!mwoCols.includes("parts_used")) {
    db.exec("ALTER TABLE maintenance_work_orders ADD COLUMN parts_used TEXT")
  }
  if (!mwoCols.includes("cost_pkr")) {
    db.exec("ALTER TABLE maintenance_work_orders ADD COLUMN cost_pkr REAL DEFAULT 0")
  }

  // 1. Master Engineering Assets
  const assetCountRow = db.prepare("SELECT COUNT(*) as count FROM maint_assets").get() as any
  if (Number(assetCountRow?.count || 0) === 0) {
    const insertAsset = db.prepare(`
      INSERT INTO maint_assets (
        id, asset_code, name, category, location, manufacturer_model,
        serial_number, install_date, warranty_expiry, condition, last_service_date,
        notes, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `)
    const defaultAssets = [
      {
        code: "AST-GEN-01",
        name: "250kVA Standby DG Generator",
        category: "GENERATOR",
        location: "Main Power House Yard",
        model: "Cummins C250D5",
        serial: "CMN-250-9821",
        install: "2024-03-15",
        warranty: "2027-03-15",
        condition: "OPERATIONAL",
        lastService: addDays(-12),
        notes: "Auto Transfer Switch calibrated; 85% diesel reserve.",
      },
      {
        code: "AST-HVAC-01",
        name: "Central HVAC Chiller Unit #1",
        category: "HVAC",
        location: "Mechanical Plant Room B1",
        model: "Carrier AquaForce 30XA",
        serial: "CAR-30XA-4410",
        install: "2024-01-10",
        warranty: "2027-01-10",
        condition: "OPERATIONAL",
        lastService: addDays(-18),
        notes: "Supply header maintained between 6.5°C and 7.5°C.",
      },
      {
        code: "AST-ELV-01",
        name: "Main Guest Passenger Lift",
        category: "ELEVATOR",
        location: "Central Atrium Shaft A",
        model: "Otis Gen2 Premier (1000kg)",
        serial: "OTS-G2-7732",
        install: "2024-05-01",
        warranty: "2028-05-01",
        condition: "NEEDS_SERVICE",
        lastService: addDays(-34),
        notes: "Minor door sensor alignment scheduled during PM check.",
      },
      {
        code: "AST-SOL-01",
        name: "Rooftop Solar Inverter Bank (60kW)",
        category: "ELECTRICAL",
        location: "Main Block Roof Deck",
        model: "Huawei SUN2000-60KTL",
        serial: "HW-60K-1180",
        install: "2025-02-20",
        warranty: "2030-02-20",
        condition: "OPERATIONAL",
        lastService: addDays(-7),
        notes: "Peak daytime generation ~280 kWh.",
      },
      {
        code: "AST-FIRE-01",
        name: "Fire Hydrant & Jockey Booster Pump",
        category: "FIRE_SAFETY",
        location: "Fire Pump Vault Ground Floor",
        model: "Grundfos CR-32 Fire Set",
        serial: "GRF-CR32-559",
        install: "2024-02-01",
        warranty: "2027-02-01",
        condition: "OPERATIONAL",
        lastService: addDays(-5),
        notes: "Header pressure maintained at 7.5 bar.",
      },
      {
        code: "AST-KIT-01",
        name: "Main Kitchen Walk-In Cold Chiller",
        category: "KITCHEN_EQUIPMENT",
        location: "Central Kitchen & Mess Wing",
        model: "Danfoss ColdRoom 18M",
        serial: "DNF-CR18-304",
        install: "2024-06-12",
        warranty: "2027-06-12",
        condition: "OPERATIONAL",
        lastService: addDays(-9),
        notes: "Target compartment temp 2°C – 4°C.",
      },
    ]
    for (const a of defaultAssets) {
      insertAsset.run(
        crypto.randomUUID(),
        a.code,
        a.name,
        a.category,
        a.location,
        a.model,
        a.serial,
        a.install,
        a.warranty,
        a.condition,
        a.lastService,
        a.notes,
        now,
        now
      )
    }
  }

  const assets = db.prepare("SELECT id, asset_code, name, category FROM maint_assets").all() as Array<{
    id: string
    asset_code: string
    name: string
    category: string
  }>
  const assetByCode = (code: string) => assets.find((a) => a.asset_code === code)

  // 2. Preventive Maintenance Schedules
  const pmCountRow = db.prepare("SELECT COUNT(*) as count FROM maint_pm_schedules").get() as any
  if (Number(pmCountRow?.count || 0) === 0) {
    const insertPm = db.prepare(`
      INSERT INTO maint_pm_schedules (
        id, schedule_code, asset_id, asset_name, task_title, category,
        frequency, assigned_technician, last_completed_date, next_due_date,
        checklist_notes, last_remarks, status, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `)
    const gen = assetByCode("AST-GEN-01")
    const hvac = assetByCode("AST-HVAC-01")
    const elv = assetByCode("AST-ELV-01")
    const fire = assetByCode("AST-FIRE-01")
    const sol = assetByCode("AST-SOL-01")

    const schedules = [
      {
        code: "PM-ELV-MONTHLY",
        asset: elv,
        fallbackName: "Main Guest Passenger Lift",
        cat: "ELEVATOR",
        title: "Elevator Door Sensor, Brake & Rope Lubrication Check",
        freq: "MONTHLY",
        tech: "Engr. Kamran Siddiqui",
        lastDone: addDays(-34),
        nextDue: addDays(-3),
        checklist: "Check IR door curtain, emergency intercom, oil buffer level, governor rope tension.",
        remarks: "Door optical sensor slightly dusty on last run.",
        status: "OVERDUE",
      },
      {
        code: "PM-HVAC-WEEKLY",
        asset: hvac,
        fallbackName: "Central HVAC Chiller Unit #1",
        cat: "HVAC",
        title: "Chiller Condenser Coil Wash & Glycol Pressure Check",
        freq: "WEEKLY",
        tech: "Tech. Imran Qureshi",
        lastDone: addDays(-6),
        nextDue: addDays(1),
        checklist: "Clean intake filters, verify delta-T >= 4.5°C, check compressor amp draw.",
        remarks: "All pressures within nominal operating envelope.",
        status: "DUE_SOON",
      },
      {
        code: "PM-GEN-WEEKLY",
        asset: gen,
        fallbackName: "250kVA Standby DG Generator",
        cat: "GENERATOR",
        title: "DG Set 15-Min No-Load Test, Oil & Battery Load Test",
        freq: "WEEKLY",
        tech: "Tech. Kamran Tariq",
        lastDone: addDays(-3),
        nextDue: addDays(4),
        checklist: "Verify coolant level, battery 24.4V+, oil pressure bar, zero fuel line leaks.",
        remarks: "Clean crank in 1.8s.",
        status: "SCHEDULED",
      },
      {
        code: "PM-FIRE-MONTHLY",
        asset: fire,
        fallbackName: "Fire Hydrant & Jockey Booster Pump",
        cat: "FIRE_SAFETY",
        title: "Fire Jockey Auto-Cut-In Test & Extinguisher Pressure Gauge Audit",
        freq: "MONTHLY",
        tech: "Safety Tech. Adeel Raza",
        lastDone: addDays(-15),
        nextDue: addDays(15),
        checklist: "Drop header pressure 0.5 bar to verify jockey start; check 18 floor extinguishers.",
        remarks: "Header held steady at 7.5 bar.",
        status: "SCHEDULED",
      },
      {
        code: "PM-SOL-QUARTERLY",
        asset: sol,
        fallbackName: "Rooftop Solar Inverter Bank (60kW)",
        cat: "ELECTRICAL",
        title: "PV Array Panel Wash & DC Combiner Torque Inspection",
        freq: "QUARTERLY",
        tech: "Engr. Kamran Siddiqui",
        lastDone: addDays(-45),
        nextDue: addDays(45),
        checklist: "Wash glass arrays early morning, thermography scan on MC4 string connectors.",
        remarks: "Generation efficiency improved +6% after wash.",
        status: "SCHEDULED",
      },
    ]

    for (const s of schedules) {
      insertPm.run(
        crypto.randomUUID(),
        s.code,
        s.asset?.id || null,
        s.asset?.name || s.fallbackName,
        s.title,
        s.asset?.category || s.cat,
        s.freq,
        s.tech,
        s.lastDone,
        s.nextDue,
        s.checklist,
        s.remarks,
        s.status,
        now,
        now
      )
    }
  }

  // 3. Daily HVAC & Utility Energy Logs
  const utilCountRow = db.prepare("SELECT COUNT(*) as count FROM maint_utility_logs").get() as any
  if (Number(utilCountRow?.count || 0) === 0) {
    const insertUtil = db.prepare(`
      INSERT INTO maint_utility_logs (
        id, log_date, shift, recorded_by, grid_electricity_kwh, solar_generation_kwh,
        generator_runtime_hrs, generator_fuel_liters, water_tank_level_pct,
        water_pump_pressure_psi, chiller_supply_temp_c, chiller_return_temp_c,
        gas_units_consumed, estimated_cost_pkr, remarks, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `)
    const seedLogs = [
      { d: addDays(-4), shift: "MORNING", by: "Tech. Imran Qureshi", grid: 1180, solar: 265, genHrs: 0.5, fuel: 18, tank: 90, psi: 52, cSup: 6.8, cRet: 11.4, gas: 44, cost: 75220, note: "Nominal daytime solar offset." },
      { d: addDays(-3), shift: "EVENING", by: "Tech. Kamran Tariq", grid: 1320, solar: 210, genHrs: 1.5, fuel: 54, tank: 86, psi: 50, cSup: 7.1, cRet: 11.9, gas: 52, cost: 93960, note: "90-min grid feeder outage; DG ran smoothly." },
      { d: addDays(-2), shift: "MORNING", by: "Tech. Imran Qureshi", grid: 1140, solar: 282, genHrs: 0.0, fuel: 0, tank: 92, psi: 54, cSup: 6.7, cRet: 11.2, gas: 41, cost: 67620, note: "Zero DG runtime." },
      { d: addDays(-1), shift: "EVENING", by: "Tech. Kamran Tariq", grid: 1245, solar: 248, genHrs: 0.8, fuel: 28, tank: 88, psi: 51, cSup: 7.0, cRet: 11.6, gas: 48, cost: 82075, note: "Peak dinner mess gas draw normal." },
      { d: todayStr, shift: "MORNING", by: "Engr. Kamran Siddiqui", grid: 1095, solar: 276, genHrs: 0.25, fuel: 10, tank: 94, psi: 53, cSup: 6.9, cRet: 11.3, gas: 39, cost: 67705, note: "Weekly 15-min DG test completed; overhead tank 94%." },
    ]
    for (const l of seedLogs) {
      insertUtil.run(
        crypto.randomUUID(),
        l.d,
        l.shift,
        l.by,
        l.grid,
        l.solar,
        l.genHrs,
        l.fuel,
        l.tank,
        l.psi,
        l.cSup,
        l.cRet,
        l.gas,
        l.cost,
        l.note,
        now
      )
    }
  }

  // 4. Engineering Spare Parts Inventory
  const partCountRow = db.prepare("SELECT COUNT(*) as count FROM maint_spare_parts").get() as any
  if (Number(partCountRow?.count || 0) === 0) {
    const insertPart = db.prepare(`
      INSERT INTO maint_spare_parts (
        id, sku, item_name, category, unit, current_stock, min_par_level,
        unit_cost_pkr, storage_location, last_restocked_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `)
    const parts = [
      { sku: "SP-HVAC-001", name: "FCU Pleated Air Filter (24x24)", cat: "HVAC", unit: "pcs", stock: 14, par: 8, cost: 1850, loc: "Eng Store Rack A1" },
      { sku: "SP-HVAC-002", name: "R-410A Refrigerant Cylinder (11.3kg)", cat: "HVAC", unit: "cyl", stock: 2, par: 3, cost: 28500, loc: "Hazmat Cage B2" },
      { sku: "SP-ELEC-001", name: "Phillips 12W Warm LED Downlight Driver", cat: "ELECTRICAL", unit: "pcs", stock: 22, par: 10, cost: 1450, loc: "Eng Store Bin C4" },
      { sku: "SP-ELEC-002", name: "Schneider 32A 2-Pole MCB Breaker", cat: "ELECTRICAL", unit: "pcs", stock: 3, par: 5, cost: 3200, loc: "Eng Store Bin C1" },
      { sku: "SP-PLMB-001", name: "Grohe Ceramic Mixer Cartridge (35mm)", cat: "PLUMBING", unit: "pcs", stock: 9, par: 4, cost: 4600, loc: "Plumbing Drawer D2" },
      { sku: "SP-GEN-001", name: "Cummins Spin-On Lube Oil Filter LF9009", cat: "GENERATOR", unit: "pcs", stock: 4, par: 2, cost: 6800, loc: "Power House Shelf P1" },
      { sku: "SP-FIRE-001", name: "Addressable Optical Smoke Detector Head", cat: "FIRE_SAFETY", unit: "pcs", stock: 6, par: 4, cost: 7400, loc: "Safety Cabinet S1" },
      { sku: "SP-KIT-001", name: "Walk-In Chiller Door Magnetic Gasket", cat: "KITCHEN_EQUIPMENT", unit: "set", stock: 2, par: 2, cost: 9200, loc: "Eng Store Rack A3" },
    ]
    for (const p of parts) {
      insertPart.run(
        crypto.randomUUID(),
        p.sku,
        p.name,
        p.cat,
        p.unit,
        p.stock,
        p.par,
        p.cost,
        p.loc,
        now,
        now
      )
    }
  }

  // 5. Seed rich initial Maintenance Work Orders if <= 1 exist
  const mwoCountRow = db.prepare("SELECT COUNT(*) as count FROM maintenance_work_orders").get() as any
  if (Number(mwoCountRow?.count || 0) <= 1) {
    const rooms = db.prepare("SELECT id, room_number FROM rooms").all() as Array<{ id: string; room_number: string }>
    const roomByNum = (num: string) => rooms.find((r) => r.room_number === num)?.id || null
    const insertMwo = db.prepare(`
      INSERT INTO maintenance_work_orders (
        id, work_order_number, date_time, requested_by_agent, room_id, asset_id,
        location, priority_level, category, issue_description, assigned_technician,
        time_dispatched, time_completed, action_taken, parts_used, cost_pkr,
        technician_signature, front_desk_acceptance, status, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `)
    const hvacId = assetByCode("AST-HVAC-01")?.id || null
    const extraOrders = [
      {
        num: `MWO-${todayStr.replace(/-/g, "")}-A101`,
        dt: now,
        req: "Housekeeping Supervisor Amina",
        roomId: roomByNum("104"),
        assetId: null,
        loc: "Room 104 - Bathroom Vanity",
        prio: "URGENT",
        cat: "PLUMBING",
        desc: "Hot water mixer cartridge stiff and dripping under sink trap.",
        tech: "Tech. Sajid Mehmood",
        disp: now,
        comp: null,
        act: "Isolating hot water angle valve; cartridge replacement underway.",
        parts: "1x Grohe 35mm Cartridge",
        cost: 4600,
        tsig: null,
        fdsig: null,
        status: "IN_PROGRESS",
      },
      {
        num: `MWO-${todayStr.replace(/-/g, "")}-E204`,
        dt: now,
        req: "Duty Manager Marcus Vance",
        roomId: roomByNum("204"),
        assetId: null,
        loc: "Room 204 - Balcony Lighting Circuit",
        prio: "EMERGENCY",
        cat: "ELECTRICAL",
        desc: "Sub-panel MCB tripping repeatedly when AC + kettle run together.",
        tech: null,
        disp: null,
        comp: null,
        act: null,
        parts: null,
        cost: 0,
        tsig: null,
        fdsig: null,
        status: "OPEN",
      },
      {
        num: `MWO-${addDays(-1).replace(/-/g, "")}-H301`,
        dt: new Date(Date.now() - 86400000).toISOString(),
        req: "FO Agent Sarah M.",
        roomId: roomByNum("301"),
        assetId: hvacId,
        loc: "Suite 301 - Main Lounge FCU",
        prio: "ROUTINE",
        cat: "HVAC",
        desc: "Guest requested quieter fan speed operation and coil filter cleaning.",
        tech: "Tech. Imran Qureshi",
        disp: new Date(Date.now() - 84000000).toISOString(),
        comp: new Date(Date.now() - 81000000).toISOString(),
        act: "Cleaned return air filter, balanced blower wheel, verified 19°C supply discharge.",
        parts: "1x FCU Pleated Filter",
        cost: 1850,
        tsig: "Imran Qureshi",
        fdsig: "FO Agent Sarah M.",
        status: "COMPLETED",
      },
    ]

    for (const o of extraOrders) {
      insertMwo.run(
        crypto.randomUUID(),
        o.num,
        o.dt,
        o.req,
        o.roomId,
        o.assetId,
        o.loc,
        o.prio,
        o.cat,
        o.desc,
        o.tech,
        o.disp,
        o.comp,
        o.act,
        o.parts,
        o.cost,
        o.tsig,
        o.fdsig,
        o.status,
        now,
        now
      )
    }
  }
}

export function ensureAccountsSeeded(db: DatabaseSync) {
  const now = new Date().toISOString()
  const todayStr = now.slice(0, 10)
  const addDays = (days: number) => {
    const d = new Date()
    d.setDate(d.getDate() + days)
    return d.toISOString().slice(0, 10)
  }

  // 1. City Ledger / BTC Invoices
  const btcCountRow = db.prepare("SELECT COUNT(*) as count FROM acc_btc_invoices").get() as any
  if (Number(btcCountRow?.count || 0) === 0) {
    const insertBtc = db.prepare(`
      INSERT INTO acc_btc_invoices (
        id, invoice_number, invoice_date, city_ledger_account, due_date,
        sponsoring_org, authority_letter_ref, billing_address, attention_officer,
        billing_scope, has_authority_letter, has_signed_grc, has_signed_folio,
        lines_json, subtotal_pkr, tax_pkr, advance_deposit_pkr,
        net_receivable_pkr, paid_amount_pkr, balance_due_pkr, payment_reference,
        status, prepared_by, checked_by, approved_by, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, 1, 1, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `)

    const btcSeeds = [
      {
        num: "BTC-2026-001",
        invDate: addDays(-25),
        acct: "CL-PAF-01",
        due: addDays(-10),
        org: "Air Headquarters Directorate of Aerospace",
        authRef: "SIG-AHQ/TRG/8841",
        addr: "Sector E-9, Islamabad",
        attn: "Gp Capt Tariq Mehmood",
        scope: "ALL_INCLUSIVE",
        lines: [
          {
            folio_number: "FL-2026-101",
            guest_name: "Gp Capt Tariq Mehmood",
            room_number: "301",
            stay_period: "3 Nights",
            room_rent_pkr: 135000,
            fb_mess_pkr: 24500,
            total_pkr: 159500,
          },
        ],
        sub: 159500,
        tax: 23925,
        adv: 0,
        net: 183425,
        paid: 183425,
        bal: 0,
        payRef: "IBFT-HBL-99104",
        status: "PAID",
        prep: "Bilal Ahmed (AR Clerk)",
        chk: "Chief Accountant",
        app: "OIC Finance",
      },
      {
        num: "BTC-2026-002",
        invDate: addDays(-8),
        acct: "CL-NASTP-02",
        due: addDays(7),
        org: "NASTP Avionics Simulation Wing",
        authRef: "LPO-NASTP/2026/412",
        addr: "NASTP Alpha Complex, Kamra",
        attn: "Sqn Ldr Hassan Raza",
        scope: "COURSE_EVENT",
        lines: [
          {
            folio_number: "FL-2026-204",
            guest_name: "Dr. Elena Rostova + 4 Delegates",
            room_number: "201-204",
            stay_period: "4 Nights",
            room_rent_pkr: 280000,
            fb_mess_pkr: 64000,
            total_pkr: 344000,
          },
        ],
        sub: 344000,
        tax: 51600,
        adv: 100000,
        net: 295600,
        paid: 150000,
        bal: 145600,
        payRef: "CHQ-MCB-44219",
        status: "PARTIAL",
        prep: "Bilal Ahmed (AR Clerk)",
        chk: "Chief Accountant",
        app: "OIC Finance",
      },
      {
        num: "BTC-2026-003",
        invDate: addDays(-22),
        acct: "CL-PAC-03",
        due: addDays(-5),
        org: "Pakistan Aeronautical Complex Visiting Faculty",
        authRef: "LTR-PAC/FIN/119",
        addr: "Kamra Cantt",
        attn: "Director Admin PAC",
        scope: "ROOM_AND_MEALS",
        lines: [
          {
            folio_number: "FL-2026-188",
            guest_name: "Engr. Waqar & Team",
            room_number: "102, 103",
            stay_period: "5 Nights",
            room_rent_pkr: 180000,
            fb_mess_pkr: 42000,
            total_pkr: 222000,
          },
        ],
        sub: 222000,
        tax: 33300,
        adv: 0,
        net: 255300,
        paid: 0,
        bal: 255300,
        payRef: null,
        status: "OVERDUE",
        prep: "Bilal Ahmed (AR Clerk)",
        chk: "Chief Accountant",
        app: null,
      },
    ]

    for (const b of btcSeeds) {
      insertBtc.run(
        crypto.randomUUID(),
        b.num,
        b.invDate,
        b.acct,
        b.due,
        b.org,
        b.authRef,
        b.addr,
        b.attn,
        b.scope,
        JSON.stringify(b.lines),
        b.sub,
        b.tax,
        b.adv,
        b.net,
        b.paid,
        b.bal,
        b.payRef,
        b.status,
        b.prep,
        b.chk,
        b.app,
        now,
        now
      )
    }
  }

  // 2. Vendor Payment Vouchers (3-Way Matched AP + WHT)
  const pvCountRow = db.prepare("SELECT COUNT(*) as count FROM acc_payment_vouchers").get() as any
  if (Number(pvCountRow?.count || 0) === 0) {
    const insertPv = db.prepare(`
      INSERT INTO acc_payment_vouchers (
        id, voucher_number, voucher_date, account_budget_code, payment_mode,
        payee_name, ntn_cnic, cheque_ibft_ref, invoice_grn_ref, description,
        po_matched, grn_matched, tax_invoice_matched, gross_amount_pkr,
        gst_pst_pkr, wht_rate_pct, wht_amount_pkr, advance_retention_pkr,
        net_payable_pkr, status, prepared_by, audited_by, approved_by,
        created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, 1, 1, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `)

    const pvSeeds = [
      {
        num: "PV-2026-001",
        dt: addDays(-6),
        code: "EXP-5102 (Kitchen Rations)",
        mode: "IBFT",
        payee: "Al-Fatah Fresh Dairy & Meats Pvt Ltd",
        ntn: "4189201-7",
        ref: "IBFT-ABL-77102",
        grn: "INV-882 / GRN-310",
        desc: "Weekly mess beef, poultry, and dairy supplies per PO-ST-041",
        gross: 185000,
        gst: 0,
        whtPct: 4.5,
        whtAmt: 8325,
        ret: 0,
        net: 176675,
        status: "DISBURSED",
        prep: "Chief Accountant",
        aud: "Pre-Audit Officer",
        app: "OIC Finance",
      },
      {
        num: "PV-2026-002",
        dt: addDays(-2),
        code: "EXP-5204 (Powerhouse & Fuel)",
        mode: "CHEQUE",
        payee: "Attock Petroleum Bulk Depot",
        ntn: "1920445-3",
        ref: "CHQ-ASK-55019",
        grn: "INV-9901 / GRN-314",
        desc: "500L High Speed Diesel for 250kVA Standby DG Generator",
        gross: 140000,
        gst: 25200,
        whtPct: 4.0,
        whtAmt: 5600,
        ret: 0,
        net: 159600,
        status: "APPROVED",
        prep: "Chief Accountant",
        aud: "Pre-Audit Officer",
        app: "OIC Finance",
      },
      {
        num: "PV-2026-003",
        dt: todayStr,
        code: "EXP-5301 (HVAC & Spares)",
        mode: "IBFT",
        payee: "Carrier Cool Engineering Services",
        ntn: "3390112-8",
        ref: null,
        grn: "INV-CC-209 / GRN-319",
        desc: "R-410A refrigerant cylinders & FCU filter batch",
        gross: 84000,
        gst: 15120,
        whtPct: 8.0,
        whtAmt: 6720,
        ret: 5000,
        net: 87400,
        status: "PENDING_AUDIT",
        prep: "Bilal Ahmed (Accounts)",
        aud: null,
        app: null,
      },
    ]

    for (const p of pvSeeds) {
      insertPv.run(
        crypto.randomUUID(),
        p.num,
        p.dt,
        p.code,
        p.mode,
        p.payee,
        p.ntn,
        p.ref,
        p.grn,
        p.desc,
        p.gross,
        p.gst,
        p.whtPct,
        p.whtAmt,
        p.ret,
        p.net,
        p.status,
        p.prep,
        p.aud,
        p.app,
        now,
        now
      )
    }
  }

  // 3. Cashier Shift Remittances (PKR Denominations)
  const remitCountRow = db.prepare("SELECT COUNT(*) as count FROM acc_cashier_remittances").get() as any
  if (Number(remitCountRow?.count || 0) === 0) {
    const insertRemit = db.prepare(`
      INSERT INTO acc_cashier_remittances (
        id, remittance_date, collection_point, shift, cashier_name,
        opening_float_pkr, cash_receipts_pkr, pos_card_pkr, btc_transfer_pkr,
        paid_outs_pkr, closing_float_pkr, notes_5000, notes_1000, notes_500,
        small_notes_coins_pkr, net_physical_drop_pkr, expected_drop_pkr,
        variance_pkr, handed_over_by, float_taken_by, verified_by_accounts,
        verified_status, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `)

    insertRemit.run(
      crypto.randomUUID(),
      addDays(-1),
      "FO_DESK",
      "AM",
      "FO Agent Sarah M.",
      25000,
      78500,
      45000,
      62000,
      3500,
      25000,
      10,
      18,
      12,
      1000,
      75000,
      75000,
      0,
      "FO Agent Sarah M.",
      "FO Agent Kevin P.",
      "Chief Accountant",
      "VERIFIED",
      now
    )

    insertRemit.run(
      crypto.randomUUID(),
      todayStr,
      "MESS_FB",
      "PM",
      "POS Cashier Bilal K.",
      15000,
      42800,
      31500,
      18000,
      800,
      15000,
      6,
      9,
      5,
      500,
      42000,
      42000,
      0,
      "POS Cashier Bilal K.",
      "Night Cashier Tariq",
      null,
      "PENDING",
      now
    )
  }

  // 4. Petty Cash Disbursement Vouchers (PKR 50,000 Imprest Fund)
  const pcvCountRow = db.prepare("SELECT COUNT(*) as count FROM acc_petty_cash_vouchers").get() as any
  if (Number(pcvCountRow?.count || 0) === 0) {
    const insertPcv = db.prepare(`
      INSERT INTO acc_petty_cash_vouchers (
        id, pcv_number, voucher_date, requesting_department, expense_category,
        particulars, cash_memo_ref, amount_pkr, requested_by, approved_by,
        received_by, status, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `)

    insertPcv.run(
      crypto.randomUUID(),
      "PCV-2026-011",
      addDays(-3),
      "Maintenance & Engineering",
      "URGENT_BUY",
      "Emergency plumbing PTFE tape & brass angle valve",
      "CM-4410",
      3250,
      "Tech. Sajid Mehmood",
      "OIC Admin",
      "Tech. Sajid Mehmood",
      "DISBURSED",
      now
    )
    insertPcv.run(
      crypto.randomUUID(),
      "PCV-2026-012",
      addDays(-1),
      "Front Office",
      "GUEST_PAID_OUT",
      "VIP guest express courier parcel dispatch (Room 301)",
      "TCS-98120",
      1800,
      "Bellman James Wilson",
      "OIC Admin",
      "Bellman James Wilson",
      "DISBURSED",
      now
    )
    insertPcv.run(
      crypto.randomUUID(),
      "PCV-2026-013",
      todayStr,
      "Kitchen & F&B",
      "URGENT_BUY",
      "Fresh herbs & specialty baking chocolate for VIP dinner",
      "CM-4489",
      4600,
      "Chef Tariq",
      null,
      null,
      "PENDING",
      now
    )
  }

  // 5. GST/PST & WHT Tax Filing Ledger
  const taxCountRow = db.prepare("SELECT COUNT(*) as count FROM acc_tax_filings").get() as any
  if (Number(taxCountRow?.count || 0) === 0) {
    const insertTax = db.prepare(`
      INSERT INTO acc_tax_filings (
        id, filing_period, tax_type, authority, taxable_base_pkr,
        output_tax_pkr, input_tax_pkr, net_tax_payable_pkr, cpr_challan_ref,
        due_date, filed_date, status, prepared_by, remarks, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `)

    insertTax.run(
      crypto.randomUUID(),
      now.slice(0, 7),
      "GST_PST",
      "PRA_FBR_GST",
      1420000,
      213000,
      40320,
      172680,
      null,
      addDays(12),
      null,
      "PENDING",
      "Chief Accountant",
      "Current month Room + POS Sales Tax minus AP Input GST",
      now,
      now
    )
    insertTax.run(
      crypto.randomUUID(),
      now.slice(0, 7),
      "WHT_INCOME_TAX",
      "FBR_WHT",
      409000,
      20645,
      0,
      20645,
      "CPR-IT-202611-8821",
      addDays(15),
      todayStr,
      "FILED",
      "Chief Accountant",
      "Withholding Tax u/s 153 on vendor supplies & engineering services",
      now,
      now
    )
  }
}

if (process.argv[1] && process.argv[1].endsWith("seed.ts")) {
  const db = getDb()
  seedDatabase(db)
}
