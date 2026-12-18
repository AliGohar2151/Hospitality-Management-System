"use client"

import * as React from "react"
import { Card, CardTitle, CardDescription } from "@workspace/ui/components/card"
import { Badge } from "@workspace/ui/components/badge"
import { Button } from "@workspace/ui/components/button"
import { Input } from "@workspace/ui/components/input"
import { Label } from "@workspace/ui/components/label"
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
  HkInspectionCheckItem,
  HkInspectionPurpose,
  HkReleaseStatus,
  HkRoomInspection,
  Room,
} from "@workspace/types"
import { ClipboardCheck, Plus, CheckCircle2, XCircle } from "lucide-react"

interface HkInspectionsViewProps {
  rooms: Room[]
  inspections: HkRoomInspection[]
  onCreateInspection: (payload: any) => Promise<void>
}

const DEFAULT_CHECKLIST: HkInspectionCheckItem[] = [
  {
    area: "Entrance & Door",
    standard: "Door lock, key card slot, peephole, fire exit map",
    passed: true,
    remarks: "",
  },
  {
    area: "Bed & Linen",
    standard: "Crisp sheets, pillow cases, mattress pad, bedspread",
    passed: true,
    remarks: "",
  },
  {
    area: "Furniture & Desk",
    standard: "Dust-free surfaces, stationery kit, chair condition",
    passed: true,
    remarks: "",
  },
  {
    area: "Wardrobe & Safe",
    standard: "Hangers count, laundry bag & slip, extra blanket, safe",
    passed: true,
    remarks: "",
  },
  {
    area: "Lighting & HVAC",
    standard: "All bulbs working, AC/Heater thermostat, curtains",
    passed: true,
    remarks: "",
  },
  {
    area: "Electronics",
    standard: "TV & remote, intercom phone, Wi-Fi info, electric kettle",
    passed: true,
    remarks: "",
  },
  {
    area: "Tea / Hospitality Tray",
    standard: "Water bottles, tea/coffee sachets, clean mugs & spoons",
    passed: true,
    remarks: "",
  },
  {
    area: "Bathroom Fixtures",
    standard: "WC sanitized, vanity mirror, shower pressure, hot water",
    passed: true,
    remarks: "",
  },
  {
    area: "Towels & Amenities",
    standard: "Bath & hand towels, bath mat, soap, shampoo, dental kit",
    passed: true,
    remarks: "",
  },
  {
    area: "Floor & Fragrance",
    standard: "Carpet vacuumed / tiles mopped, fresh room ambiance",
    passed: true,
    remarks: "",
  },
]

