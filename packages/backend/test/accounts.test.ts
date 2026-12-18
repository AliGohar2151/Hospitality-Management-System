import test from "node:test"
import assert from "node:assert/strict"
import { DatabaseSync } from "node:sqlite"
import { initializeDatabase, seedDatabase } from "@workspace/database"
import { FrontOfficeBackend } from "../src/services/index"

test("Accounts & Finance Department — Complete Integration Suite", async (t) => {
  const db = new DatabaseSync(":memory:")
  db.exec("PRAGMA foreign_keys = ON;")
  initializeDatabase(db)
  seedDatabase(db)
  const fo = new FrontOfficeBackend(db)

  await t.test("1. Idempotent Seeding, Live Rollup & Trial Balance", () => {
    const btc = fo.accounts.listBtcInvoices()
    const vouchers = fo.accounts.listPaymentVouchers()
    const remits = fo.accounts.listCashierRemittances()
    const pcv = fo.accounts.listPettyCashVouchers()
    const tax = fo.accounts.listTaxFilings()

    assert.equal(btc.length, 3)
    assert.equal(vouchers.length, 3)
    assert.equal(remits.length, 2)
    assert.equal(pcv.length, 3)
    assert.equal(tax.length, 2)

    const summary = fo.accounts.getSummary()
    assert.ok(summary.total_ar_outstanding_pkr > 0)
    assert.ok(summary.overdue_ar_count >= 1)
    assert.ok(summary.total_ap_disbursed_pkr > 0)
    assert.ok(summary.output_gst_pkr > 0)
    assert.equal(summary.imprest_float_limit_pkr, 50000)

    const tb = fo.accounts.getTrialBalance()
    assert.equal(tb.length, 8)
    assert.ok(tb.some((r) => r.account_code === "1100-AR"))
    assert.ok(tb.some((r) => r.account_code === "2200-TAX"))
  })

  await t.test(
    "2. BTC Invoice Issuance, Partial Payment & Full Settlement",
    () => {
      const tomorrow = new Date(Date.now() + 86400000).toISOString().slice(0, 10)
      const inv = fo.accounts.createBtcInvoice({
        city_ledger_account: "CL-CORP-99",
        due_date: tomorrow,
        sponsoring_org: "Aviation Systems Test Corp",
        authority_letter_ref: "LPO-AV-2026-07",
        billing_scope: "ROOM_AND_MEALS",
        prepared_by: "AR Clerk",
        advance_deposit_pkr: 15000,
        lines: [
          {
            folio_number: "FL-9001",
            guest_name: "Col. Imran Khan",
            room_number: "302",
            stay_period: "2 Nights",
            room_rent_pkr: 90000,
            fb_mess_pkr: 10000,
            total_pkr: 100000,
          },
        ],
      })

      // Subtotal 100,000 + 15% tax (15,000) - advance (15,000) = 100,000 net receivable
      assert.equal(inv.subtotal_pkr, 100000)
      assert.equal(inv.tax_pkr, 15000)
      assert.equal(inv.net_receivable_pkr, 100000)
      assert.equal(inv.balance_due_pkr, 100000)
      assert.equal(inv.status, "ISSUED")

      const partial = fo.accounts.recordBtcPayment(inv.id, {
        amount_pkr: 40000,
        payment_reference: "CHQ-10021",
      })
      assert.equal(partial.paid_amount_pkr, 40000)
      assert.equal(partial.balance_due_pkr, 60000)
      assert.equal(partial.status, "PARTIAL")

      assert.throws(() => {
        fo.accounts.recordBtcPayment(inv.id, {
          amount_pkr: 70000,
          payment_reference: "CHQ-ERR",
        })
      }, /exceeds outstanding balance/)

      const settled = fo.accounts.recordBtcPayment(inv.id, {
        amount_pkr: 60000,
        payment_reference: "IBFT-99201",
      })
      assert.equal(settled.balance_due_pkr, 0)
      assert.equal(settled.status, "PAID")
    }
  )

  await t.test(
    "3. Vendor Payment Voucher GST/WHT Math & Disbursement Lifecycle",
    () => {
      const pv = fo.accounts.createPaymentVoucher({
        account_budget_code: "EXP-5401",
        payment_mode: "CHEQUE",
        payee_name: "Frontier Solar Services",
        ntn_cnic: "7788990-1",
        invoice_grn_ref: "INV-SOL-12 / GRN-402",
        description: "Inverter surge arrester module",
        gross_amount_pkr: 100000,
        gst_pst_pkr: 18000,
        wht_rate_pct: 5,
        advance_retention_pkr: 3000,
        prepared_by: "Accounts Clerk",
      })

      // WHT = 5% of 100,000 = 5,000; Net = 100,000 + 18,000 - 5,000 - 3,000 = 110,000
      assert.equal(pv.wht_amount_pkr, 5000)
      assert.equal(pv.net_payable_pkr, 110000)
      assert.equal(pv.status, "PENDING_AUDIT")

      const approved = fo.accounts.updatePaymentVoucherStatus(pv.id, {
        status: "APPROVED",
        audited_by: "Pre-Audit Officer",
        approved_by: "OIC Finance",
      })
      assert.equal(approved.status, "APPROVED")

      const disbursed = fo.accounts.updatePaymentVoucherStatus(pv.id, {
        status: "DISBURSED",
        cheque_ibft_ref: "CHQ-ASK-88109",
      })
      assert.equal(disbursed.status, "DISBURSED")
      assert.equal(disbursed.cheque_ibft_ref, "CHQ-ASK-88109")
    }
  )

  await t.test(
    "4. Cashier PKR Denomination Reconciliation, Petty Cash & Tax Filings",
    () => {
      const remit = fo.accounts.createCashierRemittance({
        collection_point: "FO_DESK",
        shift: "NIGHT",
        cashier_name: "Night Cashier Tariq",
        opening_float_pkr: 25000,
        cash_receipts_pkr: 32000,
        pos_card_pkr: 14000,
        btc_transfer_pkr: 8000,
        paid_outs_pkr: 2000,
        closing_float_pkr: 25000,
        // Expected drop = 25000 + 32000 - 2000 - 25000 = 30000
        // Physical = 4*5000 (20000) + 8*1000 (8000) + 4*500 (2000) + 0 = 30000
        notes_5000: 4,
        notes_1000: 8,
        notes_500: 4,
        small_notes_coins_pkr: 0,
        handed_over_by: "Night Cashier Tariq",
      })

      assert.equal(remit.net_physical_drop_pkr, 30000)
      assert.equal(remit.expected_drop_pkr, 30000)
      assert.equal(remit.variance_pkr, 0)
      assert.equal(remit.verified_status, "PENDING")

      const verified = fo.accounts.verifyCashierRemittance(remit.id, "Chief Accountant")
      assert.equal(verified.verified_status, "VERIFIED")

      const pcv = fo.accounts.createPettyCashVoucher({
        requesting_department: "Housekeeping",
        expense_category: "URGENT_BUY",
        particulars: "Dry clean urgent VIP uniform",
        amount_pkr: 1200,
        requested_by: "Supervisor Amina",
      })
      assert.equal(pcv.status, "PENDING")

      const pcvPaid = fo.accounts.updatePettyCashStatus(pcv.id, { status: "DISBURSED" })
      assert.equal(pcvPaid.status, "DISBURSED")

      const filing = fo.accounts.createTaxFiling({
        filing_period: "2026-12",
        tax_type: "GST_PST",
        authority: "PRA_FBR_GST",
        taxable_base_pkr: 200000,
        output_tax_pkr: 30000,
        input_tax_pkr: 5000,
        due_date: "2027-01-15",
        prepared_by: "Chief Accountant",
      })
      assert.equal(filing.net_tax_payable_pkr, 25000)

      const paidTax = fo.accounts.updateTaxFilingStatus(filing.id, {
        status: "PAID",
        cpr_challan_ref: "CPR-PRA-77210",
      })
      assert.equal(paidTax.status, "PAID")
      assert.equal(paidTax.cpr_challan_ref, "CPR-PRA-77210")
    }
  )
})
