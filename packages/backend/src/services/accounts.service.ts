import { DatabaseSync } from "node:sqlite"
import crypto from "node:crypto"
import { ensureAccountsSeeded } from "@workspace/database"
import type {
  AccBtcBillingScope,
  AccBtcInvoice,
  AccBtcInvoiceStatus,
  AccBtcLineItem,
  AccCashierRemittance,
  AccFinanceSummary,
  AccPaymentMode,
  AccPaymentVoucher,
  AccPaymentVoucherStatus,
  AccPettyCashVoucher,
  AccTaxFiling,
  AccTrialBalanceRow,
  AllowanceRebateVoucher,
} from "@workspace/types"

export interface CreateBtcInvoiceInput {
  invoice_number?: string
  invoice_date?: string
  city_ledger_account: string
  due_date: string
  sponsoring_org: string
  authority_letter_ref: string
  billing_address?: string
  attention_officer?: string
  billing_scope: AccBtcBillingScope
  has_authority_letter?: boolean
  has_signed_grc?: boolean
  has_signed_folio?: boolean
  lines: AccBtcLineItem[]
  tax_pkr?: number
  advance_deposit_pkr?: number
  prepared_by: string
  checked_by?: string
  approved_by?: string
}

export interface CreatePaymentVoucherInput {
  voucher_number?: string
  voucher_date?: string
  account_budget_code: string
  payment_mode: AccPaymentMode
  payee_name: string
  ntn_cnic?: string
  cheque_ibft_ref?: string
  invoice_grn_ref: string
  description: string
  po_matched?: boolean
  grn_matched?: boolean
  tax_invoice_matched?: boolean
  gross_amount_pkr: number
  gst_pst_pkr?: number
  wht_rate_pct?: number
  advance_retention_pkr?: number
  prepared_by: string
}

export interface CreateCashierRemittanceInput {
  remittance_date?: string
  collection_point: "FO_DESK" | "MESS_FB"
  shift: "AM" | "PM" | "NIGHT"
  cashier_name: string
  opening_float_pkr: number
  cash_receipts_pkr: number
  pos_card_pkr: number
  btc_transfer_pkr: number
  paid_outs_pkr: number
  closing_float_pkr: number
  notes_5000: number
  notes_1000: number
  notes_500: number
  small_notes_coins_pkr: number
  handed_over_by: string
  float_taken_by?: string
}

export interface CreatePettyCashInput {
  pcv_number?: string
  voucher_date?: string
  requesting_department: string
  expense_category: "URGENT_BUY" | "GUEST_PAID_OUT"
  particulars: string
  cash_memo_ref?: string
  amount_pkr: number
  requested_by: string
}

export interface CreateTaxFilingInput {
  filing_period: string
  tax_type: "GST_PST" | "WHT_INCOME_TAX"
  authority: "PRA_FBR_GST" | "FBR_WHT"
  taxable_base_pkr: number
  output_tax_pkr: number
  input_tax_pkr?: number
  due_date: string
  cpr_challan_ref?: string
  prepared_by: string
  remarks?: string
}

const IMPREST_LIMIT_PKR = 50000

export class AccountsService {
  constructor(private db: DatabaseSync) {
    ensureAccountsSeeded(this.db)
  }

