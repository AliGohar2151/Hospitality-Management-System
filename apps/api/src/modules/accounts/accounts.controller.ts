import {
  Controller,
  Get,
  Post,
  Patch,
  Param,
  Body,
  Inject,
  BadRequestException,
  NotFoundException,
} from "@nestjs/common"
import { ApiTags, ApiOperation } from "@nestjs/swagger"
import { AccountsService } from "@workspace/backend"

export const ACCOUNTS_SERVICE = "ACCOUNTS_SERVICE"

@ApiTags("Accounts & Finance")
@Controller("api/acc")
export class AccountsController {
  constructor(
    @Inject(ACCOUNTS_SERVICE) private readonly acc: AccountsService
  ) {}

  private handleError(err: any): never {
    const msg = err?.message || "Accounts operation failed"
    if (msg.toLowerCase().includes("not found")) {
      throw new NotFoundException(msg)
    }
    throw new BadRequestException(msg)
  }

  @Get("summary")
  @ApiOperation({ summary: "Get live Accounts & Finance KPI summary" })
  getSummary() {
    return this.acc.getSummary()
  }

  @Get("trial-balance")
  @ApiOperation({ summary: "Get departmental trial balance rollup" })
  getTrialBalance() {
    return this.acc.getTrialBalance()
  }

  // City Ledger / BTC Invoices
  @Get("btc-invoices")
  @ApiOperation({ summary: "List City Ledger & BTC corporate invoices" })
  listBtcInvoices() {
    return this.acc.listBtcInvoices()
  }

  @Post("btc-invoices")
  @ApiOperation({ summary: "Issue new BTC / City Ledger invoice" })
  createBtcInvoice(@Body() body: any) {
    try {
      return this.acc.createBtcInvoice(body)
    } catch (err) {
      this.handleError(err)
    }
  }

  @Patch("btc-invoices/:id/payment")
  @ApiOperation({ summary: "Record partial or full payment against BTC invoice" })
  recordBtcPayment(
    @Param("id") id: string,
    @Body() body: { amount_pkr: number; payment_reference: string }
  ) {
    try {
      return this.acc.recordBtcPayment(id, body)
    } catch (err) {
      this.handleError(err)
    }
  }

  // Vendor Payment Vouchers
  @Get("payment-vouchers")
  @ApiOperation({ summary: "List 3-way matched vendor payment vouchers" })
  listPaymentVouchers() {
    return this.acc.listPaymentVouchers()
  }

  @Post("payment-vouchers")
  @ApiOperation({ summary: "Create vendor payment voucher with GST & WHT math" })
  createPaymentVoucher(@Body() body: any) {
    try {
      return this.acc.createPaymentVoucher(body)
    } catch (err) {
      this.handleError(err)
    }
  }

  @Patch("payment-vouchers/:id/status")
  @ApiOperation({ summary: "Approve or disburse a vendor payment voucher" })
  updatePaymentVoucherStatus(@Param("id") id: string, @Body() body: any) {
    try {
      return this.acc.updatePaymentVoucherStatus(id, body)
    } catch (err) {
      this.handleError(err)
    }
  }

  // Cashier Shift Remittances
  @Get("remittances")
  @ApiOperation({ summary: "List cashier shift remittances with PKR denominations" })
  listCashierRemittances() {
    return this.acc.listCashierRemittances()
  }

  @Post("remittances")
  @ApiOperation({ summary: "Submit cashier shift remittance & denomination count" })
  createCashierRemittance(@Body() body: any) {
    try {
      return this.acc.createCashierRemittance(body)
    } catch (err) {
      this.handleError(err)
    }
  }

  @Patch("remittances/:id/verify")
  @ApiOperation({ summary: "Verify cashier drop in Main Safe / Accounts" })
  verifyCashierRemittance(
    @Param("id") id: string,
    @Body() body?: { verified_by?: string }
  ) {
    try {
      return this.acc.verifyCashierRemittance(
        id,
        body?.verified_by || "Chief Accountant"
      )
    } catch (err) {
      this.handleError(err)
    }
  }

  // Petty Cash & Folio Rebates
  @Get("petty-cash")
  @ApiOperation({ summary: "List imprest petty cash disbursement vouchers" })
  listPettyCashVouchers() {
    return this.acc.listPettyCashVouchers()
  }

  @Post("petty-cash")
  @ApiOperation({ summary: "Create petty cash disbursement voucher" })
  createPettyCashVoucher(@Body() body: any) {
    try {
      return this.acc.createPettyCashVoucher(body)
    } catch (err) {
      this.handleError(err)
    }
  }

  @Patch("petty-cash/:id/status")
  @ApiOperation({ summary: "Approve or disburse a petty cash voucher" })
  updatePettyCashStatus(@Param("id") id: string, @Body() body: any) {
    try {
      return this.acc.updatePettyCashStatus(id, body)
    } catch (err) {
      this.handleError(err)
    }
  }

  @Get("rebates")
  @ApiOperation({ summary: "List live Guest Folio allowance & rebate vouchers" })
  listRebateVouchers() {
    return this.acc.listRebateVouchers()
  }

  // Tax Filings
  @Get("tax-filings")
  @ApiOperation({ summary: "List GST/PST and WHT income tax filings" })
  listTaxFilings() {
    return this.acc.listTaxFilings()
  }

  @Post("tax-filings")
  @ApiOperation({ summary: "Record GST/PST or WHT tax return summary" })
  createTaxFiling(@Body() body: any) {
    try {
      return this.acc.createTaxFiling(body)
    } catch (err) {
      this.handleError(err)
    }
  }

  @Patch("tax-filings/:id/status")
  @ApiOperation({ summary: "Update tax filing status & CPR/Challan ref" })
  updateTaxFilingStatus(@Param("id") id: string, @Body() body: any) {
    try {
      return this.acc.updateTaxFilingStatus(id, body)
    } catch (err) {
      this.handleError(err)
    }
  }
}
