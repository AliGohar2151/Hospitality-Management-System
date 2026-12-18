import { Controller, Get, Query, Inject } from "@nestjs/common"
import { ApiTags, ApiOperation } from "@nestjs/swagger"
import { FrontOfficeBackend } from "@workspace/backend"
import { FRONT_OFFICE_BACKEND } from "../constants"

@ApiTags("Front Office - KPIs")
@Controller("api/fo/kpis")
export class KpisController {
  constructor(
    @Inject(FRONT_OFFICE_BACKEND) private readonly fo: FrontOfficeBackend
  ) {}

  @Get()
  @ApiOperation({ summary: "Get live Executive Front Office KPIs" })
  getKpis(@Query("date") date?: string) {
    return this.fo.kpi.getExecutiveKpis(date)
  }
}
