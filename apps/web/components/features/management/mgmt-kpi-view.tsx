"use client"

import * as React from "react"
import { Card, CardTitle, CardDescription } from "@workspace/ui/components/card"
import { Badge } from "@workspace/ui/components/badge"
import { Button } from "@workspace/ui/components/button"
import { Input } from "@workspace/ui/components/input"
import { Label } from "@workspace/ui/components/label"
import { Textarea } from "@workspace/ui/components/textarea"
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
import type { ColumnDef } from "@tanstack/react-table"
import type {
  MgmtDailyExecutiveReport,
  MgmtExecutiveSummary,
  MgmtFacilityCheckItem,
} from "@workspace/types"
import { formatPKR } from "@/lib/utils/currency"
import {
  TrendingUp,
  BedDouble,
  UtensilsCrossed,
  ClipboardCheck,
  Wrench,
  Users,
  Star,
  Plus,
  CheckCircle2,
  AlertTriangle,
} from "lucide-react"

interface MgmtKpiViewProps {
  summary: MgmtExecutiveSummary | null
  dailyReports: MgmtDailyExecutiveReport[]
  onCreateDailyReport: (payload: any) => Promise<void>
}

const DEFAULT_FACILITY_CHECKS: MgmtFacilityCheckItem[] = [
  {
    area: "Power, HVAC & Utilities",
    inspection_point: "Standby generator fuel, boilers/geysers, water tanks",
    status: "OK",
    action_taken: "",
  },
  {
    area: "Safety, Fire & CCTV",
    inspection_point: "Fire alarm panel, extinguishers, perimeter CCTV active",
    status: "OK",
    action_taken: "",
  },
  {
    area: "VIP & Guest Feedback",
    inspection_point: "Guest complaints resolved, VIP protocol compliance",
    status: "OK",
    action_taken: "",
  },
  {
    area: "FO vs. HK Reconciliation",
    inspection_point: "Zero room status discrepancies; night audit balanced",
    status: "OK",
    action_taken: "",
  },
]

