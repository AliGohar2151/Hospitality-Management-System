import { Controller, Get, Post, Patch, Body, Param, Query, Inject } from "@nestjs/common"
import { ApiTags, ApiOperation } from "@nestjs/swagger"
import { FrontOfficeBackend } from "@workspace/backend"
import { FRONT_OFFICE_BACKEND } from "../constants"

@ApiTags("Front Office - Interdepartmental")
@Controller("api/fo")
export class InterdepartmentalController {
  constructor(
    @Inject(FRONT_OFFICE_BACKEND) private readonly fo: FrontOfficeBackend
  ) {}

  @Get("discrepancies")
  @ApiOperation({ summary: "List Housekeeping vs Front Office Discrepancies (Form 1)" })
  listDiscrepancies(@Query("status") status?: any) {
    return this.fo.interdepartmental.listDiscrepancies(status)
  }

  @Post("discrepancies")
  @ApiOperation({ summary: "Log a housekeeping discrepancy" })
  createDiscrepancy(@Body() body: any) {
    return this.fo.interdepartmental.createDiscrepancy(body)
  }

  @Post("discrepancies/:id/resolve")
  @ApiOperation({ summary: "Resolve a housekeeping discrepancy" })
  resolveDiscrepancy(@Param("id") id: string, @Body() body: any) {
    return this.fo.interdepartmental.resolveDiscrepancy({ ...body, id })
  }

  @Get("maintenance")
  @ApiOperation({ summary: "List Maintenance Work Orders (Form 2)" })
  listMaintenance(@Query("status") status?: any) {
    return this.fo.interdepartmental.listWorkOrders(status)
  }

  @Post("maintenance")
  @ApiOperation({ summary: "Create an urgent maintenance work order from front desk" })
  createMaintenance(@Body() body: any) {
    return this.fo.interdepartmental.createWorkOrder(body)
  }

  @Patch("maintenance/:id")
  @ApiOperation({ summary: "Update maintenance work order (dispatch, action, sign-off)" })
  updateMaintenance(@Param("id") id: string, @Body() body: any) {
    return this.fo.interdepartmental.updateWorkOrder({ ...body, id })
  }

  @Get("logbook")
  @ApiOperation({ summary: "List Front Office Shift Handover Log Book entries (Form 3)" })
  listLogBook(@Query("date") date?: string) {
    return this.fo.interdepartmental.listLogBookEntries(date)
  }

  @Post("logbook")
  @ApiOperation({ summary: "Record shift handover log book entry" })
  createLogBook(@Body() body: any) {
    return this.fo.interdepartmental.createLogBookEntry(body)
  }
}
