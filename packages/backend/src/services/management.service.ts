import { DatabaseSync } from "node:sqlite"
import crypto from "node:crypto"
import { ensureManagementSeeded } from "@workspace/database"
import type {
  MgmtExecutiveSummary,
  MgmtDailyExecutiveReport,
  MgmtFacilityCheckItem,
  MgmtPnlReview,
  MgmtPnlLine,
  MgmtCapexProposal,
  MgmtCapexDecision,
  MgmtExecutiveDirective,
  MgmtDirectiveStatus,
  MgmtQualityAudit,
  MgmtDeptAuditRating,
  MgmtGuestFeedback,
  MgmtEmployee,
  MgmtEmployeeDept,
  MgmtSecurityVetting,
  MgmtDutyRosterEntry,
  MgmtShiftCode,
  MgmtLeaveRequest,
  MgmtLeaveType,
  MgmtStaffAppraisal,
} from "@workspace/types"

export interface CreateDailyReportInput {
  report_date?: string
  duty_manager: string
  active_courses_vips: string
  facility_status: "NORMAL" | "HIGH_ALERT"
  checklist: MgmtFacilityCheckItem[]
  handover_notes: string
  compiled_by?: string
  reviewed_by?: string
}

export interface CreatePnlReviewInput {
  review_period: string
  fiscal_quarter: string
  accounting_basis: "ACCRUAL" | "CASH"
  revenue_lines: MgmtPnlLine[]
  expense_lines: MgmtPnlLine[]
  cash_bank_balance_pkr?: number
  btc_receivables_pkr?: number
  overdue_btc_pkr?: number
  closing_store_value_pkr?: number
  prepared_by?: string
}

export interface CreateCapexInput {
  proposal_title: string
  justification: string
  department: string
  estimated_cost_pkr: number
}

export interface CreateDirectiveInput {
  ref_code?: string
  directive_text: string
  action_owner: string
  target_date: string
  priority: "HIGH" | "MEDIUM"
}

export interface CreateQualityAuditInput {
  review_period?: string
  audit_date?: string
  department_ratings: MgmtDeptAuditRating[]
  critical_risks?: string
  qa_officer: string
}

export interface CreateGuestFeedbackInput {
  feedback_date?: string
  guest_name: string
  source: string
  rating: number
  feedback_type: "COMMENDATION" | "COMPLAINT"
  category: "NOISE" | "SERVICE_SPEED" | "BILLING" | "ROOM_CLEANLINESS" | "OTHER"
  comments: string
}

export interface CreateEmployeeInput {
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
  date_of_joining?: string
  bank_iban?: string
  security_vetting?: Partial<MgmtSecurityVetting>
}

export interface UpsertRosterInput {
  week_start?: string
  employee_id: string
  mon: MgmtShiftCode
  tue: MgmtShiftCode
  wed: MgmtShiftCode
  thu: MgmtShiftCode
  fri: MgmtShiftCode
  sat: MgmtShiftCode
  sun: MgmtShiftCode
  overtime_hours?: number
}

export interface CreateLeaveInput {
  employee_id: string
  leave_type: MgmtLeaveType
  from_date: string
  to_date: string
  total_days: number
  reliever_name?: string
  reason: string
}

export interface CreateAppraisalInput {
  employee_id: string
  review_period: string
  turnout_score: number
  punctuality_score: number
  skill_sop_score: number
  courtesy_score: number
  evaluator_name: string
  remarks?: string
}

export class ManagementService {
  constructor(private db: DatabaseSync) {
    ensureManagementSeeded(db)
  }

  // ==========================================
  // 1. LIVE EXECUTIVE SCORECARD ROLLUP
  // ==========================================

