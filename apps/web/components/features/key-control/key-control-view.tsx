"use client"

import * as React from "react"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@workspace/ui/components/card"
import { Badge } from "@workspace/ui/components/badge"
import { Button } from "@workspace/ui/components/button"
import { Input } from "@workspace/ui/components/input"
import { Label } from "@workspace/ui/components/label"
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
import { AppSelect, type SelectOption } from "@/components/shared/app-select"
import type { KeyLogEntry, KeyType, KeyStatus } from "@workspace/types"
import {
  Key,
  ShieldCheck,
  PlusCircle,
  RotateCcw,
  AlertTriangle,
  Lock,
  Download,
} from "lucide-react"

interface KeyControlViewProps {
  keys: KeyLogEntry[]
  rooms: any[]
  onIssueKey: (data: any) => Promise<void>
  onReturnKey: (id: string, data: any) => Promise<void>
}

export function KeyControlView({
  keys,
  rooms,
  onIssueKey,
  onReturnKey,
}: KeyControlViewProps) {
  const [isIssueModalOpen, setIsIssueModalOpen] = React.useState(false)
  const keyTypeOptions: SelectOption[] = [
    { value: "ROOM_KEY", label: "Guest Room Key" },
    { value: "SECTION_MASTER", label: "Floor Section Master" },
    { value: "SUB_MASTER", label: "Housekeeping Sub-Master" },
    { value: "MASTER", label: "Grand Master Passkey" },
  ]

  const [keyTag, setKeyTag] = React.useState("KEY-CARD-201")
  const [keyType, setKeyType] = React.useState<KeyType>("ROOM_KEY")
  const [issuedTo, setIssuedTo] = React.useState("Mr. Robert Langdon")
  const [departmentOrGuest, setDepartmentOrGuest] = React.useState("Guest Stay")
  const [selectedRoomId, setSelectedRoomId] = React.useState("")
  const [isSubmitting, setIsSubmitting] = React.useState(false)

  React.useEffect(() => {
    if (rooms.length > 0 && !selectedRoomId) {
      setSelectedRoomId(rooms[0].id)
    }
  }, [rooms, selectedRoomId])

  const handleIssueSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSubmitting(true)
    try {
      await onIssueKey({
        key_id: keyTag,
        key_type: keyType,
        room_id: selectedRoomId,
        issued_to_name: issuedTo,
        department_or_guest: departmentOrGuest,
        issued_by_agent: "AGENT-FO-01",
      })
      setIsIssueModalOpen(false)
      setIssuedTo("")
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleReturnSubmit = async (entry: KeyLogEntry) => {
    const returnedTo = prompt("Returned to Front Desk Agent name:", "AGENT-FO-01")
    if (!returnedTo) return
    await onReturnKey(entry.id, {
      returned_to_agent: returnedTo,
      remarks_or_incidents: "Key returned intact, tested at card reader.",
    })
  }

  const columns = React.useMemo<ColumnDef<KeyLogEntry>[]>(
    () => [
      createSelectColumn<KeyLogEntry>(),
      {
        accessorKey: "key_id",
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Key Tag / ID" />
        ),
        cell: ({ row }) => (
          <span className="font-mono font-bold text-foreground">
            {row.getValue("key_id")}
          </span>
        ),
        enableSorting: true,
      },
      {
        accessorKey: "key_type",
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Type" />
        ),
        cell: ({ row }) => {
          const type = row.getValue("key_type") as string
          return (
            <Badge variant="outline" className="text-[10px]">
              {type ? type.replace(/_/g, " ") : "KEY"}
            </Badge>
          )
        },
        filterFn: (row, id, value: string[]) => value.includes(row.getValue(id)),
        enableSorting: true,
      },
      {
        accessorKey: "issued_to_name",
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Issued To" />
        ),
        cell: ({ row }) => (
          <span className="font-medium text-foreground">
            {row.getValue("issued_to_name")}
          </span>
        ),
        enableSorting: true,
      },
      {
        accessorKey: "department_or_guest",
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Department / Role" />
        ),
        cell: ({ row }) => (
          <span className="text-muted-foreground">
            {row.getValue("department_or_guest")}
          </span>
        ),
        enableSorting: true,
      },
      {
        accessorKey: "time_out",
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Time Out" />
        ),
        cell: ({ row }) => {
          const val = row.getValue("time_out") as string
          return (
            <span className="font-mono text-muted-foreground text-[11px]">
              {val ? val.slice(0, 16).replace("T", " ") : "—"}
            </span>
          )
        },
        enableSorting: true,
      },
      {
        accessorKey: "time_in",
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Time In" />
        ),
        cell: ({ row }) => {
          const val = row.getValue("time_in") as string
          return (
            <span className="font-mono text-muted-foreground text-[11px]">
              {val ? val.slice(0, 16).replace("T", " ") : "In Circulation"}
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
        cell: ({ row }) => {
          const status = row.getValue("status")
          return status === "ISSUED" ? (
            <Badge className="bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30">
              Active Issued
            </Badge>
          ) : status === "RETURNED" ? (
            <Badge className="bg-emerald-500/15 text-emerald-700 dark:text-emerald-300">
              Returned
            </Badge>
          ) : (
            <Badge variant="destructive">{status as string}</Badge>
          )
        },
        filterFn: (row, id, value: string[]) => value.includes(row.getValue(id)),
        enableSorting: true,
      },
      {
        id: "actions",
        header: () => <span className="sr-only">Action</span>,
        cell: ({ row }) => {
          const k = row.original
          return (
            <div className="flex items-center justify-end" onClick={(e) => e.stopPropagation()}>
              {k.status === "ISSUED" && (
                <Button
                  variant="outline"
                  size="sm"
                  className="h-7 text-xs gap-1"
                  onClick={() => handleReturnSubmit(k)}
                >
                  <RotateCcw className="size-3" />
                  Return Key
                </Button>
              )}
            </div>
          )
        },
        enableSorting: false,
        enableHiding: false,
      },
    ],
    []
  )

  return (
    <div className="space-y-6">
      {/* Top action header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h3 className="text-base font-semibold">Key Control Register (Form 2)</h3>
          <p className="text-xs text-muted-foreground">
            Audit log for physical keys, RFID room keycards, and master passkeys.
          </p>
        </div>
        <Button size="sm" onClick={() => setIsIssueModalOpen(true)} className="gap-2">
          <PlusCircle className="size-4" />
          Issue Room / Master Key
        </Button>
      </div>

      {/* Key Register Table */}
      <Card className="p-4 rounded-2xl border shadow-xs bg-card space-y-4">
        <DataTable
          columns={columns}
          data={keys}
          searchPlaceholder="Search key ID, recipient, role, department..."
          facetedFilters={[
            {
              columnId: "status",
              title: "Status",
              options: [
                { label: "Active Issued", value: "ISSUED" },
                { label: "Returned", value: "RETURNED" },
                { label: "Lost / Damaged", value: "LOST" },
              ],
            },
            {
              columnId: "key_type",
              title: "Key Type",
              options: [
                { label: "Guest Room Key", value: "ROOM_KEY" },
                { label: "Floor Master", value: "SECTION_MASTER" },
                { label: "Sub Master", value: "SUB_MASTER" },
                { label: "Grand Master", value: "MASTER" },
              ],
            },
          ]}
          bulkActions={[
            {
              label: "Bulk Return Keys",
              icon: RotateCcw,
              onClick: async (selected) => {
                const issued = selected.filter((k) => k.status === "ISSUED")
                for (const k of issued) {
                  await onReturnKey(k.id, {
                    returned_to_agent: "AGENT-FO-01",
                    remarks_or_incidents: "Batch return via Key Control",
                  })
                }
              },
            },
            {
              label: "Export Audit Log (CSV)",
              icon: Download,
              onClick: (selected) => {
                const headers = ["Key ID,Type,Issued To,Department,Time Out,Time In,Status"]
                const rows = selected.map(
                  (k) =>
                    `"${k.key_id}","${k.key_type}","${k.issued_to_name}","${k.department_or_guest}","${k.time_out}","${k.time_in || ''}","${k.status}"`
                )
                const blob = new Blob([[headers, ...rows].join("\n")], {
                  type: "text/csv;charset=utf-8;",
                })
                const url = URL.createObjectURL(blob)
                const link = document.createElement("a")
                link.href = url
                link.download = `key-register-${new Date().toISOString().slice(0, 10)}.csv`
                link.click()
              },
            },
          ]}
          emptyMessage="No active key records found in the register."
          pageSize={10}
        />
      </Card>

      {/* ISSUE KEY MODAL */}
      <Dialog open={isIssueModalOpen} onOpenChange={setIsIssueModalOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="text-base font-heading">
              Issue Key Register Entry (Form 2)
            </DialogTitle>
            <DialogDescription className="text-xs">
              Log keycard or master key dispatch to guest or hotel department staff.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleIssueSubmit} className="space-y-3 pt-2">
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Key Tag / RFID Identifier *</Label>
              <Input
                required
                value={keyTag}
                onChange={(e) => setKeyTag(e.target.value)}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <AppSelect
                  label="Key Type"
                  value={keyType}
                  onValueChange={(val) => setKeyType(val as KeyType)}
                  options={keyTypeOptions}
                  triggerClassName="h-9"
                />
              </div>

              <div className="space-y-1.5">
                <AppSelect
                  label="Room (if room key)"
                  value={selectedRoomId}
                  onValueChange={setSelectedRoomId}
                  options={rooms.map((rm) => ({
                    value: rm.id,
                    label: `Room ${rm.room_number}`,
                  }))}
                  triggerClassName="h-9"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Issued To (Full Name) *</Label>
              <Input
                required
                placeholder="e.g. Dr. Catherine Brooks"
                value={issuedTo}
                onChange={(e) => setIssuedTo(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Department / Affiliation *</Label>
              <Input
                required
                placeholder="Guest Stay / Housekeeping / Maintenance"
                value={departmentOrGuest}
                onChange={(e) => setDepartmentOrGuest(e.target.value)}
              />
            </div>

            <DialogFooter className="pt-2">
              <Button type="button" variant="outline" onClick={() => setIsIssueModalOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                Dispatch Key
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
