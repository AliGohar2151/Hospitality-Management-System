import { Controller, Get, Post, Body, Query, Inject } from "@nestjs/common"
import { ApiTags, ApiOperation } from "@nestjs/swagger"
import { FrontOfficeBackend } from "@workspace/backend"
import { FRONT_OFFICE_BACKEND } from "../constants"

@ApiTags("Front Office - Rooms & Tape Chart")
@Controller("api/fo")
export class RoomsController {
  constructor(
    @Inject(FRONT_OFFICE_BACKEND) private readonly fo: FrontOfficeBackend
  ) {}

  @Get("rooms")
  @ApiOperation({ summary: "List rooms with optional status, floor, roomType filters" })
  listRooms(
    @Query("status") status?: any,
    @Query("floor") floor?: string,
    @Query("roomType") roomType?: any
  ) {
    return this.fo.rooms.listRooms({
      status,
      floor: floor ? parseInt(floor, 10) : undefined,
      roomType,
    })
  }

  @Post("rooms")
  @ApiOperation({ summary: "Create a new room in inventory" })
  createRoom(@Body() body: any) {
    return this.fo.rooms.createRoom(body)
  }

  @Get("rooms/rack")
  @ApiOperation({ summary: "Get live Room Rack Slip synchronization matrix (Individual Form 1)" })
  getRoomRack() {
    return this.fo.rooms.getRoomRack()
  }

  @Get("tape-chart")
  @ApiOperation({ summary: "Get date window matrix of rooms and active bookings for the Tape Chart" })
  getTapeChart(
    @Query("startDate") startDate?: string,
    @Query("days") days?: string
  ) {
    const start = startDate || new Date().toISOString().slice(0, 10)
    const count = days ? parseInt(days, 10) : 14
    return this.fo.rooms.getTapeChartMatrix(start, count)
  }
}