  getSummary(): AccFinanceSummary {
    const todayStr = new Date().toISOString().slice(0, 10)
    const btcRows = this.db
      .prepare("SELECT balance_due_pkr, paid_amount_pkr, due_date, status FROM acc_btc_invoices")
      .all() as any[]

    let totalArOutstanding = 0
    let totalArCollected = 0
    let overdueArCount = 0
    let openArCount = 0
    for (const r of btcRows) {
      const bal = Number(r.balance_due_pkr || 0)
      totalArOutstanding += bal
      totalArCollected += Number(r.paid_amount_pkr || 0)
      if (bal > 0) {
        openArCount += 1
        if (r.status === "OVERDUE" || String(r.due_date) < todayStr) {
          overdueArCount += 1
        }
      }
    }

    const apRow = this.db
      .prepare(
        `SELECT
          COALESCE(SUM(CASE WHEN status = 'DISBURSED' THEN net_payable_pkr ELSE 0 END), 0) as disbursed,
          SUM(CASE WHEN status != 'DISBURSED' THEN 1 ELSE 0 END) as pending_count,
          COALESCE(SUM(gst_pst_pkr), 0) as input_gst,
          COALESCE(SUM(wht_amount_pkr), 0) as wht_deducted
         FROM acc_payment_vouchers`
      )
      .get() as any

    const folioRevRow = this.db
      .prepare(
        `SELECT COALESCE(SUM(amount), 0) as total
         FROM folio_transactions
         WHERE type = 'DEBIT' AND category != 'TAX_AND_SERVICE_FEE'`
      )
      .get() as any

    const folioTaxRow = this.db
      .prepare(
        `SELECT COALESCE(SUM(amount), 0) as tax
         FROM folio_transactions
         WHERE type = 'DEBIT' AND category = 'TAX_AND_SERVICE_FEE'`
      )
      .get() as any

    const openFoliosRow = this.db
      .prepare(
        `SELECT COALESCE(SUM(outstanding_balance), 0) as bal
         FROM guest_folios
         WHERE status = 'OPEN'`
      )
      .get() as any

    const posRow = this.db
      .prepare(
        `SELECT
          COALESCE(SUM(grand_total), 0) as rev,
          COALESCE(SUM(tax_amount), 0) as tax
         FROM pos_orders
         WHERE status = 'COMPLETED'`
      )
      .get() as any

    const btcTaxRow = this.db
      .prepare("SELECT COALESCE(SUM(tax_pkr), 0) as tax FROM acc_btc_invoices")
      .get() as any

    const pcvRow = this.db
      .prepare(
        `SELECT COALESCE(SUM(amount_pkr), 0) as spent
         FROM acc_petty_cash_vouchers
         WHERE status IN ('APPROVED', 'DISBURSED')`
      )
      .get() as any

    const outputGst = Math.round(
      Number(folioTaxRow?.tax || 0) +
        Number(posRow?.tax || 0) +
        Number(btcTaxRow?.tax || 0)
    )
    const inputGst = Math.round(Number(apRow?.input_gst || 0))
    const whtDeducted = Math.round(Number(apRow?.wht_deducted || 0))
    const netTaxLiability = Math.max(0, outputGst - inputGst) + whtDeducted
    const imprestSpent = Number(pcvRow?.spent || 0)

    return {
      total_ar_outstanding_pkr: Math.round(totalArOutstanding),
      overdue_ar_count: overdueArCount,
      open_ar_count: openArCount,
      total_ar_collected_pkr: Math.round(totalArCollected),
      total_ap_disbursed_pkr: Math.round(Number(apRow?.disbursed || 0)),
      pending_ap_count: Number(apRow?.pending_count || 0),
      live_folio_revenue_pkr: Math.round(Number(folioRevRow?.total || 0)),
      live_pos_revenue_pkr: Math.round(Number(posRow?.rev || 0)),
      open_guest_folios_balance_pkr: Math.round(Number(openFoliosRow?.bal || 0)),
      imprest_float_limit_pkr: IMPREST_LIMIT_PKR,
      imprest_remaining_pkr: Math.max(0, IMPREST_LIMIT_PKR - imprestSpent),
      output_gst_pkr: outputGst,
      input_gst_pkr: inputGst,
      wht_deducted_pkr: whtDeducted,
      net_tax_liability_pkr: netTaxLiability,
    }
  }

