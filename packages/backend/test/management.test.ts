import test from "node:test"
import assert from "node:assert/strict"
import { DatabaseSync } from "node:sqlite"
import { initializeDatabase } from "@workspace/database"
import { FrontOfficeBackend } from "../src/services/index"

test("General Management, QMS & HR Department — Complete Integration Suite", async (t) => {
  const db = new DatabaseSync(":memory:")
  db.exec("PRAGMA foreign_keys = ON;")
  initializeDatabase(db)
  const fo = new FrontOfficeBackend(db)

  // Seed a room & POS sale to verify live rollup aggregation
  fo.rooms.createRoom({
    room_number: "101",
    floor: 1,
    room_type: "STANDARD_SINGLE",
    base_rate: 18000,
    features: ["Single Bed"],
  })
  fo.pos.checkoutOrder({
    order_type: "TAKEAWAY",
    guest_name: "Walk-in",
    items: [
      { menu_item_id: "m4", item_name: "Chicken Biryani", unit_price: 650, quantity: 2 },
    ],
    tax_rate: 15,
    discount_amount: 0,
    payment_method: "CASH",
    amount_tendered: 2000,
  })

  await t.test("1. Idempotent Seeding & Live Cross-Department Rollup", () => {
    const summary = fo.management.getExecutiveSummary()
    assert.equal(summary.total_rooms, 1)
    assert.ok(summary.pos_revenue_pkr >= 1495)
    assert.equal(summary.active_staff_count, 6)
    assert.equal(summary.pending_leave_requests, 1)
    assert.equal(summary.segments.length, 4)

    assert.equal(fo.management.listEmployees().length, 6)
    assert.equal(fo.management.listRoster().length, 6)
    assert.equal(fo.management.listQualityAudits().length, 1)
    assert.equal(fo.management.listCapexProposals().length, 2)
    assert.equal(fo.management.listDirectives().length, 2)
  })

  await t.test("2. Financial P&L, CAPEX Decision & Board Directive Lifecycle", () => {
    const pnl = fo.management.createPnlReview({
      review_period: "2026-12",
      fiscal_quarter: "Q4 FY2026",
      accounting_basis: "ACCRUAL",
      revenue_lines: [
        { stream: "Rooms", budgeted_pkr: 1000000, actual_pkr: 900000 },
        { stream: "POS", budgeted_pkr: 300000, actual_pkr: 250000 },
      ],
      expense_lines: [{ stream: "Payroll", budgeted_pkr: 400000, actual_pkr: 350000 }],
    })
    assert.equal(pnl.gross_revenue_pkr, 1150000)
    assert.equal(pnl.total_expense_pkr, 350000)
    assert.equal(pnl.net_surplus_pkr, 800000)

    const capex = fo.management.createCapexProposal({
      proposal_title: "Solar Backup Inverter Bank",
      justification: "Reduce generator diesel cost",
      department: "Maintenance",
      estimated_cost_pkr: 850000,
    })
    assert.equal(capex.decision, "PENDING")

    const decided = fo.management.updateCapexDecision(capex.id, "APPROVED")
    assert.equal(decided.decision, "APPROVED")

    const dir = fo.management.createDirective({
      directive_text: "Audit monthly linen 4-Par variance",
      action_owner: "HK Supervisor",
      target_date: "2026-12-31",
      priority: "HIGH",
    })
    const done = fo.management.updateDirectiveStatus(dir.id, "COMPLETED")
    assert.equal(done.status, "COMPLETED")
  })

  await t.test("3. QMS 6-Department Audit & Guest Feedback CAPA Resolution", () => {
    const audit = fo.management.createQualityAudit({
      qa_officer: "QA Lead",
      department_ratings: [
        { department: "Front Office", indicators: "Speed", grade: "A" },
        { department: "Housekeeping", indicators: "Cleanliness", grade: "B" },
      ],
    })
    assert.equal(audit.overall_score_percent, 90)
    assert.equal(audit.compliance_status, "SATISFACTORY")

    const fb = fo.management.createGuestFeedback({
      guest_name: "Col. Tariq",
      source: "Direct",
      rating: 3,
      feedback_type: "COMPLAINT",
      category: "NOISE",
      comments: "Corridor maintenance noise at 08:00",
    })
    assert.equal(fb.status, "OPEN")

    const resolved = fo.management.resolveGuestFeedback(
      fb.id,
      "Restricted power tool maintenance to 11:00–16:00 window"
    )
    assert.equal(resolved.status, "RESOLVED")
  })

  await t.test("4. HR Onboarding, Vetting, Roster, Leave Sanction & Appraisal", () => {
    const emp = fo.management.createEmployee({
      service_id: "HK-120",
      full_name: "Noman Raza",
      cnic: "37101-2233445-9",
      mobile: "+92 300 9988776",
      designation: "Valet Runner",
      gross_salary_pkr: 42000,
      department: "HK",
      employment_category: "REGULAR",
    })
    assert.equal(emp.security_vetting.base_security_pass, "PENDING")

    const vetted = fo.management.updateEmployeeVetting(emp.id, {
      base_security_pass: "CLEARED",
      police_verification: "VERIFIED",
    })
    assert.equal(vetted.security_vetting.base_security_pass, "CLEARED")

    const updatedRoster = fo.management.upsertRosterEntry({
      employee_id: emp.id,
      mon: "E",
      tue: "E",
      wed: "E",
      thu: "E",
      fri: "E",
      sat: "OFF",
      sun: "OFF",
      overtime_hours: 4,
    })
    assert.equal(updatedRoster.mon, "E")
    assert.equal(updatedRoster.overtime_hours, 4)

    const leave = fo.management.createLeaveRequest({
      employee_id: emp.id,
      leave_type: "CL",
      from_date: "2026-12-20",
      to_date: "2026-12-21",
      total_days: 2,
      reason: "Urgent domestic matter",
    })
    const approvedLeave = fo.management.updateLeaveStatus(leave.id, "APPROVED")
    assert.equal(approvedLeave.status, "APPROVED")

    const appraisal = fo.management.createAppraisal({
      employee_id: emp.id,
      review_period: "Q4 2026",
      turnout_score: 5,
      punctuality_score: 4,
      skill_sop_score: 5,
      courtesy_score: 4,
      evaluator_name: "HK Head",
    })
    assert.equal(appraisal.average_score, 4.5)
  })
})
