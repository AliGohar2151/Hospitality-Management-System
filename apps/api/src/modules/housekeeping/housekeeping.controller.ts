import {
  Controller,
  Get,
  Post,
  Patch,
  Param,
  Body,
  Query,
  Inject,
  BadRequestException,
  NotFoundException,
} from "@nestjs/common"
import { ApiTags, ApiOperation } from "@nestjs/swagger"
import { HousekeepingService } from "@workspace/backend"

export const HOUSEKEEPING_SERVICE = "HOUSEKEEPING_SERVICE"

@ApiTags("Housekeeping & Linen")
@Controller("api/hk")
export class HousekeepingController {
  constructor(
    @Inject(HOUSEKEEPING_SERVICE) private readonly hk: HousekeepingService
  ) {}

  private handleError(err: any): never {
    const msg = err?.message || "Housekeeping operation failed"
    if (msg.toLowerCase().includes("not found")) {
      throw new NotFoundException(msg)
    }
    throw new BadRequestException(msg)
  }

  // --- ROOM ASSIGNMENTS ---
  @Get("assignments")
  @ApiOperation({ summary: "List room cleaning assignments" })
  listAssignments(@Query("date") date?: string) {
    return this.hk.listAssignments(date)
  }

  @Post("assignments")
  @ApiOperation({ summary: "Create a room cleaning assignment" })
  createAssignment(@Body() body: any) {
    try {
      return this.hk.createAssignment(body)
    } catch (err) {
      this.handleError(err)
    }
  }

  @Patch("assignments/:id")
  @ApiOperation({ summary: "Update room cleaning progress or status" })
  updateAssignment(@Param("id") id: string, @Body() body: any) {
    try {
      return this.hk.updateAssignment(id, body)
    } catch (err) {
      this.handleError(err)
    }
  }

  // --- SUPERVISOR INSPECTIONS & DEFECTS ---
  @Get("inspections")
  @ApiOperation({ summary: "List room inspection audits" })
  listInspections() {
    return this.hk.listInspections()
  }

  @Post("inspections")
  @ApiOperation({ summary: "Submit a 10-point room inspection audit" })
  createInspection(@Body() body: any) {
    try {
      return this.hk.createInspection(body)
    } catch (err) {
      this.handleError(err)
    }
  }

  @Post("defects")
  @ApiOperation({ summary: "Dispatch a room maintenance defect work order" })
  reportRoomDefect(@Body() body: any) {
    try {
      return this.hk.reportRoomDefect(body)
    } catch (err) {
      this.handleError(err)
    }
  }

  // --- GUEST LAUNDRY & MINIBAR ---
  @Get("laundry")
  @ApiOperation({ summary: "List guest laundry valet orders" })
  listLaundryOrders() {
    return this.hk.listLaundryOrders()
  }

  @Post("laundry")
  @ApiOperation({ summary: "Create a guest laundry order" })
  createLaundryOrder(@Body() body: any) {
    try {
      return this.hk.createLaundryOrder(body)
    } catch (err) {
      this.handleError(err)
    }
  }

  @Patch("laundry/:id/status")
  @ApiOperation({ summary: "Update laundry order status" })
  updateLaundryStatus(@Param("id") id: string, @Body() body: { status: any }) {
    try {
      return this.hk.updateLaundryStatus(id, body.status)
    } catch (err) {
      this.handleError(err)
    }
  }

  @Post("laundry/:id/post-folio")
  @ApiOperation({ summary: "Post a laundry order charge to the guest folio" })
  postLaundryToFolio(@Param("id") id: string) {
    try {
      return this.hk.postLaundryToFolio(id)
    } catch (err) {
      this.handleError(err)
    }
  }

  @Get("minibar")
  @ApiOperation({ summary: "List minibar replenishment slips" })
  listMinibarSlips() {
    return this.hk.listMinibarSlips()
  }

  @Post("minibar")
  @ApiOperation({ summary: "Record minibar replenishment and optionally post to folio" })
  createMinibarSlip(@Body() body: any) {
    try {
      return this.hk.createMinibarSlip(body)
    } catch (err) {
      this.handleError(err)
    }
  }

