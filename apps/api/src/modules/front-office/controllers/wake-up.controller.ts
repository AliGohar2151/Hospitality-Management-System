import { Controller, Get, Post, Patch, Body, Param, Query, Inject } from "@nestjs/common"
import { ApiTags, ApiOperation } from "@nestjs/swagger"
import { FrontOfficeBackend } from "@workspace/backend"
import { FRONT_OFFICE_BACKEND } from "../constants"

@ApiTags("Front Office - Wake-Up Calls")
@Controller("api/fo/wake-up")
export class WakeUpController {
  constructor(
    @Inject(FRONT_OFFICE_BACKEND) private readonly fo: FrontOfficeBackend
  ) {}

  @Get()
  @ApiOperation({ summary: "List Wake-Up Call Sheet schedule (Individual Form 4)" })
  listCalls(
    @Query("targetDate") targetDate?: string,
    @Query("shift") shift?: any,
    @Query("status") status?: any,
    @Query("roomId") roomId?: string
  ) {
    return this.fo.wakeUp.listCalls({ targetDate, shift, status, roomId })
  }

  @Post()
  @ApiOperation({ summary: "Schedule a wake-up call" })
  scheduleCall(@Body() body: any) {
    return this.fo.wakeUp.scheduleCall(body)
  }

  @Patch(":id")
  @ApiOperation({ summary: "Record wake-up call execution (Completed, Ring Back, Failed)" })
  recordExecution(@Param("id") id: string, @Body() body: any) {
    return this.fo.wakeUp.recordExecution({ ...body, id })
  }
}