  getTrialBalance(): AccTrialBalanceRow[] {
    const foRow = this.db
      .prepare(
        `SELECT
          COALESCE(SUM(CASE WHEN type = 'DEBIT' THEN amount ELSE 0 END), 0) as debits,
          COALESCE(SUM(CASE WHEN type = 'CREDIT' THEN amount ELSE 0 END), 0) as credits
         FROM folio_transactions`
      )
      .get() as any

    const posRow = this.db
      .prepare(
        `SELECT COALESCE(SUM(subtotal), 0) as sales, COALESCE(SUM(tax_amount), 0) as tax
         FROM pos_orders WHERE status = 'COMPLETED'`
      )
      .get() as any

    const hkRow = this.db
      .prepare(
        `SELECT
          (SELECT COALESCE(SUM(total_amount), 0) FROM hk_laundry_orders) +
          (SELECT COALESCE(SUM(total_charge), 0) FROM hk_minibar_slips) as hk_rev`
      )
      .get() as any

    const btcRow = this.db
      .prepare(
        `SELECT COALESCE(SUM(net_receivable_pkr), 0) as billed,
                COALESCE(SUM(paid_amount_pkr), 0) as collected
         FROM acc_btc_invoices`
      )
      .get() as any

    const apRow = this.db
      .prepare(
        `SELECT COALESCE(SUM(gross_amount_pkr), 0) as gross,
                COALESCE(SUM(net_payable_pkr), 0) as net_paid,
                COALESCE(SUM(gst_pst_pkr), 0) as input_gst,
                COALESCE(SUM(wht_amount_pkr), 0) as wht
         FROM acc_payment_vouchers`
      )
      .get() as any

    const maintRow = this.db
      .prepare("SELECT COALESCE(SUM(cost_pkr), 0) as repair_cost FROM maintenance_work_orders")
      .get() as any

    const pcvRow = this.db
      .prepare("SELECT COALESCE(SUM(amount_pkr), 0) as pcv FROM acc_petty_cash_vouchers WHERE status = 'DISBURSED'")
      .get() as any

    const summary = this.getSummary()

    const rows: AccTrialBalanceRow[] = [
      {
        account_code: "1100-AR",
        department: "Accounts Receivable",
        account_name: "City Ledger / BTC Corporate Receivables",
        debit_pkr: Math.round(Number(btcRow?.billed || 0)),
        credit_pkr: Math.round(Number(btcRow?.collected || 0)),
        net_balance_pkr: Math.round(
          Number(btcRow?.billed || 0) - Number(btcRow?.collected || 0)
        ),
      },
      {
        account_code: "1120-FO",
        department: "Front Office",
        account_name: "Guest Folio Ledger (Room, Incidentals & Settlements)",
        debit_pkr: Math.round(Number(foRow?.debits || 0)),
        credit_pkr: Math.round(Number(foRow?.credits || 0)),
        net_balance_pkr: Math.round(
          Number(foRow?.debits || 0) - Number(foRow?.credits || 0)
        ),
      },
      {
        account_code: "4100-POS",
        department: "POS & Messing",
        account_name: "Restaurant, Mess & Room Service Revenue (Net Sales)",
        debit_pkr: 0,
        credit_pkr: Math.round(Number(posRow?.sales || 0)),
        net_balance_pkr: -Math.round(Number(posRow?.sales || 0)),
      },
      {
        account_code: "4200-HK",
        department: "Housekeeping",
        account_name: "Guest Laundry, Valet & Minibar Consumption Revenue",
        debit_pkr: 0,
        credit_pkr: Math.round(Number(hkRow?.hk_rev || 0)),
        net_balance_pkr: -Math.round(Number(hkRow?.hk_rev || 0)),
      },
      {
        account_code: "5100-AP",
        department: "Accounts Payable",
        account_name: "Vendor Procurement, Rations & Utility Bills",
        debit_pkr: Math.round(Number(apRow?.gross || 0)),
        credit_pkr: Math.round(Number(apRow?.net_paid || 0)),
        net_balance_pkr: Math.round(
          Number(apRow?.gross || 0) - Number(apRow?.net_paid || 0)
        ),
      },
      {
        account_code: "5200-ENG",
        department: "Maintenance",
        account_name: "Engineering Repair & Spare Parts Expense",
        debit_pkr: Math.round(Number(maintRow?.repair_cost || 0)),
        credit_pkr: 0,
        net_balance_pkr: Math.round(Number(maintRow?.repair_cost || 0)),
      },
      {
        account_code: "1050-PCV",
        department: "Cashiering",
        account_name: "Imprest Petty Cash Disbursements",
        debit_pkr: Math.round(Number(pcvRow?.pcv || 0)),
        credit_pkr: 0,
        net_balance_pkr: Math.round(Number(pcvRow?.pcv || 0)),
      },
      {
        account_code: "2200-TAX",
        department: "Taxation",
        account_name: "GST / Sales Tax Control & FBR WHT Payable",
        debit_pkr: summary.input_gst_pkr,
        credit_pkr: summary.output_gst_pkr + summary.wht_deducted_pkr,
        net_balance_pkr:
          summary.input_gst_pkr - (summary.output_gst_pkr + summary.wht_deducted_pkr),
      },
    ]

    return rows
  }

  // ============================================================
  // CITY LEDGER / BTC INVOICES (ACCOUNTS RECEIVABLE)
  // ============================================================

  listBtcInvoices(): AccBtcInvoice[] {
    const todayStr = new Date().toISOString().slice(0, 10)
    const rows = this.db
      .prepare("SELECT * FROM acc_btc_invoices ORDER BY invoice_date DESC, created_at DESC")
      .all() as any[]
    return rows.map((row) => {
      const mapped = this.mapBtcInvoice(row)
      if (
        mapped.balance_due_pkr > 0 &&
        mapped.status !== "PAID" &&
        mapped.due_date < todayStr
      ) {
        mapped.status = "OVERDUE"
      }
      return mapped
    })
  }

