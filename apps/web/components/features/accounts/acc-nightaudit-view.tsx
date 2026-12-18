"use client"

import * as React from "react"
import { Card, CardTitle, CardDescription } from "@workspace/ui/components/card"
import { Badge } from "@workspace/ui/components/badge"
import { Button } from "@workspace/ui/components/button"
import { Input } from "@workspace/ui/components/input"
import { Label } from "@workspace/ui/components/label"
import { Textarea } from "@workspace/ui/components/textarea"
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
  createSelectColumn,
} from "@/components/shared/data-table"
import { AppSelect, type SelectOption } from "@/components/shared/app-select"
import type { ColumnDef } from "@tanstack/react-table"
import type {
  AccCashierRemittance,
  AccFinanceSummary,
  AccPettyCashVoucher,
  AllowanceRebateVoucher,
} from "@workspace/types"
import { formatPKR } from "@/lib/utils/currency"
import {
  Moon,
  Banknote,
  Wallet,
  ReceiptText,
  Plus,
  CheckCircle2,
  ShieldCheck,
} from "lucide-react"

interface AccNightAuditViewProps {
  summary: AccFinanceSummary | null
  nightAuditRuns: any[]
  remittances: AccCashierRemittance[]
  pettyCash: AccPettyCashVoucher[]
  rebates: AllowanceRebateVoucher[]
  onCreateRemittance: (payload: any) => Promise<void>
  onVerifyRemittance: (id: string) => Promise<void>
  onCreatePettyCash: (payload: any) => Promise<void>
  onUpdatePettyCashStatus: (
    id: string,
    status: "APPROVED" | "DISBURSED"
  ) => Promise<void>
}

const POINT_OPTIONS: SelectOption[] = [
  { value: "FO_DESK", label: "Front Office Desk" },
  { value: "MESS_FB", label: "Mess / F&B Cashier" },
]

const SHIFT_OPTIONS: SelectOption[] = [
  { value: "AM", label: "Morning (AM)" },
  { value: "PM", label: "Evening (PM)" },
  { value: "NIGHT", label: "Night Audit" },
]

const PCV_CATEGORY_OPTIONS: SelectOption[] = [
  { value: "URGENT_BUY", label: "Urgent Department Buy" },
  { value: "GUEST_PAID_OUT", label: "Guest Paid-Out" },
]

