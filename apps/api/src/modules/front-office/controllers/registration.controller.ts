import { Controller, Post, Get, Param, Body, Inject } from "@nestjs/common"
import { ApiTags, ApiOperation } from "@nestjs/swagger"
import { FrontOfficeBackend } from "@workspace/backend"
import { FRONT_OFFICE_BACKEND } from "../constants"

@ApiTags("Front Office - Check-In & Check-Out")
@Controller("api/fo")
export class RegistrationController {
  constructor(
    @Inject(FRONT_OFFICE_BACKEND) private readonly fo: FrontOfficeBackend
  ) {}

  @Post("check-in")
  @ApiOperation({ summary: "Execute atomic check-in cascade with Guest Registration Card / e-GRC (Form 2)" })
  checkInGuest(@Body() body: any) {
    return this.fo.registration.checkInGuest(body)
  }

  @Post("check-out")
  @ApiOperation({ summary: "Execute atomic guest checkout workflow with folio settlement and key return" })
  checkOutGuest(@Body() body: any) {
    return this.fo.checkout.checkOutGuest(body)
  }
  @Get("registrations")
  @ApiOperation({ summary: "List all guest registrations (e-GRCs) with joined details" })
  listRegistrations() {
    return this.fo.registration.listRegistrations()
  }

  @Get("registrations/:id")
  @ApiOperation({ summary: "Get registration by registration ID" })
  getRegistrationById(@Param("id") id: string) {
    return this.fo.registration.getRegistrationById(id)
  }

  @Get("registrations/reservation/:resId")
  @ApiOperation({ summary: "Get registration by reservation ID" })
  getRegistrationByResId(@Param("resId") resId: string) {
    return this.fo.registration.getRegistrationByReservationId(resId)
  }
}