  createBtcInvoice(input: CreateBtcInvoiceInput): AccBtcInvoice {
    if (!input.sponsoring_org.trim() || !input.authority_letter_ref.trim()) {
      throw new Error("Sponsoring organization and authority letter reference are required.")
    }
    const id = crypto.randomUUID()
    const now = new Date().toISOString()
    const invDate = input.invoice_date || now.slice(0, 10)
    const invNum =
      input.invoice_number?.trim() ||
      `BTC-${now.slice(0, 4)}-${crypto.randomBytes(2).toString("hex").toUpperCase()}`

    const lines = (input.lines || []).map((l) => {
      const rent = Math.max(0, Number(l.room_rent_pkr || 0))
      const fb = Math.max(0, Number(l.fb_mess_pkr || 0))
      return {
        ...l,
        room_rent_pkr: rent,
        fb_mess_pkr: fb,
        total_pkr: rent + fb,
      }
    })

    const subtotal = lines.reduce((sum, l) => sum + l.total_pkr, 0)
    const tax =
      input.tax_pkr !== undefined
        ? Math.max(0, Number(input.tax_pkr))
        : Math.round(subtotal * 0.15)
    const advance = Math.max(0, Number(input.advance_deposit_pkr ?? 0))
    const netReceivable = Math.max(0, subtotal + tax - advance)
    const initialStatus: AccBtcInvoiceStatus =
      netReceivable === 0
        ? "PAID"
        : input.due_date < now.slice(0, 10)
        ? "OVERDUE"
        : "ISSUED"

    this.db
      .prepare(
        `INSERT INTO acc_btc_invoices (
          id, invoice_number, invoice_date, city_ledger_account, due_date,
          sponsoring_org, authority_letter_ref, billing_address, attention_officer,
          billing_scope, has_authority_letter, has_signed_grc, has_signed_folio,
          lines_json, subtotal_pkr, tax_pkr, advance_deposit_pkr,
          net_receivable_pkr, paid_amount_pkr, balance_due_pkr, status,
          prepared_by, checked_by, approved_by, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        id,
        invNum,
        invDate,
        input.city_ledger_account.trim(),
        input.due_date,
        input.sponsoring_org.trim(),
        input.authority_letter_ref.trim(),
        input.billing_address?.trim() || null,
        input.attention_officer?.trim() || null,
        input.billing_scope,
        input.has_authority_letter !== false ? 1 : 0,
        input.has_signed_grc !== false ? 1 : 0,
        input.has_signed_folio !== false ? 1 : 0,
        JSON.stringify(lines),
        subtotal,
        tax,
        advance,
        netReceivable,
        netReceivable,
        initialStatus,
        input.prepared_by.trim(),
        input.checked_by?.trim() || null,
        input.approved_by?.trim() || null,
        now,
        now
      )

    const row = this.db.prepare("SELECT * FROM acc_btc_invoices WHERE id = ?").get(id) as any
    return this.mapBtcInvoice(row)
  }

  recordBtcPayment(
    id: string,
    input: { amount_pkr: number; payment_reference: string }
  ): AccBtcInvoice {
    const existing = this.db
      .prepare("SELECT * FROM acc_btc_invoices WHERE id = ?")
      .get(id) as any
    if (!existing) {
      throw new Error(`BTC invoice '${id}' not found.`)
    }
    const amt = Number(input.amount_pkr || 0)
    if (amt <= 0) {
      throw new Error("Payment amount must be greater than zero.")
    }
    const currentBal = Number(existing.balance_due_pkr)
    if (amt > currentBal) {
      throw new Error(
        `Payment PKR ${amt} exceeds outstanding balance PKR ${currentBal}.`
      )
    }
    if (!input.payment_reference.trim()) {
      throw new Error("Cheque / IBFT payment reference is required.")
    }

    const newPaid = Number(existing.paid_amount_pkr) + amt
    const newBal = Math.max(0, Number(existing.net_receivable_pkr) - newPaid)
    const nextStatus: AccBtcInvoiceStatus = newBal === 0 ? "PAID" : "PARTIAL"
    const now = new Date().toISOString()

    this.db
      .prepare(
        `UPDATE acc_btc_invoices SET
          paid_amount_pkr = ?,
          balance_due_pkr = ?,
          payment_reference = ?,
          status = ?,
          updated_at = ?
         WHERE id = ?`
      )
      .run(newPaid, newBal, input.payment_reference.trim(), nextStatus, now, id)

    const updated = this.db
      .prepare("SELECT * FROM acc_btc_invoices WHERE id = ?")
      .get(id) as any
    return this.mapBtcInvoice(updated)
  }

  // ============================================================
  // VENDOR PAYMENT VOUCHERS (ACCOUNTS PAYABLE & WHT)
  // ============================================================

  listPaymentVouchers(): AccPaymentVoucher[] {
    const rows = this.db
      .prepare("SELECT * FROM acc_payment_vouchers ORDER BY voucher_date DESC, created_at DESC")
      .all() as any[]
    return rows.map(this.mapPaymentVoucher)
  }

  createPaymentVoucher(input: CreatePaymentVoucherInput): AccPaymentVoucher {
    if (!input.payee_name.trim() || !input.invoice_grn_ref.trim()) {
      throw new Error("Payee name and Invoice/GRN reference are required.")
    }
    const id = crypto.randomUUID()
    const now = new Date().toISOString()
    const vNum =
      input.voucher_number?.trim() ||
      `PV-${now.slice(0, 4)}-${crypto.randomBytes(2).toString("hex").toUpperCase()}`
    const gross = Math.max(0, Number(input.gross_amount_pkr || 0))
    const gst = Math.max(0, Number(input.gst_pst_pkr ?? 0))
    const whtPct = Math.max(0, Number(input.wht_rate_pct ?? 0))
    const whtAmt = Math.round((gross * whtPct) / 100)
    const retention = Math.max(0, Number(input.advance_retention_pkr ?? 0))
    const netPayable = Math.max(0, gross + gst - whtAmt - retention)

    this.db
      .prepare(
        `INSERT INTO acc_payment_vouchers (
          id, voucher_number, voucher_date, account_budget_code, payment_mode,
          payee_name, ntn_cnic, cheque_ibft_ref, invoice_grn_ref, description,
          po_matched, grn_matched, tax_invoice_matched, gross_amount_pkr,
          gst_pst_pkr, wht_rate_pct, wht_amount_pkr, advance_retention_pkr,
          net_payable_pkr, status, prepared_by, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'PENDING_AUDIT', ?, ?, ?)`
      )
      .run(
        id,
        vNum,
        input.voucher_date || now.slice(0, 10),
        input.account_budget_code.trim(),
        input.payment_mode,
        input.payee_name.trim(),
        input.ntn_cnic?.trim() || null,
        input.cheque_ibft_ref?.trim() || null,
        input.invoice_grn_ref.trim(),
        input.description.trim(),
        input.po_matched !== false ? 1 : 0,
        input.grn_matched !== false ? 1 : 0,
        input.tax_invoice_matched !== false ? 1 : 0,
        gross,
        gst,
        whtPct,
        whtAmt,
        retention,
        netPayable,
        input.prepared_by.trim(),
        now,
        now
      )

    const row = this.db
      .prepare("SELECT * FROM acc_payment_vouchers WHERE id = ?")
      .get(id) as any
    return this.mapPaymentVoucher(row)
  }

  updatePaymentVoucherStatus(
    id: string,
    input: {
      status: AccPaymentVoucherStatus
      audited_by?: string
      approved_by?: string
      cheque_ibft_ref?: string
    }
  ): AccPaymentVoucher {
    const existing = this.db
      .prepare("SELECT * FROM acc_payment_vouchers WHERE id = ?")
      .get(id) as any
    if (!existing) {
      throw new Error(`Payment voucher '${id}' not found.`)
    }
    const now = new Date().toISOString()
    this.db
      .prepare(
        `UPDATE acc_payment_vouchers SET
          status = ?,
          audited_by = COALESCE(?, audited_by),
          approved_by = COALESCE(?, approved_by),
          cheque_ibft_ref = COALESCE(?, cheque_ibft_ref),
          updated_at = ?
         WHERE id = ?`
      )
      .run(
        input.status,
        input.audited_by?.trim() || null,
        input.approved_by?.trim() || null,
        input.cheque_ibft_ref?.trim() || null,
        now,
        id
      )

    const updated = this.db
      .prepare("SELECT * FROM acc_payment_vouchers WHERE id = ?")
      .get(id) as any
    return this.mapPaymentVoucher(updated)
  }

  // ============================================================
  // CASHIER SHIFT REMITTANCES (PKR DENOMINATIONS)
  // ============================================================

  listCashierRemittances(): AccCashierRemittance[] {
    const rows = this.db
      .prepare(
        "SELECT * FROM acc_cashier_remittances ORDER BY remittance_date DESC, created_at DESC"
      )
      .all() as any[]
    return rows.map(this.mapRemittance)
  }

  createCashierRemittance(
    input: CreateCashierRemittanceInput
  ): AccCashierRemittance {
    const id = crypto.randomUUID()
    const now = new Date().toISOString()
    const n5000 = Math.max(0, Math.round(Number(input.notes_5000 || 0)))
    const n1000 = Math.max(0, Math.round(Number(input.notes_1000 || 0)))
    const n500 = Math.max(0, Math.round(Number(input.notes_500 || 0)))
    const small = Math.max(0, Number(input.small_notes_coins_pkr || 0))

    const netPhysicalDrop = n5000 * 5000 + n1000 * 1000 + n500 * 500 + small
    const opening = Number(input.opening_float_pkr || 0)
    const cashReceipts = Number(input.cash_receipts_pkr || 0)
    const paidOuts = Number(input.paid_outs_pkr || 0)
    const closing = Number(input.closing_float_pkr || 0)

    const expectedDrop = opening + cashReceipts - paidOuts - closing
    const variance = netPhysicalDrop - expectedDrop

    this.db
      .prepare(
        `INSERT INTO acc_cashier_remittances (
          id, remittance_date, collection_point, shift, cashier_name,
          opening_float_pkr, cash_receipts_pkr, pos_card_pkr, btc_transfer_pkr,
          paid_outs_pkr, closing_float_pkr, notes_5000, notes_1000, notes_500,
          small_notes_coins_pkr, net_physical_drop_pkr, expected_drop_pkr,
          variance_pkr, handed_over_by, float_taken_by, verified_status, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'PENDING', ?)`
      )
      .run(
        id,
        input.remittance_date || now.slice(0, 10),
        input.collection_point,
        input.shift,
        input.cashier_name.trim(),
        opening,
        cashReceipts,
        Number(input.pos_card_pkr || 0),
        Number(input.btc_transfer_pkr || 0),
        paidOuts,
        closing,
        n5000,
        n1000,
        n500,
        small,
        netPhysicalDrop,
        expectedDrop,
        variance,
        input.handed_over_by.trim(),
        input.float_taken_by?.trim() || null,
        now
      )

    const row = this.db
      .prepare("SELECT * FROM acc_cashier_remittances WHERE id = ?")
      .get(id) as any
    return this.mapRemittance(row)
  }

  verifyCashierRemittance(
    id: string,
    verifiedBy: string
  ): AccCashierRemittance {
    const existing = this.db
      .prepare("SELECT * FROM acc_cashier_remittances WHERE id = ?")
      .get(id) as any
    if (!existing) {
      throw new Error(`Cashier remittance '${id}' not found.`)
    }
    this.db
      .prepare(
        `UPDATE acc_cashier_remittances SET
          verified_status = 'VERIFIED',
          verified_by_accounts = ?
         WHERE id = ?`
      )
      .run(verifiedBy.trim() || "Chief Accountant", id)

    const updated = this.db
      .prepare("SELECT * FROM acc_cashier_remittances WHERE id = ?")
      .get(id) as any
    return this.mapRemittance(updated)
  }

  // ============================================================
  // PETTY CASH & GUEST FOLIO REBATES
  // ============================================================

  listPettyCashVouchers(): AccPettyCashVoucher[] {
    const rows = this.db
      .prepare(
        "SELECT * FROM acc_petty_cash_vouchers ORDER BY voucher_date DESC, created_at DESC"
      )
      .all() as any[]
    return rows.map(this.mapPettyCash)
  }

  createPettyCashVoucher(input: CreatePettyCashInput): AccPettyCashVoucher {
    const amount = Number(input.amount_pkr || 0)
    if (amount <= 0) {
      throw new Error("Petty cash amount must be greater than zero.")
    }
    const id = crypto.randomUUID()
    const now = new Date().toISOString()
    const pcvNum =
      input.pcv_number?.trim() ||
      `PCV-${now.slice(0, 4)}-${crypto.randomBytes(2).toString("hex").toUpperCase()}`

    this.db
      .prepare(
        `INSERT INTO acc_petty_cash_vouchers (
          id, pcv_number, voucher_date, requesting_department, expense_category,
          particulars, cash_memo_ref, amount_pkr, requested_by, status, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'PENDING', ?)`
      )
      .run(
        id,
        pcvNum,
        input.voucher_date || now.slice(0, 10),
        input.requesting_department.trim(),
        input.expense_category,
        input.particulars.trim(),
        input.cash_memo_ref?.trim() || null,
        amount,
        input.requested_by.trim(),
        now
      )

    const row = this.db
      .prepare("SELECT * FROM acc_petty_cash_vouchers WHERE id = ?")
      .get(id) as any
    return this.mapPettyCash(row)
  }

  updatePettyCashStatus(
    id: string,
    input: { status: "APPROVED" | "DISBURSED"; approved_by?: string; received_by?: string }
  ): AccPettyCashVoucher {
    const existing = this.db
      .prepare("SELECT * FROM acc_petty_cash_vouchers WHERE id = ?")
      .get(id) as any
    if (!existing) {
      throw new Error(`Petty cash voucher '${id}' not found.`)
    }
    this.db
      .prepare(
        `UPDATE acc_petty_cash_vouchers SET
          status = ?,
          approved_by = COALESCE(?, approved_by),
          received_by = COALESCE(?, received_by)
         WHERE id = ?`
      )
      .run(
        input.status,
        input.approved_by?.trim() || "OIC Admin",
        input.received_by?.trim() || existing.requested_by,
        id
      )

    const updated = this.db
      .prepare("SELECT * FROM acc_petty_cash_vouchers WHERE id = ?")
      .get(id) as any
    return this.mapPettyCash(updated)
  }

  listRebateVouchers(): AllowanceRebateVoucher[] {
    const rows = this.db
      .prepare(
        "SELECT * FROM allowance_rebate_vouchers ORDER BY date DESC, created_at DESC"
      )
      .all() as any[]
    return rows.map((r) => ({
      id: r.id,
      voucher_number: r.voucher_number,
      date: r.date,
      guest_name: r.guest_name,
      room_number: r.room_number,
      folio_id: r.folio_id,
      original_charge_reference: r.original_charge_reference,
      original_amount: Number(r.original_amount),
      adjustment_type: r.adjustment_type,
      allowance_amount: Number(r.allowance_amount),
      detailed_reason: r.detailed_reason,
      prepared_by_agent: r.prepared_by_agent,
      approved_by_manager: r.approved_by_manager,
      created_at: r.created_at,
    }))
  }

  // ============================================================
  // SALES TAX (GST/PST) & WHT FILINGS
  // ============================================================

  listTaxFilings(): AccTaxFiling[] {
    const rows = this.db
      .prepare("SELECT * FROM acc_tax_filings ORDER BY filing_period DESC, created_at DESC")
      .all() as any[]
    return rows.map(this.mapTaxFiling)
  }

  createTaxFiling(input: CreateTaxFilingInput): AccTaxFiling {
    const id = crypto.randomUUID()
    const now = new Date().toISOString()
    const outputTax = Math.max(0, Number(input.output_tax_pkr || 0))
    const inputTax = Math.max(0, Number(input.input_tax_pkr ?? 0))
    const netTax = Math.max(0, outputTax - inputTax)

    this.db
      .prepare(
        `INSERT INTO acc_tax_filings (
          id, filing_period, tax_type, authority, taxable_base_pkr,
          output_tax_pkr, input_tax_pkr, net_tax_payable_pkr, cpr_challan_ref,
          due_date, status, prepared_by, remarks, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'PENDING', ?, ?, ?, ?)`
      )
      .run(
        id,
        input.filing_period.trim(),
        input.tax_type,
        input.authority,
        Math.max(0, Number(input.taxable_base_pkr || 0)),
        outputTax,
        inputTax,
        netTax,
        input.cpr_challan_ref?.trim() || null,
        input.due_date,
        input.prepared_by.trim(),
        input.remarks?.trim() || null,
        now,
        now
      )

    const row = this.db.prepare("SELECT * FROM acc_tax_filings WHERE id = ?").get(id) as any
    return this.mapTaxFiling(row)
  }

  updateTaxFilingStatus(
    id: string,
    input: { status: "PENDING" | "FILED" | "PAID"; cpr_challan_ref?: string; filed_date?: string }
  ): AccTaxFiling {
    const existing = this.db
      .prepare("SELECT * FROM acc_tax_filings WHERE id = ?")
      .get(id) as any
    if (!existing) {
      throw new Error(`Tax filing '${id}' not found.`)
    }
    const now = new Date().toISOString()
    const filedDate =
      input.filed_date || (input.status !== "PENDING" ? now.slice(0, 10) : null)

    this.db
      .prepare(
        `UPDATE acc_tax_filings SET
          status = ?,
          cpr_challan_ref = COALESCE(?, cpr_challan_ref),
          filed_date = COALESCE(?, filed_date),
          updated_at = ?
         WHERE id = ?`
      )
      .run(
        input.status,
        input.cpr_challan_ref?.trim() || null,
        filedDate,
        now,
        id
      )

    const updated = this.db
      .prepare("SELECT * FROM acc_tax_filings WHERE id = ?")
      .get(id) as any
    return this.mapTaxFiling(updated)
  }

  // ============================================================
  // MAPPERS
  // ============================================================

  private mapBtcInvoice = (row: any): AccBtcInvoice => ({
    id: row.id,
    invoice_number: row.invoice_number,
    invoice_date: row.invoice_date,
    city_ledger_account: row.city_ledger_account,
    due_date: row.due_date,
    sponsoring_org: row.sponsoring_org,
    authority_letter_ref: row.authority_letter_ref,
    billing_address: row.billing_address ?? undefined,
    attention_officer: row.attention_officer ?? undefined,
    billing_scope: row.billing_scope,
    has_authority_letter: Boolean(row.has_authority_letter),
    has_signed_grc: Boolean(row.has_signed_grc),
    has_signed_folio: Boolean(row.has_signed_folio),
    lines: JSON.parse(row.lines_json || "[]"),
    subtotal_pkr: Number(row.subtotal_pkr),
    tax_pkr: Number(row.tax_pkr),
    advance_deposit_pkr: Number(row.advance_deposit_pkr),
    net_receivable_pkr: Number(row.net_receivable_pkr),
    paid_amount_pkr: Number(row.paid_amount_pkr),
    balance_due_pkr: Number(row.balance_due_pkr),
    payment_reference: row.payment_reference ?? undefined,
    status: row.status,
    prepared_by: row.prepared_by,
    checked_by: row.checked_by ?? undefined,
    approved_by: row.approved_by ?? undefined,
    created_at: row.created_at,
    updated_at: row.updated_at,
  })

  private mapPaymentVoucher = (row: any): AccPaymentVoucher => ({
    id: row.id,
    voucher_number: row.voucher_number,
    voucher_date: row.voucher_date,
    account_budget_code: row.account_budget_code,
    payment_mode: row.payment_mode,
    payee_name: row.payee_name,
    ntn_cnic: row.ntn_cnic ?? undefined,
    cheque_ibft_ref: row.cheque_ibft_ref ?? undefined,
    invoice_grn_ref: row.invoice_grn_ref,
    description: row.description,
    po_matched: Boolean(row.po_matched),
    grn_matched: Boolean(row.grn_matched),
    tax_invoice_matched: Boolean(row.tax_invoice_matched),
    gross_amount_pkr: Number(row.gross_amount_pkr),
    gst_pst_pkr: Number(row.gst_pst_pkr),
    wht_rate_pct: Number(row.wht_rate_pct),
    wht_amount_pkr: Number(row.wht_amount_pkr),
    advance_retention_pkr: Number(row.advance_retention_pkr),
    net_payable_pkr: Number(row.net_payable_pkr),
    status: row.status,
    prepared_by: row.prepared_by,
    audited_by: row.audited_by ?? undefined,
    approved_by: row.approved_by ?? undefined,
    created_at: row.created_at,
    updated_at: row.updated_at,
  })

  private mapRemittance = (row: any): AccCashierRemittance => ({
    id: row.id,
    remittance_date: row.remittance_date,
    collection_point: row.collection_point,
    shift: row.shift,
    cashier_name: row.cashier_name,
    opening_float_pkr: Number(row.opening_float_pkr),
    cash_receipts_pkr: Number(row.cash_receipts_pkr),
    pos_card_pkr: Number(row.pos_card_pkr),
    btc_transfer_pkr: Number(row.btc_transfer_pkr),
    paid_outs_pkr: Number(row.paid_outs_pkr),
    closing_float_pkr: Number(row.closing_float_pkr),
    notes_5000: Number(row.notes_5000),
    notes_1000: Number(row.notes_1000),
    notes_500: Number(row.notes_500),
    small_notes_coins_pkr: Number(row.small_notes_coins_pkr),
    net_physical_drop_pkr: Number(row.net_physical_drop_pkr),
    expected_drop_pkr: Number(row.expected_drop_pkr),
    variance_pkr: Number(row.variance_pkr),
    handed_over_by: row.handed_over_by,
    float_taken_by: row.float_taken_by ?? undefined,
    verified_by_accounts: row.verified_by_accounts ?? undefined,
    verified_status: row.verified_status,
    created_at: row.created_at,
  })

  private mapPettyCash = (row: any): AccPettyCashVoucher => ({
    id: row.id,
    pcv_number: row.pcv_number,
    voucher_date: row.voucher_date,
    requesting_department: row.requesting_department,
    expense_category: row.expense_category,
    particulars: row.particulars,
    cash_memo_ref: row.cash_memo_ref ?? undefined,
    amount_pkr: Number(row.amount_pkr),
    requested_by: row.requested_by,
    approved_by: row.approved_by ?? undefined,
    received_by: row.received_by ?? undefined,
    status: row.status,
    created_at: row.created_at,
  })

  private mapTaxFiling = (row: any): AccTaxFiling => ({
    id: row.id,
    filing_period: row.filing_period,
    tax_type: row.tax_type,
    authority: row.authority,
    taxable_base_pkr: Number(row.taxable_base_pkr),
    output_tax_pkr: Number(row.output_tax_pkr),
    input_tax_pkr: Number(row.input_tax_pkr),
    net_tax_payable_pkr: Number(row.net_tax_payable_pkr),
    cpr_challan_ref: row.cpr_challan_ref ?? undefined,
    due_date: row.due_date,
    filed_date: row.filed_date ?? undefined,
    status: row.status,
    prepared_by: row.prepared_by,
    remarks: row.remarks ?? undefined,
    created_at: row.created_at,
    updated_at: row.updated_at,
  })
}