  getExecutiveSummary(): MgmtExecutiveSummary {
    const today = new Date().toISOString().slice(0, 10)

    const totalRooms = Number(
      (this.db.prepare("SELECT COUNT(*) as c FROM rooms").get() as any)?.c || 0
    )
    const occupiedRooms = Number(
      (
        this.db
          .prepare("SELECT COUNT(*) as c FROM rooms WHERE pms_status IN ('OC', 'OD')")
          .get() as any
      )?.c || 0
    )
    const oooRooms = Number(
      (
        this.db
          .prepare("SELECT COUNT(*) as c FROM rooms WHERE pms_status = 'OOO'")
          .get() as any
      )?.c || 0
    )
    const occupancyPercent =
      totalRooms > 0 ? Math.round((occupiedRooms / totalRooms) * 1000) / 10 : 0

    // Room Revenue & ADR from reservations/folios
    const roomRevRow = this.db
      .prepare(
        `SELECT COALESCE(SUM(amount), 0) as total FROM folio_transactions
         WHERE type = 'DEBIT' AND category IN ('ROOM_CHARGE', 'TAX_AND_SERVICE_FEE')`
      )
      .get() as any
    const resChargeRow = this.db
      .prepare(
        `SELECT COALESCE(SUM(agreed_room_rate), 0) as active_rate_sum, COUNT(*) as cnt
         FROM reservations WHERE status = 'CHECKED_IN'`
      )
      .get() as any

    const roomRevenuePkr =
      Number(roomRevRow?.total || 0) > 0
        ? Number(roomRevRow.total)
        : Number(resChargeRow?.active_rate_sum || 0)

    const adrPkr =
      occupiedRooms > 0
        ? Math.round((Number(resChargeRow?.active_rate_sum || 0) || roomRevenuePkr) / occupiedRooms)
        : 0
    const revparPkr =
      totalRooms > 0 ? Math.round((adrPkr * occupiedRooms) / totalRooms) : 0

    // POS Revenue & Completed Orders
    const posRow = this.db
      .prepare(
        `SELECT COUNT(*) as cnt, COALESCE(SUM(grand_total), 0) as total
         FROM pos_orders WHERE status = 'COMPLETED'`
      )
      .get() as any
    const posCompletedOrders = Number(posRow?.cnt || 0)
    const posRevenuePkr = Number(posRow?.total || 0)

    // Housekeeping Laundry Revenue & Inspection Pass Rate
    const lndRow = this.db
      .prepare("SELECT COALESCE(SUM(total_amount), 0) as total FROM hk_laundry_orders")
      .get() as any
    const laundryRevenuePkr = Number(lndRow?.total || 0)

    const inspRow = this.db
      .prepare(
        `SELECT COUNT(*) as total,
                SUM(CASE WHEN release_status = 'APPROVED_VC' THEN 1 ELSE 0 END) as approved
         FROM hk_room_inspections`
      )
      .get() as any
    const hkTotalInspections = Number(inspRow?.total || 0)
    const hkApproved = Number(inspRow?.approved || 0)
    const hkPassRate =
      hkTotalInspections > 0
        ? Math.round((hkApproved / hkTotalInspections) * 1000) / 10
        : 100

    // Open Maintenance Work Orders
    const maintRow = this.db
      .prepare(
        `SELECT COUNT(*) as c FROM maintenance_work_orders
         WHERE status IN ('OPEN', 'IN_PROGRESS')`
      )
      .get() as any
    const openMaintenanceOrders = Number(maintRow?.c || 0)

    // HR Counts
    const staffCount = Number(
      (
        this.db
          .prepare("SELECT COUNT(*) as c FROM mgmt_employees WHERE status = 'ACTIVE'")
          .get() as any
      )?.c || 0
    )
    const pendingLeaves = Number(
      (
        this.db
          .prepare("SELECT COUNT(*) as c FROM mgmt_leave_requests WHERE status = 'PENDING'")
          .get() as any
      )?.c || 0
    )

    // Guest Feedback Avg & Open Complaints
    const fbRow = this.db
      .prepare(
        `SELECT COALESCE(AVG(rating), 5) as avg_rating,
                SUM(CASE WHEN feedback_type = 'COMPLAINT' AND status = 'OPEN' THEN 1 ELSE 0 END) as open_complaints
         FROM mgmt_guest_feedback`
      )
      .get() as any
    const avgGuestSatisfaction = Math.round(Number(fbRow?.avg_rating || 5) * 10) / 10
    const openComplaints = Number(fbRow?.open_complaints || 0)

    // Market Segmentation from Reservations
    const resRows = this.db
      .prepare(
        `SELECT booking_channel, COALESCE(total_nights, 1) as nights, COALESCE(total_accommodation_charge, 0) as charge
         FROM reservations WHERE status IN ('CONFIRMED', 'CHECKED_IN', 'CHECKED_OUT')`
      )
      .all() as any[]

    const buckets: Record<string, { nights: number; rev: number }> = {
      "Tier-1: PAF / Defense Training Courses": { nights: 0, rev: 0 },
      "Tier-2: NASTP Resident Partner Firms": { nights: 0, rev: 0 },
      "Tier-3: Aerospace OEMs & Foreign Del.": { nights: 0, rev: 0 },
      "Tier-4: Govt / Corporate / Walk-In": { nights: 0, rev: 0 },
    }

    for (const r of resRows) {
      const ch = String(r.booking_channel || "")
      const key =
        ch === "CORPORATE"
          ? "Tier-2: NASTP Resident Partner Firms"
          : ch === "OFFICIAL_WEBSITE"
            ? "Tier-1: PAF / Defense Training Courses"
            : ch === "OTA"
              ? "Tier-3: Aerospace OEMs & Foreign Del."
              : "Tier-4: Govt / Corporate / Walk-In"
      buckets[key]!.nights += Number(r.nights || 1)
      buckets[key]!.rev += Number(r.charge || 0)
    }

    const totalNights = Object.values(buckets).reduce((s, b) => s + b.nights, 0) || 1
    const segments = Object.entries(buckets).map(([tier, b]) => ({
      tier,
      room_nights: b.nights,
      mix_share_percent: Math.round((b.nights / totalNights) * 100),
      revenue_pkr: b.rev,
    }))

    return {
      business_date: today,
      total_rooms: totalRooms,
      occupied_rooms: occupiedRooms,
      occupancy_percent: occupancyPercent,
      adr_pkr: adrPkr,
      revpar_pkr: revparPkr,
      room_revenue_pkr: roomRevenuePkr,
      pos_revenue_pkr: posRevenuePkr,
      pos_completed_orders: posCompletedOrders,
      laundry_revenue_pkr: laundryRevenuePkr,
      combined_revenue_pkr: roomRevenuePkr + posRevenuePkr + laundryRevenuePkr,
      hk_inspection_pass_rate: hkPassRate,
      hk_total_inspections: hkTotalInspections,
      open_maintenance_orders: openMaintenanceOrders,
      ooo_rooms: oooRooms,
      active_staff_count: staffCount,
      pending_leave_requests: pendingLeaves,
      avg_guest_satisfaction: avgGuestSatisfaction,
      open_complaints: openComplaints,
      segments,
    }
  }