export function AccNightAuditView({
  summary,
  nightAuditRuns,
  remittances,
  pettyCash,
  rebates,
  onCreateRemittance,
  onVerifyRemittance,
  onCreatePettyCash,
  onUpdatePettyCashStatus,
}: AccNightAuditViewProps) {
  const [activeTab, setActiveTab] = React.useState<
    "audit" | "remittances" | "petty"
  >("audit")
  const [isRemitOpen, setIsRemitOpen] = React.useState(false)
  const [isPcvOpen, setIsPcvOpen] = React.useState(false)
  const [isSubmitting, setIsSubmitting] = React.useState(false)

  // Remittance Form
  const [remitDate, setRemitDate] = React.useState(
    new Date().toISOString().slice(0, 10)
  )
  const [point, setPoint] = React.useState<"FO_DESK" | "MESS_FB">("FO_DESK")
  const [shift, setShift] = React.useState<"AM" | "PM" | "NIGHT">("AM")
  const [cashierName, setCashierName] = React.useState("FO Agent Sarah M.")
  const [openFloat, setOpenFloat] = React.useState("25000")
  const [cashReceipts, setCashReceipts] = React.useState("50000")
  const [posCard, setPosCard] = React.useState("20000")
  const [btcTrans, setBtcTrans] = React.useState("15000")
  const [paidOuts, setPaidOuts] = React.useState("0")
  const [closeFloat, setCloseFloat] = React.useState("25000")
  const [n5000, setN5000] = React.useState("6")
  const [n1000, setN1000] = React.useState("15")
  const [n500, setN500] = React.useState("10")
  const [coins, setCoins] = React.useState("0")
  const [floatTakenBy, setFloatTakenBy] = React.useState("Incoming Cashier")

  // Petty Cash Form
  const [pcvDept, setPcvDept] = React.useState("Maintenance & Engineering")
  const [pcvCat, setPcvCat] = React.useState<"URGENT_BUY" | "GUEST_PAID_OUT">(
    "URGENT_BUY"
  )
  const [pcvParticulars, setPcvParticulars] = React.useState("")
  const [pcvMemo, setPcvMemo] = React.useState("")
  const [pcvAmount, setPcvAmount] = React.useState("1500")
  const [pcvRequestedBy, setPcvRequestedBy] = React.useState("")

  const livePhysicalDrop =
    (Number(n5000) || 0) * 5000 +
    (Number(n1000) || 0) * 1000 +
    (Number(n500) || 0) * 500 +
    (Number(coins) || 0)
  const liveExpectedDrop =
    (Number(openFloat) || 0) +
    (Number(cashReceipts) || 0) -
    (Number(paidOuts) || 0) -
    (Number(closeFloat) || 0)
  const liveVariance = livePhysicalDrop - liveExpectedDrop

  const handleRemitSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!cashierName.trim()) return
    setIsSubmitting(true)
    try {
      await onCreateRemittance({
        remittance_date: remitDate,
        collection_point: point,
        shift,
        cashier_name: cashierName.trim(),
        opening_float_pkr: Number(openFloat) || 0,
        cash_receipts_pkr: Number(cashReceipts) || 0,
        pos_card_pkr: Number(posCard) || 0,
        btc_transfer_pkr: Number(btcTrans) || 0,
        paid_outs_pkr: Number(paidOuts) || 0,
        closing_float_pkr: Number(closeFloat) || 0,
        notes_5000: Number(n5000) || 0,
        notes_1000: Number(n1000) || 0,
        notes_500: Number(n500) || 0,
        small_notes_coins_pkr: Number(coins) || 0,
        handed_over_by: cashierName.trim(),
        float_taken_by: floatTakenBy.trim() || undefined,
      })
      setIsRemitOpen(false)
    } finally {
      setIsSubmitting(false)
    }
  }

  const handlePcvSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!pcvParticulars.trim() || !pcvRequestedBy.trim()) return
    setIsSubmitting(true)
    try {
      await onCreatePettyCash({
        requesting_department: pcvDept.trim(),
        expense_category: pcvCat,
        particulars: pcvParticulars.trim(),
        cash_memo_ref: pcvMemo.trim() || undefined,
        amount_pkr: Number(pcvAmount) || 0,
        requested_by: pcvRequestedBy.trim(),
      })
      setIsPcvOpen(false)
      setPcvParticulars("")
      setPcvMemo("")
    } finally {
      setIsSubmitting(false)
    }
  }

  const auditColumns: ColumnDef<any>[] = React.useMemo(
    () => [
      createSelectColumn<any>(),
      {
        accessorKey: "audit_date",
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Business Date" />
        ),
        cell: ({ row }) => (
          <div>
            <div className="font-mono text-xs font-semibold">
              {row.original.audit_date}
            </div>
            <div className="text-[11px] text-muted-foreground">
              Auditor: {row.original.auditor_name}
            </div>
          </div>
        ),
      },
      {
        accessorKey: "occupancy_rate_percent",
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Occupancy & ADR" />
        ),
        cell: ({ row }) => (
          <div className="font-mono text-xs">
            <div>
              {row.original.occupied_rooms}/{row.original.total_rooms} Rooms (
              {Number(row.original.occupancy_rate_percent || 0).toFixed(1)}%)
            </div>
            <div className="text-[11px] text-muted-foreground">
              ADR {formatPKR(row.original.average_daily_rate ?? 0)} • RevPAR{" "}
              {formatPKR(row.original.rev_par ?? 0)}
            </div>
          </div>
        ),
      },
      {
        accessorKey: "total_room_revenue",
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Room Revenue Posted" />
        ),
        cell: ({ row }) => (
          <span className="font-mono text-xs font-semibold">
            {formatPKR(row.original.total_room_revenue ?? 0)}
          </span>
        ),
      },
      {
        accessorKey: "trial_balance_status",
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Trial Balance" />
        ),
        cell: ({ row }) => (
          <Badge
            variant="outline"
            className="rounded-full text-[10px] border-emerald-500/40 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
          >
            {row.original.trial_balance_status || "BALANCED"}
          </Badge>
        ),
      },
    ],
    []
  )

  const remitColumns: ColumnDef<AccCashierRemittance>[] = React.useMemo(
    () => [
      createSelectColumn<AccCashierRemittance>(),
      {
        accessorKey: "remittance_date",
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Date & Shift" />
        ),
        cell: ({ row }) => (
          <div>
            <div className="font-mono text-xs font-semibold">
              {row.original.remittance_date} ({row.original.shift})
            </div>
            <div className="text-[11px] text-muted-foreground">
              {row.original.collection_point.replace("_", " ")} •{" "}
              {row.original.cashier_name}
            </div>
          </div>
        ),
      },
      {
        accessorKey: "cash_receipts_pkr",
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Collections (Cash / Card / BTC)" />
        ),
        cell: ({ row }) => (
          <div className="font-mono text-xs">
            <div>Cash: {formatPKR(row.original.cash_receipts_pkr)}</div>
            <div className="text-[11px] text-muted-foreground">
              Card {formatPKR(row.original.pos_card_pkr)} • BTC{" "}
              {formatPKR(row.original.btc_transfer_pkr)}
            </div>
          </div>
        ),
      },
      {
        accessorKey: "net_physical_drop_pkr",
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Cash Drop vs Expected" />
        ),
        cell: ({ row }) => (
          <div className="font-mono text-xs">
            <div className="font-semibold">
              Drop: {formatPKR(row.original.net_physical_drop_pkr)}
            </div>
            <div
              className={`text-[11px] ${
                row.original.variance_pkr === 0
                  ? "text-emerald-600 dark:text-emerald-400"
                  : "text-rose-600 dark:text-rose-400"
              }`}
            >
              Variance: {formatPKR(row.original.variance_pkr)}
            </div>
          </div>
        ),
      },
      {
        accessorKey: "verified_status",
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Safe Status" />
        ),
        cell: ({ row }) => (
          <Badge
            variant="outline"
            className={`rounded-full text-[10px] font-semibold ${
              row.original.verified_status === "VERIFIED"
                ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                : "border-amber-500/40 bg-amber-500/10 text-amber-600 dark:text-amber-400"
            }`}
          >
            {row.original.verified_status}
          </Badge>
        ),
      },
      {
        id: "actions",
        header: () => <span className="sr-only">Actions</span>,
        cell: ({ row }) =>
          row.original.verified_status === "PENDING" ? (
            <div className="flex justify-end">
              <Button
                size="sm"
                onClick={() => onVerifyRemittance(row.original.id)}
                className="h-7 px-3 rounded-full text-xs gap-1 cursor-pointer"
              >
                <ShieldCheck className="size-3" /> Verify Safe Drop
              </Button>
            </div>
          ) : null,
      },
    ],
    [onVerifyRemittance]
  )

  const pcvColumns: ColumnDef<AccPettyCashVoucher>[] = React.useMemo(
    () => [
      createSelectColumn<AccPettyCashVoucher>(),
      {
        accessorKey: "pcv_number",
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="PCV #" />
        ),
        cell: ({ row }) => (
          <div>
            <div className="font-mono text-xs font-semibold">
              {row.original.pcv_number}
            </div>
            <div className="text-[11px] text-muted-foreground">
              {row.original.voucher_date} • {row.original.requesting_department}
            </div>
          </div>
        ),
      },
      {
        accessorKey: "particulars",
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Particulars & Memo" />
        ),
        cell: ({ row }) => (
          <div className="max-w-md">
            <div className="text-xs font-medium">{row.original.particulars}</div>
            <div className="text-[11px] text-muted-foreground">
              {row.original.requested_by}
              {row.original.cash_memo_ref
                ? ` • Memo ${row.original.cash_memo_ref}`
                : ""}
            </div>
          </div>
        ),
      },
      {
        accessorKey: "amount_pkr",
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Amount" />
        ),
        cell: ({ row }) => (
          <span className="font-mono text-xs font-semibold">
            {formatPKR(row.original.amount_pkr)}
          </span>
        ),
      },
      {
        accessorKey: "status",
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Status" />
        ),
        cell: ({ row }) => (
          <Badge
            variant="outline"
            className={`rounded-full text-[10px] font-semibold ${
              row.original.status === "DISBURSED"
                ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                : row.original.status === "APPROVED"
                ? "border-sky-500/40 bg-sky-500/10 text-sky-600 dark:text-sky-400"
                : "border-amber-500/40 bg-amber-500/10 text-amber-600 dark:text-amber-400"
            }`}
          >
            {row.original.status}
          </Badge>
        ),
      },
      {
        id: "actions",
        header: () => <span className="sr-only">Actions</span>,
        cell: ({ row }) =>
          row.original.status !== "DISBURSED" ? (
            <div className="flex justify-end">
              <Button
                size="sm"
                onClick={() =>
                  onUpdatePettyCashStatus(row.original.id, "DISBURSED")
                }
                className="h-7 px-3 rounded-full text-xs gap-1 cursor-pointer"
              >
                <CheckCircle2 className="size-3" /> Disburse Cash
              </Button>
            </div>
          ) : null,
      },
    ],
    [onUpdatePettyCashStatus]
  )

  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="p-4 rounded-3xl border shadow-xs flex items-start justify-between">
          <div className="space-y-1">
            <p className="text-xs font-medium text-muted-foreground">
              Night Audit Runs
            </p>
            <p className="text-2xl font-bold font-heading">
              {nightAuditRuns.length}
            </p>
            <p className="text-[11px] text-muted-foreground">
              Balanced daily room &amp; folio closes
            </p>
          </div>
          <div className="size-10 rounded-2xl bg-indigo-500/10 flex items-center justify-center text-indigo-600 dark:text-indigo-400">
            <Moon className="size-5" />
          </div>
        </Card>

        <Card className="p-4 rounded-3xl border shadow-xs flex items-start justify-between">
          <div className="space-y-1">
            <p className="text-xs font-medium text-muted-foreground">
              Live Room &amp; Folio Revenue
            </p>
            <p className="text-2xl font-bold font-heading text-emerald-600 dark:text-emerald-400">
              {formatPKR(summary?.live_folio_revenue_pkr ?? 0)}
            </p>
            <p className="text-[11px] text-muted-foreground">
              POS Sales: {formatPKR(summary?.live_pos_revenue_pkr ?? 0)}
            </p>
          </div>
          <div className="size-10 rounded-2xl bg-emerald-500/10 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
            <ReceiptText className="size-5" />
          </div>
        </Card>

        <Card className="p-4 rounded-3xl border shadow-xs flex items-start justify-between">
          <div className="space-y-1">
            <p className="text-xs font-medium text-muted-foreground">
              Cashier Shift Remittances
            </p>
            <p className="text-2xl font-bold font-heading">
              {remittances.length}
            </p>
            <p className="text-[11px] text-muted-foreground">
              {remittances.filter((r) => r.verified_status === "PENDING").length}{" "}
              pending Main Safe sign-off
            </p>
          </div>
          <div className="size-10 rounded-2xl bg-sky-500/10 flex items-center justify-center text-sky-600 dark:text-sky-400">
            <Banknote className="size-5" />
          </div>
        </Card>

        <Card className="p-4 rounded-3xl border shadow-xs flex items-start justify-between">
          <div className="space-y-1">
            <p className="text-xs font-medium text-muted-foreground">
              Imprest Petty Cash Remaining
            </p>
            <p className="text-2xl font-bold font-heading">
              {formatPKR(summary?.imprest_remaining_pkr ?? 50000)}
            </p>
            <p className="text-[11px] text-muted-foreground">
              Out of {formatPKR(summary?.imprest_float_limit_pkr ?? 50000)} imprest float
            </p>
          </div>
          <div className="size-10 rounded-2xl bg-amber-500/10 flex items-center justify-center text-amber-600 dark:text-amber-400">
            <Wallet className="size-5" />
          </div>
        </Card>
      </div>

      {/* Tabs + Contextual CTA */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <Tabs
          value={activeTab}
          onValueChange={(v) => setActiveTab(v as "audit" | "remittances" | "petty")}
          className="w-auto"
        >
          <TabsList className="h-9 p-1 bg-muted/80 border border-border/40 rounded-full">
            <TabsTrigger
              value="audit"
              className="text-xs font-semibold gap-1.5 px-4 rounded-full cursor-pointer"
            >
              <Moon className="size-3.5" />
              Night Audit Journal ({nightAuditRuns.length})
            </TabsTrigger>
            <TabsTrigger
              value="remittances"
              className="text-xs font-semibold gap-1.5 px-4 rounded-full cursor-pointer"
            >
              <Banknote className="size-3.5" />
              Cashier Shift Remittances ({remittances.length})
            </TabsTrigger>
            <TabsTrigger
              value="petty"
              className="text-xs font-semibold gap-1.5 px-4 rounded-full cursor-pointer"
            >
              <Wallet className="size-3.5" />
              Petty Cash &amp; Rebates ({pettyCash.length})
            </TabsTrigger>
          </TabsList>
        </Tabs>

        <div>
          {activeTab === "remittances" && (
            <Button
              type="button"
              onClick={() => setIsRemitOpen(true)}
              className="rounded-full text-xs font-bold gap-1.5 cursor-pointer"
            >
              <Plus className="size-4" /> Submit Shift Remittance
            </Button>
          )}
          {activeTab === "petty" && (
            <Button
              type="button"
              onClick={() => setIsPcvOpen(true)}
              className="rounded-full text-xs font-bold gap-1.5 cursor-pointer"
            >
              <Plus className="size-4" /> New Petty Cash Voucher
            </Button>
          )}
        </div>
      </div>

      {activeTab === "audit" && (
        <Card className="p-4 sm:p-5 rounded-3xl border shadow-xs space-y-4">
          <div>
            <CardTitle className="text-base font-semibold">
              Posted Night Audit Financial Journal
            </CardTitle>
            <CardDescription className="text-xs">
              Verified daily room postings, ADR, RevPAR, and trial balance closure logs synced from Front Office.
            </CardDescription>
          </div>
          <DataTable
            columns={auditColumns}
            data={nightAuditRuns}
            searchPlaceholder="Search business date or auditor..."
            emptyMessage="No night audit runs posted yet."
            pageSize={8}
          />
        </Card>
      )}

      {activeTab === "remittances" && (
        <Card className="p-4 sm:p-5 rounded-3xl border shadow-xs space-y-4">
          <div>
            <CardTitle className="text-base font-semibold">
              Daily Cashier Shift Remittance &amp; Denomination Count
            </CardTitle>
            <CardDescription className="text-xs">
              Reconciles FO Desk and Mess/F&amp;B cash drops, POS card batches, and fixed cashier float handovers.
            </CardDescription>
          </div>
          <DataTable
            columns={remitColumns}
            data={remittances}
            searchPlaceholder="Search cashier, shift, date..."
            emptyMessage="No cashier shift remittances recorded yet."
            pageSize={8}
          />
        </Card>
      )}

      {activeTab === "petty" && (
        <div className="space-y-6">
          <Card className="p-4 sm:p-5 rounded-3xl border shadow-xs space-y-4">
            <div>
              <CardTitle className="text-base font-semibold">
                Imprest Petty Cash Disbursements (PKR 50,000 Fund)
              </CardTitle>
              <CardDescription className="text-xs">
                Urgent departmental purchases and guest cash paid-outs requiring administrative sanction.
              </CardDescription>
            </div>
            <DataTable
              columns={pcvColumns}
              data={pettyCash}
              searchPlaceholder="Search PCV#, department, requester..."
              emptyMessage="No petty cash vouchers recorded."
              pageSize={6}
            />
          </Card>

          <Card className="p-4 sm:p-5 rounded-3xl border shadow-xs space-y-3">
            <div>
              <CardTitle className="text-base font-semibold">
                Guest Folio Rebates &amp; Allowance Vouchers ({rebates.length})
              </CardTitle>
              <CardDescription className="text-xs">
                Audit trail of Front Office rate corrections, refunds, and managerial discounts.
              </CardDescription>
            </div>
            {rebates.length === 0 ? (
              <p className="text-xs text-muted-foreground py-4">
                No guest folio allowance or rebate vouchers posted yet.
              </p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {rebates.map((r) => (
                  <div
                    key={r.id}
                    className="p-3 rounded-2xl border bg-muted/20 flex items-start justify-between gap-3"
                  >
                    <div className="space-y-0.5">
                      <div className="text-xs font-semibold">
                        {r.voucher_number} • Room {r.room_number} ({r.guest_name})
                      </div>
                      <div className="text-[11px] text-muted-foreground">
                        {r.adjustment_type.replace("_", " ")} • {r.detailed_reason}
                      </div>
                      <div className="text-[10px] text-muted-foreground">
                        Approved by {r.approved_by_manager}
                      </div>
                    </div>
                    <Badge variant="outline" className="rounded-full font-mono text-xs">
                      -{formatPKR(r.allowance_amount)}
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      )}

      {/* Modal: Cashier Shift Remittance */}
      <Dialog open={isRemitOpen} onOpenChange={setIsRemitOpen}>
        <DialogContent className="sm:max-w-lg rounded-3xl">
          <DialogHeader>
            <DialogTitle>Submit Cashier Shift Remittance</DialogTitle>
            <DialogDescription className="text-xs">
              Enter shift collections and PKR note counts; physical drop &amp; over/short variance calculate live.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleRemitSubmit} className="space-y-3.5">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs">Date *</Label>
                <Input
                  type="date"
                  value={remitDate}
                  onChange={(e) => setRemitDate(e.target.value)}
                  className="rounded-full"
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Collection Point</Label>
                <AppSelect
                  value={point}
                  onValueChange={(v) => setPoint(v as "FO_DESK" | "MESS_FB")}
                  options={POINT_OPTIONS}
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Shift</Label>
                <AppSelect
                  value={shift}
                  onValueChange={(v) => setShift(v as "AM" | "PM" | "NIGHT")}
                  options={SHIFT_OPTIONS}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs">Cashier Name *</Label>
                <Input
                  value={cashierName}
                  onChange={(e) => setCashierName(e.target.value)}
                  className="rounded-full"
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Incoming Cashier (Float)</Label>
                <Input
                  value={floatTakenBy}
                  onChange={(e) => setFloatTakenBy(e.target.value)}
                  className="rounded-full"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs">Opening Float</Label>
                <Input
                  type="number"
                  value={openFloat}
                  onChange={(e) => setOpenFloat(e.target.value)}
                  className="rounded-full"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Cash Receipts (+)</Label>
                <Input
                  type="number"
                  value={cashReceipts}
                  onChange={(e) => setCashReceipts(e.target.value)}
                  className="rounded-full"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Paid-Outs (-)</Label>
                <Input
                  type="number"
                  value={paidOuts}
                  onChange={(e) => setPaidOuts(e.target.value)}
                  className="rounded-full"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Closing Float (-)</Label>
                <Input
                  type="number"
                  value={closeFloat}
                  onChange={(e) => setCloseFloat(e.target.value)}
                  className="rounded-full"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">POS Card Batch</Label>
                <Input
                  type="number"
                  value={posCard}
                  onChange={(e) => setPosCard(e.target.value)}
                  className="rounded-full"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">BTC / Transfers</Label>
                <Input
                  type="number"
                  value={btcTrans}
                  onChange={(e) => setBtcTrans(e.target.value)}
                  className="rounded-full"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs">PKR 5,000 ×</Label>
                <Input
                  type="number"
                  min={0}
                  value={n5000}
                  onChange={(e) => setN5000(e.target.value)}
                  className="rounded-full"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">PKR 1,000 ×</Label>
                <Input
                  type="number"
                  min={0}
                  value={n1000}
                  onChange={(e) => setN1000(e.target.value)}
                  className="rounded-full"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">PKR 500 ×</Label>
                <Input
                  type="number"
                  min={0}
                  value={n500}
                  onChange={(e) => setN500(e.target.value)}
                  className="rounded-full"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">100/50/Coins</Label>
                <Input
                  type="number"
                  min={0}
                  value={coins}
                  onChange={(e) => setCoins(e.target.value)}
                  className="rounded-full"
                />
              </div>
            </div>

            <div className="p-3 rounded-2xl border bg-muted/30 flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
              <span>Physical Drop: {formatPKR(livePhysicalDrop)}</span>
              <span>Expected: {formatPKR(liveExpectedDrop)}</span>
              <span
                className={`font-bold ${
                  liveVariance === 0
                    ? "text-emerald-600 dark:text-emerald-400"
                    : "text-rose-600 dark:text-rose-400"
                }`}
              >
                Variance: {formatPKR(liveVariance)}
              </span>
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsRemitOpen(false)}
                className="rounded-full text-xs"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={isSubmitting}
                className="rounded-full text-xs font-bold"
              >
                {isSubmitting ? "Submitting..." : "Submit Remittance"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Modal: New Petty Cash Voucher */}
      <Dialog open={isPcvOpen} onOpenChange={setIsPcvOpen}>
        <DialogContent className="sm:max-w-md rounded-3xl">
          <DialogHeader>
            <DialogTitle>New Petty Cash Voucher</DialogTitle>
            <DialogDescription className="text-xs">
              Disburse urgent petty expenses or guest paid-outs from the Imprest Fund.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handlePcvSubmit} className="space-y-3.5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs">Department *</Label>
                <Input
                  value={pcvDept}
                  onChange={(e) => setPcvDept(e.target.value)}
                  className="rounded-full"
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Category</Label>
                <AppSelect
                  value={pcvCat}
                  onValueChange={(v) =>
                    setPcvCat(v as "URGENT_BUY" | "GUEST_PAID_OUT")
                  }
                  options={PCV_CATEGORY_OPTIONS}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs">Particulars *</Label>
              <Textarea
                value={pcvParticulars}
                onChange={(e) => setPcvParticulars(e.target.value)}
                rows={2}
                className="rounded-2xl"
                required
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs">Amount (PKR) *</Label>
                <Input
                  type="number"
                  min={1}
                  value={pcvAmount}
                  onChange={(e) => setPcvAmount(e.target.value)}
                  className="rounded-full"
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Cash Memo #</Label>
                <Input
                  value={pcvMemo}
                  onChange={(e) => setPcvMemo(e.target.value)}
                  className="rounded-full"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Requested By *</Label>
                <Input
                  value={pcvRequestedBy}
                  onChange={(e) => setPcvRequestedBy(e.target.value)}
                  className="rounded-full"
                  required
                />
              </div>
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsPcvOpen(false)}
                className="rounded-full text-xs"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={isSubmitting}
                className="rounded-full text-xs font-bold"
              >
                {isSubmitting ? "Submitting..." : "Create Voucher"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
