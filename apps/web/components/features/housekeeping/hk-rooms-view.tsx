"use client"

import * as React from "react"
import { Card, CardTitle, CardDescription } from "@workspace/ui/components/card"
import { Badge } from "@workspace/ui/components/badge"
import { Button } from "@workspace/ui/components/button"
import { Input } from "@workspace/ui/components/input"
import { Label } from "@workspace/ui/components/label"
import { Textarea } from "@workspace/ui/components/textarea"
import { Checkbox } from "@workspace/ui/components/checkbox"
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
import { AppSelect, type SelectOption } from "@/components/shared/app-select"
import type { ColumnDef } from "@tanstack/react-table"
import type {
  HkPhysicalStatus,
  HkRoomAssignment,
  HkShift,
  MaintenanceCategory,
  MaintenancePriority,
  Room,
} from "@workspace/types"
import {
  Sparkles,
  CheckCircle2,
  ClipboardList,
  Wrench,
  Plus,
  Play,
  Check,
  AlertTriangle,
  Ban,
} from "lucide-react"

interface HkRoomsViewProps {
  rooms: Room[]
  assignments: HkRoomAssignment[]
  onCreateAssignment: (payload: any) => Promise<void>
  onUpdateAssignment: (id: string, payload: any) => Promise<void>
  onReportDefect: (payload: any) => Promise<void>
}