export function HkInspectionsView({
  rooms,
  inspections,
  onCreateInspection,
}: HkInspectionsViewProps) {
  const [isModalOpen, setIsModalOpen] = React.useState(false)
  const [isSubmitting, setIsSubmitting] = React.useState(false)

  const [roomId, setRoomId] = React.useState("")
  const [attendantName, setAttendantName] = React.useState("Sajid Mehmood")
  const [purpose, setPurpose] = React.useState<HkInspectionPurpose>("PRE_ARRIVAL")
  const [releaseStatus, setReleaseStatus] =
    React.useState<HkReleaseStatus>("APPROVED_VC")
  const [supervisorName, setSupervisorName] = React.useState("Supervisor Amina")
  const [checklist, setChecklist] = React.useState<HkInspectionCheckItem[]>(
    () => DEFAULT_CHECKLIST.map((c) => ({ ...c }))
  )

  React.useEffect(() => {
    if (rooms.length > 0 && !roomId) {
      setRoomId(rooms[0]!.id)
    }
  }, [rooms, roomId])

  const roomOptions: SelectOption[] = rooms.map((r) => ({
    value: r.id,
    label: `Room ${r.room_number} • ${r.room_type.replace(/_/g, " ")} (${r.pms_status})`,
  }))

  const toggleCheck = (idx: number, passed: boolean) => {
    setChecklist((prev) =>
      prev.map((item, i) => (i === idx ? { ...item, passed } : item))
    )
  }

  const updateRemark = (idx: number, remarks: string) => {
    setChecklist((prev) =>
      prev.map((item, i) => (i === idx ? { ...item, remarks } : item))
    )
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!roomId) return
    setIsSubmitting(true)
    try {
      await onCreateInspection({
        room_id: roomId,
        attendant_name: attendantName.trim() || "Housekeeping Staff",
        purpose,
        checklist,
        release_status: releaseStatus,
        supervisor_name: supervisorName.trim() || "HK Supervisor",
      })
      setChecklist(DEFAULT_CHECKLIST.map((c) => ({ ...c })))
      setIsModalOpen(false)
    } finally {
      setIsSubmitting(false)
    }
  }

  const columns = React.useMemo<ColumnDef<HkRoomInspection>[]>(
    () => [
      createSelectColumn<HkRoomInspection>(),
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
                {item.room_category.replace(/_/g, " ")}
              </p>
            </div>
          )
        },
        enableSorting: true,
      },
      {
        accessorKey: "purpose",
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Audit Purpose" />
        ),
        cell: ({ row }) => (
          <Badge variant="outline" className="rounded-full text-[11px]">
            {String(row.getValue("purpose")).replace(/_/g, " ")}
          </Badge>
        ),
        filterFn: (row, id, value: string[]) => value.includes(row.getValue(id)),
        enableSorting: true,
      },
      {
        accessorKey: "attendant_name",
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Cleaned By" />
        ),
        cell: ({ row }) => (
          <span className="text-xs font-medium">{row.getValue("attendant_name")}</span>
        ),
        enableSorting: true,
      },
      {
        id: "score",
        header: "10-Point Score",
        cell: ({ row }) => {
          const item = row.original
          const allPassed = item.passed_count === item.total_count
          return (
            <Badge
              className={`rounded-full font-mono text-xs ${
                allPassed
                  ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                  : "bg-amber-500/15 text-amber-700 dark:text-amber-300"
              }`}
            >
              {item.passed_count}/{item.total_count} Passed
            </Badge>
          )
        },
      },
      {
        accessorKey: "release_status",
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Release Decision" />
        ),
        cell: ({ row }) => {
          const st = row.getValue("release_status") as HkReleaseStatus
          const cls =
            st === "APPROVED_VC"
              ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
              : st === "HOLD_RECLEAN"
                ? "bg-amber-500/15 text-amber-700 dark:text-amber-300"
                : "bg-rose-500/15 text-rose-700 dark:text-rose-300"
          const label =
            st === "APPROVED_VC"
              ? "Approved (VC)"
              : st === "HOLD_RECLEAN"
                ? "Hold Re-Clean"
                : "Blocked Maintenance"
          return <Badge className={`rounded-full text-[11px] ${cls}`}>{label}</Badge>
        },
        filterFn: (row, id, value: string[]) => value.includes(row.getValue(id)),
        enableSorting: true,
      },
      {
        accessorKey: "supervisor_name",
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Supervisor" />
        ),
        cell: ({ row }) => (
          <span className="text-xs text-muted-foreground">
            {row.getValue("supervisor_name")}
          </span>
        ),
        enableSorting: true,
      },
      {
        accessorKey: "inspection_date",
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Audited At" />
        ),
        cell: ({ row }) => (
          <span className="text-xs font-mono text-muted-foreground">
            {new Date(row.getValue("inspection_date")).toLocaleString()}
          </span>
        ),
        enableSorting: true,
      },
    ],
    []
  )

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold font-heading text-foreground flex items-center gap-2">
            <ClipboardCheck className="size-5 text-primary" />
            Supervisor Room Quality Audits
          </h2>
          <p className="text-xs text-muted-foreground">
            10-point room readiness inspection checklist with automatic Front Office release (VC) or Maintenance Work Order dispatch.
          </p>
        </div>

        <Button
          type="button"
          onClick={() => setIsModalOpen(true)}
          className="rounded-full text-xs font-bold gap-1.5 cursor-pointer"
        >
          <Plus className="size-4" />
          New Room Inspection
        </Button>
      </div>

      <Card className="p-4 rounded-3xl border shadow-xs space-y-4">
        <div>
          <CardTitle className="text-base font-semibold">
            Inspection &amp; Room Release Log
          </CardTitle>
          <CardDescription className="text-xs">
            Every approved check releases the room as Vacant Clean (VC); blocked rooms auto-create Maintenance tickets.
          </CardDescription>
        </div>

        <DataTable
          columns={columns}
          data={inspections}
          searchPlaceholder="Search by room, attendant, supervisor..."
          facetedFilters={[
            {
              columnId: "purpose",
              title: "Purpose",
              options: [
                { label: "Pre-Arrival", value: "PRE_ARRIVAL" },
                { label: "VIP Inspection", value: "VIP_INSPECTION" },
                { label: "Post-Departure", value: "POST_DEPARTURE" },
                { label: "Deep Clean", value: "DEEP_CLEAN" },
              ],
            },
            {
              columnId: "release_status",
              title: "Release",
              options: [
                { label: "Approved (VC)", value: "APPROVED_VC" },
                { label: "Hold Re-Clean", value: "HOLD_RECLEAN" },
                { label: "Blocked Maintenance", value: "BLOCKED_MAINTENANCE" },
              ],
            },
          ]}
          emptyMessage="No room inspections recorded yet."
          pageSize={10}
        />
      </Card>

      {/* 10-Point Inspection Modal */}
      <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
        <DialogContent className="max-w-3xl max-h-[92vh] overflow-y-auto rounded-3xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <ClipboardCheck className="size-5 text-primary" />
              10-Point Room Readiness &amp; Standards Audit
            </DialogTitle>
            <DialogDescription className="text-xs">
              Verify all 10 checkpoints before releasing the room to Front Office Reception.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <AppSelect
                label="Room *"
                value={roomId}
                onValueChange={setRoomId}
                options={roomOptions}
                triggerClassName="rounded-full h-9 text-xs"
              />

              <AppSelect
                label="Inspection Purpose"
                value={purpose}
                onValueChange={(v) => setPurpose(v as HkInspectionPurpose)}
                options={[
                  { value: "PRE_ARRIVAL", label: "Pre-Arrival Readiness" },
                  { value: "VIP_INSPECTION", label: "VIP / Senior Officer" },
                  { value: "POST_DEPARTURE", label: "Post-Departure Check" },
                  { value: "DEEP_CLEAN", label: "Routine Deep Clean" },
                ]}
                triggerClassName="rounded-full h-9 text-xs"
              />

              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">Cleaned By</Label>
                <Input
                  value={attendantName}
                  onChange={(e) => setAttendantName(e.target.value)}
                  className="h-9 rounded-full text-xs"
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">Supervisor *</Label>
                <Input
                  required
                  value={supervisorName}
                  onChange={(e) => setSupervisorName(e.target.value)}
                  className="h-9 rounded-full text-xs"
                />
              </div>
            </div>

            {/* 10 Checkpoints */}
            <div className="space-y-2 rounded-2xl border p-3 bg-muted/20">
              {checklist.map((item, idx) => (
                <div
                  key={item.area}
                  className="grid grid-cols-1 md:grid-cols-12 gap-2 items-center p-2.5 rounded-2xl bg-card border"
                >
                  <div className="md:col-span-5">
                    <p className="text-xs font-bold text-foreground">{item.area}</p>
                    <p className="text-[11px] text-muted-foreground">{item.standard}</p>
                  </div>

                  <div className="md:col-span-3 flex items-center gap-1.5">
                    <Button
                      type="button"
                      size="sm"
                      variant={item.passed ? "default" : "outline"}
                      onClick={() => toggleCheck(idx, true)}
                      className={`h-7 px-3 rounded-full text-xs gap-1 cursor-pointer ${
                        item.passed ? "bg-emerald-600 hover:bg-emerald-700 text-white" : ""
                      }`}
                    >
                      <CheckCircle2 className="size-3" />
                      Pass
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant={!item.passed ? "destructive" : "outline"}
                      onClick={() => toggleCheck(idx, false)}
                      className="h-7 px-3 rounded-full text-xs gap-1 cursor-pointer"
                    >
                      <XCircle className="size-3" />
                      Fail
                    </Button>
                  </div>

                  <div className="md:col-span-4">
                    <Input
                      value={item.remarks || ""}
                      onChange={(e) => updateRemark(idx, e.target.value)}
                      placeholder="Corrective action / remarks..."
                      className="h-8 rounded-full text-xs"
                    />
                  </div>
                </div>
              ))}
            </div>

            {/* Release Decision */}
            <div className="space-y-2">
              <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Final Room Release Status for Front Desk
              </Label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {[
                  {
                    value: "APPROVED_VC" as HkReleaseStatus,
                    label: "Approved — Ready (VC)",
                  },
                  {
                    value: "HOLD_RECLEAN" as HkReleaseStatus,
                    label: "Hold — Re-cleaning Required",
                  },
                  {
                    value: "BLOCKED_MAINTENANCE" as HkReleaseStatus,
                    label: "Blocked — Work Order Issued",
                  },
                ].map((opt) => (
                  <Button
                    key={opt.value}
                    type="button"
                    variant={releaseStatus === opt.value ? "default" : "outline"}
                    onClick={() => setReleaseStatus(opt.value)}
                    className="h-10 rounded-full text-xs font-bold cursor-pointer"
                  >
                    {opt.label}
                  </Button>
                ))}
              </div>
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
                {isSubmitting ? "Submitting Audit..." : "Save & Release Room"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
