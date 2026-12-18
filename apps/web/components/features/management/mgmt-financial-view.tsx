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
  createSelectColumn,
  DataTableColumnHeader,
} from "@/components/shared/data-table"
import { AppSelect } from "@/components/shared/app-select"
import type { ColumnDef } from "@tanstack/react-table"
import type {
  MgmtCapexDecision,
  MgmtCapexProposal,
  MgmtDirectiveStatus,
  MgmtExecutiveDirective,
  MgmtExecutiveSummary,
  MgmtPnlReview,
} from "@workspace/types"
import { formatPKR } from "@/lib/utils/currency"
import {
  Calculator,
  Landmark,
  ListChecks,
  Plus,
  CheckCircle2,
  XCircle,
  Clock,
} from "lucide-react"

interface MgmtFinancialViewProps {
  summary: MgmtExecutiveSummary | null
  pnlReviews: MgmtPnlReview[]
  capexProposals: MgmtCapexProposal[]
  directives: MgmtExecutiveDirective[]
  onCreatePnlReview: (payload: any) => Promise<void>
  onCreateCapex: (payload: any) => Promise<void>
  onDecideCapex: (id: string, decision: MgmtCapexDecision) => Promise<void>
  onCreateDirective: (payload: any) => Promise<void>
  onUpdateDirectiveStatus: (id: string, status: MgmtDirectiveStatus) => Promise<void>
}

