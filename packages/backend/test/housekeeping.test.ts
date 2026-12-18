import test from "node:test"
import assert from "node:assert/strict"
import { DatabaseSync } from "node:sqlite"
import { initializeDatabase } from "@workspace/database"
import { FrontOfficeBackend } from "../src/services/index"

test("Housekeeping & Linen Department — Complete Integration Suite", async (t) => {
  const db = new DatabaseSync(":memory:")
  db.exec("PRAGMA foreign_keys = ON;")
  initializeDatabase(db)
  const fo = new FrontOfficeBackend(db)

  const room104 = fo.rooms.createRoom({
    room_number: "104",
    floor: 1,
    room_type: "TWIN",
    base_rate: 22000,
    features: ["Twin Beds"],
  })

  const room202 = fo.rooms.createRoom({
    room_number: "202",
    floor: 2,
    room_type: "DELUXE_DOUBLE",
    base_rate: 28000,
    features: ["King Bed"],
  })

  // Check in a guest to room 202 for Guest Laundry & Minibar folio tests
  const res = fo.reservations.createReservation({
    guest: {
      title: "Ms.",
      full_name: "Hina Tariq",
      passport_or_cnic: "42101-8888888-2",
      nationality: "Pakistani",
      contact_number: "+92 300 1111111",
      email: "hina@example.com",
      permanent_address: "Lahore",
      vip_status: false,
    },
    room_type_requested: "DELUXE_DOUBLE",
    assigned_room_id: room202.id,
    check_in_date: "2026-12-18",
    check_out_date: "2026-12-20",
    adults_count: 1,
    children_count: 0,
    agreed_room_rate: 28000,
    booking_channel: "DIRECT_WALK_IN",
    deposit_amount: 0,
    created_by_agent: "FO_AGENT_01",
  })

  const checkInResult = fo.registration.checkInGuest({
    reservation_id: res.id,
    room_id: room202.id,
    billing_arrangement: "DIRECT_GUEST",
    accepted_terms: true,
    in_room_safe_acknowledged: true,
    non_smoking_agreed: true,
    guest_digital_signature: "Hina Tariq",
    processed_by_agent_id: "FO_AGENT_01",
    supervisor_verified_by: "Duty Manager",
  })

  await t.test("1. Idempotent Seeding (Master Linen, L&F, Dispatches, Uniforms)", () => {
    const linen = fo.housekeeping.listMasterLinenInventory()
    assert.equal(linen.length, 11)

    const lf = fo.housekeeping.listLostAndFound()
    assert.ok(lf.length >= 1)

    const dispatches = fo.housekeeping.listLaundryDispatches()
    assert.ok(dispatches.length >= 1)

    const uniforms = fo.housekeeping.listStaffUniforms()
    assert.ok(uniforms.length >= 2)
  })

  await t.test("2. Room Assignment Creation, Completion & Discrepancy Sync", () => {
    const assign = fo.housekeeping.createAssignment({
      room_id: room104.id,
      shift: "MORNING",
      attendant_name: "Sajid Mehmood",
      hk_status: "VD",
    })
    assert.equal(assign.assignment_status, "ASSIGNED")

    const started = fo.housekeeping.updateAssignment(assign.id, { action: "START" })
    assert.equal(started.assignment_status, "IN_PROGRESS")

    const completed = fo.housekeeping.updateAssignment(assign.id, {
      action: "COMPLETE",
      hk_status: "VC",
    })
    assert.equal(completed.assignment_status, "COMPLETED")
    assert.equal(fo.rooms.getRoomById(room104.id)?.pms_status, "VC")

    // Discrepancy alert (NL Skip) syncs cleanly to housekeeping_discrepancies
    const assign2 = fo.housekeeping.createAssignment({
      room_id: room202.id,
      shift: "EVENING",
      attendant_name: "Maria Santos",
      hk_status: "NL",
    })
    fo.housekeeping.updateAssignment(assign2.id, {
      action: "FLAG_DISCREPANCY",
      hk_status: "NL",
      defects_remarks: "No luggage found inside occupied room",
    })
    const disc = fo.interdepartmental.listDiscrepancies()
    assert.ok(disc.some((d) => d.room_id === room202.id))
  })

  await t.test("3. 10-Point Supervisor Audit & Blocked Maintenance Auto-Ticket", () => {
    const insp = fo.housekeeping.createInspection({
      room_id: room104.id,
      attendant_name: "Sajid Mehmood",
      purpose: "POST_DEPARTURE",
      checklist: [
        { area: "Entrance & Door", standard: "Lock check", passed: true },
        { area: "Lighting & HVAC", standard: "AC check", passed: false, remarks: "AC compressor noisy" },
      ],
      release_status: "BLOCKED_MAINTENANCE",
      supervisor_name: "Supervisor Amina",
      maintenance_category: "HVAC",
      maintenance_notes: "AC compressor fault blocked during audit",
    })
    assert.equal(insp.passed_count, 1)
    assert.equal(insp.total_count, 2)
    assert.ok(insp.maintenance_work_order_id)
    assert.equal(fo.rooms.getRoomById(room104.id)?.pms_status, "OOO")

    const orders = fo.interdepartmental.listWorkOrders()
    assert.ok(orders.some((o) => o.id === insp.maintenance_work_order_id))
  })

  await t.test("4. Guest Laundry Express +50% & Minibar Folio Posting", () => {
    const laundry = fo.housekeeping.createLaundryOrder({
      room_id: room202.id,
      service_speed: "EXPRESS_50",
      valet_name: "Valet Rashid",
      items: [
        {
          garment: "Two-Piece Lounge Suit / Blazer",
          guest_count: 1,
          service_type: "DRY_CLEAN",
          unit_price: 750,
        },
      ],
      post_to_folio: true,
    })
    assert.equal(laundry.subtotal, 750)
    assert.equal(laundry.surcharge, 375)
    assert.equal(laundry.total_amount, 1125)
    assert.equal(laundry.posted_to_folio, true)

    const minibar = fo.housekeeping.createMinibarSlip({
      room_id: room202.id,
      checked_by: "Sajid Mehmood",
      items: [
        { item_name: "Bottled Water (500ml)", stock_before: 4, stock_after: 2, unit_price: 120 },
        { item_name: "Imported Chocolates", stock_before: 2, stock_after: 1, unit_price: 650 },
      ],
      post_to_folio: true,
    })
    assert.equal(minibar.total_charge, 890)
    assert.equal(minibar.posted_to_folio, true)

    const folio = fo.cashiering.getFolioById(checkInResult.folio.id)!
    assert.equal(folio.total_charges, 1125 + 890)
  })

  await t.test("5. Lost & Found Verification & Linen Inventory Par Variance", () => {
    const item = fo.housekeeping.createLostAndFound({
      location_found: "Room 202 Balcony",
      found_by_staff: "Sajid Mehmood",
      storage_locker: "Locker C-02",
      category: "DOCUMENTS_ID",
      description: "Passport cover",
    })
    assert.equal(item.status, "UNCLAIMED")

    const claimed = fo.housekeeping.claimLostAndFound(item.id, {
      claimed_by_name: "Hina Tariq",
      claimed_by_cnic: "42101-8888888-2",
    })
    assert.equal(claimed.status, "CLAIMED")
    assert.equal(claimed.claimed_by_cnic, "42101-8888888-2")

    const linen = fo.housekeeping.listMasterLinenInventory()
    const target = linen[0]!
    const updated = fo.housekeeping.updateMasterLinenItem(target.id, {
      in_rooms: 10,
      in_linen_room: 10,
      in_laundry: 10,
    })
    assert.equal(updated.total_actual, 30)
    assert.equal(updated.variance, 30 - updated.required_par)
  })
})