  // ==========================================
  // 2. DAILY EXECUTIVE OIC REPORTS
  // ==========================================

  listDailyReports(): MgmtDailyExecutiveReport[] {
    const rows = this.db
      .prepare("SELECT * FROM mgmt_daily_reports ORDER BY report_date DESC, created_at DESC")
      .all() as any[]
    return rows.map(this.mapDailyReport)
  }

  createDailyReport(input: CreateDailyReportInput): MgmtDailyExecutiveReport {
    if (!input.duty_manager?.trim() || !input.handover_notes?.trim()) {
      throw new Error("Duty manager and handover notes are required.")
    }
    const id = crypto.randomUUID()
    const now = new Date().toISOString()

    this.db
      .prepare(
        `INSERT INTO mgmt_daily_reports (
          id, report_date, duty_manager, active_courses_vips, facility_status,
          checklist_json, handover_notes, compiled_by, reviewed_by, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        id,
        input.report_date || now.slice(0, 10),
        input.duty_manager.trim(),
        input.active_courses_vips?.trim() || "Standard Operations",
        input.facility_status || "NORMAL",
        JSON.stringify(input.checklist || []),
        input.handover_notes.trim(),
        input.compiled_by || input.duty_manager.trim(),
        input.reviewed_by || null,
        now
      )

    const row = this.db.prepare("SELECT * FROM mgmt_daily_reports WHERE id = ?").get(id) as any
    return this.mapDailyReport(row)
  }

  // ==========================================
  // 3. FINANCIAL P&L, CAPEX & DIRECTIVES
  // ==========================================

  listPnlReviews(): MgmtPnlReview[] {
    const rows = this.db
      .prepare("SELECT * FROM mgmt_pnl_reviews ORDER BY created_at DESC")
      .all() as any[]
    return rows.map(this.mapPnlReview)
  }

  createPnlReview(input: CreatePnlReviewInput): MgmtPnlReview {
    if (!input.review_period?.trim()) {
      throw new Error("Review period is required.")
    }
    const revLines = input.revenue_lines || []
    const expLines = input.expense_lines || []
    const grossRevenue = revLines.reduce((s, r) => s + (Number(r.actual_pkr) || 0), 0)
    const totalExpense = expLines.reduce((s, e) => s + (Number(e.actual_pkr) || 0), 0)
    const netSurplus = grossRevenue - totalExpense

    const id = crypto.randomUUID()
    const now = new Date().toISOString()

    this.db
      .prepare(
        `INSERT INTO mgmt_pnl_reviews (
          id, review_period, fiscal_quarter, accounting_basis, revenue_lines_json,
          expense_lines_json, gross_revenue_pkr, total_expense_pkr, net_surplus_pkr,
          cash_bank_balance_pkr, btc_receivables_pkr, overdue_btc_pkr,
          closing_store_value_pkr, prepared_by, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        id,
        input.review_period.trim(),
        input.fiscal_quarter || "Q4 FY2026",
        input.accounting_basis || "ACCRUAL",
        JSON.stringify(revLines),
        JSON.stringify(expLines),
        grossRevenue,
        totalExpense,
        netSurplus,
        Number(input.cash_bank_balance_pkr || 0),
        Number(input.btc_receivables_pkr || 0),
        Number(input.overdue_btc_pkr || 0),
        Number(input.closing_store_value_pkr || 0),
        input.prepared_by || "Chief Accountant",
        now
      )

    const row = this.db.prepare("SELECT * FROM mgmt_pnl_reviews WHERE id = ?").get(id) as any
    return this.mapPnlReview(row)
  }

  listCapexProposals(): MgmtCapexProposal[] {
    const rows = this.db
      .prepare("SELECT * FROM mgmt_capex_proposals ORDER BY created_at DESC")
      .all() as any[]
    return rows.map(this.mapCapex)
  }

  createCapexProposal(input: CreateCapexInput): MgmtCapexProposal {
    if (!input.proposal_title?.trim() || Number(input.estimated_cost_pkr) <= 0) {
      throw new Error("Proposal title and estimated cost > 0 are required.")
    }
    const id = crypto.randomUUID()
    const now = new Date().toISOString()

    this.db
      .prepare(
        `INSERT INTO mgmt_capex_proposals (
          id, proposal_title, justification, department, estimated_cost_pkr,
          decision, decided_by, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, 'PENDING', NULL, ?, ?)`
      )
      .run(
        id,
        input.proposal_title.trim(),
        input.justification?.trim() || "Operational requirement",
        input.department || "General Operations",
        Number(input.estimated_cost_pkr),
        now,
        now
      )

    const row = this.db.prepare("SELECT * FROM mgmt_capex_proposals WHERE id = ?").get(id) as any
    return this.mapCapex(row)
  }

  updateCapexDecision(
    id: string,
    decision: MgmtCapexDecision,
    decidedBy?: string
  ): MgmtCapexProposal {
    const existing = this.db
      .prepare("SELECT * FROM mgmt_capex_proposals WHERE id = ?")
      .get(id) as any
    if (!existing) throw new Error(`CAPEX proposal '${id}' not found.`)

    const now = new Date().toISOString()
    this.db
      .prepare(
        "UPDATE mgmt_capex_proposals SET decision = ?, decided_by = ?, updated_at = ? WHERE id = ?"
      )
      .run(decision, decidedBy || "Executive Board / OIC", now, id)

    const row = this.db.prepare("SELECT * FROM mgmt_capex_proposals WHERE id = ?").get(id) as any
    return this.mapCapex(row)
  }

  listDirectives(): MgmtExecutiveDirective[] {
    const rows = this.db
      .prepare("SELECT * FROM mgmt_directives ORDER BY created_at DESC")
      .all() as any[]
    return rows.map(this.mapDirective)
  }

  createDirective(input: CreateDirectiveInput): MgmtExecutiveDirective {
    if (!input.directive_text?.trim() || !input.action_owner?.trim()) {
      throw new Error("Directive text and action owner are required.")
    }
    const countRow = this.db.prepare("SELECT COUNT(*) as c FROM mgmt_directives").get() as any
    const refCode = input.ref_code?.trim() || `A-${Number(countRow?.c || 0) + 1}`
    const id = crypto.randomUUID()
    const now = new Date().toISOString()

    this.db
      .prepare(
        `INSERT INTO mgmt_directives (
          id, ref_code, directive_text, action_owner, target_date, priority, status, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, 'OPEN', ?, ?)`
      )
      .run(
        id,
        refCode,
        input.directive_text.trim(),
        input.action_owner.trim(),
        input.target_date || now.slice(0, 10),
        input.priority || "HIGH",
        now,
        now
      )

    const row = this.db.prepare("SELECT * FROM mgmt_directives WHERE id = ?").get(id) as any
    return this.mapDirective(row)
  }

  updateDirectiveStatus(id: string, status: MgmtDirectiveStatus): MgmtExecutiveDirective {
    const existing = this.db.prepare("SELECT * FROM mgmt_directives WHERE id = ?").get(id) as any
    if (!existing) throw new Error(`Executive directive '${id}' not found.`)

    const now = new Date().toISOString()
    this.db
      .prepare("UPDATE mgmt_directives SET status = ?, updated_at = ? WHERE id = ?")
      .run(status, now, id)

    const row = this.db.prepare("SELECT * FROM mgmt_directives WHERE id = ?").get(id) as any
    return this.mapDirective(row)
  }

  // ==========================================
  // 4. QMS 6-DEPT AUDITS & GUEST FEEDBACK/CAPA
  // ==========================================

  listQualityAudits(): MgmtQualityAudit[] {
    const rows = this.db
      .prepare("SELECT * FROM mgmt_quality_audits ORDER BY created_at DESC")
      .all() as any[]
    return rows.map(this.mapQualityAudit)
  }

  createQualityAudit(input: CreateQualityAuditInput): MgmtQualityAudit {
    const ratings = input.department_ratings || []
    if (ratings.length === 0) {
      throw new Error("Department ratings are required.")
    }

    const totalPoints = ratings.reduce(
      (sum, r) => sum + (r.grade === "A" ? 100 : r.grade === "B" ? 80 : 55),
      0
    )
    const overallScore = Math.round(totalPoints / ratings.length)
    const complianceStatus = overallScore >= 80 ? "SATISFACTORY" : "NEEDS_ACTION"

    const id = crypto.randomUUID()
    const now = new Date().toISOString()

    this.db
      .prepare(
        `INSERT INTO mgmt_quality_audits (
          id, review_period, audit_date, overall_score_percent, compliance_status,
          department_ratings_json, critical_risks, qa_officer, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        id,
        input.review_period || now.slice(0, 7),
        input.audit_date || now.slice(0, 10),
        overallScore,
        complianceStatus,
        JSON.stringify(ratings),
        input.critical_risks || null,
        input.qa_officer || "QA Officer",
        now
      )

    const row = this.db.prepare("SELECT * FROM mgmt_quality_audits WHERE id = ?").get(id) as any
    return this.mapQualityAudit(row)
  }

  listGuestFeedback(): MgmtGuestFeedback[] {
    const rows = this.db
      .prepare("SELECT * FROM mgmt_guest_feedback ORDER BY created_at DESC")
      .all() as any[]
    return rows.map(this.mapFeedback)
  }

  createGuestFeedback(input: CreateGuestFeedbackInput): MgmtGuestFeedback {
    if (!input.guest_name?.trim() || !input.comments?.trim()) {
      throw new Error("Guest name and feedback comments are required.")
    }
    const id = crypto.randomUUID()
    const now = new Date().toISOString()
    const isCommendation = input.feedback_type === "COMMENDATION"

    this.db
      .prepare(
        `INSERT INTO mgmt_guest_feedback (
          id, feedback_date, guest_name, source, rating, feedback_type, category,
          comments, capa_action, status, resolved_at, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, NULL, ?, ?, ?)`
      )
      .run(
        id,
        input.feedback_date || now.slice(0, 10),
        input.guest_name.trim(),
        input.source || "Front Desk Comment Card",
        Math.min(5, Math.max(1, Number(input.rating) || 5)),
        input.feedback_type,
        input.category || "OTHER",
        input.comments.trim(),
        isCommendation ? "RESOLVED" : "OPEN",
        isCommendation ? now : null,
        now
      )

    const row = this.db.prepare("SELECT * FROM mgmt_guest_feedback WHERE id = ?").get(id) as any
    return this.mapFeedback(row)
  }

  resolveGuestFeedback(id: string, capaAction: string): MgmtGuestFeedback {
    const existing = this.db
      .prepare("SELECT * FROM mgmt_guest_feedback WHERE id = ?")
      .get(id) as any
    if (!existing) throw new Error(`Guest feedback '${id}' not found.`)

    const now = new Date().toISOString()
    this.db
      .prepare(
        "UPDATE mgmt_guest_feedback SET capa_action = ?, status = 'RESOLVED', resolved_at = ? WHERE id = ?"
      )
      .run(capaAction?.trim() || "Root cause addressed and closed.", now, id)

    const row = this.db.prepare("SELECT * FROM mgmt_guest_feedback WHERE id = ?").get(id) as any
    return this.mapFeedback(row)
  }

  // ==========================================
  // 5. HR STAFFING, ROSTERS, LEAVES & APPRAISALS
  // ==========================================

  listEmployees(): MgmtEmployee[] {
    const rows = this.db
      .prepare("SELECT * FROM mgmt_employees ORDER BY department ASC, full_name ASC")
      .all() as any[]
    return rows.map(this.mapEmployee)
  }

  createEmployee(input: CreateEmployeeInput): MgmtEmployee {
    if (!input.full_name?.trim() || !input.service_id?.trim() || !input.cnic?.trim()) {
      throw new Error("Service ID, full name, and CNIC are required.")
    }
    const id = crypto.randomUUID()
    const now = new Date().toISOString()
    const vetting: MgmtSecurityVetting = {
      base_security_pass: input.security_vetting?.base_security_pass || "PENDING",
      police_verification: input.security_vetting?.police_verification || "PENDING",
      medical_fitness: input.security_vetting?.medical_fitness || "PENDING",
      certificates_on_file: input.security_vetting?.certificates_on_file || "PENDING",
      uniform_biometric_issued: input.security_vetting?.uniform_biometric_issued || "PENDING",
    }

    this.db.exec("BEGIN TRANSACTION;")
    try {
      this.db
        .prepare(
          `INSERT INTO mgmt_employees (
            id, service_id, full_name, father_or_husband_name, cnic, mobile,
            emergency_contact, designation, pay_grade, gross_salary_pkr, department,
            employment_category, date_of_joining, bank_iban, security_vetting_json,
            status, created_at, updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'ACTIVE', ?, ?)`
        )
        .run(
          id,
          input.service_id.trim().toUpperCase(),
          input.full_name.trim(),
          input.father_or_husband_name || null,
          input.cnic.trim(),
          input.mobile || "",
          input.emergency_contact || null,
          input.designation || "Hospitality Staff",
          input.pay_grade || "BPS-10",
          Number(input.gross_salary_pkr || 45000),
          input.department || "FO",
          input.employment_category || "REGULAR",
          input.date_of_joining || now.slice(0, 10),
          input.bank_iban || null,
          JSON.stringify(vetting),
          now,
          now
        )

      // Auto-add to current week duty roster
      this.db
        .prepare(
          `INSERT INTO mgmt_duty_rosters (
            id, week_start, department, employee_id, employee_name, designation,
            mon, tue, wed, thu, fri, sat, sun, overtime_hours, updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, 'M', 'M', 'M', 'M', 'M', 'OFF', 'M', 0, ?)`
        )
        .run(
          crypto.randomUUID(),
          now.slice(0, 10),
          input.department || "FO",
          id,
          input.full_name.trim(),
          input.designation || "Hospitality Staff",
          now
        )

      this.db.exec("COMMIT;")
    } catch (err) {
      this.db.exec("ROLLBACK;")
      throw err
    }

    const row = this.db.prepare("SELECT * FROM mgmt_employees WHERE id = ?").get(id) as any
    return this.mapEmployee(row)
  }

  updateEmployeeVetting(
    id: string,
    vettingUpdate: Partial<MgmtSecurityVetting>
  ): MgmtEmployee {
    const existing = this.db.prepare("SELECT * FROM mgmt_employees WHERE id = ?").get(id) as any
    if (!existing) throw new Error(`Employee '${id}' not found.`)

    const currentVetting: MgmtSecurityVetting = JSON.parse(
      existing.security_vetting_json || "{}"
    )
    const merged: MgmtSecurityVetting = {
      ...currentVetting,
      ...vettingUpdate,
    }
    const now = new Date().toISOString()

    this.db
      .prepare(
        "UPDATE mgmt_employees SET security_vetting_json = ?, updated_at = ? WHERE id = ?"
      )
      .run(JSON.stringify(merged), now, id)

    const row = this.db.prepare("SELECT * FROM mgmt_employees WHERE id = ?").get(id) as any
    return this.mapEmployee(row)
  }

  listRoster(): MgmtDutyRosterEntry[] {
    const rows = this.db
      .prepare("SELECT * FROM mgmt_duty_rosters ORDER BY department ASC, employee_name ASC")
      .all() as any[]
    return rows.map(this.mapRoster)
  }

  upsertRosterEntry(input: UpsertRosterInput): MgmtDutyRosterEntry {
    const emp = this.db
      .prepare("SELECT * FROM mgmt_employees WHERE id = ?")
      .get(input.employee_id) as any
    if (!emp) throw new Error(`Employee '${input.employee_id}' not found.`)

    const existing = this.db
      .prepare("SELECT * FROM mgmt_duty_rosters WHERE employee_id = ? LIMIT 1")
      .get(input.employee_id) as any
    const now = new Date().toISOString()

    if (existing) {
      this.db
        .prepare(
          `UPDATE mgmt_duty_rosters
           SET mon = ?, tue = ?, wed = ?, thu = ?, fri = ?, sat = ?, sun = ?,
               overtime_hours = ?, updated_at = ?
           WHERE id = ?`
        )
        .run(
          input.mon,
          input.tue,
          input.wed,
          input.thu,
          input.fri,
          input.sat,
          input.sun,
          Number(input.overtime_hours ?? existing.overtime_hours),
          now,
          existing.id
        )
      const row = this.db
        .prepare("SELECT * FROM mgmt_duty_rosters WHERE id = ?")
        .get(existing.id) as any
      return this.mapRoster(row)
    }

    const id = crypto.randomUUID()
    this.db
      .prepare(
        `INSERT INTO mgmt_duty_rosters (
          id, week_start, department, employee_id, employee_name, designation,
          mon, tue, wed, thu, fri, sat, sun, overtime_hours, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        id,
        input.week_start || now.slice(0, 10),
        emp.department,
        emp.id,
        emp.full_name,
        emp.designation,
        input.mon,
        input.tue,
        input.wed,
        input.thu,
        input.fri,
        input.sat,
        input.sun,
        Number(input.overtime_hours || 0),
        now
      )

    const row = this.db.prepare("SELECT * FROM mgmt_duty_rosters WHERE id = ?").get(id) as any
    return this.mapRoster(row)
  }

  listLeaveRequests(): MgmtLeaveRequest[] {
    const rows = this.db
      .prepare("SELECT * FROM mgmt_leave_requests ORDER BY created_at DESC")
      .all() as any[]
    return rows.map(this.mapLeave)
  }

  createLeaveRequest(input: CreateLeaveInput): MgmtLeaveRequest {
    const emp = this.db
      .prepare("SELECT * FROM mgmt_employees WHERE id = ?")
      .get(input.employee_id) as any
    if (!emp) throw new Error(`Employee '${input.employee_id}' not found.`)

    const id = crypto.randomUUID()
    const now = new Date().toISOString()

    this.db
      .prepare(
        `INSERT INTO mgmt_leave_requests (
          id, employee_id, employee_name, department, leave_type, from_date, to_date,
          total_days, reliever_name, reason, status, sanctioned_by, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'PENDING', NULL, ?, ?)`
      )
      .run(
        id,
        emp.id,
        emp.full_name,
        emp.department,
        input.leave_type,
        input.from_date,
        input.to_date,
        Math.max(1, Number(input.total_days) || 1),
        input.reliever_name || null,
        input.reason?.trim() || "Personal leave",
        now,
        now
      )

    const row = this.db
      .prepare("SELECT * FROM mgmt_leave_requests WHERE id = ?")
      .get(id) as any
    return this.mapLeave(row)
  }

  updateLeaveStatus(
    id: string,
    status: "APPROVED" | "REJECTED",
    sanctionedBy?: string
  ): MgmtLeaveRequest {
    const existing = this.db
      .prepare("SELECT * FROM mgmt_leave_requests WHERE id = ?")
      .get(id) as any
    if (!existing) throw new Error(`Leave request '${id}' not found.`)

    const now = new Date().toISOString()
    this.db.exec("BEGIN TRANSACTION;")
    try {
      this.db
        .prepare(
          "UPDATE mgmt_leave_requests SET status = ?, sanctioned_by = ?, updated_at = ? WHERE id = ?"
        )
        .run(status, sanctionedBy || "OIC / Admin", now, id)

      if (status === "APPROVED") {
        this.db
          .prepare("UPDATE mgmt_employees SET status = 'ON_LEAVE', updated_at = ? WHERE id = ?")
          .run(now, existing.employee_id)
      }
      this.db.exec("COMMIT;")
    } catch (err) {
      this.db.exec("ROLLBACK;")
      throw err
    }

    const row = this.db
      .prepare("SELECT * FROM mgmt_leave_requests WHERE id = ?")
      .get(id) as any
    return this.mapLeave(row)
  }

  listAppraisals(): MgmtStaffAppraisal[] {
    const rows = this.db
      .prepare("SELECT * FROM mgmt_staff_appraisals ORDER BY created_at DESC")
      .all() as any[]
    return rows.map(this.mapAppraisal)
  }

  createAppraisal(input: CreateAppraisalInput): MgmtStaffAppraisal {
    const emp = this.db
      .prepare("SELECT * FROM mgmt_employees WHERE id = ?")
      .get(input.employee_id) as any
    if (!emp) throw new Error(`Employee '${input.employee_id}' not found.`)

    const t = Math.min(5, Math.max(1, Number(input.turnout_score) || 3))
    const p = Math.min(5, Math.max(1, Number(input.punctuality_score) || 3))
    const s = Math.min(5, Math.max(1, Number(input.skill_sop_score) || 3))
    const c = Math.min(5, Math.max(1, Number(input.courtesy_score) || 3))
    const avg = Math.round(((t + p + s + c) / 4) * 100) / 100

    const id = crypto.randomUUID()
    const now = new Date().toISOString()

    this.db
      .prepare(
        `INSERT INTO mgmt_staff_appraisals (
          id, employee_id, employee_name, department, review_period,
          turnout_score, punctuality_score, skill_sop_score, courtesy_score,
          average_score, evaluator_name, remarks, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        id,
        emp.id,
        emp.full_name,
        emp.department,
        input.review_period || "Q4 2026",
        t,
        p,
        s,
        c,
        avg,
        input.evaluator_name || "Department Head",
        input.remarks || null,
        now
      )

    const row = this.db
      .prepare("SELECT * FROM mgmt_staff_appraisals WHERE id = ?")
      .get(id) as any
    return this.mapAppraisal(row)
  }

  // ==========================================
  // MAPPERS
  // ==========================================

  private mapDailyReport(row: any): MgmtDailyExecutiveReport {
    return {
      id: row.id,
      report_date: row.report_date,
      duty_manager: row.duty_manager,
      active_courses_vips: row.active_courses_vips,
      facility_status: row.facility_status,
      checklist: JSON.parse(row.checklist_json || "[]"),
      handover_notes: row.handover_notes,
      compiled_by: row.compiled_by,
      reviewed_by: row.reviewed_by || undefined,
      created_at: row.created_at,
    }
  }

  private mapPnlReview(row: any): MgmtPnlReview {
    return {
      id: row.id,
      review_period: row.review_period,
      fiscal_quarter: row.fiscal_quarter,
      accounting_basis: row.accounting_basis,
      revenue_lines: JSON.parse(row.revenue_lines_json || "[]"),
      expense_lines: JSON.parse(row.expense_lines_json || "[]"),
      gross_revenue_pkr: Number(row.gross_revenue_pkr),
      total_expense_pkr: Number(row.total_expense_pkr),
      net_surplus_pkr: Number(row.net_surplus_pkr),
      cash_bank_balance_pkr: Number(row.cash_bank_balance_pkr),
      btc_receivables_pkr: Number(row.btc_receivables_pkr),
      overdue_btc_pkr: Number(row.overdue_btc_pkr),
      closing_store_value_pkr: Number(row.closing_store_value_pkr),
      prepared_by: row.prepared_by,
      created_at: row.created_at,
    }
  }

  private mapCapex(row: any): MgmtCapexProposal {
    return {
      id: row.id,
      proposal_title: row.proposal_title,
      justification: row.justification,
      department: row.department,
      estimated_cost_pkr: Number(row.estimated_cost_pkr),
      decision: row.decision,
      decided_by: row.decided_by || undefined,
      created_at: row.created_at,
      updated_at: row.updated_at,
    }
  }

  private mapDirective(row: any): MgmtExecutiveDirective {
    return {
      id: row.id,
      ref_code: row.ref_code,
      directive_text: row.directive_text,
      action_owner: row.action_owner,
      target_date: row.target_date,
      priority: row.priority,
      status: row.status,
      created_at: row.created_at,
      updated_at: row.updated_at,
    }
  }

  private mapQualityAudit(row: any): MgmtQualityAudit {
    return {
      id: row.id,
      review_period: row.review_period,
      audit_date: row.audit_date,
      overall_score_percent: Number(row.overall_score_percent),
      compliance_status: row.compliance_status,
      department_ratings: JSON.parse(row.department_ratings_json || "[]"),
      critical_risks: row.critical_risks || undefined,
      qa_officer: row.qa_officer,
      created_at: row.created_at,
    }
  }

  private mapFeedback(row: any): MgmtGuestFeedback {
    return {
      id: row.id,
      feedback_date: row.feedback_date,
      guest_name: row.guest_name,
      source: row.source,
      rating: Number(row.rating),
      feedback_type: row.feedback_type,
      category: row.category,
      comments: row.comments,
      capa_action: row.capa_action || undefined,
      status: row.status,
      resolved_at: row.resolved_at || null,
      created_at: row.created_at,
    }
  }

  private mapEmployee(row: any): MgmtEmployee {
    return {
      id: row.id,
      service_id: row.service_id,
      full_name: row.full_name,
      father_or_husband_name: row.father_or_husband_name || undefined,
      cnic: row.cnic,
      mobile: row.mobile,
      emergency_contact: row.emergency_contact || undefined,
      designation: row.designation,
      pay_grade: row.pay_grade || undefined,
      gross_salary_pkr: Number(row.gross_salary_pkr),
      department: row.department,
      employment_category: row.employment_category,
      date_of_joining: row.date_of_joining,
      bank_iban: row.bank_iban || undefined,
      security_vetting: JSON.parse(row.security_vetting_json || "{}"),
      status: row.status,
      created_at: row.created_at,
      updated_at: row.updated_at,
    }
  }

  private mapRoster(row: any): MgmtDutyRosterEntry {
    return {
      id: row.id,
      week_start: row.week_start,
      department: row.department,
      employee_id: row.employee_id,
      employee_name: row.employee_name,
      designation: row.designation,
      mon: row.mon,
      tue: row.tue,
      wed: row.wed,
      thu: row.thu,
      fri: row.fri,
      sat: row.sat,
      sun: row.sun,
      overtime_hours: Number(row.overtime_hours),
      updated_at: row.updated_at,
    }
  }

  private mapLeave(row: any): MgmtLeaveRequest {
    return {
      id: row.id,
      employee_id: row.employee_id,
      employee_name: row.employee_name,
      department: row.department,
      leave_type: row.leave_type,
      from_date: row.from_date,
      to_date: row.to_date,
      total_days: Number(row.total_days),
      reliever_name: row.reliever_name || undefined,
      reason: row.reason,
      status: row.status,
      sanctioned_by: row.sanctioned_by || undefined,
      created_at: row.created_at,
      updated_at: row.updated_at,
    }
  }

  private mapAppraisal(row: any): MgmtStaffAppraisal {
    return {
      id: row.id,
      employee_id: row.employee_id,
      employee_name: row.employee_name,
      department: row.department,
      review_period: row.review_period,
      turnout_score: Number(row.turnout_score),
      punctuality_score: Number(row.punctuality_score),
      skill_sop_score: Number(row.skill_sop_score),
      courtesy_score: Number(row.courtesy_score),
      average_score: Number(row.average_score),
      evaluator_name: row.evaluator_name,
      remarks: row.remarks || undefined,
      created_at: row.created_at,
    }
  }
}