export function MgmtKpiView({
  summary,
  dailyReports,
  onCreateDailyReport,
}: MgmtKpiViewProps) {
  const [isModalOpen, setIsModalOpen] = React.useState(false)
  const [isSubmitting, setIsSubmitting] = React.useState(false)

  const [dutyManager, setDutyManager] = React.useState("Duty Manager Marcus Vance")
  const [activeCourses, setActiveCourses] = React.useState(
    "2 VIP Guests & Aerospace Course Delegation"
  )
  const [facilityStatus, setFacilityStatus] = React.useState<"NORMAL" | "HIGH_ALERT">(
    "NORMAL"
  )
  const [handoverNotes, setHandoverNotes] = React.useState("")
  const [checklist, setChecklist] = React.useState<MgmtFacilityCheckItem[]>(() =>
    DEFAULT_FACILITY_CHECKS.map((c) => ({ ...c }))
  )

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!dutyManager.trim() || !handoverNotes.trim()) return
    setIsSubmitting(true)
    try {
      await onCreateDailyReport({
        duty_manager: dutyManager.trim(),
        active_courses_vips: activeCourses.trim(),
        facility_status: facilityStatus,
        checklist,
        handover_notes: handoverNotes.trim(),
      })
      setHandoverNotes("")
      setChecklist(DEFAULT_FACILITY_CHECKS.map((c) => ({ ...c })))
      setIsModalOpen(false)
    } finally {
      setIsSubmitting(false)
    }
  }

  const columns = React.useMemo<ColumnDef<MgmtDailyExecutiveReport>[]>(
    () => [
      createSelectColumn<MgmtDailyExecutiveReport>(),
      {
        accessorKey: "report_date",
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Date" />
        ),
        cell: ({ row }) => (
          <span className="font-mono font-bold text-foreground">
            {row.getValue("report_date")}
          </span>
        ),
      },
      {
        accessorKey: "duty_manager",
        header: "Duty Manager / OIC",
        cell: ({ row }) => (
          <div>
            <span className="font-semibold text-foreground">
              {row.original.duty_manager}
            </span>
            <p className="text-[11px] text-muted-foreground">
              {row.original.active_courses_vips}
            </p>
          </div>
        ),
      },
      {
        accessorKey: "facility_status",
        header: "Facility Status",
        cell: ({ row }) => {
          const st = row.getValue("facility_status") as string
          return (
            <Badge
              className={`rounded-full text-[11px] ${
                st === "NORMAL"
                  ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                  : "bg-rose-500/15 text-rose-700 dark:text-rose-300"
              }`}
            >
              {st.replace(/_/g, " ")}
            </Badge>
          )
        },
      },
      {
        id: "checks",
        header: "Facility Checks",
        cell: ({ row }) => {
          const total = row.original.checklist.length
          const okCount = row.original.checklist.filter((c) => c.status === "OK").length
          return (
            <Badge variant="outline" className="rounded-full font-mono text-xs">
              {okCount}/{total} OK
            </Badge>
          )
        },
      },
      {
        accessorKey: "handover_notes",
        header: "Directives & Handover Notes",
        cell: ({ row }) => (
          <span className="text-xs text-muted-foreground line-clamp-2">
            {row.getValue("handover_notes")}
          </span>
        ),
      },
    ],
    []
  )

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold font-heading text-foreground">
            Executive KPI Scorecard &amp; Daily OIC Report
          </h2>
          <p className="text-xs text-muted-foreground">
            Live cross-department rollup aggregating Front Office, POS, Housekeeping, Engineering Maintenance, and HR metrics.
          </p>
        </div>

        <Button
          type="button"
          onClick={() => setIsModalOpen(true)}
          className="rounded-full text-xs font-bold gap-1.5 cursor-pointer"
        >
          <Plus className="size-4" />
          Log Daily Executive Report
        </Button>
      </div>

      {/* 8 Live KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Card className="p-4 rounded-3xl border shadow-xs space-y-1">
          <div className="flex items-center justify-between text-xs text-muted-foreground font-semibold uppercase">
            <span>Occupancy</span>
            <BedDouble className="size-4 text-primary" />
          </div>
          <p className="text-2xl font-extrabold text-foreground font-heading">
            {summary?.occupancy_percent ?? 0}%
          </p>
          <p className="text-[11px] text-muted-foreground">
            {summary?.occupied_rooms ?? 0} of {summary?.total_rooms ?? 0} rooms occupied
          </p>
        </Card>

        <Card className="p-4 rounded-3xl border shadow-xs space-y-1">
          <div className="flex items-center justify-between text-xs text-muted-foreground font-semibold uppercase">
            <span>ADR / RevPAR</span>
            <TrendingUp className="size-4 text-emerald-500" />
          </div>
          <p className="text-xl font-extrabold text-foreground font-mono">
            {formatPKR(summary?.adr_pkr ?? 0)}
          </p>
          <p className="text-[11px] text-muted-foreground font-mono">
            RevPAR: {formatPKR(summary?.revpar_pkr ?? 0)}
          </p>
        </Card>

        <Card className="p-4 rounded-3xl border shadow-xs space-y-1">
          <div className="flex items-center justify-between text-xs text-muted-foreground font-semibold uppercase">
            <span>Combined Revenue</span>
            <TrendingUp className="size-4 text-blue-500" />
          </div>
          <p className="text-xl font-extrabold text-primary font-mono">
            {formatPKR(summary?.combined_revenue_pkr ?? 0)}
          </p>
          <p className="text-[11px] text-muted-foreground">
            Rooms + POS + Valet Laundry
          </p>
        </Card>

        <Card className="p-4 rounded-3xl border shadow-xs space-y-1">
          <div className="flex items-center justify-between text-xs text-muted-foreground font-semibold uppercase">
            <span>POS Dining Revenue</span>
            <UtensilsCrossed className="size-4 text-amber-500" />
          </div>
          <p className="text-xl font-extrabold text-foreground font-mono">
            {formatPKR(summary?.pos_revenue_pkr ?? 0)}
          </p>
          <p className="text-[11px] text-muted-foreground">
            {summary?.pos_completed_orders ?? 0} completed POS orders
          </p>
        </Card>

        <Card className="p-4 rounded-3xl border shadow-xs space-y-1">
          <div className="flex items-center justify-between text-xs text-muted-foreground font-semibold uppercase">
            <span>HK Audit Pass Rate</span>
            <ClipboardCheck className="size-4 text-emerald-500" />
          </div>
          <p className="text-2xl font-extrabold text-emerald-600 dark:text-emerald-400 font-heading">
            {summary?.hk_inspection_pass_rate ?? 100}%
          </p>
          <p className="text-[11px] text-muted-foreground">
            {summary?.hk_total_inspections ?? 0} inspections logged
          </p>
        </Card>

        <Card className="p-4 rounded-3xl border shadow-xs space-y-1">
          <div className="flex items-center justify-between text-xs text-muted-foreground font-semibold uppercase">
            <span>Open Maintenance</span>
            <Wrench className="size-4 text-rose-500" />
          </div>
          <p className="text-2xl font-extrabold text-foreground font-heading">
            {summary?.open_maintenance_orders ?? 0}
          </p>
          <p className="text-[11px] text-muted-foreground">
            {summary?.ooo_rooms ?? 0} room(s) Out of Order
          </p>
        </Card>

        <Card className="p-4 rounded-3xl border shadow-xs space-y-1">
          <div className="flex items-center justify-between text-xs text-muted-foreground font-semibold uppercase">
            <span>Active Staff Strength</span>
            <Users className="size-4 text-blue-500" />
          </div>
          <p className="text-2xl font-extrabold text-foreground font-heading">
            {summary?.active_staff_count ?? 0}
          </p>
          <p className="text-[11px] text-muted-foreground">
            {summary?.pending_leave_requests ?? 0} pending leave request(s)
          </p>
        </Card>

        <Card className="p-4 rounded-3xl border shadow-xs space-y-1">
          <div className="flex items-center justify-between text-xs text-muted-foreground font-semibold uppercase">
            <span>Guest Satisfaction</span>
            <Star className="size-4 text-amber-500" />
          </div>
          <p className="text-2xl font-extrabold text-foreground font-heading">
            {summary?.avg_guest_satisfaction ?? 5} / 5.0
          </p>
          <p className="text-[11px] text-muted-foreground">
            {summary?.open_complaints ?? 0} open CAPA complaint(s)
          </p>
        </Card>
      </div>

      {/* Market Segmentation Breakdown */}
      <Card className="p-5 rounded-3xl border shadow-xs space-y-4">
        <div>
          <CardTitle className="text-base font-semibold">
            Occupancy &amp; Revenue Segmentation Breakdown
          </CardTitle>
          <CardDescription className="text-xs">
            Live room-night distribution across client tiers from Front Office reservations.
          </CardDescription>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
          {(summary?.segments || []).map((seg) => (
            <div
              key={seg.tier}
              className="p-4 rounded-2xl border bg-muted/20 space-y-2"
            >
              <p className="text-xs font-bold text-foreground">{seg.tier}</p>
              <div className="flex items-baseline justify-between">
                <span className="text-lg font-extrabold font-mono text-primary">
                  {formatPKR(seg.revenue_pkr)}
                </span>
                <Badge variant="secondary" className="rounded-full text-[11px]">
                  {seg.mix_share_percent}% share
                </Badge>
              </div>
              <p className="text-[11px] text-muted-foreground">
                {seg.room_nights} Room Night(s)
              </p>
            </div>
          ))}
        </div>
      </Card>

      {/* Daily Executive OIC Report Log */}
      <Card className="p-4 rounded-3xl border shadow-xs space-y-4">
        <div>
          <CardTitle className="text-base font-semibold">
            Daily Executive Facility &amp; Shift Reports
          </CardTitle>
          <CardDescription className="text-xs">
            Daily OIC / Duty Manager operational health check and shift handover directives.
          </CardDescription>
        </div>

        <DataTable
          columns={columns}
          data={dailyReports}
          searchPlaceholder="Search reports by duty manager, notes..."
          emptyMessage="No daily executive reports logged."
          pageSize={8}
        />
      </Card>

      {/* Modal: Daily Report */}
      <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
        <DialogContent className="max-w-2xl max-h-[92vh] overflow-y-auto rounded-3xl">
          <DialogHeader>
            <DialogTitle>Log Daily Executive OIC Report</DialogTitle>
            <DialogDescription className="text-xs">
              Complete the 4-point facility, security, VIP, and reconciliation checklist.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">Duty Manager / OIC *</Label>
                <Input
                  required
                  value={dutyManager}
                  onChange={(e) => setDutyManager(e.target.value)}
                  className="h-9 rounded-full text-xs"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">Active Courses / VIPs</Label>
                <Input
                  value={activeCourses}
                  onChange={(e) => setActiveCourses(e.target.value)}
                  className="h-9 rounded-full text-xs"
                />
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Label className="text-xs font-semibold">Facility Alert Level:</Label>
              <Button
                type="button"
                size="sm"
                variant={facilityStatus === "NORMAL" ? "default" : "outline"}
                onClick={() => setFacilityStatus("NORMAL")}
                className="h-7 px-3 rounded-full text-xs cursor-pointer"
              >
                Normal Operations
              </Button>
              <Button
                type="button"
                size="sm"
                variant={facilityStatus === "HIGH_ALERT" ? "destructive" : "outline"}
                onClick={() => setFacilityStatus("HIGH_ALERT")}
                className="h-7 px-3 rounded-full text-xs cursor-pointer"
              >
                High Alert
              </Button>
            </div>

            <div className="rounded-2xl border p-3 bg-muted/20 space-y-2">
              {checklist.map((item, idx) => (
                <div
                  key={item.area}
                  className="grid grid-cols-1 md:grid-cols-12 gap-2 items-center p-2.5 rounded-2xl bg-card border text-xs"
                >
                  <div className="md:col-span-5">
                    <p className="font-bold text-foreground">{item.area}</p>
                    <p className="text-[11px] text-muted-foreground">
                      {item.inspection_point}
                    </p>
                  </div>
                  <div className="md:col-span-3 flex gap-1.5">
                    <Button
                      type="button"
                      size="sm"
                      variant={item.status === "OK" ? "default" : "outline"}
                      onClick={() =>
                        setChecklist((prev) =>
                          prev.map((c, i) => (i === idx ? { ...c, status: "OK" } : c))
                        )
                      }
                      className="h-7 px-2.5 rounded-full text-xs gap-1 cursor-pointer"
                    >
                      <CheckCircle2 className="size-3" /> OK
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant={item.status === "ISSUE" ? "destructive" : "outline"}
                      onClick={() =>
                        setChecklist((prev) =>
                          prev.map((c, i) => (i === idx ? { ...c, status: "ISSUE" } : c))
                        )
                      }
                      className="h-7 px-2.5 rounded-full text-xs gap-1 cursor-pointer"
                    >
                      <AlertTriangle className="size-3" /> Issue
                    </Button>
                  </div>
                  <Input
                    value={item.action_taken || ""}
                    onChange={(e) =>
                      setChecklist((prev) =>
                        prev.map((c, i) =>
                          i === idx ? { ...c, action_taken: e.target.value } : c
                        )
                      )
                    }
                    placeholder="Action / remarks..."
                    className="md:col-span-4 h-8 rounded-full text-xs"
                  />
                </div>
              ))}
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">
                Duty Manager Handover &amp; Critical Directives *
              </Label>
              <Textarea
                required
                rows={3}
                value={handoverNotes}
                onChange={(e) => setHandoverNotes(e.target.value)}
                placeholder="Key operational directives for next shift..."
                className="rounded-2xl text-xs"
              />
            </div>

            <DialogFooter className="gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsModalOpen(false)}
                className="rounded-full cursor-pointer"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={isSubmitting}
                className="rounded-full cursor-pointer"
              >
                {isSubmitting ? "Saving..." : "Submit Executive Report"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
