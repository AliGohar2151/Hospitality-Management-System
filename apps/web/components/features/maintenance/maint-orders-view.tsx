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
  DataTableColumnHeader,
  DataTableRowActions,
  createSelectColumn,
} from "@/components/shared/data-table"
import { AppSelect, type SelectOption } from "@/components/shared/app-select"
import type { ColumnDef } from "@tanstack/react-table"
import type {
  MaintAsset,
  MaintDashboardSummary,
  MaintenanceCategory,
  MaintenancePriority,
  MaintenanceWorkOrder,
  Room,
} from "@workspace/types"
import { formatPKR } from "@/lib/utils/currency"
import {
  Wrench,
  AlertTriangle,
  BedDouble,
  CheckCircle2,
  Plus,
  UserCheck,
  XCircle,
} from "lucide-react"

interface MaintOrdersViewProps {
  summary: MaintDashboardSummary | null
  workOrders: MaintenanceWorkOrder[]
  rooms: Room[]
  assets: MaintAsset[]
  onCreateWorkOrder: (payload: any) => Promise<void>
  onDispatchWorkOrder: (id: string, technician: string) => Promise<void>
  onCompleteWorkOrder: (id: string, payload: any) => Promise<void>
  onCancelWorkOrder: (id: string, reason?: string) => Promise<void>
}

const PRIORITY_OPTIONS: SelectOption[] = [
  { value: "ROUTINE", label: "Routine" },
  { value: "URGENT", label: "Urgent" },
  { value: "EMERGENCY", label: "Emergency" },
]

const CATEGORY_OPTIONS: SelectOption[] = [
  { value: "HVAC", label: "HVAC / Air Conditioning" },
  { value: "ELECTRICAL", label: "Electrical & Power" },
  { value: "PLUMBING", label: "Plumbing & Water" },
  { value: "FURNITURE_FIXTURE", label: "Furniture & Fixture" },
  { value: "OTHER", label: "Other Engineering" },
]