export function HkRoomsView({
  rooms,
  assignments,
  onCreateAssignment,
  onUpdateAssignment,
  onReportDefect,
}: HkRoomsViewProps) {
  const [isAssignOpen, setIsAssignOpen] = React.useState(false)
  const [isDefectOpen, setIsDefectOpen] = React.useState(false)
  const [isSubmitting, setIsSubmitting] = React.useState(false)

  // Assign Form State
  const [assignRoomId, setAssignRoomId] = React.useState("")
  const [attendantName, setAttendantName] = React.useState("Sajid Mehmood")
  const [shift, setShift] = React.useState<HkShift>("MORNING")
  const [masterKeyCard, setMasterKeyCard] = React.useState("MK-FLR-01")
  const [assignRemarks, setAssignRemarks] = React.useState("")

  // Defect Form State
  const [defectRoomId, setDefectRoomId] = React.useState("")
  const [defectPriority, setDefectPriority] =
    React.useState<MaintenancePriority>("URGENT")
  const [defectCategory, setDefectCategory] =
    React.useState<MaintenanceCategory>("PLUMBING")
  const [defectIssue, setDefectIssue] = React.useState("")
  const [markOoo, setMarkOoo] = React.useState(false)

  React.useEffect(() => {
    if (rooms.length > 0) {
      if (!assignRoomId) setAssignRoomId(rooms[0]!.id)
      if (!defectRoomId) setDefectRoomId(rooms[0]!.id)
    }
  }, [rooms, assignRoomId, defectRoomId])

  const dirtyRoomsCount = rooms.filter(
    (r) => r.pms_status === "VD" || r.pms_status === "OD"
  ).length
  const cleanRoomsCount = rooms.filter(
    (r) => r.pms_status === "VC" || r.pms_status === "OC"
  ).length
  const oooRoomsCount = rooms.filter((r) => r.pms_status === "OOO").length

  const roomOptions: SelectOption[] = rooms.map((r) => ({
    value: r.id,
    label: `Room ${r.room_number} • ${r.room_type.replace(/_/g, " ")} (${r.pms_status})`,
  }))

  const openAssignForRoom = (roomId: string) => {
    setAssignRoomId(roomId)
    setIsAssignOpen(true)
  }

  const openDefectForRoom = (roomId: string) => {
    setDefectRoomId(roomId)
    setIsDefectOpen(true)
  }

  const handleAssignSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!assignRoomId || !attendantName.trim()) return
    setIsSubmitting(true)
    try {
      await onCreateAssignment({
        room_id: assignRoomId,
        attendant_name: attendantName.trim(),
        shift,
        master_key_card: masterKeyCard.trim() || "MK-FLR-01",
        defects_remarks: assignRemarks.trim() || undefined,
      })
      setAssignRemarks("")
      setIsAssignOpen(false)
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleDefectSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!defectRoomId || !defectIssue.trim()) return
    setIsSubmitting(true)
    try {
      await onReportDefect({
        room_id: defectRoomId,
        requested_by_agent: "Housekeeping Control Desk",
        priority_level: defectPriority,
        category: defectCategory,
        issue_description: defectIssue.trim(),
        mark_room_ooo: markOoo,
      })
      setDefectIssue("")
      setMarkOoo(false)
      setIsDefectOpen(false)
    } finally {
      setIsSubmitting(false)
    }
  }

  const columns = React.useMemo<ColumnDef<HkRoomAssignment>[]>(
    () => [
      createSelectColumn<HkRoomAssignment>(),
      {
        accessorKey: "room_number",
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Room" />
        ),
        cell: ({ row }) => {
          const item = row.original
          return (
            <div>
              <span className="font-bold text-foreground">
                Room {item.room_number}
              </span>
              <p className="text-[11px] text-muted-foreground">
                {item.floor_section} &bull; {item.room_type.replace(/_/g, " ")}
              </p>
            </div>
          )
        },
        enableSorting: true,
      },
      {
        accessorKey: "attendant_name",
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Attendant" />
        ),
        cell: ({ row }) => {
          const item = row.original
          return (
            <div>
              <span className="font-semibold text-foreground">
                {item.attendant_name}
              </span>
              <p className="text-[11px] text-muted-foreground font-mono">
                Key: {item.master_key_card || "MK-FLR-01"}
              </p>
            </div>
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
          <Badge variant="outline" className="rounded-full text-[11px]">
            {row.getValue("shift")}
          </Badge>
        ),
        filterFn: (row, id, value: string[]) => value.includes(row.getValue(id)),
        enableSorting: true,
      },
      {
        accessorKey: "hk_status",
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="FO / HK Status" />
        ),
        cell: ({ row }) => {
          const item = row.original
          return (
            <div className="flex items-center gap-1.5">
              <Badge variant="secondary" className="rounded-full text-[10px]">
                FO: {item.fo_status}
              </Badge>
              <Badge className="rounded-full text-[10px] bg-primary/15 text-primary">
                HK: {item.hk_status}
              </Badge>
            </div>
          )
        },
        enableSorting: true,
      },
      {
        id: "timing",
        header: "Time In / Out",
        cell: ({ row }) => {
          const item = row.original
          return (
            <span className="text-xs font-mono text-muted-foreground">
              {item.time_in || "—"} &rarr; {item.time_out || "—"}
            </span>
          )
        },
      },
      {
        accessorKey: "assignment_status",
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Progress" />
        ),
        cell: ({ row }) => {
          const st = row.getValue("assignment_status") as HkRoomAssignment["assignment_status"]
          const cls =
            st === "COMPLETED"
              ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
              : st === "IN_PROGRESS"
                ? "bg-blue-500/15 text-blue-700 dark:text-blue-300"
                : st === "DND"
                  ? "bg-amber-500/15 text-amber-700 dark:text-amber-300"
                  : "bg-muted text-muted-foreground"
          return (
            <Badge className={`rounded-full text-[11px] ${cls}`}>
              {st.replace(/_/g, " ")}
            </Badge>
          )
        },
        filterFn: (row, id, value: string[]) => value.includes(row.getValue(id)),
        enableSorting: true,
      },
      {
        id: "actions",
        header: () => <span className="sr-only">Actions</span>,
        cell: ({ row }) => {
          const item = row.original
          return (
            <div className="flex items-center justify-end gap-1.5">
              {item.assignment_status === "ASSIGNED" && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => onUpdateAssignment(item.id, { action: "START" })}
                  className="h-7 px-2.5 rounded-full text-xs gap-1 cursor-pointer"
                >
                  <Play className="size-3" />
                  Start
                </Button>
              )}
              {item.assignment_status !== "COMPLETED" && (
                <>
                  <Button
                    size="sm"
                    onClick={() =>
                      onUpdateAssignment(item.id, {
                        action: "COMPLETE",
                        hk_status: (item.fo_status === "OCC" ? "OC" : "VC") as HkPhysicalStatus,
                        linen_changed: "2 Sheets / 4 Towels",
                      })
                    }
                    className="h-7 px-2.5 rounded-full text-xs gap-1 bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer"
                  >
                    <Check className="size-3" />
                    Mark Clean
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => onUpdateAssignment(item.id, { action: "MARK_DND" })}
                    className="h-7 px-2.5 rounded-full text-xs text-amber-600 hover:bg-amber-500/10 cursor-pointer"
                    title="Mark Do Not Disturb"
                  >
                    <Ban className="size-3" />
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() =>
                      onUpdateAssignment(item.id, {
                        action: "FLAG_DISCREPANCY",
                        hk_status: item.fo_status === "OCC" ? "NL" : "SLP",
                        defects_remarks: "Skip / Sleep discrepancy flagged by Housekeeping",
                      })
                    }
                    className="h-7 px-2.5 rounded-full text-xs text-rose-600 hover:bg-rose-500/10 cursor-pointer"
                    title="Flag Room Discrepancy to Front Office"
                  >
                    <AlertTriangle className="size-3" />
                  </Button>
                </>
              )}
            </div>
          )
        },
        enableSorting: false,
        enableHiding: false,
      },
    ],
    [onUpdateAssignment]
  )

  return (
    <div className="space-y-6">
      {/* Header Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold font-heading text-foreground">
            Room Cleaning Schedule &amp; Assignments
          </h2>
          <p className="text-xs text-muted-foreground">
            Assign daily room quotas, track turnaround timing, sync clean room status to Front Office, and dispatch maintenance defects.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => setIsDefectOpen(true)}
            className="rounded-full text-xs font-semibold gap-1.5 cursor-pointer"
          >
            <Wrench className="size-3.5 text-amber-500" />
            Log Room Defect
          </Button>
          <Button
            type="button"
            onClick={() => setIsAssignOpen(true)}
            className="rounded-full text-xs font-bold gap-1.5 cursor-pointer"
          >
            <Plus className="size-3.5" />
            Assign Room Cleaning
          </Button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <Card className="p-4 rounded-3xl border shadow-xs space-y-1">
          <div className="flex items-center justify-between text-xs text-muted-foreground font-semibold uppercase">
            <span>Dirty Rooms</span>
            <Sparkles className="size-4 text-amber-500" />
          </div>
          <p className="text-2xl font-extrabold text-amber-600 dark:text-amber-400 font-heading">
            {dirtyRoomsCount}
          </p>
          <p className="text-[11px] text-muted-foreground">VD / OD needing turnaround</p>
        </Card>

        <Card className="p-4 rounded-3xl border shadow-xs space-y-1">
          <div className="flex items-center justify-between text-xs text-muted-foreground font-semibold uppercase">
            <span>Clean &amp; Ready</span>
            <CheckCircle2 className="size-4 text-emerald-500" />
          </div>
          <p className="text-2xl font-extrabold text-emerald-600 dark:text-emerald-400 font-heading">
            {cleanRoomsCount}
          </p>
          <p className="text-[11px] text-muted-foreground">VC / OC inspected rooms</p>
        </Card>

        <Card className="p-4 rounded-3xl border shadow-xs space-y-1">
          <div className="flex items-center justify-between text-xs text-muted-foreground font-semibold uppercase">
            <span>Assignments</span>
            <ClipboardList className="size-4 text-blue-500" />
          </div>
          <p className="text-2xl font-extrabold text-foreground font-heading">
            {assignments.length}
          </p>
          <p className="text-[11px] text-muted-foreground">Logged cleaning tasks</p>
        </Card>

        <Card className="p-4 rounded-3xl border shadow-xs space-y-1">
          <div className="flex items-center justify-between text-xs text-muted-foreground font-semibold uppercase">
            <span>Out of Order</span>
            <Wrench className="size-4 text-rose-500" />
          </div>
          <p className="text-2xl font-extrabold text-rose-600 dark:text-rose-400 font-heading">
            {oooRoomsCount}
          </p>
          <p className="text-[11px] text-muted-foreground">Blocked for maintenance</p>
        </Card>
      </div>

      {/* Quick Live Room Rack Strip */}
      <Card className="p-4 rounded-3xl border shadow-xs space-y-3">
        <div>
          <CardTitle className="text-sm font-semibold">Live Room Status Board</CardTitle>
          <CardDescription className="text-xs">
            Click any room card to assign an attendant or report a room defect directly.
          </CardDescription>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2.5">
          {rooms.map((rm) => {
            const st = rm.pms_status
            const badgeCls =
              st === "VC" || st === "OC"
                ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                : st === "VD" || st === "OD"
                  ? "bg-amber-500/15 text-amber-700 dark:text-amber-300"
                  : "bg-rose-500/15 text-rose-700 dark:text-rose-300"

            return (
              <div
                key={rm.id}
                className="p-3 rounded-2xl border bg-muted/20 flex flex-col justify-between gap-2"
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-sm text-foreground">
                    Rm {rm.room_number}
                  </span>
                  <Badge className={`rounded-full text-[10px] font-bold ${badgeCls}`}>
                    {st}
                  </Badge>
                </div>
                <p className="text-[10px] text-muted-foreground truncate">
                  {rm.room_type.replace(/_/g, " ")}
                </p>
                <div className="flex items-center gap-1 pt-1">
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    onClick={() => openAssignForRoom(rm.id)}
                    className="h-6 px-2 rounded-full text-[10px] flex-1 cursor-pointer"
                  >
                    Assign
                  </Button>
                  <Button
                    type="button"
                    size="icon-xs"
                    variant="outline"
                    onClick={() => openDefectForRoom(rm.id)}
                    className="size-6 rounded-full cursor-pointer"
                    title="Report maintenance defect"
                  >
                    <Wrench className="size-3" />
                  </Button>
                </div>
              </div>
            )
          })}
        </div>
      </Card>

      {/* Assignments Table */}
      <Card className="p-4 rounded-3xl border shadow-xs space-y-4">
        <div>
          <CardTitle className="text-base font-semibold">
            Daily Room Cleaning &amp; Linen Log
          </CardTitle>
          <CardDescription className="text-xs">
            Tracks attendant start/finish times, linen changes, DND status, and discrepancies.
          </CardDescription>
        </div>

        <DataTable
          columns={columns}
          data={assignments}
          searchPlaceholder="Search by room, attendant, key card..."
          facetedFilters={[
            {
              columnId: "shift",
              title: "Shift",
              options: [
                { label: "Morning", value: "MORNING" },
                { label: "Evening", value: "EVENING" },
              ],
            },
            {
              columnId: "assignment_status",
              title: "Progress",
              options: [
                { label: "Assigned", value: "ASSIGNED" },
                { label: "In Progress", value: "IN_PROGRESS" },
                { label: "Completed", value: "COMPLETED" },
                { label: "DND", value: "DND" },
              ],
            },
          ]}
          emptyMessage="No room cleaning assignments logged."
          pageSize={10}
        />
      </Card>

      {/* Assign Room Modal */}
      <Dialog open={isAssignOpen} onOpenChange={setIsAssignOpen}>
        <DialogContent className="max-w-md rounded-3xl">
          <DialogHeader>
            <DialogTitle>Assign Room Cleaning</DialogTitle>
            <DialogDescription className="text-xs">
              Assign a room to an attendant for daily cleaning and linen replacement.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleAssignSubmit} className="space-y-4">
            <AppSelect
              label="Room *"
              value={assignRoomId}
              onValueChange={setAssignRoomId}
              options={roomOptions}
              triggerClassName="rounded-full h-9 text-xs"
            />

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">Attendant Name *</Label>
                <Input
                  required
                  value={attendantName}
                  onChange={(e) => setAttendantName(e.target.value)}
                  className="h-9 rounded-full text-xs"
                />
              </div>

              <AppSelect
                label="Shift"
                value={shift}
                onValueChange={(v) => setShift(v as HkShift)}
                options={[
                  { value: "MORNING", label: "Morning Shift" },
                  { value: "EVENING", label: "Evening Shift" },
                ]}
                triggerClassName="rounded-full h-9 text-xs"
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Master Key Card No.</Label>
              <Input
                value={masterKeyCard}
                onChange={(e) => setMasterKeyCard(e.target.value)}
                className="h-9 rounded-full text-xs font-mono"
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Supervisor Instructions</Label>
              <Textarea
                rows={2}
                value={assignRemarks}
                onChange={(e) => setAssignRemarks(e.target.value)}
                placeholder="e.g. Extra pillows, VIP pre-arrival check..."
                className="rounded-2xl text-xs"
              />
            </div>

            <DialogFooter className="gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsAssignOpen(false)}
                className="rounded-full cursor-pointer"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={isSubmitting}
                className="rounded-full cursor-pointer"
              >
                {isSubmitting ? "Assigning..." : "Create Assignment"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Report Defect Modal */}
      <Dialog open={isDefectOpen} onOpenChange={setIsDefectOpen}>
        <DialogContent className="max-w-md rounded-3xl">
          <DialogHeader>
            <DialogTitle>Room Maintenance &amp; Defect Work Order</DialogTitle>
            <DialogDescription className="text-xs">
              Dispatches a defect ticket directly to Engineering Maintenance.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleDefectSubmit} className="space-y-4">
            <AppSelect
              label="Room *"
              value={defectRoomId}
              onValueChange={setDefectRoomId}
              options={roomOptions}
              triggerClassName="rounded-full h-9 text-xs"
            />

            <div className="grid grid-cols-2 gap-3">
              <AppSelect
                label="Priority"
                value={defectPriority}
                onValueChange={(v) => setDefectPriority(v as MaintenancePriority)}
                options={[
                  { value: "ROUTINE", label: "Routine" },
                  { value: "URGENT", label: "Urgent" },
                  { value: "EMERGENCY", label: "Emergency" },
                ]}
                triggerClassName="rounded-full h-9 text-xs"
              />

              <AppSelect
                label="Trade Category"
                value={defectCategory}
                onValueChange={(v) => setDefectCategory(v as MaintenanceCategory)}
                options={[
                  { value: "ELECTRICAL", label: "Electrical / Lighting" },
                  { value: "HVAC", label: "HVAC / Air Conditioning" },
                  { value: "PLUMBING", label: "Plumbing / Geyser" },
                  { value: "FURNITURE_FIXTURE", label: "Carpentry / Door Lock" },
                  { value: "OTHER", label: "TV / Intercom / Other" },
                ]}
                triggerClassName="rounded-full h-9 text-xs"
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Fault Description *</Label>
              <Textarea
                required
                rows={3}
                value={defectIssue}
                onChange={(e) => setDefectIssue(e.target.value)}
                placeholder="Describe the defect found during cleaning or inspection..."
                className="rounded-2xl text-xs"
              />
            </div>

            <label className="flex items-center gap-2 text-xs font-medium cursor-pointer">
              <Checkbox
                checked={markOoo}
                onCheckedChange={(v) => setMarkOoo(Boolean(v))}
              />
              <span>Mark room Out of Order (OOO) until repaired</span>
            </label>

            <DialogFooter className="gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsDefectOpen(false)}
                className="rounded-full cursor-pointer"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={isSubmitting}
                className="rounded-full cursor-pointer"
              >
                {isSubmitting ? "Dispatching..." : "Dispatch Work Order"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
