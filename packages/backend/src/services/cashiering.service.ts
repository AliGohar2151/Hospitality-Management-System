import { DatabaseSync } from "node:sqlite"
import crypto from "node:crypto"
import {
  AllowanceAdjustmentType,
  AllowanceRebateVoucher,
  CashierShiftReport,
  FolioCategory,
  FolioTransaction,
  GuestFolio,
  PaidOutVoucher,
  PaymentMethod,
  ShiftType,
} from "@workspace/types"

export interface PostChargeInput {
  folio_id: string
  category: FolioCategory
  description: string
  amount: number
  voucher_reference?: string
  cashier_id: string
}

export interface PostPaymentInput {
  folio_id: string
  amount: number
  payment_method: PaymentMethod
  description?: string
  voucher_reference?: string
  cashier_id: string
}

export interface SettleFolioInput {
  folio_id: string
  settlement_payment_method: PaymentMethod
  cashier_id: string
  guest_signature_on_checkout?: string
}

export interface CreatePaidOutInput {
  voucher_type: "PAID_OUT" | "MISC_SERVICE_CHARGE"
  guest_name: string
  room_number: string
  service_description: string
  vendor_or_payee: string
  amount: number
  billing_instruction: "POST_TO_FOLIO" | "PAID_DIRECT_CASH"
  folio_id?: string
  disbursed_by_cashier: string
}

export interface CreateAllowanceInput {
  folio_id: string
  original_charge_reference: string
  original_amount: number
  adjustment_type: AllowanceAdjustmentType
  allowance_amount: number
  detailed_reason: string
  prepared_by_agent: string
  approved_by_manager: string
}

export interface CashierShiftReconciliationInput {
  date: string
  shift: ShiftType
  cashier_name: string
  drawer_starting_float: number
  actual_physical_drawer_count: number
  duty_manager_signoff: string
}

export class CashieringService {
  constructor(private db: DatabaseSync) {}

  getFolioById(id: string): GuestFolio | null {
    const row = this.db.prepare("SELECT * FROM guest_folios WHERE id = ?").get(id) as any
    if (!row) return null

    const folio = this.mapFolio(row)
    const txRows = this.db
      .prepare("SELECT * FROM folio_transactions WHERE folio_id = ? ORDER BY date_time ASC")
      .all(id) as any[]

    folio.transactions = txRows.map(this.mapTransaction)
    return folio
  }

  listFolios(): GuestFolio[] {
    const rows = this.db.prepare("SELECT * FROM guest_folios ORDER BY created_at DESC").all() as any[]
    return rows.map((r) => this.mapFolio(r))
  }

  getFolioByRoomId(roomId: string): GuestFolio | null {
    const row = this.db
      .prepare("SELECT * FROM guest_folios WHERE room_id = ? AND status = 'OPEN' ORDER BY created_at DESC LIMIT 1")
      .get(roomId) as any
    if (!row) {
      const anyRow = this.db
        .prepare("SELECT * FROM guest_folios WHERE room_id = ? ORDER BY created_at DESC LIMIT 1")
        .get(roomId) as any
      if (!anyRow) return null
      return this.getFolioById(anyRow.id)
    }
    return this.getFolioById(row.id)
  }

  getFolioByReservationId(reservationId: string): GuestFolio | null {
    const row = this.db.prepare("SELECT * FROM guest_folios WHERE reservation_id = ?").get(reservationId) as any
    if (!row) return null
    return this.getFolioById(row.id)
  }

