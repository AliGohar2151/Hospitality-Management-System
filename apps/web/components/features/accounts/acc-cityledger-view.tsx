"use client"

import * as React from "react"
import { Card, CardTitle, CardDescription } from "@workspace/ui/components/card"
import { Badge } from "@workspace/ui/components/badge"
import { Button } from "@workspace/ui/components/button"
import { Input } from "@workspace/ui/components/input"
import { Label } from "@workspace/ui/components/label"
import { Textarea } from "@workspace/ui/components/textarea"
import { Checkbox } from "@workspace/ui/components/checkbox"
import { Tabs, TabsList, TabsTrigger } from "@workspace/ui/components/tabs"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@workspace/ui/components/dialog"
import {
  DataTable,
  DataTableColumnHeader,
  DataTableRowActions,
  createSelectColumn,
} from "@/components/shared/data-table"
import { AppSelect, type SelectOption } from "@/components/shared/app-select"
import type { ColumnDef } from "@tanstack/react-table"
import type {
  AccBtcBillingScope,
  AccBtcInvoice,
  AccFinanceSummary,
  AccPaymentMode,
  AccPaymentVoucher,
  AccPaymentVoucherStatus,
} from "@workspace/types"
import { formatPKR } from "@/lib/utils/currency"
import {
  Building2,
  AlertTriangle,
  Wallet,
  FileCheck2,
  Plus,
  CreditCard,
  CheckCircle2,
  Banknote,
} from "lucide-react"

interface AccCityLedgerViewProps {
  summary: AccFinanceSummary | null
  btcInvoices: AccBtcInvoice[]
  paymentVouchers: AccPaymentVoucher[]
  onCreateBtcInvoice: (payload: any) => Promise<void>
  onRecordBtcPayment: (
    id: string,
    payload: { amount_pkr: number; payment_reference: string }
  ) => Promise<void>
  onCreatePaymentVoucher: (payload: any) => Promise<void>
  onUpdateVoucherStatus: (
    id: string,
    payload: {
      status: AccPaymentVoucherStatus
      audited_by?: string
      approved_by?: string
      cheque_ibft_ref?: string
    }
  ) => Promise<void>
}

const SCOPE_OPTIONS: SelectOption[] = [
  { value: "ROOM_ONLY", label: "Room Only" },
  { value: "ROOM_AND_MEALS", label: "Room + Meals" },
  { value: "ALL_INCLUSIVE", label: "All-Inclusive" },
  { value: "COURSE_EVENT", label: "Course / Event" },
]

const PAYMENT_MODE_OPTIONS: SelectOption[] = [
  { value: "IBFT", label: "IBFT Transfer" },
  { value: "CHEQUE", label: "Cross Cheque / Pay Order" },
  { value: "CASH", label: "Cash" },
]

