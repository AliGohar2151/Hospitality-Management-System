import {
  Controller,
  Get,
  Post,
  Body,
  Query,
  Inject,
  NotFoundException,
  ConflictException,
  BadRequestException,
} from "@nestjs/common"
import { ApiTags, ApiOperation } from "@nestjs/swagger"
import { FrontOfficeBackend } from "@workspace/backend"
import { FRONT_OFFICE_BACKEND } from "../constants"

@ApiTags("Front Office - Night Audit")
@Controller("api/fo/night-audit")
export class NightAuditController {
  constructor(
    @Inject(FRONT_OFFICE_BACKEND) private readonly fo: FrontOfficeBackend
  ) {}

  @Get()
  @ApiOperation({ summary: "Get Night Audit run history or audit for a specific business date" })
  getNightAudit(@Query("date") date?: string) {
    if (date) {
      const run = this.fo.nightAudit.getAuditByDate(date)
      if (!run) throw new NotFoundException(`Night audit for date '${date}' not found`)
      return run
    }
    return this.fo.nightAudit.listAuditHistory()
  }

  @Post()
  @ApiOperation({ summary: "Execute Night Audit end-of-day rollover and charge posting" })
  executeAudit(@Body() body: any) {
    if (!body?.business_date || !body?.auditor_name) {
      throw new BadRequestException("business_date and auditor_name are required")
    }
    try {
      return this.fo.nightAudit.executeAudit(body)
    } catch (err: any) {
      const message = err?.message || "Failed to execute Night Audit"
      if (message.toLowerCase().includes("already been executed")) {
        throw new ConflictException(message)
      }
      throw new BadRequestException(message)
    }
  }
}
