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
  MaintAsset,
  MaintAssetCategory,
  MaintAssetCondition,
  MaintDashboardSummary,
  MaintPmFrequency,
  MaintPmSchedule,
} from "@workspace/types"
import {
  ShieldCheck,
  Cpu,
  AlertCircle,
  Clock,
  CheckCircle2,
  Plus,
  Wrench,
} from "lucide-react"

interface MaintPreventiveViewProps {
  summary: MaintDashboardSummary | null
  pmSchedules: MaintPmSchedule[]
  assets: MaintAsset[]
  onCreatePm: (payload: any) => Promise<void>
  onCompletePm: (
    id: string,
    payload: { completed_by: string; remarks?: string }
  ) => Promise<void>
  onCreateAsset: (payload: any) => Promise<void>
  onUpdateAssetCondition: (id: string, payload: any) => Promise<void>
  onRaiseWorkOrderFromAsset: (asset: MaintAsset) => Promise<void>
}

const ASSET_CATEGORY_OPTIONS: SelectOption[] = [
  { value: "HVAC", label: "HVAC" },
  { value: "GENERATOR", label: "Generator & Power" },
  { value: "ELECTRICAL", label: "Electrical & Solar" },
  { value: "ELEVATOR", label: "Elevators & Lifts" },
  { value: "FIRE_SAFETY", label: "Fire Safety & Pumps" },
  { value: "PLUMBING", label: "Plumbing" },
  { value: "KITCHEN_EQUIPMENT", label: "Kitchen & Cold Chain" },
  { value: "OTHER", label: "Other Equipment" },
]

const CONDITION_OPTIONS: SelectOption[] = [
  { value: "OPERATIONAL", label: "Operational" },
  { value: "NEEDS_SERVICE", label: "Needs Service" },
  { value: "UNDER_REPAIR", label: "Under Repair" },
  { value: "DECOMMISSIONED", label: "Decommissioned" },
]

const FREQUENCY_OPTIONS: SelectOption[] = [
  { value: "DAILY", label: "Daily" },
  { value: "WEEKLY", label: "Weekly" },
  { value: "MONTHLY", label: "Monthly" },
  { value: "QUARTERLY", label: "Quarterly" },
  { value: "ANNUAL", label: "Annual" },
]

