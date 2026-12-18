import { Controller, Get, Post, Body, Param, Inject, NotFoundException } from "@nestjs/common"
import { ApiTags, ApiOperation } from "@nestjs/swagger"
import { FrontOfficeBackend } from "@workspace/backend"
import { FRONT_OFFICE_BACKEND } from "../constants"

@ApiTags("Front Office - Cashiering & Folios")
@Controller("api/fo")
export class CashieringController {
  constructor(
    @Inject(FRONT_OFFICE_BACKEND) private readonly fo: FrontOfficeBackend
  ) {}

  @Get("folios")
  @ApiOperation({ summary: "List all guest folios" })
  listFolios() {
    return this.fo.cashiering.listFolios()
  }

  @Get("folios/by-room/:roomId")
  @ApiOperation({ summary: "Get current open folio for room" })
  getFolioByRoom(@Param("roomId") roomId: string) {
    const folio = this.fo.cashiering.getFolioByRoomId(roomId)
    if (!folio) throw new NotFoundException(`No folio found for room ${roomId}`)
    return folio
  }

  @Get("folios/:id")
  @ApiOperation({ summary: "Get Master Guest Folio statement with line-item transactions (Financial Form 1)" })
  getFolio(@Param("id") id: string) {
    const folio = this.fo.cashiering.getFolioById(id)
    if (!folio) throw new NotFoundException(`Folio '${id}' not found`)
    return folio
  }

  @Post("folios/:id/charge")
  @ApiOperation({ summary: "Post debit charge to guest folio (Room, F&B, Laundry, Taxes, etc.)" })
  postCharge(@Param("id") id: string, @Body() body: any) {
    return this.fo.cashiering.postCharge({ ...body, folio_id: id })
  }

  @Post("folios/:id/payment")
  @ApiOperation({ summary: "Post payment credit to guest folio" })
  postPayment(@Param("id") id: string, @Body() body: any) {
    return this.fo.cashiering.postPayment({ ...body, folio_id: id })
  }

  @Post("folios/:id/settle")
  @ApiOperation({ summary: "Settle folio balance in full and mark as SETTLED" })
  settleFolio(@Param("id") id: string, @Body() body: any) {
    return this.fo.cashiering.settleFolio({ ...body, folio_id: id })
  }

  @Post("vouchers/paid-out")
  @ApiOperation({ summary: "Create Paid-Out / Miscellaneous Service Voucher (Financial Form 3)" })
  createPaidOut(@Body() body: any) {
    return this.fo.cashiering.createPaidOutVoucher(body)
  }

  @Post("vouchers/allowance")
  @ApiOperation({ summary: "Create Allowance & Rebate Voucher with manager sign-off (Financial Form 4)" })
  createAllowance(@Body() body: any) {
    return this.fo.cashiering.createAllowanceRebateVoucher(body)
  }

  @Post("cashier-shift")
  @ApiOperation({ summary: "Reconcile Cashier Shift Report / Cash Sheet (Financial Form 2)" })
  reconcileShift(@Body() body: any) {
    return this.fo.cashiering.generateCashierShiftReport(body)
  }
}