  postCharge(input: PostChargeInput): FolioTransaction {
    const folio = this.getFolioById(input.folio_id)
    if (!folio) {
      throw new Error(`Folio '${input.folio_id}' not found.`)
    }
    if (folio.status === "SETTLED") {
      throw new Error(`Cannot post charges to already settled folio '${folio.folio_number}'.`)
    }

    const txId = crypto.randomUUID()
    const now = new Date().toISOString()

    this.db.exec("BEGIN TRANSACTION;")
    try {
      this.db
        .prepare(
          `INSERT INTO folio_transactions (
            id, folio_id, date_time, voucher_reference, category,
            description, type, amount, cashier_id, created_at
          ) VALUES (?, ?, ?, ?, ?, ?, 'DEBIT', ?, ?, ?)`
        )
        .run(
          txId,
          folio.id,
          now,
          input.voucher_reference || null,
          input.category,
          input.description,
          input.amount,
          input.cashier_id,
          now
        )

      this.recalculateFolioTotals(folio.id)
      this.db.exec("COMMIT;")
    } catch (err) {
      this.db.exec("ROLLBACK;")
      throw err
    }

    const txRow = this.db.prepare("SELECT * FROM folio_transactions WHERE id = ?").get(txId) as any
    return this.mapTransaction(txRow)
  }

  postPayment(input: PostPaymentInput): FolioTransaction {
    const folio = this.getFolioById(input.folio_id)
    if (!folio) {
      throw new Error(`Folio '${input.folio_id}' not found.`)
    }
    if (folio.status === "SETTLED") {
      throw new Error(`Folio '${folio.folio_number}' is already settled.`)
    }

    const txId = crypto.randomUUID()
    const now = new Date().toISOString()
    const desc = input.description || `Payment received via ${input.payment_method}`

    this.db.exec("BEGIN TRANSACTION;")
    try {
      this.db
        .prepare(
          `INSERT INTO folio_transactions (
            id, folio_id, date_time, voucher_reference, category,
            description, type, amount, cashier_id, payment_method, created_at
          ) VALUES (?, ?, ?, ?, 'PAYMENT', ?, 'CREDIT', ?, ?, ?, ?)`
        )
        .run(
          txId,
          folio.id,
          now,
          input.voucher_reference || null,
          desc,
          input.amount,
          input.cashier_id,
          input.payment_method,
          now
        )

      this.recalculateFolioTotals(folio.id)
      this.db.exec("COMMIT;")
    } catch (err) {
      this.db.exec("ROLLBACK;")
      throw err
    }

    const txRow = this.db.prepare("SELECT * FROM folio_transactions WHERE id = ?").get(txId) as any
    return this.mapTransaction(txRow)
  }

  settleFolio(input: SettleFolioInput): GuestFolio {
    const folio = this.getFolioById(input.folio_id)
    if (!folio) {
      throw new Error(`Folio '${input.folio_id}' not found.`)
    }
    if (folio.status === "SETTLED") {
      return folio
    }

    const now = new Date().toISOString()

    this.db.exec("BEGIN TRANSACTION;")
    try {
      // If there is an outstanding balance, post settlement payment
      if (folio.outstanding_balance > 0.001) {
        const txId = crypto.randomUUID()
        this.db
          .prepare(
            `INSERT INTO folio_transactions (
              id, folio_id, date_time, voucher_reference, category,
              description, type, amount, cashier_id, payment_method, created_at
            ) VALUES (?, ?, ?, 'SETTLE-FINAL', 'PAYMENT', 'Final Folio Settlement Payment', 'CREDIT', ?, ?, ?, ?)`
          )
          .run(
            txId,
            folio.id,
            now,
            folio.outstanding_balance,
            input.cashier_id,
            input.settlement_payment_method,
            now
          )
      }

      this.recalculateFolioTotals(folio.id)

      // Mark folio as SETTLED
      this.db
        .prepare(
          `UPDATE guest_folios SET 
            status = 'SETTLED',
            settled_at = ?,
            settlement_payment_method = ?,
            guest_signature_on_checkout = COALESCE(?, guest_signature_on_checkout),
            updated_at = ?
          WHERE id = ?`
        )
        .run(now, input.settlement_payment_method, input.guest_signature_on_checkout || null, now, folio.id)

      this.db.exec("COMMIT;")
    } catch (err) {
      this.db.exec("ROLLBACK;")
      throw err
    }

    return this.getFolioById(folio.id)!
  }

