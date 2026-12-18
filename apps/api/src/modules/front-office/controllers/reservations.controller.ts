import { Controller, Get, Post, Body, Param, Query, Inject, NotFoundException } from "@nestjs/common"
import { ApiTags, ApiOperation } from "@nestjs/swagger"
import { FrontOfficeBackend } from "@workspace/backend"
import { FRONT_OFFICE_BACKEND } from "../constants"

@ApiTags("Front Office - Reservations")
@Controller("api/fo/reservations")
export class ReservationsController {
  constructor(
    @Inject(FRONT_OFFICE_BACKEND) private readonly fo: FrontOfficeBackend
  ) {}

  @Get()
  @ApiOperation({ summary: "List reservations with optional status, dates, and guest name filters" })
  listReservations(
    @Query("status") status?: any,
    @Query("startDate") startDate?: string,
    @Query("endDate") endDate?: string,
    @Query("guestName") guestName?: string
  ) {
    return this.fo.reservations.listReservations({ status, startDate, endDate, guestName })
  }

  @Post()
  @ApiOperation({ summary: "Create a new reservation (Reservation Form 1)" })
  createReservation(@Body() body: any) {
    const input = body.reservation
      ? {
          ...body.reservation,
          guest: body.guest,
          created_by_agent:
            body.created_by_agent ||
            body.reservation?.created_by_agent ||
            "Front Desk Agent",
        }
      : {
          ...body,
          created_by_agent: body.created_by_agent || "Front Desk Agent",
        }
    return this.fo.reservations.createReservation(input)
  }

  @Get(":id")
  @ApiOperation({ summary: "Get reservation details with guest and room info" })
  getReservation(@Param("id") id: string) {
    const res = this.fo.reservations.getReservationById(id)
    if (!res) throw new NotFoundException(`Reservation '${id}' not found`)
    return res
  }

  @Post(":id/amend")
  @ApiOperation({ summary: "Record booking modification / amendment slip (Form 3)" })
  amendReservation(@Param("id") id: string, @Body() body: any) {
    return this.fo.reservations.amendReservation({ ...body, reservation_id: id })
  }

  @Post(":id/cancel")
  @ApiOperation({ summary: "Record booking cancellation slip (Form 3)" })
  cancelReservation(@Param("id") id: string, @Body() body: any) {
    return this.fo.reservations.cancelReservation({ ...body, reservation_id: id })
  }
}
