import test from "node:test"
import assert from "node:assert/strict"
import { DatabaseSync } from "node:sqlite"
import { initializeDatabase } from "@workspace/database"
import { FrontOfficeBackend } from "../src/services/index"

test("Grand Hotel Front Office Department — Complete Backend Integration Suite", async (t) => {
  // Use in-memory SQLite database for isolated test execution
  const db = new DatabaseSync(":memory:")
  db.exec("PRAGMA foreign_keys = ON;")
  initializeDatabase(db)
  const fo = new FrontOfficeBackend(db)

  let room101Id: string
  let room201Id: string
  let resId: string
  let folioId: string
  let keyLogId: string

  await t.test("1. Room Inventory & Room Rack Slip (Form 1)", () => {
    const room101 = fo.rooms.createRoom({
      room_number: "101",
      floor: 1,
      room_type: "STANDARD_SINGLE",
      base_rate: 120,
      features: ["Single Bed", "Garden View"],
    })
    room101Id = room101.id
    assert.equal(room101.room_number, "101")
    assert.equal(room101.pms_status, "VC")

    const room201 = fo.rooms.createRoom({
      room_number: "201",
      floor: 2,
      room_type: "DELUXE_DOUBLE",
      base_rate: 180,
      features: ["King Bed", "Balcony"],
    })
    room201Id = room201.id
    assert.equal(room201.room_number, "201")
    assert.equal(room201.pms_status, "VC")

    const rack = fo.rooms.getRoomRack()
    assert.equal(rack.length, 2)
    assert.equal(rack[0]!.roomNumber, "101")
    assert.equal(rack[0]!.pmsStatus, "VC")
  })

  await t.test("2. Reservation Creation & Availability (Form 1)", () => {
    const res = fo.reservations.createReservation({
      guest: {
        title: "Mr.",
        full_name: "Arthur Pendelton",
        passport_or_cnic: "UK77189201",
        nationality: "British",
        contact_number: "+44 20 7946 0912",
        email: "arthur@pendelton.co.uk",
        permanent_address: "10 Downing Crescent, London",
        company_name: "Pendelton Logistics",
        vip_status: true,
      },
      assigned_room_id: room201Id,
      room_type_requested: "DELUXE_DOUBLE",
      booking_channel: "CORPORATE",
      check_in_date: "2026-11-10",
      check_out_date: "2026-11-13",
      adults_count: 1,
      children_count: 0,
      agreed_room_rate: 180,
      meal_plan: "MAP",
      deposit_amount: 180,
      deposit_payment_method: "CREDIT_CARD",
      special_requests: "Quiet room, top floor preference",
      created_by_agent: "FO_AGENT_01",
    })

    resId = res.id
    assert.ok(res.booking_reference.startsWith("GH-"))
    assert.equal(res.status, "CONFIRMED")
    assert.equal(res.total_nights, 3)
    assert.equal(res.total_accommodation_charge, 540)
    assert.equal(res.guest?.full_name, "Arthur Pendelton")

    // Verify room availability prevents double-booking
    assert.equal(fo.reservations.isRoomAvailable(room201Id, "2026-11-11", "2026-11-14"), false)
    assert.equal(fo.reservations.isRoomAvailable(room201Id, "2026-11-14", "2026-11-17"), true)
  })

  await t.test("3. Reservation Amendments & Cancellation Slips (Form 3)", () => {
    // Amend reservation dates
    const { reservation: amended, amendment } = fo.reservations.amendReservation({
      reservation_id: resId,
      new_arrival_date: "2026-11-10",
      new_departure_date: "2026-11-14", // Extended to 4 nights
      new_rate: 175,
      reason: "Client extended business meetings in city",
      processed_by_agent: "FO_AGENT_02",
      supervisor_approval_name: "FOM Sarah",
      guest_signature_present: true,
    })

    assert.equal(amended.total_nights, 4)
    assert.equal(amended.agreed_room_rate, 175)
    assert.equal(amended.total_accommodation_charge, 700)
    assert.equal(amendment.transaction_type, "MODIFICATION")
    assert.equal(amendment.reason, "Client extended business meetings in city")
  })

  await t.test("4. Atomic Check-In Cascade & e-GRC (Form 2)", () => {
    const checkInResult = fo.registration.checkInGuest({
      reservation_id: resId,
      room_id: room201Id,
      billing_arrangement: "COMPANY_ACCOUNT",
      credit_card_type: "Visa Corporate",
      credit_card_masked: "************9981",
      credit_card_expiry: "11/28",
      pre_auth_amount: 500,
      pre_auth_receipt_no: "AUTH-11029",
      accepted_terms: true,
      in_room_safe_acknowledged: true,
      non_smoking_agreed: true,
      guest_digital_signature: "Arthur Pendelton (Verified)",
      processed_by_agent_id: "FO_AGENT_01",
      supervisor_verified_by: "FOM Sarah",
      key_card_code: "K-201-A",
      advance_deposit_received: 0,
    })

    folioId = checkInResult.folio.id
    keyLogId = checkInResult.keyLog.id

    // Check cascade states
    assert.equal(checkInResult.room.pms_status, "OC") // Occupied Clean
    assert.equal(checkInResult.reservation.status, "CHECKED_IN")
    assert.equal(checkInResult.folio.status, "OPEN")
    assert.equal(checkInResult.keyLog.status, "ISSUED")
    assert.equal(checkInResult.keyLog.key_id, "K-201-A")

    // Folio should have credit for advance deposit from booking ($180)
    assert.equal(checkInResult.folio.total_credits, 180)
    assert.equal(checkInResult.folio.outstanding_balance, -180)

    // Room Rack Slip should now reflect in-house guest Arthur Pendelton
    const rack = fo.rooms.getRoomRack()
    const room201Rack = rack.find((r) => r.roomNumber === "201")!
    assert.equal(room201Rack.pmsStatus, "OC")
    assert.equal(room201Rack.guestName, "Arthur Pendelton")
    assert.equal(room201Rack.folioStatus, "OPEN")
  })

  await t.test("5. Key Control Register Log (Form 2)", () => {
    // Issue Master key to security
    const masterKey = fo.keyControl.issueKey({
      key_id: "SEC-MASTER-01",
      key_type: "MASTER",
      issued_to_name: "Chief Inspector Briggs",
      department_or_guest: "Security Department",
      issued_by_agent: "FO_AGENT_01",
      remarks_or_incidents: "Night security inspection round",
    })

    assert.equal(masterKey.status, "ISSUED")

    // Return Master key
    const returnedMaster = fo.keyControl.returnKey({
      log_id: masterKey.id,
      returned_to_agent: "FO_AGENT_02",
      remarks_or_incidents: "Keys inspected and safe locked",
    })

    assert.equal(returnedMaster.status, "RETURNED")
    assert.ok(returnedMaster.time_in)

    // Supervisor signoff
    const signedCount = fo.keyControl.signOffSecurityAudit("2026-11-10")
    assert.ok(signedCount >= 2)
  })

  await t.test("6. Left Luggage (Bell Desk) Tag & Check Slip (Form 3)", () => {
    const luggage = fo.luggage.depositLuggage({
      guest_name: "Arthur Pendelton",
      room_number: "201",
      number_of_pieces: 2,
      storage_location_rack: "Bell Desk Shelf 3",
      received_by_bellman: "Sam Bellman",
      condition_notes: "Leather suitcase, no visible damage",
    })

    assert.ok(luggage.claim_check_number.startsWith("LL-"))
    assert.equal(luggage.status, "STORED")

    const claimed = fo.luggage.claimLuggage({
      id: luggage.id,
      released_by_bellman: "Sam Bellman",
      guest_signature_on_claim: "A. Pendelton",
    })

    assert.equal(claimed.status, "RETRIEVED")
    assert.ok(claimed.date_time_retrieved)
  })

  await t.test("7. Wake-Up Call Sheet (Form 4)", () => {
    const call = fo.wakeUp.scheduleCall({
      target_date: "2026-11-11",
      shift: "MORNING",
      room_id: room201Id,
      guest_name: "Arthur Pendelton",
      requested_time: "07:00",
      remarks: "Important corporate conference call",
    })

    assert.equal(call.status, "PENDING")

    const executed = fo.wakeUp.recordExecution({
      id: call.id,
      execution_time: "07:00",
      status: "COMPLETED",
      executed_by_staff: "Operator Mary",
      remarks: "Guest answered promptly",
      duty_manager_signoff: "DM Marcus",
    })

    assert.equal(executed.status, "COMPLETED")
    assert.equal(executed.execution_time, "07:00")
  })

  await t.test("8. Folio Cashiering: Charges, Paid-Out & Allowance Vouchers (Form 1, 3, 4)", () => {
    // Post restaurant charge (Debit $65)
    fo.cashiering.postCharge({
      folio_id: folioId,
      category: "FOOD_AND_BEVERAGE",
      description: "Breakfast Buffet - Check #1023",
      amount: 65,
      voucher_reference: "FB-1023",
      cashier_id: "CASHIER_01",
    })

    // Create Paid-Out Voucher (Disburse cash for taxi on behalf of guest: $35)
    const paidOut = fo.cashiering.createPaidOutVoucher({
      voucher_type: "PAID_OUT",
      guest_name: "Arthur Pendelton",
      room_number: "201",
      service_description: "Airport express taxi fare",
      vendor_or_payee: "City Express Cabs",
      amount: 35,
      billing_instruction: "POST_TO_FOLIO",
      folio_id: folioId,
      disbursed_by_cashier: "CASHIER_01",
    })

    assert.ok(paidOut.voucher_number.startsWith("PO-"))

    // Create Allowance Voucher (Rate correction discount: $15)
    const allowance = fo.cashiering.createAllowanceRebateVoucher({
      folio_id: folioId,
      original_charge_reference: "FB-1023",
      original_amount: 65,
      adjustment_type: "MANAGERIAL_DISCOUNT",
      allowance_amount: 15,
      detailed_reason: "VIP corporate discount courtesy applied",
      prepared_by_agent: "FO_AGENT_01",
      approved_by_manager: "General Manager Vance",
    })

    assert.ok(allowance.voucher_number.startsWith("ALW-"))

    // Check Folio Totals:
    // Credits: $180 (Deposit) + $15 (Allowance) = $195
    // Debits: $65 (F&B) + $35 (Paid-out taxi) = $100
    // Balance: $100 - $195 = -$95 (Credit)
    const folio = fo.cashiering.getFolioById(folioId)!
    assert.equal(folio.total_charges, 100)
    assert.equal(folio.total_credits, 195)
    assert.equal(folio.outstanding_balance, -95)
  })

  await t.test("9. Night Audit Execution & Status Roll", () => {
    const auditRun = fo.nightAudit.executeAudit({
      business_date: "2026-11-10",
      auditor_name: "Night Auditor Derek",
      tax_rate_percent: 10,
      notes: "Routine nightly rollover executed without exceptions",
    })

    assert.equal(auditRun.audit_date, "2026-11-10")
    assert.equal(auditRun.occupied_rooms, 1)
    assert.equal(auditRun.total_rooms, 2)
    assert.equal(auditRun.occupancy_rate_percent, 50)
    assert.equal(auditRun.average_daily_rate, 175)
    assert.equal(auditRun.trial_balance_status, "BALANCED")

    // Night Audit should post:
    // Room charge: $175
    // Tax (10%): $17.50
    // Total charges now: $100 + $175 + $17.50 = $292.50
    // Credits: $195
    // New Balance: $292.50 - $195 = $97.50
    const folio = fo.cashiering.getFolioById(folioId)!
    assert.equal(folio.total_charges, 292.5)
    assert.equal(folio.outstanding_balance, 97.5)

    // Occupied Clean room (OC) should roll to Occupied Dirty (OD) for morning housekeeping
    const room = fo.rooms.getRoomById(room201Id)!
    assert.equal(room.pms_status, "OD")
  })

  await t.test("10. Cashier Shift Reconciliation (Form 2)", () => {
    const shiftReport = fo.cashiering.generateCashierShiftReport({
      date: new Date().toISOString().slice(0, 10),
      shift: "MORNING",
      cashier_name: "CASHIER_01",
      drawer_starting_float: 500,
      actual_physical_drawer_count: 465, // $500 float - $35 paid out = $465 expected
      duty_manager_signoff: "DM Marcus",
    })

    assert.equal(shiftReport.drawer_starting_float, 500)
    assert.equal(shiftReport.total_paid_out_vouchers, 35)
    assert.equal(shiftReport.expected_drawer_balance, 465)
    assert.equal(shiftReport.actual_physical_drawer_count, 465)
    assert.equal(shiftReport.over_short_variance, 0) // Exact balance
  })

  await t.test("11. Guest Check-Out Workflow & Atomic Transition", () => {
    // Settle outstanding balance of $97.50 and check out
    const checkOutResult = fo.checkout.checkOutGuest({
      reservation_id: resId,
      settlement_payment_method: "CREDIT_CARD",
      cashier_id: "CASHIER_01",
      guest_signature_on_checkout: "Arthur Pendelton (Checkout Sig)",
      returned_to_agent: "FO_AGENT_01",
      key_return_notes: "Key card K-201-A returned in good order",
    })

    // Check-out verifications
    assert.equal(checkOutResult.reservation.status, "CHECKED_OUT")
    assert.ok(checkOutResult.reservation.actual_check_out_at)
    assert.equal(checkOutResult.folio.status, "SETTLED")
    assert.equal(checkOutResult.folio.outstanding_balance, 0)
    assert.equal(checkOutResult.room.pms_status, "VD") // Vacant Dirty for housekeeping
    assert.equal(checkOutResult.keysReturned.length, 1)
    assert.equal(checkOutResult.keysReturned[0]!.status, "RETURNED")
  })

  await t.test("12. Interdepartmental Operations (Discrepancy, Maintenance, Shift Handover)", () => {
    // Housekeeping discrepancy
    const discrepancy = fo.interdepartmental.createDiscrepancy({
      report_date: "2026-11-10",
      shift: "MORNING",
      room_id: room101Id,
      front_office_pms_status: "VC",
      housekeeping_physical_status: "VD",
      prepared_by: "Housekeeping Inspector Amina",
    })
    assert.equal(discrepancy.status, "OPEN")

    const resolvedDiscrepancy = fo.interdepartmental.resolveDiscrepancy({
      id: discrepancy.id,
      resolution_action_taken: "Housekeeping verified guest departure, room cleaned and inspected to VC",
      resolved_by: "FOM Sarah",
    })
    assert.equal(resolvedDiscrepancy.status, "RESOLVED")

    // Maintenance Work Order
    const workOrder = fo.interdepartmental.createWorkOrder({
      requested_by_agent: "FO_AGENT_01",
      room_id: room101Id,
      location: "Room 101 Bathroom",
      priority_level: "URGENT",
      category: "PLUMBING",
      issue_description: "Faucets leaking in master bathroom sink",
    })
    assert.ok(workOrder.work_order_number.startsWith("MWO-"))
    assert.equal(workOrder.status, "OPEN")

    const updatedWorkOrder = fo.interdepartmental.updateWorkOrder({
      id: workOrder.id,
      assigned_technician: "Mario Plumber",
      action_taken: "Replaced faulty O-ring gasket and pressure tested",
      technician_signature: "Mario",
      front_desk_acceptance: "FO Agent Sarah",
      status: "COMPLETED",
    })
    assert.equal(updatedWorkOrder.status, "COMPLETED")

    // Shift Handover Log Book
    const logBook = fo.interdepartmental.createLogBookEntry({
      date: "2026-11-10",
      outgoing_shift: "MORNING",
      incoming_shift: "EVENING",
      duty_manager_on_duty: "Marcus Vance",
      vip_arrivals_and_requests: "Arthur Pendelton settled folio and checked out.",
      pending_issues_and_adjustments: "Room 101 plumbing resolved. Room 201 marked VD for evening turnaround.",
      operational_and_security_incidents: "All key cards safely returned and logged in Key Control Register.",
      handed_over_by: "Agent Sarah M.",
      handed_over_time: "15:00",
      taken_over_by: "Agent Kevin P.",
      taken_over_time: "15:00",
    })
    assert.equal(logBook.outgoing_shift, "MORNING")
    assert.equal(logBook.incoming_shift, "EVENING")
  })

  await t.test("13. Executive Front Office KPIs", () => {
    const kpis = fo.kpi.getExecutiveKpis("2026-11-10")
    assert.equal(kpis.totalRooms, 2)
    assert.equal(kpis.occupiedRooms, 0) // Checked out
    assert.equal(kpis.vacantDirtyRooms, 1) // Room 201 is VD
    assert.equal(kpis.vacantCleanRooms, 1) // Room 101 is VC
  })

  db.close()
})
