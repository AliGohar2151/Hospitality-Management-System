"use client"

import * as React from "react"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@workspace/ui/components/card"
import { Badge } from "@workspace/ui/components/badge"
import { Button } from "@workspace/ui/components/button"
import { Input } from "@workspace/ui/components/input"
import { Label } from "@workspace/ui/components/label"
import { Textarea } from "@workspace/ui/components/textarea"
import {
  DataTable,
  createSelectColumn,
  DataTableColumnHeader,
  DataTableRowActions,
  type DataTableBulkAction,
  type DataTableFacetedFilterConfig,
} from "@/components/shared/data-table"
import type { ColumnDef } from "@tanstack/react-table"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@workspace/ui/components/dialog"
import { Tabs, TabsList, TabsTrigger } from "@workspace/ui/components/tabs"
import { formatPKR } from "@/lib/utils/currency"
import { AppSelect, type SelectOption } from "@/components/shared/app-select"
import type { ShiftType } from "@workspace/types"
import {
  Wrench,
  AlertOctagon,
  BookOpen,
  PlusCircle,
  Download,
} from "lucide-react"

interface InterdepartmentalViewProps {
  discrepancies: any[]
  maintenanceOrders: any[]
  logbookEntries: any[]
  rooms: any[]
  onReportDiscrepancy: (data: any) => Promise<void>
  onResolveDiscrepancy: (id: string, notes: string) => Promise<void>
  onCreateMaintenance: (data: any) => Promise<void>
  onUpdateMaintenanceStatus: (id: string, status: string) => Promise<void>
  onAddLogbookEntry: (data: any) => Promise<void>
}

