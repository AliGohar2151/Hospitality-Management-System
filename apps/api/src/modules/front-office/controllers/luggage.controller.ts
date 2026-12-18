import { Controller, Get, Post, Body, Param, Query, Inject } from "@nestjs/common"
import { ApiTags, ApiOperation } from "@nestjs/swagger"
import { FrontOfficeBackend } from "@workspace/backend"
import { FRONT_OFFICE_BACKEND } from "../constants"

@ApiTags("Front Office - Bell Desk & Left Luggage")
@Controller("api/fo/luggage")
export class LuggageController {
  constructor(
    @Inject(FRONT_OFFICE_BACKEND) private readonly fo: FrontOfficeBackend
  ) {}

  @Get()
  @ApiOperation({ summary: "List Left Luggage tags (Individual Form 3)" })
  listLuggage(
    @Query("status") status?: any,
    @Query("guestName") guestName?: string,
    @Query("roomNumber") roomNumber?: string
  ) {
    return this.fo.luggage.listLuggage({ status, guestName, roomNumber })
  }

  @Post()
  @ApiOperation({ summary: "Deposit luggage and issue claim check ticket (Part A & B)" })
  depositLuggage(@Body() body: any) {
    return this.fo.luggage.depositLuggage(body)
  }

  @Post(":id/claim")
  @ApiOperation({ summary: "Claim stored luggage upon receipt presentation" })
  claimLuggage(@Param("id") id: string, @Body() body: any) {
    return this.fo.luggage.claimLuggage({ ...body, id })
  }
}