export function MaintPreventiveView({
  summary,
  pmSchedules,
  assets,
  onCreatePm,
  onCompletePm,
  onCreateAsset,
  onUpdateAssetCondition,
  onRaiseWorkOrderFromAsset,
}: MaintPreventiveViewProps) {
  const [activeTab, setActiveTab] = React.useState<"pm" | "assets">("pm")
  const [isPmOpen, setIsPmOpen] = React.useState(false)
  const [isAssetOpen, setIsAssetOpen] = React.useState(false)
  const [completePmTarget, setCompletePmTarget] =
    React.useState<MaintPmSchedule | null>(null)
  const [conditionTarget, setConditionTarget] = React.useState<MaintAsset | null>(
    null
  )
  const [isSubmitting, setIsSubmitting] = React.useState(false)

  // Create PM Form
  const [pmAssetId, setPmAssetId] = React.useState("NONE")
  const [pmAssetName, setPmAssetName] = React.useState("")
  const [pmTitle, setPmTitle] = React.useState("")
  const [pmCategory, setPmCategory] = React.useState<MaintAssetCategory>("HVAC")
  const [pmFreq, setPmFreq] = React.useState<MaintPmFrequency>("MONTHLY")
  const [pmTech, setPmTech] = React.useState("Engr. Kamran Siddiqui")
  const [pmDueDate, setPmDueDate] = React.useState(
    new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10)
  )
  const [pmChecklist, setPmChecklist] = React.useState("")

  // Complete PM Form
  const [pmCompletedBy, setPmCompletedBy] = React.useState("Engr. Kamran Siddiqui")
  const [pmRemarks, setPmRemarks] = React.useState("")

  // Create Asset Form
  const [assetName, setAssetName] = React.useState("")
  const [assetCat, setAssetCat] = React.useState<MaintAssetCategory>("HVAC")
  const [assetLocation, setAssetLocation] = React.useState("")
  const [assetModel, setAssetModel] = React.useState("")
  const [assetSerial, setAssetSerial] = React.useState("")
  const [assetNotes, setAssetNotes] = React.useState("")

  // Update Condition Form
  const [nextCondition, setNextCondition] =
    React.useState<MaintAssetCondition>("OPERATIONAL")
  const [conditionNotes, setConditionNotes] = React.useState("")

  const assetSelectOptions: SelectOption[] = React.useMemo(
    () => [
      { value: "NONE", label: "Custom / Facility-Wide" },
      ...assets.map((a) => ({
        value: a.id,
        label: `${a.asset_code} • ${a.name}`,
      })),
    ],
    [assets]
  )

  const handlePmAssetChange = (val: string) => {
    setPmAssetId(val)
    if (val !== "NONE") {
      const a = assets.find((x) => x.id === val)
      if (a) {
        setPmAssetName(a.name)
        setPmCategory(a.category)
      }
    }
  }

  const handleCreatePmSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!pmTitle.trim() || !pmAssetName.trim() || !pmTech.trim()) return
    setIsSubmitting(true)
    try {
      await onCreatePm({
        asset_id: pmAssetId === "NONE" ? undefined : pmAssetId,
        asset_name: pmAssetName.trim(),
        task_title: pmTitle.trim(),
        category: pmCategory,
        frequency: pmFreq,
        assigned_technician: pmTech.trim(),
        next_due_date: pmDueDate,
        checklist_notes: pmChecklist.trim() || undefined,
      })
      setIsPmOpen(false)
      setPmTitle("")
      setPmChecklist("")
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleCompletePmSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!completePmTarget || !pmCompletedBy.trim()) return
    setIsSubmitting(true)
    try {
      await onCompletePm(completePmTarget.id, {
        completed_by: pmCompletedBy.trim(),
        remarks: pmRemarks.trim() || undefined,
      })
      setCompletePmTarget(null)
      setPmRemarks("")
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleCreateAssetSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!assetName.trim() || !assetLocation.trim()) return
    setIsSubmitting(true)
    try {
      await onCreateAsset({
        name: assetName.trim(),
        category: assetCat,
        location: assetLocation.trim(),
        manufacturer_model: assetModel.trim() || undefined,
        serial_number: assetSerial.trim() || undefined,
        notes: assetNotes.trim() || undefined,
      })
      setIsAssetOpen(false)
      setAssetName("")
      setAssetLocation("")
      setAssetModel("")
      setAssetSerial("")
      setAssetNotes("")
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleConditionSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!conditionTarget) return
    setIsSubmitting(true)
    try {
      await onUpdateAssetCondition(conditionTarget.id, {
        condition: nextCondition,
        notes: conditionNotes.trim() || undefined,
      })
      setConditionTarget(null)
    } finally {
      setIsSubmitting(false)
    }
  }

  const pmColumns: ColumnDef<MaintPmSchedule>[] = React.useMemo(
    () => [
      createSelectColumn<MaintPmSchedule>(),
      {
        accessorKey: "schedule_code",
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Schedule" />
        ),
        cell: ({ row }) => (
          <div>
            <div className="font-mono text-xs font-semibold">
              {row.original.schedule_code}
            </div>
            <div className="text-[11px] text-muted-foreground">
              {row.original.frequency}
            </div>
          </div>
        ),
      },
      {
        accessorKey: "task_title",
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Task & Equipment" />
        ),
        cell: ({ row }) => (
          <div className="max-w-md space-y-0.5">
            <div className="text-xs font-medium">{row.original.task_title}</div>
            <div className="text-[11px] text-muted-foreground">
              {row.original.asset_name} • {row.original.assigned_technician}
            </div>
            {row.original.last_remarks && (
              <div className="text-[11px] text-muted-foreground/80 line-clamp-1">
                Last note: {row.original.last_remarks}
              </div>
            )}
          </div>
        ),
      },
      {
        accessorKey: "category",
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="System" />
        ),
        cell: ({ row }) => (
          <Badge variant="secondary" className="rounded-full text-[10px]">
            {row.original.category.replace("_", " ")}
          </Badge>
        ),
        filterFn: (row, id, value: string[]) => value.includes(row.getValue(id)),
      },
      {
        accessorKey: "next_due_date",
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Next Due" />
        ),
        cell: ({ row }) => (
          <div className="text-xs font-mono">
            <div>{row.original.next_due_date}</div>
            {row.original.last_completed_date && (
              <div className="text-[10px] text-muted-foreground">
                Last: {row.original.last_completed_date}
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
                st === "OVERDUE"
                  ? "border-rose-500/40 bg-rose-500/10 text-rose-600 dark:text-rose-400"
                  : st === "DUE_SOON"
                  ? "border-amber-500/40 bg-amber-500/10 text-amber-600 dark:text-amber-400"
                  : "border-emerald-500/40 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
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
          <div className="flex justify-end">
            <Button
              size="sm"
              onClick={() => {
                setCompletePmTarget(row.original)
                setPmCompletedBy(row.original.assigned_technician)
                setPmRemarks("")
              }}
              className="h-7 px-3 rounded-full text-xs gap-1 cursor-pointer"
            >
              <CheckCircle2 className="size-3" /> Complete PM
            </Button>
          </div>
        ),
      },
    ],
    []
  )

  const assetColumns: ColumnDef<MaintAsset>[] = React.useMemo(
    () => [
      createSelectColumn<MaintAsset>(),
      {
        accessorKey: "asset_code",
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Asset Code" />
        ),
        cell: ({ row }) => (
          <div>
            <div className="font-mono text-xs font-semibold">
              {row.original.asset_code}
            </div>
            <div className="text-[11px] text-muted-foreground">
              {row.original.serial_number || "No S/N"}
            </div>
          </div>
        ),
      },
      {
        accessorKey: "name",
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Equipment & Location" />
        ),
        cell: ({ row }) => (
          <div className="space-y-0.5">
            <div className="text-xs font-medium">{row.original.name}</div>
            <div className="text-[11px] text-muted-foreground">
              {row.original.location}
              {row.original.manufacturer_model
                ? ` • ${row.original.manufacturer_model}`
                : ""}
            </div>
          </div>
        ),
      },
      {
        accessorKey: "category",
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Category" />
        ),
        cell: ({ row }) => (
          <Badge variant="secondary" className="rounded-full text-[10px]">
            {row.original.category.replace("_", " ")}
          </Badge>
        ),
        filterFn: (row, id, value: string[]) => value.includes(row.getValue(id)),
      },
      {
        accessorKey: "last_service_date",
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Last Serviced" />
        ),
        cell: ({ row }) => (
          <span className="font-mono text-xs text-muted-foreground">
            {row.original.last_service_date || "—"}
          </span>
        ),
      },
      {
        accessorKey: "condition",
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Condition" />
        ),
        cell: ({ row }) => {
          const cond = row.original.condition
          return (
            <Badge
              variant="outline"
              className={`rounded-full text-[10px] font-semibold ${
                cond === "OPERATIONAL"
                  ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                  : cond === "NEEDS_SERVICE"
                  ? "border-amber-500/40 bg-amber-500/10 text-amber-600 dark:text-amber-400"
                  : "border-rose-500/40 bg-rose-500/10 text-rose-600 dark:text-rose-400"
              }`}
            >
              {cond.replace("_", " ")}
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
                label: "Update Condition",
                icon: ShieldCheck,
                onClick: (a) => {
                  setConditionTarget(a)
                  setNextCondition(a.condition)
                  setConditionNotes(a.notes || "")
                },
              },
              {
                label: "Raise Work Order",
                icon: Wrench,
                onClick: (a) => onRaiseWorkOrderFromAsset(a),
              },
            ]}
          />
        ),
      },
    ],
    [onRaiseWorkOrderFromAsset]
  )

  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="p-4 rounded-3xl border shadow-xs flex items-start justify-between">
          <div className="space-y-1">
            <p className="text-xs font-medium text-muted-foreground">
              Registered Plant Assets
            </p>
            <p className="text-2xl font-bold font-heading">
              {summary?.total_assets_count ?? assets.length}
            </p>
            <p className="text-[11px] text-muted-foreground">
              Core hotel machinery &amp; systems
            </p>
          </div>
          <div className="size-10 rounded-2xl bg-sky-500/10 flex items-center justify-center text-sky-600 dark:text-sky-400">
            <Cpu className="size-5" />
          </div>
        </Card>

        <Card className="p-4 rounded-3xl border shadow-xs flex items-start justify-between">
          <div className="space-y-1">
            <p className="text-xs font-medium text-muted-foreground">
              Operational Assets
            </p>
            <p className="text-2xl font-bold font-heading text-emerald-600 dark:text-emerald-400">
              {summary?.operational_assets_count ?? 0}
            </p>
            <p className="text-[11px] text-muted-foreground">
              Healthy &amp; online
            </p>
          </div>
          <div className="size-10 rounded-2xl bg-emerald-500/10 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
            <ShieldCheck className="size-5" />
          </div>
        </Card>

        <Card className="p-4 rounded-3xl border shadow-xs flex items-start justify-between">
          <div className="space-y-1">
            <p className="text-xs font-medium text-muted-foreground">
              Overdue PM Tasks
            </p>
            <p className="text-2xl font-bold font-heading text-rose-600 dark:text-rose-400">
              {summary?.overdue_pm_count ?? 0}
            </p>
            <p className="text-[11px] text-muted-foreground">
              Past scheduled service date
            </p>
          </div>
          <div className="size-10 rounded-2xl bg-rose-500/10 flex items-center justify-center text-rose-600 dark:text-rose-400">
            <AlertCircle className="size-5" />
          </div>
        </Card>

        <Card className="p-4 rounded-3xl border shadow-xs flex items-start justify-between">
          <div className="space-y-1">
            <p className="text-xs font-medium text-muted-foreground">
              Due Within 3 Days
            </p>
            <p className="text-2xl font-bold font-heading text-amber-600 dark:text-amber-400">
              {summary?.due_soon_pm_count ?? 0}
            </p>
            <p className="text-[11px] text-muted-foreground">
              Upcoming preventive inspections
            </p>
          </div>
          <div className="size-10 rounded-2xl bg-amber-500/10 flex items-center justify-center text-amber-600 dark:text-amber-400">
            <Clock className="size-5" />
          </div>
        </Card>
      </div>

      {/* Tabs + Primary Action */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <Tabs
          value={activeTab}
          onValueChange={(v) => setActiveTab(v as "pm" | "assets")}
          className="w-auto"
        >
          <TabsList className="h-9 p-1 bg-muted/80 border border-border/40 rounded-full">
            <TabsTrigger
              value="pm"
              className="text-xs font-semibold gap-1.5 px-4 rounded-full cursor-pointer"
            >
              <ShieldCheck className="size-3.5" />
              PM Schedules ({pmSchedules.length})
            </TabsTrigger>
            <TabsTrigger
              value="assets"
              className="text-xs font-semibold gap-1.5 px-4 rounded-full cursor-pointer"
            >
              <Cpu className="size-3.5" />
              Equipment &amp; Assets ({assets.length})
            </TabsTrigger>
          </TabsList>
        </Tabs>

        <div>
          {activeTab === "pm" ? (
            <Button
              type="button"
              onClick={() => setIsPmOpen(true)}
              className="rounded-full text-xs font-bold gap-1.5 cursor-pointer"
            >
              <Plus className="size-4" /> New PM Schedule
            </Button>
          ) : (
            <Button
              type="button"
              onClick={() => setIsAssetOpen(true)}
              className="rounded-full text-xs font-bold gap-1.5 cursor-pointer"
            >
              <Plus className="size-4" /> Register Equipment
            </Button>
          )}
        </div>
      </div>

      {activeTab === "pm" && (
        <Card className="p-4 sm:p-5 rounded-3xl border shadow-xs space-y-4">
          <div>
            <CardTitle className="text-base font-semibold">
              Preventive Maintenance Calendar &amp; Checklists
            </CardTitle>
            <CardDescription className="text-xs">
              Completing a PM inspection logs service history and automatically advances the next due date.
            </CardDescription>
          </div>
          <DataTable
            columns={pmColumns}
            data={pmSchedules}
            searchPlaceholder="Search PM task, equipment, technician..."
            facetedFilters={[
              {
                columnId: "status",
                title: "Status",
                options: [
                  { label: "Overdue", value: "OVERDUE" },
                  { label: "Due Soon", value: "DUE_SOON" },
                  { label: "Scheduled", value: "SCHEDULED" },
                ],
              },
              {
                columnId: "category",
                title: "System",
                options: ASSET_CATEGORY_OPTIONS.map((o) => ({
                  label: o.label,
                  value: o.value,
                })),
              },
            ]}
            emptyMessage="No preventive maintenance schedules defined."
            pageSize={10}
          />
        </Card>
      )}

      {activeTab === "assets" && (
        <Card className="p-4 sm:p-5 rounded-3xl border shadow-xs space-y-4">
          <div>
            <CardTitle className="text-base font-semibold">
              Hotel Plant, Machinery &amp; Asset Registry
            </CardTitle>
            <CardDescription className="text-xs">
              Tracks generators, chillers, elevators, solar arrays, fire pumps, and kitchen equipment.
            </CardDescription>
          </div>
          <DataTable
            columns={assetColumns}
            data={assets}
            searchPlaceholder="Search asset code, name, location, S/N..."
            facetedFilters={[
              {
                columnId: "condition",
                title: "Condition",
                options: CONDITION_OPTIONS.map((o) => ({
                  label: o.label,
                  value: o.value,
                })),
              },
              {
                columnId: "category",
                title: "Category",
                options: ASSET_CATEGORY_OPTIONS.map((o) => ({
                  label: o.label,
                  value: o.value,
                })),
              },
            ]}
            emptyMessage="No equipment assets registered."
            pageSize={10}
          />
        </Card>
      )}

      {/* Modal: New PM Schedule */}
      <Dialog open={isPmOpen} onOpenChange={setIsPmOpen}>
        <DialogContent className="sm:max-w-lg rounded-3xl">
          <DialogHeader>
            <DialogTitle>Create Preventive Maintenance Schedule</DialogTitle>
            <DialogDescription className="text-xs">
              Configure recurring inspections for critical hotel equipment.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreatePmSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <Label className="text-xs">Linked Equipment Asset</Label>
              <AppSelect
                value={pmAssetId}
                onValueChange={handlePmAssetChange}
                options={assetSelectOptions}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs">Equipment / System Name *</Label>
                <Input
                  value={pmAssetName}
                  onChange={(e) => setPmAssetName(e.target.value)}
                  placeholder="e.g. Chiller #1"
                  className="rounded-full"
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">System Category</Label>
                <AppSelect
                  value={pmCategory}
                  onValueChange={(v) => setPmCategory(v as MaintAssetCategory)}
                  options={ASSET_CATEGORY_OPTIONS}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs">Inspection Task Title *</Label>
              <Input
                value={pmTitle}
                onChange={(e) => setPmTitle(e.target.value)}
                placeholder="e.g. Monthly Filter Replacement &amp; Belt Tension Check"
                className="rounded-full"
                required
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs">Frequency</Label>
                <AppSelect
                  value={pmFreq}
                  onValueChange={(v) => setPmFreq(v as MaintPmFrequency)}
                  options={FREQUENCY_OPTIONS}
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">First Due Date *</Label>
                <Input
                  type="date"
                  value={pmDueDate}
                  onChange={(e) => setPmDueDate(e.target.value)}
                  className="rounded-full"
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Technician *</Label>
                <Input
                  value={pmTech}
                  onChange={(e) => setPmTech(e.target.value)}
                  className="rounded-full"
                  required
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs">Checklist Notes</Label>
              <Textarea
                value={pmChecklist}
                onChange={(e) => setPmChecklist(e.target.value)}
                placeholder="Safety steps, torque specs, pressures to verify..."
                rows={2}
                className="rounded-2xl"
              />
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsPmOpen(false)}
                className="rounded-full text-xs"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={isSubmitting}
                className="rounded-full text-xs font-bold"
              >
                {isSubmitting ? "Saving..." : "Save Schedule"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Modal: Complete PM Run */}
      <Dialog
        open={!!completePmTarget}
        onOpenChange={(open) => !open && setCompletePmTarget(null)}
      >
        <DialogContent className="sm:max-w-md rounded-3xl">
          <DialogHeader>
            <DialogTitle>Complete PM Inspection</DialogTitle>
            <DialogDescription className="text-xs">
              Log completion for{" "}
              <span className="font-semibold">{completePmTarget?.task_title}</span> (
              {completePmTarget?.frequency}). Next due date advances automatically.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCompletePmSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <Label className="text-xs">Completed By *</Label>
              <Input
                value={pmCompletedBy}
                onChange={(e) => setPmCompletedBy(e.target.value)}
                className="rounded-full"
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Inspection Findings / Remarks</Label>
              <Textarea
                value={pmRemarks}
                onChange={(e) => setPmRemarks(e.target.value)}
                placeholder="All parameters verified within tolerance..."
                rows={3}
                className="rounded-2xl"
              />
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setCompletePmTarget(null)}
                className="rounded-full text-xs"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={isSubmitting}
                className="rounded-full text-xs font-bold"
              >
                {isSubmitting ? "Logging..." : "Mark Completed"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Modal: Register Equipment Asset */}
      <Dialog open={isAssetOpen} onOpenChange={setIsAssetOpen}>
        <DialogContent className="sm:max-w-lg rounded-3xl">
          <DialogHeader>
            <DialogTitle>Register Engineering Asset</DialogTitle>
            <DialogDescription className="text-xs">
              Add plant machinery or critical hotel equipment to the registry.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreateAssetSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs">Asset Name *</Label>
                <Input
                  value={assetName}
                  onChange={(e) => setAssetName(e.target.value)}
                  placeholder="e.g. Booster Pump #2"
                  className="rounded-full"
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Category</Label>
                <AppSelect
                  value={assetCat}
                  onValueChange={(v) => setAssetCat(v as MaintAssetCategory)}
                  options={ASSET_CATEGORY_OPTIONS}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs">Physical Location *</Label>
                <Input
                  value={assetLocation}
                  onChange={(e) => setAssetLocation(e.target.value)}
                  placeholder="e.g. Basement Plant Room"
                  className="rounded-full"
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Make / Model</Label>
                <Input
                  value={assetModel}
                  onChange={(e) => setAssetModel(e.target.value)}
                  placeholder="e.g. Grundfos CR-15"
                  className="rounded-full"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs">Serial Number</Label>
              <Input
                value={assetSerial}
                onChange={(e) => setAssetSerial(e.target.value)}
                className="rounded-full"
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs">Technical Notes</Label>
              <Textarea
                value={assetNotes}
                onChange={(e) => setAssetNotes(e.target.value)}
                rows={2}
                className="rounded-2xl"
              />
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsAssetOpen(false)}
                className="rounded-full text-xs"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={isSubmitting}
                className="rounded-full text-xs font-bold"
              >
                {isSubmitting ? "Saving..." : "Register Asset"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Modal: Update Asset Condition */}
      <Dialog
        open={!!conditionTarget}
        onOpenChange={(open) => !open && setConditionTarget(null)}
      >
        <DialogContent className="sm:max-w-md rounded-3xl">
          <DialogHeader>
            <DialogTitle>Update Equipment Condition</DialogTitle>
            <DialogDescription className="text-xs">
              {conditionTarget?.asset_code} • {conditionTarget?.name}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleConditionSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <Label className="text-xs">Operational Condition</Label>
              <AppSelect
                value={nextCondition}
                onValueChange={(v) => setNextCondition(v as MaintAssetCondition)}
                options={CONDITION_OPTIONS}
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Engineering Notes</Label>
              <Textarea
                value={conditionNotes}
                onChange={(e) => setConditionNotes(e.target.value)}
                rows={3}
                className="rounded-2xl"
              />
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setConditionTarget(null)}
                className="rounded-full text-xs"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={isSubmitting}
                className="rounded-full text-xs font-bold"
              >
                {isSubmitting ? "Updating..." : "Save Condition"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