  // --- LOST & FOUND ---
  @Get("lost-found")
  @ApiOperation({ summary: "List lost and found register entries" })
  listLostAndFound() {
    return this.hk.listLostAndFound()
  }

  @Post("lost-found")
  @ApiOperation({ summary: "Log a found item in the Lost & Found register" })
  createLostAndFound(@Body() body: any) {
    try {
      return this.hk.createLostAndFound(body)
    } catch (err) {
      this.handleError(err)
    }
  }

  @Patch("lost-found/:id/claim")
  @ApiOperation({ summary: "Claim and release a Lost & Found item" })
  claimLostAndFound(@Param("id") id: string, @Body() body: any) {
    try {
      return this.hk.claimLostAndFound(id, body)
    } catch (err) {
      this.handleError(err)
    }
  }

  @Patch("lost-found/:id/dispose")
  @ApiOperation({ summary: "Mark a Lost & Found item as disposed" })
  disposeLostAndFound(@Param("id") id: string, @Body() body: { supervisor_sign?: string }) {
    try {
      return this.hk.disposeLostAndFound(id, body?.supervisor_sign)
    } catch (err) {
      this.handleError(err)
    }
  }

  // --- LINEN & UNIFORM CONTROL ---
  @Get("linen/exchanges")
  @ApiOperation({ summary: "List daily 1:1 linen exchange logs" })
  listLinenExchanges() {
    return this.hk.listLinenExchanges()
  }

  @Post("linen/exchanges")
  @ApiOperation({ summary: "Record a daily linen exchange voucher" })
  createLinenExchange(@Body() body: any) {
    try {
      return this.hk.createLinenExchange(body)
    } catch (err) {
      this.handleError(err)
    }
  }

  @Get("linen/dispatches")
  @ApiOperation({ summary: "List laundry dispatch challans" })
  listLaundryDispatches() {
    return this.hk.listLaundryDispatches()
  }

  @Post("linen/dispatches")
  @ApiOperation({ summary: "Create a soiled linen dispatch challan" })
  createLaundryDispatch(@Body() body: any) {
    try {
      return this.hk.createLaundryDispatch(body)
    } catch (err) {
      this.handleError(err)
    }
  }

  @Patch("linen/dispatches/:id/receive")
  @ApiOperation({ summary: "Mark a laundry dispatch challan received" })
  receiveLaundryDispatch(@Param("id") id: string, @Body() body: any) {
    try {
      return this.hk.receiveLaundryDispatch(id, body || {})
    } catch (err) {
      this.handleError(err)
    }
  }

  @Get("linen/inventory")
  @ApiOperation({ summary: "List master linen Par stock inventory" })
  listMasterLinenInventory() {
    return this.hk.listMasterLinenInventory()
  }

  @Patch("linen/inventory/:id")
  @ApiOperation({ summary: "Update master linen Par inventory counts" })
  updateMasterLinenItem(@Param("id") id: string, @Body() body: any) {
    try {
      return this.hk.updateMasterLinenItem(id, body)
    } catch (err) {
      this.handleError(err)
    }
  }

  @Get("linen/condemnations")
  @ApiOperation({ summary: "List linen condemnation and write-off reports" })
  listCondemnations() {
    return this.hk.listCondemnations()
  }

  @Post("linen/condemnations")
  @ApiOperation({ summary: "Create a linen condemnation report" })
  createCondemnation(@Body() body: any) {
    try {
      return this.hk.createCondemnation(body)
    } catch (err) {
      this.handleError(err)
    }
  }

  @Get("linen/uniforms")
  @ApiOperation({ summary: "List staff uniform issue and return logs" })
  listStaffUniforms() {
    return this.hk.listStaffUniforms()
  }

  @Post("linen/uniforms")
  @ApiOperation({ summary: "Issue a staff uniform item" })
  createStaffUniform(@Body() body: any) {
    try {
      return this.hk.createStaffUniform(body)
    } catch (err) {
      this.handleError(err)
    }
  }

  @Patch("linen/uniforms/:id/return")
  @ApiOperation({ summary: "Mark a staff uniform returned" })
  returnStaffUniform(@Param("id") id: string) {
    try {
      return this.hk.returnStaffUniform(id)
    } catch (err) {
      this.handleError(err)
    }
  }
}
