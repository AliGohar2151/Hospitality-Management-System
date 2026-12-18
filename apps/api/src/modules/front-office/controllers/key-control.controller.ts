import { Controller, Get, Post, Body, Param, Query, Inject } from "@nestjs/common"
import { ApiTags, ApiOperation } from "@nestjs/swagger"
import { FrontOfficeBackend } from "@workspace/backend"
import { FRONT_OFFICE_BACKEND } from "../constants"

@ApiTags("Front Office - Key Control")
@Controller("api/fo/keys")
export class KeyControlController {
  constructor(
    @Inject(FRONT_OFFICE_BACKEND) private readonly fo: FrontOfficeBackend
  ) {}

  @Get()
  @ApiOperation({ summary: "List Key Control Register entries (Individual Form 2)" })
  listKeys(
    @Query("status") status?: any,
    @Query("keyType") keyType?: any,
    @Query("roomId") roomId?: string
  ) {
    return this.fo.keyControl.listKeyLogs({ status, keyType, roomId })
  }

  @Post()
  @ApiOperation({ summary: "Issue Room, Master, or Sub-Master Key" })
  issueKey(@Body() body: any) {
    return this.fo.keyControl.issueKey(body)
  }

  @Post(":id/return")
  @ApiOperation({ summary: "Return issued key to Key Control Register" })
  returnKey(@Param("id") id: string, @Body() body: any) {
    return this.fo.keyControl.returnKey({ ...body, log_id: id })
  }
}