  // Form 3: Paid-Out & Miscellaneous Service Voucher
  createPaidOutVoucher(input: CreatePaidOutInput): PaidOutVoucher {
    const voucherNumber = `PO-${new Date().toISOString().slice(0, 10).replace(/-/g, "")}-${crypto.randomBytes(2).toString("hex").toUpperCase()}`
    const id = crypto.randomUUID()
    const now = new Date().toISOString()

    this.db.exec("BEGIN TRANSACTION;")
    try {
      this.db
        .prepare(
          `INSERT INTO paid_out_vouchers (
            id, voucher_number, voucher_type, date_time, guest_name,
            room_number, service_description, vendor_or_payee, amount,
            billing_instruction, folio_id, disbursed_by_cashier,
            guest_signature_acknowledged, created_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)`
        )
        .run(
          id,
          voucherNumber,
          input.voucher_type,
          now,
          input.guest_name,
          input.room_number,
          input.service_description,
          input.vendor_or_payee,
          input.amount,
          input.billing_instruction,
          input.folio_id || null,
          input.disbursed_by_cashier,
          now
        )

      // If posted to guest folio, record debit transaction
      if (input.billing_instruction === "POST_TO_FOLIO" && input.folio_id) {
        const txId = crypto.randomUUID()
        this.db
          .prepare(
            `INSERT INTO folio_transactions (
              id, folio_id, date_time, voucher_reference, category,
              description, type, amount, cashier_id, created_at
            ) VALUES (?, ?, ?, ?, 'TRANSPORT_PAIDOUT', ?, 'DEBIT', ?, ?, ?)`
          )
          .run(
            txId,
            input.folio_id,
            now,
            voucherNumber,
            `Paid-Out: ${input.service_description} (${input.vendor_or_payee})`,
            input.amount,
            input.disbursed_by_cashier,
            now
          )

        this.recalculateFolioTotals(input.folio_id)
      }

      this.db.exec("COMMIT;")
    } catch (err) {
      this.db.exec("ROLLBACK;")
      throw err
    }

    const row = this.db.prepare("SELECT * FROM paid_out_vouchers WHERE id = ?").get(id) as any
    return {
      id: row.id,
      voucher_number: row.voucher_number,
      voucher_type: row.voucher_type,
      date_time: row.date_time,
      guest_name: row.guest_name,
      room_number: row.room_number,
      service_description: row.service_description,
      vendor_or_payee: row.vendor_or_payee,
      amount: Number(row.amount),
      billing_instruction: row.billing_instruction,
      folio_id: row.folio_id || undefined,
      disbursed_by_cashier: row.disbursed_by_cashier,
      guest_signature_acknowledged: Boolean(row.guest_signature_acknowledged),
      created_at: row.created_at,
    }
  }