export function MgmtFinancialView({
  summary,
  pnlReviews,
  capexProposals,
  directives,
  onCreatePnlReview,
  onCreateCapex,
  onDecideCapex,
  onCreateDirective,
  onUpdateDirectiveStatus,
}: MgmtFinancialViewProps) {
  const [activeTab, setActiveTab] = React.useState<"pnl" | "capex" | "directives">(
    "pnl"
  )
  const [isPnlOpen, setIsPnlOpen] = React.useState(false)
  const [isCapexOpen, setIsCapexOpen] = React.useState(false)
  const [isDirOpen, setIsDirOpen] = React.useState(false)
  const [isSubmitting, setIsSubmitting] = React.useState(false)

  // P&L Form
  const [pnlPeriod, setPnlPeriod] = React.useState(
    new Date().toISOString().slice(0, 7)
  )
  const [pnlQuarter, setPnlQuarter] = React.useState("Q4 FY2026")
  const [revRoomsBudget, setRevRoomsBudget] = React.useState(1800000)
  const [revPosBudget, setRevPosBudget] = React.useState(650000)
  const [revLaundryBudget, setRevLaundryBudget] = React.useState(120000)
  const [expFoodActual, setExpFoodActual] = React.useState(280000)
  const [expHkActual, setExpHkActual] = React.useState(110000)
  const [expHrActual, setExpHrActual] = React.useState(364000)
  const [expUtilActual, setExpUtilActual] = React.useState(185000)

  // CAPEX Form
  const [capexTitle, setCapexTitle] = React.useState("")
  const [capexDept, setCapexDept] = React.useState("Maintenance & Engineering")
  const [capexCost, setCapexCost] = React.useState("")
  const [capexJust, setCapexJust] = React.useState("")

  // Directive Form
  const [dirText, setDirText] = React.useState("")
  const [dirOwner, setDirOwner] = React.useState("Front Office & HK Supervisors")
  const [dirTargetDate, setDirTargetDate] = React.useState(
    new Date().toISOString().slice(0, 10)
  )
  const [dirPriority, setDirPriority] = React.useState<"HIGH" | "MEDIUM">("HIGH")

  const liveRoomsActual = summary?.room_revenue_pkr ?? 0
  const livePosActual = summary?.pos_revenue_pkr ?? 0
  const liveLaundryActual = summary?.laundry_revenue_pkr ?? 0
  const liveTotalRev = liveRoomsActual + livePosActual + liveLaundryActual
  const draftTotalExp =
    expFoodActual + expHkActual + expHrActual + expUtilActual

  const handlePnlSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSubmitting(true)
    try {
      await onCreatePnlReview({
        review_period: pnlPeriod,
        fiscal_quarter: pnlQuarter,
        accounting_basis: "ACCRUAL",
        revenue_lines: [
          {
            stream: "Guest Rooms & Suites Tariff",
            budgeted_pkr: revRoomsBudget,
            actual_pkr: liveRoomsActual,
          },
          {
            stream: "Messing, Dining & Room Service (POS)",
            budgeted_pkr: revPosBudget,
            actual_pkr: livePosActual,
          },
          {
            stream: "Guest Laundry & Valet Services",
            budgeted_pkr: revLaundryBudget,
            actual_pkr: liveLaundryActual,
          },
        ],
        expense_lines: [
          {
            stream: "Kitchen Food & Ration Cost (COGS)",
            budgeted_pkr: 320000,
            actual_pkr: expFoodActual,
          },
          {
            stream: "Housekeeping, Amenities & Laundry",
            budgeted_pkr: 140000,
            actual_pkr: expHkActual,
          },
          {
            stream: "HR Payroll, Overtime & Welfare",
            budgeted_pkr: 420000,
            actual_pkr: expHrActual,
          },
          {
            stream: "Utilities & Preventive Maintenance",
            budgeted_pkr: 210000,
            actual_pkr: expUtilActual,
          },
        ],
        prepared_by: "Chief Accountant",
      })
      setIsPnlOpen(false)
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleCapexSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!capexTitle.trim() || Number(capexCost) <= 0) return
    setIsSubmitting(true)
    try {
      await onCreateCapex({
        proposal_title: capexTitle.trim(),
        department: capexDept,
        estimated_cost_pkr: Number(capexCost),
        justification: capexJust.trim() || "Operational upgrade requirement",
      })
      setCapexTitle("")
      setCapexCost("")
      setCapexJust("")
      setIsCapexOpen(false)
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleDirSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!dirText.trim() || !dirOwner.trim()) return
    setIsSubmitting(true)
    try {
      await onCreateDirective({
        directive_text: dirText.trim(),
        action_owner: dirOwner.trim(),
        target_date: dirTargetDate,
        priority: dirPriority,
      })
      setDirText("")
      setIsDirOpen(false)
    } finally {
      setIsSubmitting(false)
    }
  }

  const pnlColumns = React.useMemo<ColumnDef<MgmtPnlReview>[]>(
    () => [
      createSelectColumn<MgmtPnlReview>(),
      {
        accessorKey: "review_period",
        header: "Period / Quarter",
        cell: ({ row }) => (
          <div>
            <span className="font-mono font-bold text-foreground">
              {row.original.review_period}
            </span>
            <p className="text-[11px] text-muted-foreground">
              {row.original.fiscal_quarter} &bull; {row.original.accounting_basis}
            </p>
          </div>
        ),
      },
      {
        accessorKey: "gross_revenue_pkr",
        header: "Gross Revenue (A)",
        cell: ({ row }) => (
          <span className="font-mono font-bold text-foreground">
            {formatPKR(row.getValue("gross_revenue_pkr"))}
          </span>
        ),
      },
      {
        accessorKey: "total_expense_pkr",
        header: "Operating Exp (B)",
        cell: ({ row }) => (
          <span className="font-mono text-muted-foreground">
            {formatPKR(row.getValue("total_expense_pkr"))}
          </span>
        ),
      },
      {
        accessorKey: "net_surplus_pkr",
        header: "Net Surplus (A-B)",
        cell: ({ row }) => {
          const val = Number(row.getValue("net_surplus_pkr"))
          return (
            <Badge
              className={`rounded-full font-mono text-xs ${
                val >= 0
                  ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                  : "bg-rose-500/15 text-rose-700 dark:text-rose-300"
              }`}
            >
              {formatPKR(val)}
            </Badge>
          )
        },
      },
      {
        accessorKey: "prepared_by",
        header: "Prepared By",
        cell: ({ row }) => (
          <span className="text-xs text-muted-foreground">
            {row.getValue("prepared_by")}
          </span>
        ),
      },
    ],
    []
  )

  const capexColumns = React.useMemo<ColumnDef<MgmtCapexProposal>[]>(
    () => [
      createSelectColumn<MgmtCapexProposal>(),
      {
        accessorKey: "proposal_title",
        header: "Proposal & Justification",
        cell: ({ row }) => (
          <div>
            <p className="font-bold text-foreground">{row.original.proposal_title}</p>
            <p className="text-[11px] text-muted-foreground">
              {row.original.justification}
            </p>
          </div>
        ),
      },
      {
        accessorKey: "department",
        header: "Department",
        cell: ({ row }) => (
          <Badge variant="outline" className="rounded-full text-[11px]">
            {row.getValue("department")}
          </Badge>
        ),
      },
      {
        accessorKey: "estimated_cost_pkr",
        header: "Est. Cost (PKR)",
        cell: ({ row }) => (
          <span className="font-mono font-bold text-foreground">
            {formatPKR(row.getValue("estimated_cost_pkr"))}
          </span>
        ),
      },
      {
        accessorKey: "decision",
        header: "Board Decision",
        cell: ({ row }) => {
          const d = row.getValue("decision") as MgmtCapexDecision
          const cls =
            d === "APPROVED"
              ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
              : d === "REJECTED"
                ? "bg-rose-500/15 text-rose-700 dark:text-rose-300"
                : d === "DEFERRED"
                  ? "bg-amber-500/15 text-amber-700 dark:text-amber-300"
                  : "bg-muted text-muted-foreground"
          return <Badge className={`rounded-full text-[11px] ${cls}`}>{d}</Badge>
        },
      },
      {
        id: "actions",
        header: () => <span className="sr-only">Actions</span>,
        cell: ({ row }) => {
          const prop = row.original
          if (prop.decision !== "PENDING") return null
          return (
            <div className="flex items-center justify-end gap-1.5">
              <Button
                size="sm"
                onClick={() => onDecideCapex(prop.id, "APPROVED")}
                className="h-7 px-2.5 rounded-full text-xs gap-1 bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer"
              >
                <CheckCircle2 className="size-3" />
                Approve
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => onDecideCapex(prop.id, "DEFERRED")}
                className="h-7 px-2.5 rounded-full text-xs cursor-pointer"
              >
                Defer
              </Button>
              <Button
                size="icon-xs"
                variant="ghost"
                onClick={() => onDecideCapex(prop.id, "REJECTED")}
                className="size-7 rounded-full text-destructive cursor-pointer"
                title="Reject"
              >
                <XCircle className="size-3.5" />
              </Button>
            </div>
          )
        },
      },
    ],
    [onDecideCapex]
  )

  const directiveColumns = React.useMemo<ColumnDef<MgmtExecutiveDirective>[]>(
    () => [
      createSelectColumn<MgmtExecutiveDirective>(),
      {
        accessorKey: "ref_code",
        header: "Ref #",
        cell: ({ row }) => (
          <span className="font-mono font-bold text-foreground">
            {row.getValue("ref_code")}
          </span>
        ),
      },
      {
        accessorKey: "directive_text",
        header: "Strategic Directive / Action Item",
        cell: ({ row }) => (
          <div>
            <p className="font-medium text-foreground">{row.original.directive_text}</p>
            <p className="text-[11px] text-muted-foreground">
              Owner: {row.original.action_owner}
            </p>
          </div>
        ),
      },
      {
        accessorKey: "target_date",
        header: "Target Date",
        cell: ({ row }) => (
          <span className="text-xs font-mono text-muted-foreground">
            {row.getValue("target_date")}
          </span>
        ),
      },
      {
        accessorKey: "priority",
        header: "Priority",
        cell: ({ row }) => {
          const pr = row.getValue("priority") as string
          return (
            <Badge
              variant={pr === "HIGH" ? "destructive" : "secondary"}
              className="rounded-full text-[11px]"
            >
              {pr}
            </Badge>
          )
        },
      },
      {
        accessorKey: "status",
        header: "Status",
        cell: ({ row }) => {
          const st = row.getValue("status") as MgmtDirectiveStatus
          const cls =
            st === "COMPLETED"
              ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
              : st === "IN_PROGRESS"
                ? "bg-blue-500/15 text-blue-700 dark:text-blue-300"
                : "bg-amber-500/15 text-amber-700 dark:text-amber-300"
          return (
            <Badge className={`rounded-full text-[11px] ${cls}`}>
              {st.replace(/_/g, " ")}
            </Badge>
          )
        },
      },
      {
        id: "actions",
        header: () => <span className="sr-only">Actions</span>,
        cell: ({ row }) => {
          const dir = row.original
          if (dir.status === "COMPLETED") return null
          return (
            <div className="flex justify-end gap-1.5">
              {dir.status === "OPEN" && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => onUpdateDirectiveStatus(dir.id, "IN_PROGRESS")}
                  className="h-7 px-2.5 rounded-full text-xs gap-1 cursor-pointer"
                >
                  <Clock className="size-3" /> Start
                </Button>
              )}
              <Button
                size="sm"
                onClick={() => onUpdateDirectiveStatus(dir.id, "COMPLETED")}
                className="h-7 px-3 rounded-full text-xs gap-1 bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer"
              >
                <CheckCircle2 className="size-3" /> Complete
              </Button>
            </div>
          )
        },
      },
    ],
    [onUpdateDirectiveStatus]
  )

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <Tabs
          value={activeTab}
          onValueChange={(v) => setActiveTab(v as any)}
          className="w-auto"
        >
          <TabsList className="h-9 p-1 bg-muted/80 border border-border/40 rounded-full">
            <TabsTrigger
              value="pnl"
              className="text-xs font-semibold gap-1.5 px-4 rounded-full cursor-pointer"
            >
              <Calculator className="size-3.5" />
              Financial P&amp;L vs. Budget
            </TabsTrigger>
            <TabsTrigger
              value="capex"
              className="text-xs font-semibold gap-1.5 px-4 rounded-full cursor-pointer"
            >
              <Landmark className="size-3.5" />
              CAPEX Proposals
            </TabsTrigger>
            <TabsTrigger
              value="directives"
              className="text-xs font-semibold gap-1.5 px-4 rounded-full cursor-pointer"
            >
              <ListChecks className="size-3.5" />
              Board Directives
            </TabsTrigger>
          </TabsList>
        </Tabs>

        <div>
          {activeTab === "pnl" && (
            <Button
              type="button"
              onClick={() => setIsPnlOpen(true)}
              className="rounded-full text-xs font-bold gap-1.5 cursor-pointer"
            >
              <Plus className="size-4" />
              Generate Live P&amp;L Snapshot
            </Button>
          )}
          {activeTab === "capex" && (
            <Button
              type="button"
              onClick={() => setIsCapexOpen(true)}
              className="rounded-full text-xs font-bold gap-1.5 cursor-pointer"
            >
              <Plus className="size-4" />
              New CAPEX Proposal
            </Button>
          )}
          {activeTab === "directives" && (
            <Button
              type="button"
              onClick={() => setIsDirOpen(true)}
              className="rounded-full text-xs font-bold gap-1.5 cursor-pointer"
            >
              <Plus className="size-4" />
              Issue Directive
            </Button>
          )}
        </div>
      </div>

      {activeTab === "pnl" && (
        <Card className="p-4 rounded-3xl border shadow-xs space-y-4">
          <div>
            <CardTitle className="text-base font-semibold">
              Departmental Revenue vs. Budget &amp; Net Surplus
            </CardTitle>
            <CardDescription className="text-xs">
              Tracks Rooms, POS F&amp;B, and Valet Laundry revenue against operating expenses.
            </CardDescription>
          </div>
          <DataTable
            columns={pnlColumns}
            data={pnlReviews}
            searchPlaceholder="Search financial periods..."
            emptyMessage="No P&L reviews recorded."
            pageSize={8}
          />
        </Card>
      )}

      {activeTab === "capex" && (
        <Card className="p-4 rounded-3xl border shadow-xs space-y-4">
          <div>
            <CardTitle className="text-base font-semibold">
              Capital Expenditure (CAPEX) &amp; Board Sanctions
            </CardTitle>
            <CardDescription className="text-xs">
              Equipment purchases, room refurbishments, and major facility proposals awaiting executive sanction.
            </CardDescription>
          </div>
          <DataTable
            columns={capexColumns}
            data={capexProposals}
            searchPlaceholder="Search proposals..."
            emptyMessage="No CAPEX proposals logged."
            pageSize={8}
          />
        </Card>
      )}

      {activeTab === "directives" && (
        <Card className="p-4 rounded-3xl border shadow-xs space-y-4">
          <div>
            <CardTitle className="text-base font-semibold">
              Executive Directives &amp; 30/90-Day Action Matrix
            </CardTitle>
            <CardDescription className="text-xs">
              Corrective and strategic directives assigned to department heads.
            </CardDescription>
          </div>
          <DataTable
            columns={directiveColumns}
            data={directives}
            searchPlaceholder="Search directives, owners..."
            emptyMessage="No executive directives logged."
            pageSize={8}
          />
        </Card>
      )}

      {/* MODAL: P&L */}
      <Dialog open={isPnlOpen} onOpenChange={setIsPnlOpen}>
        <DialogContent className="max-w-lg rounded-3xl">
          <DialogHeader>
            <DialogTitle>Generate P&amp;L Financial Review</DialogTitle>
            <DialogDescription className="text-xs">
              Actual revenues are auto-filled from live Front Office, POS, and Laundry records.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handlePnlSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">Period (YYYY-MM)</Label>
                <Input
                  value={pnlPeriod}
                  onChange={(e) => setPnlPeriod(e.target.value)}
                  className="h-9 rounded-full text-xs font-mono"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">Fiscal Quarter</Label>
                <Input
                  value={pnlQuarter}
                  onChange={(e) => setPnlQuarter(e.target.value)}
                  className="h-9 rounded-full text-xs"
                />
              </div>
            </div>

            <div className="rounded-2xl border p-3 bg-muted/20 space-y-2 text-xs">
              <p className="font-bold uppercase text-muted-foreground">
                Live Revenue Actuals vs. Budget (PKR)
              </p>
              <div className="flex justify-between">
                <span>Rooms Tariff (Actual: {formatPKR(liveRoomsActual)})</span>
                <Input
                  type="number"
                  value={revRoomsBudget}
                  onChange={(e) => setRevRoomsBudget(Number(e.target.value) || 0)}
                  className="w-28 h-7 rounded-full text-right font-mono text-xs"
                />
              </div>
              <div className="flex justify-between">
                <span>POS F&amp;B (Actual: {formatPKR(livePosActual)})</span>
                <Input
                  type="number"
                  value={revPosBudget}
                  onChange={(e) => setRevPosBudget(Number(e.target.value) || 0)}
                  className="w-28 h-7 rounded-full text-right font-mono text-xs"
                />
              </div>
              <div className="flex justify-between">
                <span>Valet Laundry (Actual: {formatPKR(liveLaundryActual)})</span>
                <Input
                  type="number"
                  value={revLaundryBudget}
                  onChange={(e) => setRevLaundryBudget(Number(e.target.value) || 0)}
                  className="w-28 h-7 rounded-full text-right font-mono text-xs"
                />
              </div>
            </div>

            <div className="rounded-2xl border p-3 bg-muted/20 space-y-2 text-xs">
              <p className="font-bold uppercase text-muted-foreground">
                Operating Expenditure Actuals (PKR)
              </p>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <Label className="text-[11px]">Kitchen COGS</Label>
                  <Input
                    type="number"
                    value={expFoodActual}
                    onChange={(e) => setExpFoodActual(Number(e.target.value) || 0)}
                    className="h-8 rounded-full font-mono text-xs"
                  />
                </div>
                <div>
                  <Label className="text-[11px]">HK &amp; Laundry</Label>
                  <Input
                    type="number"
                    value={expHkActual}
                    onChange={(e) => setExpHkActual(Number(e.target.value) || 0)}
                    className="h-8 rounded-full font-mono text-xs"
                  />
                </div>
                <div>
                  <Label className="text-[11px]">HR Payroll</Label>
                  <Input
                    type="number"
                    value={expHrActual}
                    onChange={(e) => setExpHrActual(Number(e.target.value) || 0)}
                    className="h-8 rounded-full font-mono text-xs"
                  />
                </div>
                <div>
                  <Label className="text-[11px]">Utilities &amp; Maint</Label>
                  <Input
                    type="number"
                    value={expUtilActual}
                    onChange={(e) => setExpUtilActual(Number(e.target.value) || 0)}
                    className="h-8 rounded-full font-mono text-xs"
                  />
                </div>
              </div>
            </div>

            <div className="flex justify-between text-xs font-bold px-1">
              <span>Net Surplus:</span>
              <span className="font-mono text-primary">
                {formatPKR(liveTotalRev - draftTotalExp)}
              </span>
            </div>

            <DialogFooter className="gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsPnlOpen(false)}
                className="rounded-full cursor-pointer"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={isSubmitting}
                className="rounded-full cursor-pointer"
              >
                {isSubmitting ? "Saving..." : "Save Financial Snapshot"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* MODAL: CAPEX */}
      <Dialog open={isCapexOpen} onOpenChange={setIsCapexOpen}>
        <DialogContent className="max-w-md rounded-3xl">
          <DialogHeader>
            <DialogTitle>New CAPEX Proposal</DialogTitle>
            <DialogDescription className="text-xs">
              Submit capital expenditure or major refurbishment proposal for board review.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCapexSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Proposal Title *</Label>
              <Input
                required
                value={capexTitle}
                onChange={(e) => setCapexTitle(e.target.value)}
                className="h-9 rounded-full text-xs"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">Department</Label>
                <Input
                  value={capexDept}
                  onChange={(e) => setCapexDept(e.target.value)}
                  className="h-9 rounded-full text-xs"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">Est. Cost (PKR) *</Label>
                <Input
                  required
                  type="number"
                  min={1}
                  value={capexCost}
                  onChange={(e) => setCapexCost(e.target.value)}
                  className="h-9 rounded-full text-xs font-mono"
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Operational Justification</Label>
              <Textarea
                rows={2}
                value={capexJust}
                onChange={(e) => setCapexJust(e.target.value)}
                className="rounded-2xl text-xs"
              />
            </div>
            <DialogFooter className="gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsCapexOpen(false)}
                className="rounded-full cursor-pointer"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={isSubmitting}
                className="rounded-full cursor-pointer"
              >
                Submit Proposal
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* MODAL: DIRECTIVE */}
      <Dialog open={isDirOpen} onOpenChange={setIsDirOpen}>
        <DialogContent className="max-w-md rounded-3xl">
          <DialogHeader>
            <DialogTitle>Issue Executive Directive</DialogTitle>
            <DialogDescription className="text-xs">
              Assign a strategic directive or corrective target to a department head.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleDirSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Directive Statement *</Label>
              <Textarea
                required
                rows={2}
                value={dirText}
                onChange={(e) => setDirText(e.target.value)}
                className="rounded-2xl text-xs"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Action Owner *</Label>
              <Input
                required
                value={dirOwner}
                onChange={(e) => setDirOwner(e.target.value)}
                className="h-9 rounded-full text-xs"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">Target Date</Label>
                <Input
                  type="date"
                  value={dirTargetDate}
                  onChange={(e) => setDirTargetDate(e.target.value)}
                  className="h-9 rounded-full text-xs font-mono"
                />
              </div>
              <AppSelect
                label="Priority"
                value={dirPriority}
                onValueChange={(v) => setDirPriority(v as "HIGH" | "MEDIUM")}
                options={[
                  { value: "HIGH", label: "High Priority" },
                  { value: "MEDIUM", label: "Medium Priority" },
                ]}
                triggerClassName="h-9 rounded-full text-xs"
              />
            </div>
            <DialogFooter className="gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsDirOpen(false)}
                className="rounded-full cursor-pointer"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={isSubmitting}
                className="rounded-full cursor-pointer"
              >
                Issue Directive
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