export function InterdepartmentalView({
  discrepancies,
  maintenanceOrders,
  logbookEntries,
  rooms,
  onReportDiscrepancy,
  onResolveDiscrepancy,
  onCreateMaintenance,
  onUpdateMaintenanceStatus,
  onAddLogbookEntry,
}: InterdepartmentalViewProps) {
  const [activeTab, setActiveTab] = React.useState<"discrepancies" | "maintenance" | "logbook">("discrepancies")


  const discrepancyTypeOptions: SelectOption[] = [
    { value: "SLEEP", label: "Sleep (PMS says occupied, room is vacant)" },
    { value: "SKIP", label: "Skip (PMS says vacant, guest baggage found)" },
    { value: "STATUS_MISMATCH", label: "Status Mismatch (Dirty vs Clean)" },
  ]

  const priorityOptions: SelectOption[] = [
    { value: "LOW", label: "Low Priority" },
    { value: "MEDIUM", label: "Medium Priority" },
    { value: "HIGH", label: "High (Guest In-House)" },
    { value: "EMERGENCY", label: "Emergency (Plumbing/Electrical)" },
  ]

  const shiftOptions: SelectOption[] = [
    { value: "MORNING", label: "Morning Shift" },
    { value: "EVENING", label: "Evening Shift" },
    { value: "NIGHT_AUDIT", label: "Night Audit Shift" },
  ]

  const logCategoryOptions: SelectOption[] = [
    { value: "HANDOVER", label: "Shift Handover" },
    { value: "VIP_ARRIVAL", label: "VIP Guest Arrival" },
    { value: "GUEST_INCIDENT", label: "Guest Incident" },
    { value: "FACILITY_NOTE", label: "Facility Notice" },
  ]

  // Discrepancy Modal
  const [isDiscModalOpen, setIsDiscModalOpen] = React.useState(false)
  const [discRoomId, setDiscRoomId] = React.useState("")
  const [discPmsStatus, setDiscPmsStatus] = React.useState("VC")
  const [discHkStatus, setDiscHkStatus] = React.useState("OD")
  const [discDiscrepancyType, setDiscDiscrepancyType] = React.useState("SLEEP")

  // Maintenance Modal
  const [isMaintModalOpen, setIsMaintModalOpen] = React.useState(false)
  const [maintRoomId, setMaintRoomId] = React.useState("")
  const [maintIssue, setMaintIssue] = React.useState("Bathroom mixer faucet leaking")
  const [maintPriority, setMaintPriority] = React.useState("MEDIUM")

  // Logbook Modal
  const [isLogModalOpen, setIsLogModalOpen] = React.useState(false)
  const [logShift, setLogShift] = React.useState<ShiftType>("MORNING")
  const [logCategory, setLogCategory] = React.useState("HANDOVER")
  const [logNotes, setLogNotes] = React.useState("")

  const [isSubmitting, setIsSubmitting] = React.useState(false)

  React.useEffect(() => {
    if (rooms.length > 0 && !discRoomId) {
      setDiscRoomId(rooms[0].id)
      setMaintRoomId(rooms[0].id)
    }
  }, [rooms, discRoomId])

  // Discrepancy Columns
  const discrepancyColumns = React.useMemo<ColumnDef<any>[]>(
    () => [
      createSelectColumn<any>(),
      {
        id: "room",
        accessorFn: (row) => row.room?.room_number || "Room",
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Room" />
        ),
        cell: ({ row }) => (
          <span className="font-bold text-foreground">
            Room {row.original.room?.room_number || "Room"}
          </span>
        ),
        enableSorting: true,
      },
      {
        accessorKey: "discrepancy_type",
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Type" />
        ),
        cell: ({ row }) => (
          <Badge variant="outline" className="font-mono text-[10px]">
            {row.getValue("discrepancy_type")}
          </Badge>
        ),
        filterFn: (row, id, value: string[]) => value.includes(row.getValue(id)),
        enableSorting: true,
      },
      {
        accessorKey: "pms_status",
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="PMS Status" />
        ),
        cell: ({ row }) => (
          <span className="font-semibold text-muted-foreground">
            {row.getValue("pms_status")}
          </span>
        ),
        enableSorting: true,
      },
      {
        accessorKey: "housekeeping_actual_status",
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="HK Actual" />
        ),
        cell: ({ row }) => (
          <span className="font-bold text-rose-600 dark:text-rose-400">
            {row.getValue("housekeeping_actual_status")}
          </span>
        ),
        enableSorting: true,
      },
      {
        accessorKey: "reported_by_staff",
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Reported By" />
        ),
        cell: ({ row }) => <span>{row.getValue("reported_by_staff")}</span>,
        enableSorting: true,
      },
      {
        accessorKey: "resolved",
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Status" />
        ),
        cell: ({ row }) => {
          const resolved = row.getValue("resolved")
          return resolved ? (
            <Badge className="bg-emerald-500/15 text-emerald-700 dark:text-emerald-300">
              Resolved
            </Badge>
          ) : (
            <Badge variant="destructive">Pending Investigation</Badge>
          )
        },
        enableSorting: true,
      },
      {
        id: "actions",
        header: () => <span className="sr-only">Action</span>,
        cell: ({ row }) => {
          const disc = row.original
          return (
            <div className="flex items-center justify-end" onClick={(e) => e.stopPropagation()}>
              {!disc.resolved && (
                <Button
                  variant="outline"
                  size="sm"
                  className="h-7 text-xs"
                  onClick={() => {
                    const notes = prompt("Resolution notes:", "Inspected and reconciled.")
                    if (notes) onResolveDiscrepancy(disc.id, notes)
                  }}
                >
                  Resolve
                </Button>
              )}
            </div>
          )
        },
        enableSorting: false,
        enableHiding: false,
      },
    ],
    [onResolveDiscrepancy]
  )

  // Maintenance Columns
  const maintenanceColumns = React.useMemo<ColumnDef<any>[]>(
    () => [
      createSelectColumn<any>(),
      {
        id: "room",
        accessorFn: (row) => row.room?.room_number || "Room",
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Room" />
        ),
        cell: ({ row }) => (
          <span className="font-bold text-foreground">
            Room {row.original.room?.room_number || "Room"}
          </span>
        ),
        enableSorting: true,
      },
      {
        accessorKey: "priority",
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Priority" />
        ),
        cell: ({ row }) => {
          const priority = row.getValue("priority") as string
          return (
            <Badge
              variant={
                priority === "HIGH" || priority === "EMERGENCY" ? "destructive" : "secondary"
              }
            >
              {priority}
            </Badge>
          )
        },
        filterFn: (row, id, value: string[]) => value.includes(row.getValue(id)),
        enableSorting: true,
      },
      {
        accessorKey: "issue_description",
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Issue Description" />
        ),
        cell: ({ row }) => (
          <span className="font-medium text-foreground">
            {row.getValue("issue_description")}
          </span>
        ),
        enableSorting: true,
      },
      {
        accessorKey: "reported_by_staff",
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Reported By" />
        ),
        cell: ({ row }) => {
          const order = row.original
          return (
            <span className="text-muted-foreground">
              {order.reported_by_staff} ({order.reported_by_department})
            </span>
          )
        },
        enableSorting: true,
      },
      {
        accessorKey: "status",
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Status" />
        ),
        cell: ({ row }) => (
          <Badge variant="outline">{row.getValue("status") as string}</Badge>
        ),
        filterFn: (row, id, value: string[]) => value.includes(row.getValue(id)),
        enableSorting: true,
      },
      {
        id: "actions",
        header: () => <span className="sr-only">Action</span>,
        cell: ({ row }) => {
          const order = row.original
          return (
            <div className="flex items-center justify-end" onClick={(e) => e.stopPropagation()}>
              {order.status !== "COMPLETED" && (
                <Button
                  variant="outline"
                  size="sm"
                  className="h-7 text-xs"
                  onClick={() => onUpdateMaintenanceStatus(order.id, "COMPLETED")}
                >
                  Mark Repaired
                </Button>
              )}
            </div>
          )
        },
        enableSorting: false,
        enableHiding: false,
      },
    ],
    [onUpdateMaintenanceStatus]
  )

  // Logbook Columns
  const logbookColumns = React.useMemo<ColumnDef<any>[]>(
    () => [
      createSelectColumn<any>(),
      {
        id: "timestamp",
        accessorFn: (row) => row.created_at || row.timestamp,
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Time" />
        ),
        cell: ({ row }) => {
          const val = (row.original.created_at || row.original.timestamp) as string
          return (
            <span className="font-mono text-muted-foreground text-[11px]">
              {val ? val.slice(0, 16).replace("T", " ") : "—"}
            </span>
          )
        },
        enableSorting: true,
      },
      {
        accessorKey: "shift",
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Shift" />
        ),
        cell: ({ row }) => (
          <Badge variant="outline" className="text-[10px]">
            {row.getValue("shift")}
          </Badge>
        ),
        filterFn: (row, id, value: string[]) => value.includes(row.getValue(id)),
        enableSorting: true,
      },
      {
        accessorKey: "category",
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Category" />
        ),
        cell: ({ row }) => (
          <Badge variant="secondary" className="text-[10px]">
            {row.getValue("category")}
          </Badge>
        ),
        filterFn: (row, id, value: string[]) => value.includes(row.getValue(id)),
        enableSorting: true,
      },
      {
        id: "notes",
        accessorFn: (row) => row.notes || row.entry_text,
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Entry / Directive" />
        ),
        cell: ({ row }) => (
          <span className="font-medium text-foreground">{row.original.notes || row.original.entry_text}</span>
        ),
        enableSorting: true,
      },
      {
        id: "author",
        accessorFn: (row) => row.author_name || row.author_staff_name,
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Logged By" />
        ),
        cell: ({ row }) => (
          <span className="text-muted-foreground">{row.original.author_name || row.original.author_staff_name}</span>
        ),
        enableSorting: true,
      },
    ],
    []
  )

  const handleDiscSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSubmitting(true)
    try {
      await onReportDiscrepancy({
        room_id: discRoomId,
        pms_status: discPmsStatus,
        housekeeping_status: discHkStatus,
        discrepancy_type: discDiscrepancyType,
        investigated_by: "FRONT_OFFICE_SUPERVISOR",
      })
      setIsDiscModalOpen(false)
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleMaintSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSubmitting(true)
    try {
      await onCreateMaintenance({
        room_id: maintRoomId,
        reported_by_department: "FRONT_OFFICE",
        reported_by_staff: "Agent FO #1",
        issue_description: maintIssue,
        priority: maintPriority,
      })
      setIsMaintModalOpen(false)
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleLogSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSubmitting(true)
    try {
      await onAddLogbookEntry({
        business_date: new Date().toISOString().slice(0, 10),
        shift: logShift,
        author_name: "Front Desk Duty Manager",
        category: logCategory,
        notes: logNotes,
      })
      setIsLogModalOpen(false)
      setLogNotes("")
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="space-y-6">
      {/* Sub-tab navigation */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <Tabs
          value={activeTab}
          onValueChange={(val) => setActiveTab(val as any)}
          className="w-auto shrink-0"
        >
          <TabsList className="h-9 p-1 bg-muted/80 border border-border/40 rounded-full">
            <TabsTrigger
              value="discrepancies"
              className="text-xs font-semibold gap-1.5 px-3 rounded-full cursor-pointer"
            >
              <AlertOctagon className="size-3.5" />
              Housekeeping Discrepancies
            </TabsTrigger>
            <TabsTrigger
              value="maintenance"
              className="text-xs font-semibold gap-1.5 px-3 rounded-full cursor-pointer"
            >
              <Wrench className="size-3.5" />
              Maintenance Orders
            </TabsTrigger>
            <TabsTrigger
              value="logbook"
              className="text-xs font-semibold gap-1.5 px-3 rounded-full cursor-pointer"
            >
              <BookOpen className="size-3.5" />
              Shift Logbook
            </TabsTrigger>
          </TabsList>
        </Tabs>

        <div>
          {activeTab === "discrepancies" && (
            <Button size="sm" onClick={() => setIsDiscModalOpen(true)} className="gap-2">
              <PlusCircle className="size-4" />
              Report Discrepancy
            </Button>
          )}
          {activeTab === "maintenance" && (
            <Button size="sm" onClick={() => setIsMaintModalOpen(true)} className="gap-2">
              <PlusCircle className="size-4" />
              Log Work Order
            </Button>
          )}
          {activeTab === "logbook" && (
            <Button size="sm" onClick={() => setIsLogModalOpen(true)} className="gap-2">
              <PlusCircle className="size-4" />
              Add Log Entry
            </Button>
          )}
        </div>
      </div>

      {/* DISCREPANCIES TAB */}
      {activeTab === "discrepancies" && (
        <Card className="p-4 rounded-3xl border shadow-xs bg-card space-y-4">
          <div>
            <CardTitle className="text-base font-semibold">
              Housekeeping vs Front Office Discrepancy Log
            </CardTitle>
            <CardDescription className="text-xs">
              Reconciles PMS occupancy against Housekeeping morning/evening room inspection sheets.
            </CardDescription>
          </div>

          <DataTable
            columns={discrepancyColumns}
            data={discrepancies}
            searchPlaceholder="Search discrepancies by room, staff, type..."
            facetedFilters={[
              {
                columnId: "discrepancy_type",
                title: "Type",
                options: [
                  { label: "Sleep", value: "SLEEP" },
                  { label: "Skip", value: "SKIP" },
                  { label: "Status Mismatch", value: "STATUS_MISMATCH" },
                ],
              },
            ]}
            bulkActions={[
              {
                label: "Export Discrepancies (CSV)",
                icon: Download,
                onClick: (selected) => {
                  const headers = ["Room,Type,PMS Status,Actual HK,Reported By,Resolved"]
                  const rows = selected.map(
                    (d) =>
                      `"${d.room?.room_number || ""}","${d.discrepancy_type}","${d.pms_status}","${d.housekeeping_actual_status}","${d.reported_by_staff}",${d.resolved}`
                  )
                  const blob = new Blob([[headers, ...rows].join("\n")], {
                    type: "text/csv;charset=utf-8;",
                  })
                  const url = URL.createObjectURL(blob)
                  const link = document.createElement("a")
                  link.href = url
                  link.download = `discrepancies-${new Date().toISOString().slice(0, 10)}.csv`
                  link.click()
                },
              },
            ]}
            emptyMessage="No room status discrepancies reported today."
            pageSize={10}
          />
        </Card>
      )}

      {/* MAINTENANCE TAB */}
      {activeTab === "maintenance" && (
        <Card className="p-4 rounded-2xl border shadow-xs bg-card space-y-4">
          <div>
            <CardTitle className="text-base font-semibold">
              Maintenance Work Orders & Room Block Register
            </CardTitle>
            <CardDescription className="text-xs">
              Engineering repairs, defect reports, and Out-of-Order room coordination.
            </CardDescription>
          </div>

          <DataTable
            columns={maintenanceColumns}
            data={maintenanceOrders}
            searchPlaceholder="Search maintenance orders by room, issue, staff..."
            facetedFilters={[
              {
                columnId: "priority",
                title: "Priority",
                options: [
                  { label: "Low", value: "LOW" },
                  { label: "Medium", value: "MEDIUM" },
                  { label: "High", value: "HIGH" },
                  { label: "Emergency", value: "EMERGENCY" },
                ],
              },
            ]}
            bulkActions={[
              {
                label: "Export Maintenance Orders (CSV)",
                icon: Download,
                onClick: (selected) => {
                  const headers = ["Room,Priority,Issue,Reported By,Department,Status"]
                  const rows = selected.map(
                    (m) =>
                      `"${m.room?.room_number || ""}","${m.priority}","${m.issue_description}","${m.reported_by_staff}","${m.reported_by_department}","${m.status}"`
                  )
                  const blob = new Blob([[headers, ...rows].join("\n")], {
                    type: "text/csv;charset=utf-8;",
                  })
                  const url = URL.createObjectURL(blob)
                  const link = document.createElement("a")
                  link.href = url
                  link.download = `maintenance-orders-${new Date().toISOString().slice(0, 10)}.csv`
                  link.click()
                },
              },
            ]}
            emptyMessage="No open maintenance work orders."
            pageSize={10}
          />
        </Card>
      )}

      {/* LOGBOOK TAB */}
      {activeTab === "logbook" && (
        <Card className="p-4 rounded-2xl border shadow-xs bg-card space-y-4">
          <div>
            <CardTitle className="text-base font-semibold">
              Duty Manager & Shift Handover Logbook
            </CardTitle>
            <CardDescription className="text-xs">
              Operational handover briefing, VIP arrivals, incidents, and special requests.
            </CardDescription>
          </div>

          <DataTable
            columns={logbookColumns}
            data={logbookEntries}
            searchPlaceholder="Search logbook entries by directive, author, shift..."
            facetedFilters={[
              {
                columnId: "shift",
                title: "Shift",
                options: [
                  { label: "Morning", value: "MORNING" },
                  { label: "Evening", value: "EVENING" },
                  { label: "Night Audit", value: "NIGHT_AUDIT" },
                ],
              },
            ]}
            bulkActions={[
              {
                label: "Export Logbook (CSV)",
                icon: Download,
                onClick: (selected) => {
                  const headers = ["Timestamp,Shift,Category,Directive,Author"]
                  const rows = selected.map(
                    (e) =>
                      `"${e.created_at || e.timestamp}","${e.shift}","${e.category}","${e.notes || e.entry_text}","${e.author_name || e.author_staff_name}"`
                  )
                  const blob = new Blob([[headers, ...rows].join("\n")], {
                    type: "text/csv;charset=utf-8;",
                  })
                  const url = URL.createObjectURL(blob)
                  const link = document.createElement("a")
                  link.href = url
                  link.download = `logbook-${new Date().toISOString().slice(0, 10)}.csv`
                  link.click()
                },
              },
            ]}
            emptyMessage="No shift handover notes logged today."
            pageSize={10}
          />
        </Card>
      )}

      {/* REPORT DISCREPANCY MODAL */}
      <Dialog open={isDiscModalOpen} onOpenChange={setIsDiscModalOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="text-base font-heading">
              Report Housekeeping Discrepancy
            </DialogTitle>
            <DialogDescription className="text-xs">
              Flag conflict between PMS room status and physical housekeeping count.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleDiscSubmit} className="space-y-3 pt-2">
            <div className="space-y-1.5">
              <AppSelect
                label="Select Room"
                value={discRoomId}
                onValueChange={setDiscRoomId}
                options={rooms.map((rm) => ({
                  value: rm.id,
                  label: `Room ${rm.room_number} • Currently ${rm.pms_status}`,
                }))}
                triggerClassName="h-9"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">PMS Status</Label>
                <Input value={discPmsStatus} onChange={(e) => setDiscPmsStatus(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">Housekeeping Status</Label>
                <Input value={discHkStatus} onChange={(e) => setDiscHkStatus(e.target.value)} />
              </div>
            </div>

            <div className="space-y-1.5">
              <AppSelect
                label="Discrepancy Type"
                value={discDiscrepancyType}
                onValueChange={setDiscDiscrepancyType}
                options={discrepancyTypeOptions}
                triggerClassName="h-9"
              />
            </div>

            <DialogFooter className="pt-2">
              <Button type="button" variant="outline" onClick={() => setIsDiscModalOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                File Discrepancy
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* CREATE MAINTENANCE MODAL */}
      <Dialog open={isMaintModalOpen} onOpenChange={setIsMaintModalOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="text-base font-heading">
              Dispatch Maintenance Work Order
            </DialogTitle>
            <DialogDescription className="text-xs">
              Notify Engineering department of room defect or repair.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleMaintSubmit} className="space-y-3 pt-2">
            <div className="space-y-1.5">
              <AppSelect
                label="Room"
                value={maintRoomId}
                onValueChange={setMaintRoomId}
                options={rooms.map((rm) => ({
                  value: rm.id,
                  label: `Room ${rm.room_number} • Floor ${rm.floor}`,
                }))}
                triggerClassName="h-9"
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Issue Description *</Label>
              <Input
                required
                value={maintIssue}
                onChange={(e) => setMaintIssue(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <AppSelect
                label="Priority"
                value={maintPriority}
                onValueChange={setMaintPriority}
                options={priorityOptions}
                triggerClassName="h-9"
              />
            </div>

            <DialogFooter className="pt-2">
              <Button type="button" variant="outline" onClick={() => setIsMaintModalOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                Dispatch Work Order
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* ADD LOGBOOK MODAL */}
      <Dialog open={isLogModalOpen} onOpenChange={setIsLogModalOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="text-base font-heading">
              Record Shift Logbook Briefing
            </DialogTitle>
            <DialogDescription className="text-xs">
              Front Office handover communication for incoming team.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleLogSubmit} className="space-y-3 pt-2">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <AppSelect
                  label="Shift"
                  value={logShift}
                  onValueChange={(val) => setLogShift(val as ShiftType)}
                  options={shiftOptions}
                  triggerClassName="h-9"
                />
              </div>

              <div className="space-y-1.5">
                <AppSelect
                  label="Category"
                  value={logCategory}
                  onValueChange={setLogCategory}
                  options={logCategoryOptions}
                  triggerClassName="h-9"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Handover Notes *</Label>
              <Textarea
                required
                rows={3}
                placeholder="Details of incidents, special requests, pending luggage, or room blocks..."
                value={logNotes}
                onChange={(e) => setLogNotes(e.target.value)}
              />
            </div>

            <DialogFooter className="pt-2">
              <Button type="button" variant="outline" onClick={() => setIsLogModalOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                Save Log Entry
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