  // Form 4: Allowance / Rebate Voucher
  createAllowanceRebateVoucher(input: CreateAllowanceInput): AllowanceRebateVoucher {
    const folio = this.getFolioById(input.folio_id)
    if (!folio) {
      throw new Error(`Folio '${input.folio_id}' not found.`)
    }

    const roomRow = this.db.prepare("SELECT room_number FROM rooms WHERE id = ?").get(folio.room_id) as any
    const guestRow = this.db.prepare("SELECT full_name FROM guests WHERE id = ?").get(folio.guest_id) as any
    const roomNumber = roomRow ? roomRow.room_number : "Unknown"
    const guestName = guestRow ? guestRow.full_name : "Guest"

    const voucherNumber = `ALW-${new Date().toISOString().slice(0, 10).replace(/-/g, "")}-${crypto.randomBytes(2).toString("hex").toUpperCase()}`
    const id = crypto.randomUUID()
    const now = new Date().toISOString()

    this.db.exec("BEGIN TRANSACTION;")
    try {
      this.db
        .prepare(
          `INSERT INTO allowance_rebate_vouchers (
            id, voucher_number, date, guest_name, room_number,
            folio_id, original_charge_reference, original_amount,
            adjustment_type, allowance_amount, detailed_reason,
            prepared_by_agent, approved_by_manager, created_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
        )
        .run(
          id,
          voucherNumber,
          now.slice(0, 10),
          guestName,
          roomNumber,
          folio.id,
          input.original_charge_reference,
          input.original_amount,
          input.adjustment_type,
          input.allowance_amount,
          input.detailed_reason,
          input.prepared_by_agent,
          input.approved_by_manager,
          now
        )

      // Post CREDIT transaction to folio
      const txId = crypto.randomUUID()
      this.db
        .prepare(
          `INSERT INTO folio_transactions (
            id, folio_id, date_time, voucher_reference, category,
            description, type, amount, cashier_id, created_at
          ) VALUES (?, ?, ?, ?, 'ALLOWANCE_REBATE', ?, 'CREDIT', ?, ?, ?)`
        )
        .run(
          txId,
          folio.id,
          now,
          voucherNumber,
          `Allowance (${input.adjustment_type}): ${input.detailed_reason}`,
          input.allowance_amount,
          input.prepared_by_agent,
          now
        )

      this.recalculateFolioTotals(folio.id)
      this.db.exec("COMMIT;")
    } catch (err) {
      this.db.exec("ROLLBACK;")
      throw err
    }

    const row = this.db.prepare("SELECT * FROM allowance_rebate_vouchers WHERE id = ?").get(id) as any
    return {
      id: row.id,
      voucher_number: row.voucher_number,
      date: row.date,
      guest_name: row.guest_name,
      room_number: row.room_number,
      folio_id: row.folio_id,
      original_charge_reference: row.original_charge_reference,
      original_amount: Number(row.original_amount),
      adjustment_type: row.adjustment_type,
      allowance_amount: Number(row.allowance_amount),
      detailed_reason: row.detailed_reason,
      prepared_by_agent: row.prepared_by_agent,
      approved_by_manager: row.approved_by_manager,
      created_at: row.created_at,
    }
  }

  // Form 2: Cashier's Shift Report (Cash Sheet)
  generateCashierShiftReport(input: CashierShiftReconciliationInput): CashierShiftReport {
    // 1. Calculate shift collections from transactions
    const startOfDay = `${input.date}T00:00:00.000Z`
    const endOfDay = `${input.date}T23:59:59.999Z`

    const cashRow = this.db
      .prepare(
        `SELECT COALESCE(SUM(amount), 0) as total 
         FROM folio_transactions 
         WHERE type = 'CREDIT' 
           AND payment_method = 'CASH' 
           AND date_time BETWEEN ? AND ?`
      )
      .get(startOfDay, endOfDay) as any

    const ccRow = this.db
      .prepare(
        `SELECT COALESCE(SUM(amount), 0) as total 
         FROM folio_transactions 
         WHERE type = 'CREDIT' 
           AND payment_method = 'CREDIT_CARD' 
           AND date_time BETWEEN ? AND ?`
      )
      .get(startOfDay, endOfDay) as any

    const paidOutRow = this.db
      .prepare(
        `SELECT COALESCE(SUM(amount), 0) as total 
         FROM paid_out_vouchers 
         WHERE date_time BETWEEN ? AND ?`
      )
      .get(startOfDay, endOfDay) as any

    const totalCashCollected = Number(cashRow.total)
    const totalCreditCardSettlements = Number(ccRow.total)
    const totalForeignCurrencyExchange = 0.0
    const totalPaidOutVouchers = Number(paidOutRow.total)

    // Expected Drawer Balance = Starting Float + Cash Collected - Paid-Outs
    const expectedDrawerBalance = input.drawer_starting_float + totalCashCollected - totalPaidOutVouchers
    const overShortVariance = input.actual_physical_drawer_count - expectedDrawerBalance

    const id = crypto.randomUUID()
    const now = new Date().toISOString()

    this.db
      .prepare(
        `INSERT INTO cashier_shift_reports (
          id, date, shift, cashier_name, drawer_starting_float,
          total_cash_collected, total_credit_card_settlements,
          total_foreign_currency_exchange, total_paid_out_vouchers,
          expected_drawer_balance, actual_physical_drawer_count,
          over_short_variance, cashier_signed, duty_manager_signoff, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)`
      )
      .run(
        id,
        input.date,
        input.shift,
        input.cashier_name,
        input.drawer_starting_float,
        totalCashCollected,
        totalCreditCardSettlements,
        totalForeignCurrencyExchange,
        totalPaidOutVouchers,
        expectedDrawerBalance,
        input.actual_physical_drawer_count,
        overShortVariance,
        input.duty_manager_signoff,
        now
      )

    const reportRow = this.db.prepare("SELECT * FROM cashier_shift_reports WHERE id = ?").get(id) as any
    return {
      id: reportRow.id,
      date: reportRow.date,
      shift: reportRow.shift,
      cashier_name: reportRow.cashier_name,
      drawer_starting_float: Number(reportRow.drawer_starting_float),
      total_cash_collected: Number(reportRow.total_cash_collected),
      total_credit_card_settlements: Number(reportRow.total_credit_card_settlements),
      total_foreign_currency_exchange: Number(reportRow.total_foreign_currency_exchange),
      total_paid_out_vouchers: Number(reportRow.total_paid_out_vouchers),
      expected_drawer_balance: Number(reportRow.expected_drawer_balance),
      actual_physical_drawer_count: Number(reportRow.actual_physical_drawer_count),
      over_short_variance: Number(reportRow.over_short_variance),
      cashier_signed: Boolean(reportRow.cashier_signed),
      duty_manager_signoff: reportRow.duty_manager_signoff,
      created_at: reportRow.created_at,
    }
  }

  private recalculateFolioTotals(folioId: string) {
    const debitsRow = this.db
      .prepare("SELECT COALESCE(SUM(amount), 0) as total FROM folio_transactions WHERE folio_id = ? AND type = 'DEBIT'")
      .get(folioId) as any

    const creditsRow = this.db
      .prepare("SELECT COALESCE(SUM(amount), 0) as total FROM folio_transactions WHERE folio_id = ? AND type = 'CREDIT'")
      .get(folioId) as any

    const totalCharges = Number(debitsRow.total)
    const totalCredits = Number(creditsRow.total)
    const outstandingBalance = totalCharges - totalCredits
    const now = new Date().toISOString()

    this.db
      .prepare(
        `UPDATE guest_folios SET 
          total_charges = ?,
          total_credits = ?,
          outstanding_balance = ?,
          updated_at = ?
        WHERE id = ?`
      )
      .run(totalCharges, totalCredits, outstandingBalance, now, folioId)
  }

  private mapFolio(row: any): GuestFolio {
    return {
      id: row.id,
      folio_number: row.folio_number,
      reservation_id: row.reservation_id,
      guest_id: row.guest_id,
      room_id: row.room_id,
      cashier_id: row.cashier_id,
      status: row.status,
      total_charges: Number(row.total_charges),
      total_credits: Number(row.total_credits),
      outstanding_balance: Number(row.outstanding_balance),
      settled_at: row.settled_at || undefined,
      settlement_payment_method: row.settlement_payment_method || undefined,
      guest_signature_on_checkout: row.guest_signature_on_checkout || undefined,
      created_at: row.created_at,
      updated_at: row.updated_at,
    }
  }

  private mapTransaction(row: any): FolioTransaction {
    return {
      id: row.id,
      folio_id: row.folio_id,
      date_time: row.date_time,
      voucher_reference: row.voucher_reference || undefined,
      category: row.category,
      description: row.description,
      type: row.type,
      amount: Number(row.amount),
      cashier_id: row.cashier_id,
      payment_method: row.payment_method || undefined,
      created_at: row.created_at,
    }
  }
}
