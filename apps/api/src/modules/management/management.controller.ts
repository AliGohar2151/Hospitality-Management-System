import {
  Controller,
  Get,
  Post,
  Put,
  Patch,
  Param,
  Body,
  Inject,
  BadRequestException,
  NotFoundException,
} from "@nestjs/common"
import { ApiTags, ApiOperation } from "@nestjs/swagger"
import { ManagementService } from "@workspace/backend"

export const MANAGEMENT_SERVICE = "MANAGEMENT_SERVICE"

@ApiTags("General Management, QMS & HR")
@Controller("api/mgmt")
export class ManagementController {
  constructor(
    @Inject(MANAGEMENT_SERVICE) private readonly mgmt: ManagementService
  ) {}

  private handleError(err: any): never {
    const msg = err?.message || "Management operation failed"
    if (msg.toLowerCase().includes("not found")) {
      throw new NotFoundException(msg)
    }
    throw new BadRequestException(msg)
  }

  @Get("summary")
  @ApiOperation({ summary: "Get live aggregated Executive KPI Scorecard" })
  getExecutiveSummary() {
    return this.mgmt.getExecutiveSummary()
  }

  @Get("daily-reports")
  @ApiOperation({ summary: "List Daily Executive OIC Reports" })
  listDailyReports() {
    return this.mgmt.listDailyReports()
  }

  @Post("daily-reports")
  @ApiOperation({ summary: "Submit Daily Executive OIC Report & Checklist" })
  createDailyReport(@Body() body: any) {
    try {
      return this.mgmt.createDailyReport(body)
    } catch (err) {
      this.handleError(err)
    }
  }

  @Get("pnl")
  @ApiOperation({ summary: "List Financial P&L vs Budget Reviews" })
  listPnlReviews() {
    return this.mgmt.listPnlReviews()
  }

  @Post("pnl")
  @ApiOperation({ summary: "Create a Financial P&L Review" })
  createPnlReview(@Body() body: any) {
    try {
      return this.mgmt.createPnlReview(body)
    } catch (err) {
      this.handleError(err)
    }
  }

  @Get("capex")
  @ApiOperation({ summary: "List CAPEX Proposals" })
  listCapexProposals() {
    return this.mgmt.listCapexProposals()
  }

  @Post("capex")
  @ApiOperation({ summary: "Create a CAPEX Proposal" })
  createCapexProposal(@Body() body: any) {
    try {
      return this.mgmt.createCapexProposal(body)
    } catch (err) {
      this.handleError(err)
    }
  }

  @Patch("capex/:id/decision")
  @ApiOperation({ summary: "Approve, defer, or reject a CAPEX proposal" })
  updateCapexDecision(
    @Param("id") id: string,
    @Body() body: { decision: any; decided_by?: string }
  ) {
    try {
      return this.mgmt.updateCapexDecision(id, body.decision, body.decided_by)
    } catch (err) {
      this.handleError(err)
    }
  }

  @Get("directives")
  @ApiOperation({ summary: "List Executive Board Directives" })
  listDirectives() {
    return this.mgmt.listDirectives()
  }

  @Post("directives")
  @ApiOperation({ summary: "Issue a new Executive Directive" })
  createDirective(@Body() body: any) {
    try {
      return this.mgmt.createDirective(body)
    } catch (err) {
      this.handleError(err)
    }
  }

  @Patch("directives/:id/status")
  @ApiOperation({ summary: "Update Executive Directive status" })
  updateDirectiveStatus(@Param("id") id: string, @Body() body: { status: any }) {
    try {
      return this.mgmt.updateDirectiveStatus(id, body.status)
    } catch (err) {
      this.handleError(err)
    }
  }

  @Get("audits")
  @ApiOperation({ summary: "List 6-Department Quality Assurance Audits" })
  listQualityAudits() {
    return this.mgmt.listQualityAudits()
  }

  @Post("audits")
  @ApiOperation({ summary: "Submit a 6-Department QMS Audit" })
  createQualityAudit(@Body() body: any) {
    try {
      return this.mgmt.createQualityAudit(body)
    } catch (err) {
      this.handleError(err)
    }
  }

  @Get("feedback")
  @ApiOperation({ summary: "List Guest Feedback & CAPA records" })
  listGuestFeedback() {
    return this.mgmt.listGuestFeedback()
  }

  @Post("feedback")
  @ApiOperation({ summary: "Log Guest Feedback or Complaint" })
  createGuestFeedback(@Body() body: any) {
    try {
      return this.mgmt.createGuestFeedback(body)
    } catch (err) {
      this.handleError(err)
    }
  }

  @Patch("feedback/:id/resolve")
  @ApiOperation({ summary: "Resolve a guest complaint with CAPA action" })
  resolveGuestFeedback(@Param("id") id: string, @Body() body: { capa_action: string }) {
    try {
      return this.mgmt.resolveGuestFeedback(id, body.capa_action)
    } catch (err) {
      this.handleError(err)
    }
  }

  @Get("employees")
  @ApiOperation({ summary: "List Staff Onboarding Dossiers" })
  listEmployees() {
    return this.mgmt.listEmployees()
  }

  @Post("employees")
  @ApiOperation({ summary: "Onboard a new employee" })
  createEmployee(@Body() body: any) {
    try {
      return this.mgmt.createEmployee(body)
    } catch (err) {
      this.handleError(err)
    }
  }

  @Patch("employees/:id/vetting")
  @ApiOperation({ summary: "Update employee Base Security Vetting status" })
  updateEmployeeVetting(@Param("id") id: string, @Body() body: any) {
    try {
      return this.mgmt.updateEmployeeVetting(id, body)
    } catch (err) {
      this.handleError(err)
    }
  }

  @Get("roster")
  @ApiOperation({ summary: "List weekly staff duty roster" })
  listRoster() {
    return this.mgmt.listRoster()
  }

  @Put("roster")
  @ApiOperation({ summary: "Update staff duty roster row" })
  upsertRosterEntry(@Body() body: any) {
    try {
      return this.mgmt.upsertRosterEntry(body)
    } catch (err) {
      this.handleError(err)
    }
  }

  @Get("leaves")
  @ApiOperation({ summary: "List leave & station out-pass applications" })
  listLeaveRequests() {
    return this.mgmt.listLeaveRequests()
  }

  @Post("leaves")
  @ApiOperation({ summary: "Submit leave or out-pass application" })
  createLeaveRequest(@Body() body: any) {
    try {
      return this.mgmt.createLeaveRequest(body)
    } catch (err) {
      this.handleError(err)
    }
  }

  @Patch("leaves/:id/status")
  @ApiOperation({ summary: "Approve or reject leave request" })
  updateLeaveStatus(
    @Param("id") id: string,
    @Body() body: { status: "APPROVED" | "REJECTED"; sanctioned_by?: string }
  ) {
    try {
      return this.mgmt.updateLeaveStatus(id, body.status, body.sanctioned_by)
    } catch (err) {
      this.handleError(err)
    }
  }

  @Get("appraisals")
  @ApiOperation({ summary: "List staff performance & grooming appraisals" })
  listAppraisals() {
    return this.mgmt.listAppraisals()
  }

  @Post("appraisals")
  @ApiOperation({ summary: "Submit staff performance appraisal" })
  createAppraisal(@Body() body: any) {
    try {
      return this.mgmt.createAppraisal(body)
    } catch (err) {
      this.handleError(err)
    }
  }
}
