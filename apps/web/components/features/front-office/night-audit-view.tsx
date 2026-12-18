"use client"

import * as React from "react"
import { Card, CardHeader, CardTitle, CardDescription } from "@workspace/ui/components/card"
import { Badge } from "@workspace/ui/components/badge"
import { Button } from "@workspace/ui/components/button"
import { Input } from "@workspace/ui/components/input"
import {
  DataTable,
  createSelectColumn,
  DataTableColumnHeader,
} from "@/components/shared/data-table"
import type { ColumnDef } from "@tanstack/react-table"
import { formatPKR } from "@/lib/utils/currency"
import { Moon, Play, Download, Calendar, BedDouble, Receipt, CheckCircle2 } from "lucide-react"

interface NightAuditViewProps {
  nightAuditRuns: any[]
  businessDate?: string
  onRunNightAudit: (data: any) => Promise<void>
}

export function NightAuditView({
  nightAuditRuns,
  businessDate,
  onRunNightAudit,
}: NightAuditViewProps) {
  const defaultDate = businessDate || new Date().toISOString().slice(0, 10)
  const [selectedDate, setSelectedDate] = React.useState(defaultDate)
  const [isSubmitting, setIsSubmitting] = React.useState(false)

  React.useEffect(() => {
    if (businessDate) {
      setSelectedDate(businessDate)
    }
  }, [businessDate])

  const latestRun = nightAuditRuns[0]
  const alreadyRunForSelectedDate = React.useMemo(
    () => nightAuditRuns.some((r) => (r.audit_date || r.business_date) === selectedDate),
    [nightAuditRuns, selectedDate]
  )

  const totalRoomsPosted = nightAuditRuns.reduce(
    (sum, run) => sum + (Number(run.occupied_rooms ?? run.rooms_posted_count) || 0),
    0
  )
  const totalRevenuePosted = nightAuditRuns.reduce(
    (sum, run) => sum + (Number(run.total_room_revenue) || 0),
    0
  )

  const auditColumns = React.useMemo<ColumnDef<any>[]>(
    () => [
      createSelectColumn<any>(),
      {
        id: "audit_date",
        accessorFn: (row) => row.audit_date || row.business_date || "—",
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Business Date" />
        ),
        cell: ({ row }) => (
          <span className="font-mono font-bold text-foreground">
            {row.getValue("audit_date")}
          </span>
        ),
        enableSorting: true,
      },
      {
        accessorKey: "auditor_name",
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Auditor" />
        ),
        cell: ({ row }) => <span>{row.getValue("auditor_name")}</span>,
        enableSorting: true,
      },
      {
        id: "occupied_rooms",
        accessorFn: (row) => Number(row.occupied_rooms ?? row.rooms_posted_count ?? 0),
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Rooms Posted" />
        ),
        cell: ({ row }) => (
          <span className="font-semibold">
            {row.getValue("occupied_rooms")} room{Number(row.getValue("occupied_rooms")) === 1 ? "" : "s"}
          </span>
        ),
        enableSorting: true,
      },
      {
        accessorKey: "total_room_revenue",
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Room Revenue" />
        ),
        cell: ({ row }) => (
          <span className="font-semibold text-foreground font-mono">
            {formatPKR(Number(row.getValue("total_room_revenue")) || 0)}
          </span>
        ),
        enableSorting: true,
      },
      {
        id: "tax_revenue",
        accessorFn: (row) => {
          if (row.total_tax_revenue !== undefined) return Number(row.total_tax_revenue) || 0
          const totalCharges = Number(row.total_charges_posted) || 0
          const roomRev = Number(row.total_room_revenue) || 0
          return Math.max(0, totalCharges - roomRev)
        },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Tax & Fees" />
        ),
        cell: ({ row }) => (
          <span className="text-muted-foreground font-mono">
            {formatPKR(Number(row.getValue("tax_revenue")) || 0)}
          </span>
        ),
        enableSorting: true,
      },
      {
        id: "trial_balance_status",
        accessorFn: (row) => row.trial_balance_status || row.status || "COMPLETED",
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Trial Balance" />
        ),
        cell: ({ row }) => {
          const status = String(row.getValue("trial_balance_status"))
          const isBalanced = status === "BALANCED" || status === "COMPLETED"
          return (
            <Badge
              className={
                isBalanced
                  ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                  : "bg-rose-500/15 text-rose-700 dark:text-rose-300"
              }
            >
              {status.replace(/_/g, " ")}
            </Badge>
          )
        },
        enableSorting: true,
      },
      {
        id: "run_timestamp",
        accessorFn: (row) => row.run_timestamp || row.created_at || "",
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Timestamp" />
        ),
        cell: ({ row }) => {
          const val = row.getValue("run_timestamp") as string
          return (
            <span className="font-mono text-muted-foreground">
              {val ? val.slice(0, 16).replace("T", " ") : "—"}
            </span>
          )
        },
        enableSorting: true,
      },
    ],
    []
  )

  const handleAuditTrigger = async () => {
    if (alreadyRunForSelectedDate) return
    if (
      !confirm(
        `Are you sure you want to execute Night Audit for ${selectedDate}? This will post room & tax charges and close the business day.`
      )
    ) {
      return
    }
    setIsSubmitting(true)
    try {
      await onRunNightAudit({
        business_date: selectedDate,
        auditor_name: "Lead Night Auditor",
        notes: "Automated end-of-day trial balance and revenue post.",
      })
    } catch {
      // Error toast is already displayed by handleRunNightAudit
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="space-y-6">
      {/* Night Audit Execution Banner */}
      <Card className="rounded-3xl border-primary/30 bg-gradient-to-r from-primary/5 via-background to-secondary/5">
        <CardHeader>
          <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <Moon className="size-5 text-primary" />
                <CardTitle className="text-lg font-heading font-bold">
                  End-of-Day Night Audit Procedure
                </CardTitle>
                {alreadyRunForSelectedDate && (
                  <Badge className="bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 text-[11px]">
                    <CheckCircle2 className="size-3 mr-1" />
                    Completed for {selectedDate}
                  </Badge>
                )}
              </div>
              <CardDescription className="text-xs mt-1">
                Automated PMS end-of-day sequence: posts room charges and taxes to all in-house guest folios, verifies cashier reconciliations, rolls the business date, and locks the ledger.
              </CardDescription>
            </div>
            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <Input
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="h-9 w-40 rounded-full text-xs font-mono bg-background"
                aria-label="Audit Business Date"
              />
              <Button
                onClick={handleAuditTrigger}
                disabled={isSubmitting || alreadyRunForSelectedDate || !selectedDate}
                className="gap-2 rounded-full shadow-lg bg-primary hover:bg-primary/90 text-primary-foreground font-semibold cursor-pointer"
              >
                <Play className="size-4" />
                {isSubmitting
                  ? "Executing Night Audit..."
                  : alreadyRunForSelectedDate
                    ? "Already Executed"
                    : "Execute Night Audit Run"}
              </Button>
            </div>
          </div>
        </CardHeader>
      </Card>

      {/* Summary KPIs */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <Card className="p-3.5 bg-card/60 backdrop-blur-xs border shadow-xs space-y-1">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-medium text-muted-foreground uppercase">
              Current Business Date
            </span>
            <Calendar className="size-3.5 text-primary" />
          </div>
          <div className="text-xl font-bold font-mono text-foreground">
            {defaultDate}
          </div>
          <p className="text-[10px] text-muted-foreground">Active ledger date</p>
        </Card>

        <Card className="p-3.5 bg-card/60 backdrop-blur-xs border shadow-xs space-y-1">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-medium text-muted-foreground uppercase">
              Completed Runs
            </span>
            <CheckCircle2 className="size-3.5 text-emerald-500" />
          </div>
          <div className="text-2xl font-bold text-foreground font-heading">
            {nightAuditRuns.length}
          </div>
          <p className="text-[10px] text-muted-foreground">
            {latestRun ? `Last: ${latestRun.audit_date || latestRun.business_date}` : "No runs yet"}
          </p>
        </Card>

        <Card className="p-3.5 bg-card/60 backdrop-blur-xs border shadow-xs space-y-1">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-medium text-muted-foreground uppercase">
              Total Rooms Posted
            </span>
            <BedDouble className="size-3.5 text-blue-500" />
          </div>
          <div className="text-2xl font-bold text-foreground font-heading">
            {totalRoomsPosted}
          </div>
          <p className="text-[10px] text-muted-foreground">Across recorded runs</p>
        </Card>

        <Card className="p-3.5 bg-card/60 backdrop-blur-xs border shadow-xs space-y-1">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-medium text-muted-foreground uppercase">
              Room Revenue Posted
            </span>
            <Receipt className="size-3.5 text-purple-500" />
          </div>
          <div className="text-xl font-bold text-foreground font-heading">
            {formatPKR(totalRevenuePosted)}
          </div>
          <p className="text-[10px] text-muted-foreground">Cumulative audit trail</p>
        </Card>
      </div>

      {/* Audit Runs History */}
      <Card className="p-4 rounded-3xl border shadow-xs bg-card space-y-4">
        <CardTitle className="text-base font-semibold">
          Night Audit Ledger History & Audit Trail
        </CardTitle>

        <DataTable
          columns={auditColumns}
          data={nightAuditRuns}
          searchPlaceholder="Search audit runs by date, auditor..."
          bulkActions={[
            {
              label: "Export Audit History (CSV)",
              icon: Download,
              onClick: (selected) => {
                const headers = ["Business Date,Auditor,Rooms,Revenue,Tax,Trial Balance,Timestamp"]
                const rows = selected.map((r) => {
                  const date = r.audit_date || r.business_date || ""
                  const rooms = r.occupied_rooms ?? r.rooms_posted_count ?? 0
                  const rev = Number(r.total_room_revenue) || 0
                  const tax =
                    r.total_tax_revenue !== undefined
                      ? Number(r.total_tax_revenue) || 0
                      : Math.max(0, (Number(r.total_charges_posted) || 0) - rev)
                  const status = r.trial_balance_status || r.status || ""
                  const ts = r.run_timestamp || r.created_at || ""
                  return `"${date}","${r.auditor_name}",${rooms},${rev},${tax},"${status}","${ts}"`
                })
                const blob = new Blob([[headers, ...rows].join("\n")], {
                  type: "text/csv;charset=utf-8;",
                })
                const url = URL.createObjectURL(blob)
                const link = document.createElement("a")
                link.href = url
                link.download = `night-audit-history-${new Date().toISOString().slice(0, 10)}.csv`
                link.click()
              },
            },
          ]}
          emptyMessage="No previous night audit runs recorded."
          pageSize={10}
        />
      </Card>
    </div>
  )
}
