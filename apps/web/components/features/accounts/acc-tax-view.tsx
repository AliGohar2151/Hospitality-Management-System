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
  DataTableRowActions,
  createSelectColumn,
} from "@/components/shared/data-table"
import { AppSelect, type SelectOption } from "@/components/shared/app-select"
import type { ColumnDef } from "@tanstack/react-table"
import type {
  AccFinanceSummary,
  AccTaxFiling,
  AccTrialBalanceRow,
} from "@workspace/types"
import { formatPKR } from "@/lib/utils/currency"
import {
  FileText,
  Scale,
  Receipt,
  CheckCircle2,
  Plus,
  Landmark,
} from "lucide-react"

interface AccTaxViewProps {
  summary: AccFinanceSummary | null
  taxFilings: AccTaxFiling[]
  trialBalance: AccTrialBalanceRow[]
  onCreateTaxFiling: (payload: any) => Promise<void>
  onUpdateTaxStatus: (
    id: string,
    payload: {
      status: "PENDING" | "FILED" | "PAID"
      cpr_challan_ref?: string
    }
  ) => Promise<void>
}

const TAX_TYPE_OPTIONS: SelectOption[] = [
  { value: "GST_PST", label: "Sales Tax (GST / PRA PST)" },
  { value: "WHT_INCOME_TAX", label: "Withholding Income Tax (FBR WHT)" },
]