export function AccCityLedgerView({
  summary,
  btcInvoices,
  paymentVouchers,
  onCreateBtcInvoice,
  onRecordBtcPayment,
  onCreatePaymentVoucher,
  onUpdateVoucherStatus,
}: AccCityLedgerViewProps) {
  const [activeTab, setActiveTab] = React.useState<"ar" | "ap">("ar")
  const [isBtcOpen, setIsBtcOpen] = React.useState(false)
  const [payTarget, setPayTarget] = React.useState<AccBtcInvoice | null>(null)
  const [isPvOpen, setIsPvOpen] = React.useState(false)
  const [disburseTarget, setDisburseTarget] =
    React.useState<AccPaymentVoucher | null>(null)
  const [isSubmitting, setIsSubmitting] = React.useState(false)

  // BTC Create Form
  const [sponsoringOrg, setSponsoringOrg] = React.useState("")
  const [cityLedgerAcc, setCityLedgerAcc] = React.useState("CL-PAF-04")
  const [authLetterRef, setAuthLetterRef] = React.useState("")
  const [attentionOfficer, setAttentionOfficer] = React.useState("")
  const [billingAddress, setBillingAddress] = React.useState("")
  const [billingScope, setBillingScope] =
    React.useState<AccBtcBillingScope>("ALL_INCLUSIVE")
  const [dueDate, setDueDate] = React.useState(
    new Date(Date.now() + 15 * 86400000).toISOString().slice(0, 10)
  )
  const [guestName, setGuestName] = React.useState("")
  const [roomNumber, setRoomNumber] = React.useState("")
  const [stayPeriod, setStayPeriod] = React.useState("3 Nights")
  const [roomRent, setRoomRent] = React.useState("120000")
  const [fbMess, setFbMess] = React.useState("25000")
  const [advDeposit, setAdvDeposit] = React.useState("0")
  const [hasAuth, setHasAuth] = React.useState(true)
  const [hasGrc, setHasGrc] = React.useState(true)
  const [hasFolio, setHasFolio] = React.useState(true)

  // BTC Payment Form
  const [payAmount, setPayAmount] = React.useState("0")
  const [payRef, setPayRef] = React.useState("")

  // Payment Voucher Form
  const [payeeName, setPayeeName] = React.useState("")
  const [budgetCode, setBudgetCode] = React.useState("EXP-5102 (Kitchen Rations)")
  const [pvMode, setPvMode] = React.useState<AccPaymentMode>("IBFT")
  const [ntnCnic, setNtnCnic] = React.useState("")
  const [invGrnRef, setInvGrnRef] = React.useState("")
  const [pvDesc, setPvDesc] = React.useState("")
  const [grossAmt, setGrossAmt] = React.useState("100000")
  const [gstAmt, setGstAmt] = React.useState("15000")
  const [whtRate, setWhtRate] = React.useState("4.5")
  const [retentionAmt, setRetentionAmt] = React.useState("0")
  const [poMatched, setPoMatched] = React.useState(true)
  const [grnMatched, setGrnMatched] = React.useState(true)
  const [invMatched, setInvMatched] = React.useState(true)

  // Disburse Ref
  const [disburseRef, setDisburseRef] = React.useState("")

  const pvLiveWht = Math.round(
    (Math.max(0, Number(grossAmt) || 0) * Math.max(0, Number(whtRate) || 0)) / 100
  )
  const pvLiveNet = Math.max(
    0,
    (Number(grossAmt) || 0) +
      (Number(gstAmt) || 0) -
      pvLiveWht -
      (Number(retentionAmt) || 0)
  )

  const handleCreateBtc = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!sponsoringOrg.trim() || !authLetterRef.trim() || !guestName.trim()) return
    setIsSubmitting(true)
    try {
      const rRent = Number(roomRent) || 0
      const fb = Number(fbMess) || 0
      await onCreateBtcInvoice({
        city_ledger_account: cityLedgerAcc.trim(),
        due_date: dueDate,
        sponsoring_org: sponsoringOrg.trim(),
        authority_letter_ref: authLetterRef.trim(),
        attention_officer: attentionOfficer.trim() || undefined,
        billing_address: billingAddress.trim() || undefined,
        billing_scope: billingScope,
        has_authority_letter: hasAuth,
        has_signed_grc: hasGrc,
        has_signed_folio: hasFolio,
        advance_deposit_pkr: Number(advDeposit) || 0,
        prepared_by: "Accounts Receivable Desk",
        lines: [
          {
            folio_number: `FL-${new Date().getFullYear()}-${roomNumber || "GRP"}`,
            guest_name: guestName.trim(),
            room_number: roomNumber.trim() || "TBD",
            stay_period: stayPeriod.trim() || "1 Night",
            room_rent_pkr: rRent,
            fb_mess_pkr: fb,
            total_pkr: rRent + fb,
          },
        ],
      })
      setIsBtcOpen(false)
      setSponsoringOrg("")
      setAuthLetterRef("")
      setGuestName("")
      setRoomNumber("")
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleRecordPay = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!payTarget || !payRef.trim()) return
    setIsSubmitting(true)
    try {
      await onRecordBtcPayment(payTarget.id, {
        amount_pkr: Number(payAmount) || 0,
        payment_reference: payRef.trim(),
      })
      setPayTarget(null)
      setPayRef("")
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleCreatePv = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!payeeName.trim() || !invGrnRef.trim() || !pvDesc.trim()) return
    setIsSubmitting(true)
    try {
      await onCreatePaymentVoucher({
        account_budget_code: budgetCode.trim(),
        payment_mode: pvMode,
        payee_name: payeeName.trim(),
        ntn_cnic: ntnCnic.trim() || undefined,
        invoice_grn_ref: invGrnRef.trim(),
        description: pvDesc.trim(),
        po_matched: poMatched,
        grn_matched: grnMatched,
        tax_invoice_matched: invMatched,
        gross_amount_pkr: Number(grossAmt) || 0,
        gst_pst_pkr: Number(gstAmt) || 0,
        wht_rate_pct: Number(whtRate) || 0,
        advance_retention_pkr: Number(retentionAmt) || 0,
        prepared_by: "Accounts Payable Clerk",
      })
      setIsPvOpen(false)
      setPayeeName("")
      setInvGrnRef("")
      setPvDesc("")
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleDisbursePv = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!disburseTarget) return
    setIsSubmitting(true)
    try {
      await onUpdateVoucherStatus(disburseTarget.id, {
        status: "DISBURSED",
        cheque_ibft_ref: disburseRef.trim() || undefined,
        approved_by: "OIC Finance",
      })
      setDisburseTarget(null)
      setDisburseRef("")
    } finally {
      setIsSubmitting(false)
    }
  }

  const btcColumns: ColumnDef<AccBtcInvoice>[] = React.useMemo(
    () => [
      createSelectColumn<AccBtcInvoice>(),
      {
        accessorKey: "invoice_number",
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Invoice #" />
        ),
        cell: ({ row }) => (
          <div>
            <div className="font-mono text-xs font-semibold">
              {row.original.invoice_number}
            </div>
            <div className="text-[11px] text-muted-foreground">
              {row.original.city_ledger_account} • Due {row.original.due_date}
            </div>
          </div>
        ),
      },
      {
        accessorKey: "sponsoring_org",
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Sponsoring Org & Authority" />
        ),
        cell: ({ row }) => (
          <div className="max-w-md space-y-0.5">
            <div className="text-xs font-medium">{row.original.sponsoring_org}</div>
            <div className="text-[11px] text-muted-foreground">
              Ref: {row.original.authority_letter_ref} •{" "}
              {row.original.billing_scope.replace(/_/g, " ")}
            </div>
          </div>
        ),
      },
      {
        accessorKey: "net_receivable_pkr",
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Net Billed" />
        ),
        cell: ({ row }) => (
          <div className="font-mono text-xs">
            <div className="font-semibold">
              {formatPKR(row.original.net_receivable_pkr)}
            </div>
            <div className="text-[11px] text-muted-foreground">
              Paid: {formatPKR(row.original.paid_amount_pkr)}
            </div>
          </div>
        ),
      },
      {
        accessorKey: "balance_due_pkr",
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Balance Due" />
        ),
        cell: ({ row }) => (
          <span
            className={`font-mono text-xs font-semibold ${
              row.original.balance_due_pkr > 0
                ? "text-amber-600 dark:text-amber-400"
                : "text-emerald-600 dark:text-emerald-400"
            }`}
          >
            {formatPKR(row.original.balance_due_pkr)}
          </span>
        ),
      },
      {
        accessorKey: "status",
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Status" />
        ),
        cell: ({ row }) => {
          const st = row.original.status
          return (
            <Badge
              variant="outline"
              className={`rounded-full text-[10px] font-semibold ${
                st === "PAID"
                  ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                  : st === "OVERDUE"
                  ? "border-rose-500/40 bg-rose-500/10 text-rose-600 dark:text-rose-400"
                  : st === "PARTIAL"
                  ? "border-sky-500/40 bg-sky-500/10 text-sky-600 dark:text-sky-400"
                  : "border-amber-500/40 bg-amber-500/10 text-amber-600 dark:text-amber-400"
              }`}
            >
              {st}
            </Badge>
          )
        },
        filterFn: (row, id, value: string[]) => value.includes(row.getValue(id)),
      },
      {
        id: "actions",
        header: () => <span className="sr-only">Actions</span>,
        cell: ({ row }) =>
          row.original.balance_due_pkr > 0 ? (
            <div className="flex justify-end">
              <Button
                size="sm"
                onClick={() => {
                  setPayTarget(row.original)
                  setPayAmount(String(row.original.balance_due_pkr))
                  setPayRef("")
                }}
                className="h-7 px-3 rounded-full text-xs gap-1 cursor-pointer"
              >
                <CreditCard className="size-3" /> Record Payment
              </Button>
            </div>
          ) : null,
      },
    ],
    []
  )

  const pvColumns: ColumnDef<AccPaymentVoucher>[] = React.useMemo(
    () => [
      createSelectColumn<AccPaymentVoucher>(),
      {
        accessorKey: "voucher_number",
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Voucher #" />
        ),
        cell: ({ row }) => (
          <div>
            <div className="font-mono text-xs font-semibold">
              {row.original.voucher_number}
            </div>
            <div className="text-[11px] text-muted-foreground">
              {row.original.voucher_date} • {row.original.payment_mode}
            </div>
          </div>
        ),
      },
      {
        accessorKey: "payee_name",
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Payee & 3-Way Match" />
        ),
        cell: ({ row }) => (
          <div className="max-w-md space-y-0.5">
            <div className="text-xs font-medium">{row.original.payee_name}</div>
            <div className="text-[11px] text-muted-foreground">
              {row.original.account_budget_code} • {row.original.invoice_grn_ref}
            </div>
            <div className="flex items-center gap-1 text-[10px]">
              {row.original.po_matched &&
              row.original.grn_matched &&
              row.original.tax_invoice_matched ? (
                <span className="text-emerald-600 dark:text-emerald-400 font-medium">
                  3-Way Matched (PO + GRN + Tax Inv)
                </span>
              ) : (
                <span className="text-amber-600 dark:text-amber-400 font-medium">
                  Partial Match Check
                </span>
              )}
            </div>
          </div>
        ),
      },
      {
        accessorKey: "wht_amount_pkr",
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Gross / WHT" />
        ),
        cell: ({ row }) => (
          <div className="font-mono text-xs">
            <div>Gross: {formatPKR(row.original.gross_amount_pkr)}</div>
            <div className="text-[11px] text-muted-foreground">
              GST +{formatPKR(row.original.gst_pst_pkr)} • WHT -
              {formatPKR(row.original.wht_amount_pkr)}
            </div>
          </div>
        ),
      },
      {
        accessorKey: "net_payable_pkr",
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Net Payable" />
        ),
        cell: ({ row }) => (
          <span className="font-mono text-xs font-semibold">
            {formatPKR(row.original.net_payable_pkr)}
          </span>
        ),
      },
      {
        accessorKey: "status",
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Status" />
        ),
        cell: ({ row }) => {
          const st = row.original.status
          return (
            <Badge
              variant="outline"
              className={`rounded-full text-[10px] font-semibold ${
                st === "DISBURSED"
                  ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                  : st === "APPROVED"
                  ? "border-sky-500/40 bg-sky-500/10 text-sky-600 dark:text-sky-400"
                  : "border-amber-500/40 bg-amber-500/10 text-amber-600 dark:text-amber-400"
              }`}
            >
              {st.replace("_", " ")}
            </Badge>
          )
        },
        filterFn: (row, id, value: string[]) => value.includes(row.getValue(id)),
      },
      {
        id: "actions",
        header: () => <span className="sr-only">Actions</span>,
        cell: ({ row }) => (
          <DataTableRowActions
            row={row.original}
            actions={[
              {
                label: "Pre-Audit & Approve",
                icon: CheckCircle2,
                hidden: (v) => v.status !== "PENDING_AUDIT",
                onClick: (v) =>
                  onUpdateVoucherStatus(v.id, {
                    status: "APPROVED",
                    audited_by: "Internal Audit Officer",
                    approved_by: "OIC Finance",
                  }),
              },
              {
                label: "Disburse Payment",
                icon: Banknote,
                hidden: (v) => v.status === "DISBURSED",
                onClick: (v) => {
                  setDisburseTarget(v)
                  setDisburseRef(v.cheque_ibft_ref || "")
                },
              },
            ]}
          />
        ),
      },
    ],
    [onUpdateVoucherStatus]
  )

  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="p-4 rounded-3xl border shadow-xs flex items-start justify-between">
          <div className="space-y-1">
            <p className="text-xs font-medium text-muted-foreground">
              City Ledger AR Balance
            </p>
            <p className="text-2xl font-bold font-heading">
              {formatPKR(summary?.total_ar_outstanding_pkr ?? 0)}
            </p>
            <p className="text-[11px] text-muted-foreground">
              {summary?.open_ar_count ?? 0} open • Collected{" "}
              {formatPKR(summary?.total_ar_collected_pkr ?? 0)}
            </p>
          </div>
          <div className="size-10 rounded-2xl bg-sky-500/10 flex items-center justify-center text-sky-600 dark:text-sky-400">
            <Building2 className="size-5" />
          </div>
        </Card>

        <Card className="p-4 rounded-3xl border shadow-xs flex items-start justify-between">
          <div className="space-y-1">
            <p className="text-xs font-medium text-muted-foreground">
              Overdue BTC Invoices
            </p>
            <p className="text-2xl font-bold font-heading text-rose-600 dark:text-rose-400">
              {summary?.overdue_ar_count ?? 0}
            </p>
            <p className="text-[11px] text-muted-foreground">
              Past 15-day remittance due date
            </p>
          </div>
          <div className="size-10 rounded-2xl bg-rose-500/10 flex items-center justify-center text-rose-600 dark:text-rose-400">
            <AlertTriangle className="size-5" />
          </div>
        </Card>

        <Card className="p-4 rounded-3xl border shadow-xs flex items-start justify-between">
          <div className="space-y-1">
            <p className="text-xs font-medium text-muted-foreground">
              AP Vouchers Disbursed
            </p>
            <p className="text-2xl font-bold font-heading text-emerald-600 dark:text-emerald-400">
              {formatPKR(summary?.total_ap_disbursed_pkr ?? 0)}
            </p>
            <p className="text-[11px] text-muted-foreground">
              {summary?.pending_ap_count ?? 0} vouchers pending audit/payment
            </p>
          </div>
          <div className="size-10 rounded-2xl bg-emerald-500/10 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
            <FileCheck2 className="size-5" />
          </div>
        </Card>

        <Card className="p-4 rounded-3xl border shadow-xs flex items-start justify-between">
          <div className="space-y-1">
            <p className="text-xs font-medium text-muted-foreground">
              Open Guest Folios AR
            </p>
            <p className="text-2xl font-bold font-heading">
              {formatPKR(summary?.open_guest_folios_balance_pkr ?? 0)}
            </p>
            <p className="text-[11px] text-muted-foreground">
              In-house active folio balance
            </p>
          </div>
          <div className="size-10 rounded-2xl bg-amber-500/10 flex items-center justify-center text-amber-600 dark:text-amber-400">
            <Wallet className="size-5" />
          </div>
        </Card>
      </div>

      {/* Tabs + Primary Action */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <Tabs
          value={activeTab}
          onValueChange={(v) => setActiveTab(v as "ar" | "ap")}
          className="w-auto"
        >
          <TabsList className="h-9 p-1 bg-muted/80 border border-border/40 rounded-full">
            <TabsTrigger
              value="ar"
              className="text-xs font-semibold gap-1.5 px-4 rounded-full cursor-pointer"
            >
              <Building2 className="size-3.5" />
              City Ledger &amp; BTC Invoices ({btcInvoices.length})
            </TabsTrigger>
            <TabsTrigger
              value="ap"
              className="text-xs font-semibold gap-1.5 px-4 rounded-full cursor-pointer"
            >
              <FileCheck2 className="size-3.5" />
              Vendor Payment Vouchers ({paymentVouchers.length})
            </TabsTrigger>
          </TabsList>
        </Tabs>

        <div>
          {activeTab === "ar" ? (
            <Button
              type="button"
              onClick={() => setIsBtcOpen(true)}
              className="rounded-full text-xs font-bold gap-1.5 cursor-pointer"
            >
              <Plus className="size-4" /> Issue BTC Invoice
            </Button>
          ) : (
            <Button
              type="button"
              onClick={() => setIsPvOpen(true)}
              className="rounded-full text-xs font-bold gap-1.5 cursor-pointer"
            >
              <Plus className="size-4" /> Create Payment Voucher
            </Button>
          )}
        </div>
      </div>

      {activeTab === "ar" && (
        <Card className="p-4 sm:p-5 rounded-3xl border shadow-xs space-y-4">
          <div>
            <CardTitle className="text-base font-semibold">
              Corporate &amp; Directorate Bill-to-Company (BTC) Ledger
            </CardTitle>
            <CardDescription className="text-xs">
              Manages official credit billing schedules, supporting folio/GRC checks, and partial or full IBFT/Cheque collections.
            </CardDescription>
          </div>
          <DataTable
            columns={btcColumns}
            data={btcInvoices}
            searchPlaceholder="Search invoice #, sponsoring org, authority ref..."
            facetedFilters={[
              {
                columnId: "status",
                title: "Status",
                options: [
                  { label: "Issued", value: "ISSUED" },
                  { label: "Partial", value: "PARTIAL" },
                  { label: "Overdue", value: "OVERDUE" },
                  { label: "Paid", value: "PAID" },
                ],
              },
            ]}
            emptyMessage="No BTC / City Ledger invoices issued yet."
            pageSize={10}
          />
        </Card>
      )}

      {activeTab === "ap" && (
        <Card className="p-4 sm:p-5 rounded-3xl border shadow-xs space-y-4">
          <div>
            <CardTitle className="text-base font-semibold">
              Accounts Payable &amp; 3-Way Match Disbursements
            </CardTitle>
            <CardDescription className="text-xs">
              Verifies Purchase Order, GRN, and Supplier Tax Invoice with automatic GST/PST &amp; WHT Income Tax computation.
            </CardDescription>
          </div>
          <DataTable
            columns={pvColumns}
            data={paymentVouchers}
            searchPlaceholder="Search voucher #, vendor payee, GRN ref..."
            facetedFilters={[
              {
                columnId: "status",
                title: "Approval Status",
                options: [
                  { label: "Pending Audit", value: "PENDING_AUDIT" },
                  { label: "Approved", value: "APPROVED" },
                  { label: "Disbursed", value: "DISBURSED" },
                ],
              },
            ]}
            emptyMessage="No vendor payment vouchers logged yet."
            pageSize={10}
          />
        </Card>
      )}

      {/* Modal: Issue BTC Invoice */}
      <Dialog open={isBtcOpen} onOpenChange={setIsBtcOpen}>
        <DialogContent className="sm:max-w-lg rounded-3xl">
          <DialogHeader>
            <DialogTitle>Issue City Ledger / BTC Invoice</DialogTitle>
            <DialogDescription className="text-xs">
              15% Sales Tax applies automatically to total Room Rent + F&amp;B / Messing charges less advance deposit.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreateBtc} className="space-y-3.5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs">Sponsoring Organization *</Label>
                <Input
                  value={sponsoringOrg}
                  onChange={(e) => setSponsoringOrg(e.target.value)}
                  placeholder="e.g. NASTP Aerospace Directorate"
                  className="rounded-full"
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">City Ledger Account # *</Label>
                <Input
                  value={cityLedgerAcc}
                  onChange={(e) => setCityLedgerAcc(e.target.value)}
                  className="rounded-full"
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs">Authority Letter / LPO Ref *</Label>
                <Input
                  value={authLetterRef}
                  onChange={(e) => setAuthLetterRef(e.target.value)}
                  placeholder="e.g. LPO-NASTP-2026-89"
                  className="rounded-full"
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Payment Due Date *</Label>
                <Input
                  type="date"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  className="rounded-full"
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs">Authorized Billing Scope</Label>
                <AppSelect
                  value={billingScope}
                  onValueChange={(v) => setBillingScope(v as AccBtcBillingScope)}
                  options={SCOPE_OPTIONS}
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Attention Officer</Label>
                <Input
                  value={attentionOfficer}
                  onChange={(e) => setAttentionOfficer(e.target.value)}
                  className="rounded-full"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs">Guest / Delegation *</Label>
                <Input
                  value={guestName}
                  onChange={(e) => setGuestName(e.target.value)}
                  className="rounded-full"
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Room(s)</Label>
                <Input
                  value={roomNumber}
                  onChange={(e) => setRoomNumber(e.target.value)}
                  placeholder="e.g. 201, 202"
                  className="rounded-full"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Stay Period</Label>
                <Input
                  value={stayPeriod}
                  onChange={(e) => setStayPeriod(e.target.value)}
                  className="rounded-full"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs">Room Rent (PKR)</Label>
                <Input
                  type="number"
                  min={0}
                  value={roomRent}
                  onChange={(e) => setRoomRent(e.target.value)}
                  className="rounded-full"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">F&amp;B / Mess (PKR)</Label>
                <Input
                  type="number"
                  min={0}
                  value={fbMess}
                  onChange={(e) => setFbMess(e.target.value)}
                  className="rounded-full"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Less Advance (PKR)</Label>
                <Input
                  type="number"
                  min={0}
                  value={advDeposit}
                  onChange={(e) => setAdvDeposit(e.target.value)}
                  className="rounded-full"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs">Billing Address</Label>
              <Input
                value={billingAddress}
                onChange={(e) => setBillingAddress(e.target.value)}
                className="rounded-full"
              />
            </div>

            <div className="flex flex-wrap gap-4 p-3 rounded-2xl border bg-muted/30">
              <label className="flex items-center gap-2 text-xs cursor-pointer">
                <Checkbox
                  checked={hasAuth}
                  onCheckedChange={(c) => setHasAuth(c === true)}
                />
                Authority Letter Attached
              </label>
              <label className="flex items-center gap-2 text-xs cursor-pointer">
                <Checkbox
                  checked={hasGrc}
                  onCheckedChange={(c) => setHasGrc(c === true)}
                />
                Signed e-GRC
              </label>
              <label className="flex items-center gap-2 text-xs cursor-pointer">
                <Checkbox
                  checked={hasFolio}
                  onCheckedChange={(c) => setHasFolio(c === true)}
                />
                Signed Folio
              </label>
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsBtcOpen(false)}
                className="rounded-full text-xs"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={isSubmitting}
                className="rounded-full text-xs font-bold"
              >
                {isSubmitting ? "Issuing..." : "Issue BTC Invoice"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Modal: Record BTC Payment */}
      <Dialog
        open={!!payTarget}
        onOpenChange={(open) => !open && setPayTarget(null)}
      >
        <DialogContent className="sm:max-w-md rounded-3xl">
          <DialogHeader>
            <DialogTitle>Record City Ledger Collection</DialogTitle>
            <DialogDescription className="text-xs">
              {payTarget?.invoice_number} • Balance Due:{" "}
              {formatPKR(payTarget?.balance_due_pkr ?? 0)}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleRecordPay} className="space-y-4">
            <div className="space-y-1.5">
              <Label className="text-xs">Amount Received (PKR) *</Label>
              <Input
                type="number"
                min={1}
                max={payTarget?.balance_due_pkr ?? undefined}
                value={payAmount}
                onChange={(e) => setPayAmount(e.target.value)}
                className="rounded-full"
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Cheque / Pay Order / IBFT Reference *</Label>
              <Input
                value={payRef}
                onChange={(e) => setPayRef(e.target.value)}
                placeholder="e.g. IBFT-HBL-448102"
                className="rounded-full"
                required
              />
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setPayTarget(null)}
                className="rounded-full text-xs"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={isSubmitting}
                className="rounded-full text-xs font-bold"
              >
                {isSubmitting ? "Posting..." : "Post Collection"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Modal: Create Vendor Payment Voucher */}
      <Dialog open={isPvOpen} onOpenChange={setIsPvOpen}>
        <DialogContent className="sm:max-w-lg rounded-3xl">
          <DialogHeader>
            <DialogTitle>Create Vendor Payment Voucher</DialogTitle>
            <DialogDescription className="text-xs">
              3-way match verification with GST/PST and Withholding Income Tax (WHT) calculation.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreatePv} className="space-y-3.5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs">Payee / Vendor Name *</Label>
                <Input
                  value={payeeName}
                  onChange={(e) => setPayeeName(e.target.value)}
                  className="rounded-full"
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Account / Budget Code *</Label>
                <Input
                  value={budgetCode}
                  onChange={(e) => setBudgetCode(e.target.value)}
                  className="rounded-full"
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs">Payment Mode</Label>
                <AppSelect
                  value={pvMode}
                  onValueChange={(v) => setPvMode(v as AccPaymentMode)}
                  options={PAYMENT_MODE_OPTIONS}
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Invoice &amp; GRN Ref *</Label>
                <Input
                  value={invGrnRef}
                  onChange={(e) => setInvGrnRef(e.target.value)}
                  placeholder="INV-102 / GRN-45"
                  className="rounded-full"
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Vendor NTN / CNIC</Label>
                <Input
                  value={ntnCnic}
                  onChange={(e) => setNtnCnic(e.target.value)}
                  className="rounded-full"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs">Expenditure Description *</Label>
              <Textarea
                value={pvDesc}
                onChange={(e) => setPvDesc(e.target.value)}
                rows={2}
                className="rounded-2xl"
                required
              />
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs">Gross (PKR)</Label>
                <Input
                  type="number"
                  min={0}
                  value={grossAmt}
                  onChange={(e) => setGrossAmt(e.target.value)}
                  className="rounded-full"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">GST/PST (+)</Label>
                <Input
                  type="number"
                  min={0}
                  value={gstAmt}
                  onChange={(e) => setGstAmt(e.target.value)}
                  className="rounded-full"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">WHT Rate (%)</Label>
                <Input
                  type="number"
                  step="0.5"
                  min={0}
                  value={whtRate}
                  onChange={(e) => setWhtRate(e.target.value)}
                  className="rounded-full"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Retention (-)</Label>
                <Input
                  type="number"
                  min={0}
                  value={retentionAmt}
                  onChange={(e) => setRetentionAmt(e.target.value)}
                  className="rounded-full"
                />
              </div>
            </div>

            <div className="p-3 rounded-2xl border bg-muted/30 flex items-center justify-between text-xs">
              <span>WHT Deduction: {formatPKR(pvLiveWht)}</span>
              <span className="font-mono font-bold text-sm">
                Net Payable: {formatPKR(pvLiveNet)}
              </span>
            </div>

            <div className="flex flex-wrap gap-4 p-3 rounded-2xl border bg-muted/20">
              <label className="flex items-center gap-2 text-xs cursor-pointer">
                <Checkbox
                  checked={poMatched}
                  onCheckedChange={(c) => setPoMatched(c === true)}
                />
                PO Matched
              </label>
              <label className="flex items-center gap-2 text-xs cursor-pointer">
                <Checkbox
                  checked={grnMatched}
                  onCheckedChange={(c) => setGrnMatched(c === true)}
                />
                GRN Matched
              </label>
              <label className="flex items-center gap-2 text-xs cursor-pointer">
                <Checkbox
                  checked={invMatched}
                  onCheckedChange={(c) => setInvMatched(c === true)}
                />
                Tax Invoice Matched
              </label>
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsPvOpen(false)}
                className="rounded-full text-xs"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={isSubmitting}
                className="rounded-full text-xs font-bold"
              >
                {isSubmitting ? "Creating..." : "Submit Payment Voucher"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Modal: Disburse Payment Voucher */}
      <Dialog
        open={!!disburseTarget}
        onOpenChange={(open) => !open && setDisburseTarget(null)}
      >
        <DialogContent className="sm:max-w-md rounded-3xl">
          <DialogHeader>
            <DialogTitle>Disburse Vendor Payment</DialogTitle>
            <DialogDescription className="text-xs">
              {disburseTarget?.voucher_number} • Net Payable:{" "}
              {formatPKR(disburseTarget?.net_payable_pkr ?? 0)}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleDisbursePv} className="space-y-4">
            <div className="space-y-1.5">
              <Label className="text-xs">Cheque / IBFT Transaction Reference</Label>
              <Input
                value={disburseRef}
                onChange={(e) => setDisburseRef(e.target.value)}
                placeholder="e.g. IBFT-ABL-90122"
                className="rounded-full"
              />
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setDisburseTarget(null)}
                className="rounded-full text-xs"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={isSubmitting}
                className="rounded-full text-xs font-bold"
              >
                {isSubmitting ? "Disbursing..." : "Confirm Disbursement"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