export function MaintOrdersView({
  summary,
  workOrders,
  rooms,
  assets,
  onCreateWorkOrder,
  onDispatchWorkOrder,
  onCompleteWorkOrder,
  onCancelWorkOrder,
}: MaintOrdersViewProps) {
  const [isCreateOpen, setIsCreateOpen] = React.useState(false)
  const [dispatchTarget, setDispatchTarget] =
    React.useState<MaintenanceWorkOrder | null>(null)
  const [completeTarget, setCompleteTarget] =
    React.useState<MaintenanceWorkOrder | null>(null)
  const [isSubmitting, setIsSubmitting] = React.useState(false)

  // New Work Order Form
  const [roomId, setRoomId] = React.useState("NONE")
  const [assetId, setAssetId] = React.useState("NONE")
  const [location, setLocation] = React.useState("")
  const [priority, setPriority] = React.useState<MaintenancePriority>("ROUTINE")
  const [category, setCategory] = React.useState<MaintenanceCategory>("HVAC")
  const [requestedBy, setRequestedBy] = React.useState("Engineering Duty Desk")
  const [assignedTech, setAssignedTech] = React.useState("")
  const [description, setDescription] = React.useState("")
  const [markRoomOoo, setMarkRoomOoo] = React.useState(false)

  // Dispatch Form
  const [dispatchTechName, setDispatchTechName] = React.useState("Engr. Kamran Siddiqui")

  // Complete Form
  const [actionTaken, setActionTaken] = React.useState("")
  const [partsUsed, setPartsUsed] = React.useState("")
  const [costPkr, setCostPkr] = React.useState("0")
  const [techSignature, setTechSignature] = React.useState("")
  const [fdAcceptance, setFdAcceptance] = React.useState("Front Desk Accepted")
  const [releaseRoomToVd, setReleaseRoomToVd] = React.useState(true)

  const roomOptions: SelectOption[] = React.useMemo(
    () => [
      { value: "NONE", label: "Common Area / Non-Room" },
      ...rooms.map((r) => ({
        value: r.id,
        label: `Room ${r.room_number} (${r.pms_status})`,
      })),
    ],
    [rooms]
  )

  const assetOptions: SelectOption[] = React.useMemo(
    () => [
      { value: "NONE", label: "No Linked Equipment Asset" },
      ...assets.map((a) => ({
        value: a.id,
        label: `${a.asset_code} • ${a.name}`,
      })),
    ],
    [assets]
  )

  const handleRoomSelectChange = (val: string) => {
    setRoomId(val)
    if (val !== "NONE") {
      const rm = rooms.find((r) => r.id === val)
      if (rm && !location.trim()) {
        setLocation(`Room ${rm.room_number}`)
      }
    }
  }

  const handleAssetSelectChange = (val: string) => {
    setAssetId(val)
    if (val !== "NONE") {
      const asset = assets.find((a) => a.id === val)
      if (asset && !location.trim()) {
        setLocation(`${asset.name} (${asset.location})`)
      }
    }
  }

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!location.trim() || !description.trim() || !requestedBy.trim()) return
    setIsSubmitting(true)
    try {
      await onCreateWorkOrder({
        requested_by_agent: requestedBy.trim(),
        room_id: roomId === "NONE" ? undefined : roomId,
        asset_id: assetId === "NONE" ? undefined : assetId,
        location: location.trim(),
        priority_level: priority,
        category,
        issue_description: description.trim(),
        assigned_technician: assignedTech.trim() || undefined,
        mark_room_ooo: roomId !== "NONE" ? markRoomOoo : false,
      })
      setIsCreateOpen(false)
      setRoomId("NONE")
      setAssetId("NONE")
      setLocation("")
      setDescription("")
      setAssignedTech("")
      setMarkRoomOoo(false)
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleDispatchSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!dispatchTarget || !dispatchTechName.trim()) return
    setIsSubmitting(true)
    try {
      await onDispatchWorkOrder(dispatchTarget.id, dispatchTechName.trim())
      setDispatchTarget(null)
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleCompleteSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!completeTarget || !actionTaken.trim()) return
    setIsSubmitting(true)
    try {
      await onCompleteWorkOrder(completeTarget.id, {
        action_taken: actionTaken.trim(),
        parts_used: partsUsed.trim() || undefined,
        cost_pkr: Number(costPkr) || 0,
        technician_signature:
          techSignature.trim() || completeTarget.assigned_technician || "Engineering Tech",
        front_desk_acceptance: fdAcceptance.trim() || undefined,
        release_room_to_vd: Boolean(completeTarget.room_id && releaseRoomToVd),
      })
      setCompleteTarget(null)
      setActionTaken("")
      setPartsUsed("")
      setCostPkr("0")
      setTechSignature("")
    } finally {
      setIsSubmitting(false)
    }
  }

  const columns: ColumnDef<MaintenanceWorkOrder>[] = React.useMemo(
    () => [
      createSelectColumn<MaintenanceWorkOrder>(),
      {
        accessorKey: "work_order_number",
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Work Order #" />
        ),
        cell: ({ row }) => (
          <div>
            <div className="font-mono text-xs font-semibold">
              {row.original.work_order_number}
            </div>
            <div className="text-[11px] text-muted-foreground">
              {row.original.date_time.slice(0, 10)} • {row.original.requested_by_agent}
            </div>
          </div>
        ),
      },
      {
        accessorKey: "location",
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Location & Issue" />
        ),
        cell: ({ row }) => (
          <div className="max-w-md space-y-0.5">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="font-medium text-xs">{row.original.location}</span>
              {row.original.room_number && (
                <Badge variant="outline" className="rounded-full text-[10px]">
                  Rm {row.original.room_number}
                </Badge>
              )}
            </div>
            <p className="text-[11px] text-muted-foreground line-clamp-2">
              {row.original.issue_description}
            </p>
            {row.original.action_taken && (
              <p className="text-[11px] text-emerald-600 dark:text-emerald-400 line-clamp-1">
                Action: {row.original.action_taken}
              </p>
            )}
          </div>
        ),
      },
      {
        accessorKey: "category",
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Category" />
        ),
        cell: ({ row }) => (
          <Badge variant="secondary" className="rounded-full text-[10px] font-medium">
            {row.original.category.replace("_", " ")}
          </Badge>
        ),
        filterFn: (row, id, value: string[]) => value.includes(row.getValue(id)),
      },
      {
        accessorKey: "priority_level",
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Priority" />
        ),
        cell: ({ row }) => {
          const p = row.original.priority_level
          return (
            <Badge
              variant="outline"
              className={`rounded-full text-[10px] font-semibold ${
                p === "EMERGENCY"
                  ? "border-rose-500/40 bg-rose-500/10 text-rose-600 dark:text-rose-400"
                  : p === "URGENT"
                  ? "border-amber-500/40 bg-amber-500/10 text-amber-600 dark:text-amber-400"
                  : "border-slate-500/30 bg-slate-500/10 text-muted-foreground"
              }`}
            >
              {p}
            </Badge>
          )
        },
        filterFn: (row, id, value: string[]) => value.includes(row.getValue(id)),
      },
      {
        accessorKey: "assigned_technician",
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Technician & Cost" />
        ),
        cell: ({ row }) => (
          <div className="text-xs">
            <div className="font-medium">
              {row.original.assigned_technician || (
                <span className="text-muted-foreground italic">Unassigned</span>
              )}
            </div>
            {(row.original.cost_pkr ?? 0) > 0 && (
              <div className="text-[11px] font-mono text-muted-foreground">
                {formatPKR(row.original.cost_pkr ?? 0)}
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
                st === "COMPLETED"
                  ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                  : st === "IN_PROGRESS"
                  ? "border-sky-500/40 bg-sky-500/10 text-sky-600 dark:text-sky-400"
                  : st === "CANCELLED"
                  ? "border-slate-400/30 bg-muted text-muted-foreground"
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
        cell: ({ row }) => {
          const wo = row.original
          return (
            <DataTableRowActions
              row={wo}
              actions={[
                {
                  label: "Dispatch Technician",
                  icon: UserCheck,
                  hidden: (r) => r.status === "COMPLETED" || r.status === "CANCELLED",
                  onClick: (r) => {
                    setDispatchTarget(r)
                    setDispatchTechName(
                      r.assigned_technician || "Engr. Kamran Siddiqui"
                    )
                  },
                },
                {
                  label: "Complete & Sign-Off",
                  icon: CheckCircle2,
                  hidden: (r) => r.status === "COMPLETED" || r.status === "CANCELLED",
                  onClick: (r) => {
                    setCompleteTarget(r)
                    setActionTaken(r.action_taken || "")
                    setPartsUsed(r.parts_used || "")
                    setCostPkr(String(r.cost_pkr ?? 0))
                    setTechSignature(r.assigned_technician || "")
                    const linkedRoom = rooms.find((rm) => rm.id === r.room_id)
                    setReleaseRoomToVd(linkedRoom?.pms_status === "OOO")
                  },
                },
                {
                  label: "Cancel Work Order",
                  icon: XCircle,
                  variant: "destructive",
                  hidden: (r) => r.status === "COMPLETED" || r.status === "CANCELLED",
                  onClick: (r) => onCancelWorkOrder(r.id, "Cancelled from Work Order Desk"),
                },
              ]}
            />
          )
        },
      },
    ],
    [rooms, onCancelWorkOrder]
  )

  const completeRoomObj = React.useMemo(
    () =>
      completeTarget?.room_id
        ? rooms.find((r) => r.id === completeTarget.room_id) || null
        : null,
    [completeTarget, rooms]
  )

  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="p-4 rounded-3xl border shadow-xs flex items-start justify-between">
          <div className="space-y-1">
            <p className="text-xs font-medium text-muted-foreground">
              Open &amp; Active Orders
            </p>
            <p className="text-2xl font-bold font-heading">
              {(summary?.open_work_orders ?? 0) +
                (summary?.in_progress_work_orders ?? 0)}
            </p>
            <p className="text-[11px] text-muted-foreground">
              {summary?.open_work_orders ?? 0} awaiting •{" "}
              {summary?.in_progress_work_orders ?? 0} dispatched
            </p>
          </div>
          <div className="size-10 rounded-2xl bg-sky-500/10 flex items-center justify-center text-sky-600 dark:text-sky-400">
            <Wrench className="size-5" />
          </div>
        </Card>

        <Card className="p-4 rounded-3xl border shadow-xs flex items-start justify-between">
          <div className="space-y-1">
            <p className="text-xs font-medium text-muted-foreground">
              Emergency Attention
            </p>
            <p className="text-2xl font-bold font-heading text-rose-600 dark:text-rose-400">
              {summary?.emergency_work_orders ?? 0}
            </p>
            <p className="text-[11px] text-muted-foreground">
              Priority emergency open tickets
            </p>
          </div>
          <div className="size-10 rounded-2xl bg-rose-500/10 flex items-center justify-center text-rose-600 dark:text-rose-400">
            <AlertTriangle className="size-5" />
          </div>
        </Card>

        <Card className="p-4 rounded-3xl border shadow-xs flex items-start justify-between">
          <div className="space-y-1">
            <p className="text-xs font-medium text-muted-foreground">
              Out of Order (OOO) Rooms
            </p>
            <p className="text-2xl font-bold font-heading">
              {summary?.ooo_rooms_count ?? 0}
            </p>
            <p className="text-[11px] text-muted-foreground">
              Blocked from Front Desk inventory
            </p>
          </div>
          <div className="size-10 rounded-2xl bg-amber-500/10 flex items-center justify-center text-amber-600 dark:text-amber-400">
            <BedDouble className="size-5" />
          </div>
        </Card>

        <Card className="p-4 rounded-3xl border shadow-xs flex items-start justify-between">
          <div className="space-y-1">
            <p className="text-xs font-medium text-muted-foreground">
              Completed Repairs
            </p>
            <p className="text-2xl font-bold font-heading text-emerald-600 dark:text-emerald-400">
              {summary?.completed_work_orders ?? 0}
            </p>
            <p className="text-[11px] text-muted-foreground">
              Signed off by Engineering &amp; FO
            </p>
          </div>
          <div className="size-10 rounded-2xl bg-emerald-500/10 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
            <CheckCircle2 className="size-5" />
          </div>
        </Card>
      </div>

      {/* Main Work Order Ledger */}
      <Card className="p-4 sm:p-5 rounded-3xl border shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <CardTitle className="text-base font-semibold">
              Engineering Work Orders &amp; Dispatch Ledger
            </CardTitle>
            <CardDescription className="text-xs">
              Tracks Front Desk, Housekeeping, and Plant Engineering repair tickets with OOO room synchronization.
            </CardDescription>
          </div>
          <Button
            type="button"
            onClick={() => setIsCreateOpen(true)}
            className="rounded-full text-xs font-bold gap-1.5 cursor-pointer"
          >
            <Plus className="size-4" /> New Work Order
          </Button>
        </div>

        <DataTable
          columns={columns}
          data={workOrders}
          searchPlaceholder="Search by WO#, location, technician, issue..."
          facetedFilters={[
            {
              columnId: "status",
              title: "Status",
              options: [
                { label: "Open", value: "OPEN" },
                { label: "In Progress", value: "IN_PROGRESS" },
                { label: "Completed", value: "COMPLETED" },
                { label: "Cancelled", value: "CANCELLED" },
              ],
            },
            {
              columnId: "priority_level",
              title: "Priority",
              options: [
                { label: "Emergency", value: "EMERGENCY" },
                { label: "Urgent", value: "URGENT" },
                { label: "Routine", value: "ROUTINE" },
              ],
            },
            {
              columnId: "category",
              title: "Category",
              options: [
                { label: "HVAC", value: "HVAC" },
                { label: "Electrical", value: "ELECTRICAL" },
                { label: "Plumbing", value: "PLUMBING" },
                { label: "Furniture / Fixture", value: "FURNITURE_FIXTURE" },
                { label: "Other", value: "OTHER" },
              ],
            },
          ]}
          emptyMessage="No maintenance work orders found."
          pageSize={10}
        />
      </Card>

      {/* Modal: Create Work Order */}
      <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
        <DialogContent className="sm:max-w-lg rounded-3xl">
          <DialogHeader>
            <DialogTitle>Log New Engineering Work Order</DialogTitle>
            <DialogDescription className="text-xs">
              Create a repair request for a guest room, plant asset, or public area.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreateSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs">Linked Room (Optional)</Label>
                <AppSelect
                  value={roomId}
                  onValueChange={handleRoomSelectChange}
                  options={roomOptions}
                  placeholder="Select Room"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Linked Plant Asset (Optional)</Label>
                <AppSelect
                  value={assetId}
                  onValueChange={handleAssetSelectChange}
                  options={assetOptions}
                  placeholder="Select Asset"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs">Priority Level</Label>
                <AppSelect
                  value={priority}
                  onValueChange={(v) => setPriority(v as MaintenancePriority)}
                  options={PRIORITY_OPTIONS}
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Maintenance Category</Label>
                <AppSelect
                  value={category}
                  onValueChange={(v) => setCategory(v as MaintenanceCategory)}
                  options={CATEGORY_OPTIONS}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs">Location / Area *</Label>
                <Input
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="e.g. Room 204 - Balcony"
                  className="rounded-full"
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Requested By *</Label>
                <Input
                  value={requestedBy}
                  onChange={(e) => setRequestedBy(e.target.value)}
                  className="rounded-full"
                  required
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs">Dispatch Technician Immediately (Optional)</Label>
              <Input
                value={assignedTech}
                onChange={(e) => setAssignedTech(e.target.value)}
                placeholder="Leave blank to keep status OPEN"
                className="rounded-full"
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs">Issue Description *</Label>
              <Textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe fault, symptoms, safety hazard..."
                rows={3}
                className="rounded-2xl"
                required
              />
            </div>

            {roomId !== "NONE" && (
              <label className="flex items-center gap-2.5 p-3 rounded-2xl border bg-amber-500/5 cursor-pointer">
                <Checkbox
                  checked={markRoomOoo}
                  onCheckedChange={(checked) => setMarkRoomOoo(checked === true)}
                />
                <span className="text-xs font-medium">
                  Mark linked room Out of Order (OOO) on Front Desk Rack until completed
                </span>
              </label>
            )}

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsCreateOpen(false)}
                className="rounded-full text-xs"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={isSubmitting}
                className="rounded-full text-xs font-bold"
              >
                {isSubmitting ? "Submitting..." : "Create Work Order"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Modal: Dispatch Technician */}
      <Dialog
        open={!!dispatchTarget}
        onOpenChange={(open) => !open && setDispatchTarget(null)}
      >
        <DialogContent className="sm:max-w-md rounded-3xl">
          <DialogHeader>
            <DialogTitle>Dispatch Technician</DialogTitle>
            <DialogDescription className="text-xs">
              Assign engineering personnel to{" "}
              <span className="font-mono font-semibold">
                {dispatchTarget?.work_order_number}
              </span>
              .
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleDispatchSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <Label className="text-xs">Assigned Technician *</Label>
              <Input
                value={dispatchTechName}
                onChange={(e) => setDispatchTechName(e.target.value)}
                placeholder="e.g. Tech. Sajid Mehmood"
                className="rounded-full"
                required
              />
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setDispatchTarget(null)}
                className="rounded-full text-xs"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={isSubmitting}
                className="rounded-full text-xs font-bold"
              >
                {isSubmitting ? "Dispatching..." : "Dispatch Now"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Modal: Complete & Sign-Off */}
      <Dialog
        open={!!completeTarget}
        onOpenChange={(open) => !open && setCompleteTarget(null)}
      >
        <DialogContent className="sm:max-w-lg rounded-3xl">
          <DialogHeader>
            <DialogTitle>Complete Work Order &amp; Sign-Off</DialogTitle>
            <DialogDescription className="text-xs">
              Close{" "}
              <span className="font-mono font-semibold">
                {completeTarget?.work_order_number}
              </span>{" "}
              and record parts used, repair cost, and sign-offs.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCompleteSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <Label className="text-xs">Action Taken / Repair Summary *</Label>
              <Textarea
                value={actionTaken}
                onChange={(e) => setActionTaken(e.target.value)}
                placeholder="Describe repair completed & post-fix verification..."
                rows={3}
                className="rounded-2xl"
                required
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs">Parts / Materials Used</Label>
                <Input
                  value={partsUsed}
                  onChange={(e) => setPartsUsed(e.target.value)}
                  placeholder="e.g. 1x 32A MCB Breaker"
                  className="rounded-full"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Total Repair Cost (PKR)</Label>
                <Input
                  type="number"
                  min={0}
                  value={costPkr}
                  onChange={(e) => setCostPkr(e.target.value)}
                  className="rounded-full"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs">Technician Sign-Off</Label>
                <Input
                  value={techSignature}
                  onChange={(e) => setTechSignature(e.target.value)}
                  placeholder="Technician Name"
                  className="rounded-full"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Front Desk / Dept Acceptance</Label>
                <Input
                  value={fdAcceptance}
                  onChange={(e) => setFdAcceptance(e.target.value)}
                  className="rounded-full"
                />
              </div>
            </div>

            {completeRoomObj && completeRoomObj.pms_status === "OOO" && (
              <label className="flex items-center gap-2.5 p-3 rounded-2xl border bg-emerald-500/5 cursor-pointer">
                <Checkbox
                  checked={releaseRoomToVd}
                  onCheckedChange={(checked) =>
                    setReleaseRoomToVd(checked === true)
                  }
                />
                <span className="text-xs font-medium">
                  Release Room {completeRoomObj.room_number} from OOO → Vacant Dirty (VD) for Housekeeping clearance
                </span>
              </label>
            )}

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setCompleteTarget(null)}
                className="rounded-full text-xs"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={isSubmitting}
                className="rounded-full text-xs font-bold"
              >
                {isSubmitting ? "Saving..." : "Complete & Close Ticket"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