export function AccTaxView({
  summary,
  taxFilings,
  trialBalance,
  onCreateTaxFiling,
  onUpdateTaxStatus,
}: AccTaxViewProps) {
  const [activeTab, setActiveTab] = React.useState<"filings" | "trial">("filings")
  const [isFilingOpen, setIsFilingOpen] = React.useState(false)
  const [markTarget, setMarkTarget] = React.useState<AccTaxFiling | null>(null)
  const [cprRef, setCprRef] = React.useState("")
  const [nextStatus, setNextStatus] = React.useState<"FILED" | "PAID">("FILED")
  const [isSubmitting, setIsSubmitting] = React.useState(false)

  // New Tax Filing Form
  const [period, setPeriod] = React.useState(new Date().toISOString().slice(0, 7))
  const [taxType, setTaxType] = React.useState<"GST_PST" | "WHT_INCOME_TAX">(
    "GST_PST"
  )
  const [taxableBase, setTaxableBase] = React.useState("500000")
  const [outputTax, setOutputTax] = React.useState("75000")
  const [inputTax, setInputTax] = React.useState("12000")
  const [dueDate, setDueDate] = React.useState(
    new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10)
  )
  const [remarks, setRemarks] = React.useState("")

  const handleFilingSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!period.trim()) return
    setIsSubmitting(true)
    try {
      await onCreateTaxFiling({
        filing_period: period.trim(),
        tax_type: taxType,
        authority: taxType === "GST_PST" ? "PRA_FBR_GST" : "FBR_WHT",
        taxable_base_pkr: Number(taxableBase) || 0,
        output_tax_pkr: Number(outputTax) || 0,
        input_tax_pkr: Number(inputTax) || 0,
        due_date: dueDate,
        prepared_by: "Chief Accountant",
        remarks: remarks.trim() || undefined,
      })
      setIsFilingOpen(false)
      setRemarks("")
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleMarkSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!markTarget) return
    setIsSubmitting(true)
    try {
      await onUpdateTaxStatus(markTarget.id, {
        status: nextStatus,
        cpr_challan_ref: cprRef.trim() || undefined,
      })
      setMarkTarget(null)
      setCprRef("")
    } finally {
      setIsSubmitting(false)
    }
  }

  const filingColumns: ColumnDef<AccTaxFiling>[] = React.useMemo(
    () => [
      createSelectColumn<AccTaxFiling>(),
      {
        accessorKey: "filing_period",
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Period & Return" />
        ),
        cell: ({ row }) => (
          <div>
            <div className="font-mono text-xs font-semibold">
              {row.original.filing_period} •{" "}
              {row.original.tax_type.replace("_", " ")}
            </div>
            <div className="text-[11px] text-muted-foreground">
              {row.original.authority.replace(/_/g, " ")} • Due{" "}
              {row.original.due_date}
            </div>
          </div>
        ),
      },
      {
        accessorKey: "taxable_base_pkr",
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Base / Output / Input" />
        ),
        cell: ({ row }) => (
          <div className="font-mono text-xs">
            <div>Base: {formatPKR(row.original.taxable_base_pkr)}</div>
            <div className="text-[11px] text-muted-foreground">
              Out {formatPKR(row.original.output_tax_pkr)} • In -
              {formatPKR(row.original.input_tax_pkr)}
            </div>
          </div>
        ),
      },
      {
        accessorKey: "net_tax_payable_pkr",
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Net Tax Payable" />
        ),
        cell: ({ row }) => (
          <div>
            <div className="font-mono text-xs font-semibold">
              {formatPKR(row.original.net_tax_payable_pkr)}
            </div>
            {row.original.cpr_challan_ref && (
              <div className="text-[10px] font-mono text-muted-foreground">
                CPR: {row.original.cpr_challan_ref}
              </div>
            )}
          </div>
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
                  : st === "FILED"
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
        cell: ({ row }) => (
          <DataTableRowActions
            row={row.original}
            actions={[
              {
                label: "Mark Return Filed",
                icon: FileText,
                hidden: (f) => f.status !== "PENDING",
                onClick: (f) => {
                  setMarkTarget(f)
                  setNextStatus("FILED")
                  setCprRef(f.cpr_challan_ref || "")
                },
              },
              {
                label: "Record Challan Paid",
                icon: CheckCircle2,
                hidden: (f) => f.status === "PAID",
                onClick: (f) => {
                  setMarkTarget(f)
                  setNextStatus("PAID")
                  setCprRef(f.cpr_challan_ref || "")
                },
              },
            ]}
          />
        ),
      },
    ],
    []
  )

  const trialColumns: ColumnDef<AccTrialBalanceRow>[] = React.useMemo(
    () => [
      {
        accessorKey: "account_code",
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Account Code" />
        ),
        cell: ({ row }) => (
          <div>
            <div className="font-mono text-xs font-semibold">
              {row.original.account_code}
            </div>
            <div className="text-[11px] text-muted-foreground">
              {row.original.department}
            </div>
          </div>
        ),
      },
      {
        accessorKey: "account_name",
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Ledger Account" />
        ),
        cell: ({ row }) => (
          <span className="text-xs font-medium">{row.original.account_name}</span>
        ),
      },
      {
        accessorKey: "debit_pkr",
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Debit (DR)" />
        ),
        cell: ({ row }) => (
          <span className="font-mono text-xs">
            {formatPKR(row.original.debit_pkr)}
          </span>
        ),
      },
      {
        accessorKey: "credit_pkr",
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Credit (CR)" />
        ),
        cell: ({ row }) => (
          <span className="font-mono text-xs">
            {formatPKR(row.original.credit_pkr)}
          </span>
        ),
      },
      {
        accessorKey: "net_balance_pkr",
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Net Balance" />
        ),
        cell: ({ row }) => {
          const val = row.original.net_balance_pkr
          return (
            <span
              className={`font-mono text-xs font-semibold ${
                val >= 0
                  ? "text-sky-600 dark:text-sky-400"
                  : "text-emerald-600 dark:text-emerald-400"
              }`}
            >
              {formatPKR(Math.abs(val))} {val >= 0 ? "DR" : "CR"}
            </span>
          )
        },
      },
    ],
    []
  )

  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="p-4 rounded-3xl border shadow-xs flex items-start justify-between">
          <div className="space-y-1">
            <p className="text-xs font-medium text-muted-foreground">
              Output Sales Tax (GST)
            </p>
            <p className="text-2xl font-bold font-heading">
              {formatPKR(summary?.output_gst_pkr ?? 0)}
            </p>
            <p className="text-[11px] text-muted-foreground">
              Live from Folios, POS &amp; BTC Invoices
            </p>
          </div>
          <div className="size-10 rounded-2xl bg-sky-500/10 flex items-center justify-center text-sky-600 dark:text-sky-400">
            <Receipt className="size-5" />
          </div>
        </Card>

        <Card className="p-4 rounded-3xl border shadow-xs flex items-start justify-between">
          <div className="space-y-1">
            <p className="text-xs font-medium text-muted-foreground">
              Input Tax Credit (AP)
            </p>
            <p className="text-2xl font-bold font-heading text-emerald-600 dark:text-emerald-400">
              {formatPKR(summary?.input_gst_pkr ?? 0)}
            </p>
            <p className="text-[11px] text-muted-foreground">
              Deductible vendor tax invoices
            </p>
          </div>
          <div className="size-10 rounded-2xl bg-emerald-500/10 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
            <Scale className="size-5" />
          </div>
        </Card>

        <Card className="p-4 rounded-3xl border shadow-xs flex items-start justify-between">
          <div className="space-y-1">
            <p className="text-xs font-medium text-muted-foreground">
              Withholding Tax Deducted
            </p>
            <p className="text-2xl font-bold font-heading">
              {formatPKR(summary?.wht_deducted_pkr ?? 0)}
            </p>
            <p className="text-[11px] text-muted-foreground">
              FBR Section 153 vendor deductions
            </p>
          </div>
          <div className="size-10 rounded-2xl bg-amber-500/10 flex items-center justify-center text-amber-600 dark:text-amber-400">
            <Landmark className="size-5" />
          </div>
        </Card>

        <Card className="p-4 rounded-3xl border shadow-xs flex items-start justify-between">
          <div className="space-y-1">
            <p className="text-xs font-medium text-muted-foreground">
              Net Tax Liability
            </p>
            <p className="text-2xl font-bold font-heading text-rose-600 dark:text-rose-400">
              {formatPKR(summary?.net_tax_liability_pkr ?? 0)}
            </p>
            <p className="text-[11px] text-muted-foreground">
              Net GST payable + WHT payable
            </p>
          </div>
          <div className="size-10 rounded-2xl bg-rose-500/10 flex items-center justify-center text-rose-600 dark:text-rose-400">
            <FileText className="size-5" />
          </div>
        </Card>
      </div>

      {/* Tabs + Primary Action */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <Tabs
          value={activeTab}
          onValueChange={(v) => setActiveTab(v as "filings" | "trial")}
          className="w-auto"
        >
          <TabsList className="h-9 p-1 bg-muted/80 border border-border/40 rounded-full">
            <TabsTrigger
              value="filings"
              className="text-xs font-semibold gap-1.5 px-4 rounded-full cursor-pointer"
            >
              <FileText className="size-3.5" />
              GST / PST &amp; WHT Returns ({taxFilings.length})
            </TabsTrigger>
            <TabsTrigger
              value="trial"
              className="text-xs font-semibold gap-1.5 px-4 rounded-full cursor-pointer"
            >
              <Scale className="size-3.5" />
              Departmental Trial Balance ({trialBalance.length})
            </TabsTrigger>
          </TabsList>
        </Tabs>

        {activeTab === "filings" && (
          <Button
            type="button"
            onClick={() => setIsFilingOpen(true)}
            className="rounded-full text-xs font-bold gap-1.5 cursor-pointer"
          >
            <Plus className="size-4" /> Record Tax Return
          </Button>
        )}
      </div>

      {activeTab === "filings" && (
        <Card className="p-4 sm:p-5 rounded-3xl border shadow-xs space-y-4">
          <div>
            <CardTitle className="text-base font-semibold">
              Monthly Sales Tax &amp; FBR WHT Return Ledger
            </CardTitle>
            <CardDescription className="text-xs">
              Tracks taxable revenue base, output/input tax adjustment, and CPR challan payment references.
            </CardDescription>
          </div>
          <DataTable
            columns={filingColumns}
            data={taxFilings}
            searchPlaceholder="Search period, authority, CPR ref..."
            facetedFilters={[
              {
                columnId: "status",
                title: "Status",
                options: [
                  { label: "Pending", value: "PENDING" },
                  { label: "Filed", value: "FILED" },
                  { label: "Paid", value: "PAID" },
                ],
              },
            ]}
            emptyMessage="No tax filings logged yet."
            pageSize={8}
          />
        </Card>
      )}

      {activeTab === "trial" && (
        <Card className="p-4 sm:p-5 rounded-3xl border shadow-xs space-y-4">
          <div>
            <CardTitle className="text-base font-semibold">
              Live Cross-Departmental Trial Balance
            </CardTitle>
            <CardDescription className="text-xs">
              Real-time debit and credit ledger rollup across Front Office, POS, Housekeeping, Maintenance, AR, AP, Petty Cash, and Taxation.
            </CardDescription>
          </div>
          <DataTable
            columns={trialColumns}
            data={trialBalance}
            searchPlaceholder="Search account code or department..."
            emptyMessage="No ledger balances available."
            pageSize={10}
          />
        </Card>
      )}

      {/* Modal: Record Tax Return */}
      <Dialog open={isFilingOpen} onOpenChange={setIsFilingOpen}>
        <DialogContent className="sm:max-w-md rounded-3xl">
          <DialogHeader>
            <DialogTitle>Record Sales Tax / WHT Filing</DialogTitle>
            <DialogDescription className="text-xs">
              Log a tax period filing against live revenue and supplier deductions.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleFilingSubmit} className="space-y-3.5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs">Period (YYYY-MM) *</Label>
                <Input
                  value={period}
                  onChange={(e) => setPeriod(e.target.value)}
                  className="rounded-full"
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Tax Type</Label>
                <AppSelect
                  value={taxType}
                  onValueChange={(v) =>
                    setTaxType(v as "GST_PST" | "WHT_INCOME_TAX")
                  }
                  options={TAX_TYPE_OPTIONS}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs">Taxable Base</Label>
                <Input
                  type="number"
                  min={0}
                  value={taxableBase}
                  onChange={(e) => setTaxableBase(e.target.value)}
                  className="rounded-full"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Output Tax</Label>
                <Input
                  type="number"
                  min={0}
                  value={outputTax}
                  onChange={(e) => setOutputTax(e.target.value)}
                  className="rounded-full"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Input Tax (-)</Label>
                <Input
                  type="number"
                  min={0}
                  value={inputTax}
                  onChange={(e) => setInputTax(e.target.value)}
                  className="rounded-full"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs">Filing Due Date *</Label>
              <Input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="rounded-full"
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs">Remarks</Label>
              <Textarea
                value={remarks}
                onChange={(e) => setRemarks(e.target.value)}
                rows={2}
                className="rounded-2xl"
              />
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsFilingOpen(false)}
                className="rounded-full text-xs"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={isSubmitting}
                className="rounded-full text-xs font-bold"
              >
                {isSubmitting ? "Saving..." : "Save Tax Filing"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Modal: Mark Filed / Paid */}
      <Dialog
        open={!!markTarget}
        onOpenChange={(open) => !open && setMarkTarget(null)}
      >
        <DialogContent className="sm:max-w-md rounded-3xl">
          <DialogHeader>
            <DialogTitle>
              {nextStatus === "PAID" ? "Record Tax Challan Payment" : "Mark Return Filed"}
            </DialogTitle>
            <DialogDescription className="text-xs">
              {markTarget?.filing_period} •{" "}
              {formatPKR(markTarget?.net_tax_payable_pkr ?? 0)}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleMarkSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <Label className="text-xs">CPR / PSID Challan Reference</Label>
              <Input
                value={cprRef}
                onChange={(e) => setCprRef(e.target.value)}
                placeholder="e.g. CPR-IT-202612-1042"
                className="rounded-full"
              />
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setMarkTarget(null)}
                className="rounded-full text-xs"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={isSubmitting}
                className="rounded-full text-xs font-bold"
              >
                {isSubmitting ? "Updating..." : `Confirm ${nextStatus}`}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
