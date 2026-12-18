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
import { Tabs, TabsList, TabsTrigger } from "@workspace/ui/components/tabs"
import { AppSelect } from "@/components/shared/app-select"
import type { LeftLuggageTag, WakeUpCall, ShiftType, WakeUpStatus } from "@workspace/types"
import {
  Luggage,
  Clock,
  PlusCircle,
  CheckCircle,
  XCircle,
  Tag,
  PhoneCall,
  Bell,
  Download,
  RotateCcw,
} from "lucide-react"

interface BellDeskViewProps {
  luggageList: LeftLuggageTag[]
  wakeUpList: WakeUpCall[]
  rooms: any[]
  onDepositLuggage: (data: any) => Promise<void>
  onClaimLuggage: (id: string, data: any) => Promise<void>
  onScheduleWakeUp: (data: any) => Promise<void>
  onUpdateWakeUpStatus: (id: string, status: WakeUpStatus) => Promise<void>
}

export function BellDeskView({
  luggageList,
  wakeUpList,
  rooms,
  onDepositLuggage,
  onClaimLuggage,
  onScheduleWakeUp,
  onUpdateWakeUpStatus,
}: BellDeskViewProps) {
  const [activeSubTab, setActiveSubTab] = React.useState<"luggage" | "wakeup">("luggage")

  // Luggage Deposit Modal State
  const [isDepositModalOpen, setIsDepositModalOpen] = React.useState(false)
  const [luggageGuestName, setLuggageGuestName] = React.useState("")
  const [luggageRoomNumber, setLuggageRoomNumber] = React.useState("201")
  const [luggagePieces, setLuggagePieces] = React.useState(2)
  const [luggageRack, setLuggageRack] = React.useState("RACK-B04")
  const [luggageNotes, setLuggageNotes] = React.useState("Black Samsonite suitcase + laptop bag")
  const [bellmanName, setBellmanName] = React.useState("David Bellman #12")

  // Wake-Up Schedule Modal State
  const [isWakeUpModalOpen, setIsWakeUpModalOpen] = React.useState(false)
  const [wakeUpRoomId, setWakeUpRoomId] = React.useState("")
  const [wakeUpGuestName, setWakeUpGuestName] = React.useState("")
  const [wakeUpDate, setWakeUpDate] = React.useState(new Date().toISOString().slice(0, 10))
  const [wakeUpTime, setWakeUpTime] = React.useState("07:00")
  const [wakeUpShift, setWakeUpShift] = React.useState<ShiftType>("MORNING")

  const [isSubmitting, setIsSubmitting] = React.useState(false)

  React.useEffect(() => {
    if (rooms.length > 0 && !wakeUpRoomId) {
      setWakeUpRoomId(rooms[0].id)
    }
  }, [rooms, wakeUpRoomId])

  // Luggage Columns
  const luggageColumns = React.useMemo<ColumnDef<LeftLuggageTag>[]>(
    () => [
      createSelectColumn<LeftLuggageTag>(),
      {
        accessorKey: "claim_check_number",
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Claim Check #" />
        ),
        cell: ({ row }) => (
          <span className="font-mono font-bold text-foreground">
            {row.getValue("claim_check_number")}
          </span>
        ),
        enableSorting: true,
      },
      {
        accessorKey: "guest_name",
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Guest Name" />
        ),
        cell: ({ row }) => (
          <div className="font-medium text-foreground">{row.getValue("guest_name")}</div>
        ),
        enableSorting: true,
      },
      {
        accessorKey: "room_number",
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Room" />
        ),
        cell: ({ row }) => {
          const rm = row.getValue("room_number")
          return <span>{rm ? `Room ${rm}` : "Walk-In"}</span>
        },
        enableSorting: true,
      },
      {
        accessorKey: "number_of_pieces",
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Pieces" />
        ),
        cell: ({ row }) => (
          <span className="font-semibold">{row.getValue("number_of_pieces")} bag(s)</span>
        ),
        enableSorting: true,
      },
      {
        accessorKey: "storage_location_rack",
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Rack Location" />
        ),
        cell: ({ row }) => (
          <Badge variant="outline" className="font-mono text-[10px]">
            {row.getValue("storage_location_rack")}
          </Badge>
        ),
        enableSorting: true,
      },
      {
        accessorKey: "date_time_deposited",
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Date Deposited" />
        ),
        cell: ({ row }) => {
          const val = row.getValue("date_time_deposited") as string
          return (
            <span className="text-muted-foreground font-mono">
              {val ? val.slice(0, 16).replace("T", " ") : "—"}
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
          return status === "STORED" ? (
            <Badge className="bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30">
              Stored in Rack
            </Badge>
          ) : (
            <Badge variant="secondary">Retrieved / Claimed</Badge>
          )
        },
        filterFn: (row, id, value: string[]) => value.includes(row.getValue(id)),
        enableSorting: true,
      },
      {
        id: "actions",
        header: () => <span className="sr-only">Action</span>,
        cell: ({ row }) => {
          const tag = row.original
          return (
            <div className="flex items-center justify-end" onClick={(e) => e.stopPropagation()}>
              {tag.status === "STORED" && (
                <Button
                  variant="outline"
                  size="sm"
                  className="h-7 text-xs"
                  onClick={() => handleClaimSubmit(tag)}
                >
                  Release / Claim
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

  // Wake-Up Columns
  const wakeUpColumns = React.useMemo<ColumnDef<WakeUpCall>[]>(
    () => [
      createSelectColumn<WakeUpCall>(),
      {
        accessorKey: "target_date",
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Target Date" />
        ),
        cell: ({ row }) => (
          <span className="font-mono">{row.getValue("target_date")}</span>
        ),
        enableSorting: true,
      },
      {
        accessorKey: "requested_time",
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Time" />
        ),
        cell: ({ row }) => (
          <span className="font-bold text-base text-foreground font-mono">
            {row.getValue("requested_time")}
          </span>
        ),
        enableSorting: true,
      },
      {
        accessorKey: "room_number",
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Room" />
        ),
        cell: ({ row }) => (
          <span className="font-semibold text-foreground">
            Room {row.getValue("room_number") || "101"}
          </span>
        ),
        enableSorting: true,
      },
      {
        accessorKey: "guest_name",
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Guest Name" />
        ),
        cell: ({ row }) => <span>{row.getValue("guest_name")}</span>,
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
        enableSorting: true,
      },
      {
        accessorKey: "status",
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Status" />
        ),
        cell: ({ row }) => {
          const status = row.getValue("status")
          return status === "COMPLETED" ? (
            <Badge className="bg-emerald-500/15 text-emerald-700 dark:text-emerald-300">
              Completed
            </Badge>
          ) : status === "PENDING" ? (
            <Badge className="bg-amber-500/15 text-amber-700 dark:text-amber-300">
              Pending
            </Badge>
          ) : (
            <Badge variant="outline">{status as string}</Badge>
          )
        },
        filterFn: (row, id, value: string[]) => value.includes(row.getValue(id)),
        enableSorting: true,
      },
      {
        id: "actions",
        header: () => <span className="sr-only">Action</span>,
        cell: ({ row }) => {
          const call = row.original
          return (
            <div className="flex items-center justify-end" onClick={(e) => e.stopPropagation()}>
              {call.status === "PENDING" && (
                <Button
                  variant="default"
                  size="sm"
                  className="h-7 text-xs bg-emerald-600 hover:bg-emerald-700 text-white"
                  onClick={() => onUpdateWakeUpStatus(call.id, "COMPLETED")}
                >
                  <CheckCircle className="size-3.5 mr-1" />
                  Executed
                </Button>
              )}
            </div>
          )
        },
        enableSorting: false,
        enableHiding: false,
      },
    ],
    [onUpdateWakeUpStatus]
  )

  const handleDepositSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSubmitting(true)
    try {
      await onDepositLuggage({
        guest_name: luggageGuestName,
        room_number: luggageRoomNumber,
        number_of_pieces: Number(luggagePieces),
        storage_location_rack: luggageRack,
        received_by_bellman: bellmanName,
        condition_notes: luggageNotes,
      })
      setIsDepositModalOpen(false)
      setLuggageGuestName("")
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleClaimSubmit = async (tag: LeftLuggageTag) => {
    const bellman = prompt("Confirm releasing bellman name:", "David Bellman #12")
    if (!bellman) return
    await onClaimLuggage(tag.id, {
      released_by_bellman: bellman,
      guest_signature_on_claim: `CLAIM_SIGNED_BY_${tag.guest_name.toUpperCase()}`,
    })
  }

  const handleWakeUpSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSubmitting(true)
    try {
      const selectedRoom = rooms.find((r) => r.id === wakeUpRoomId)
      await onScheduleWakeUp({
        target_date: wakeUpDate,
        shift: wakeUpShift,
        room_id: wakeUpRoomId,
        room_number: selectedRoom?.room_number || "101",
        guest_name: wakeUpGuestName || "Hotel Guest",
        requested_time: wakeUpTime,
      })
      setIsWakeUpModalOpen(false)
      setWakeUpGuestName("")
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="space-y-6">
      {/* Sub-tab navigation */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <Tabs
          value={activeSubTab}
          onValueChange={(val) => setActiveSubTab(val as any)}
          className="w-auto shrink-0"
        >
          <TabsList className="h-9 p-1 bg-muted/80 border border-border/40 rounded-full">
            <TabsTrigger
              value="luggage"
              className="text-xs font-semibold gap-1.5 px-3 rounded-full cursor-pointer"
            >
              <Luggage className="size-3.5" />
              Left Luggage Register (Form 3)
            </TabsTrigger>
            <TabsTrigger
              value="wakeup"
              className="text-xs font-semibold gap-1.5 px-3 rounded-full cursor-pointer"
            >
              <Clock className="size-3.5" />
              Wake-Up Call Register (Form 4)
            </TabsTrigger>
          </TabsList>
        </Tabs>

        <div>
          {activeSubTab === "luggage" ? (
            <Button size="sm" onClick={() => setIsDepositModalOpen(true)} className="gap-2">
              <PlusCircle className="size-4" />
              Deposit Luggage Tag
            </Button>
          ) : (
            <Button size="sm" onClick={() => setIsWakeUpModalOpen(true)} className="gap-2">
              <Bell className="size-4" />
              Schedule Wake-Up Call
            </Button>
          )}
        </div>
      </div>

      {/* LUGGAGE TABLE */}
      {activeSubTab === "luggage" && (
        <Card className="p-4 rounded-2xl border shadow-xs bg-card space-y-4">
          <div>
            <CardTitle className="text-base font-semibold">
              Bell Desk Left Luggage Log & Claim Slips (Form 3)
            </CardTitle>
            <CardDescription className="text-xs">
              Temporary baggage deposit registry, claim checks, and rack tracking.
            </CardDescription>
          </div>

          <DataTable
            columns={luggageColumns}
            data={luggageList}
            searchPlaceholder="Search luggage by claim tag, guest name, room, rack..."
            facetedFilters={[
              {
                columnId: "status",
                title: "Status",
                options: [
                  { label: "Stored in Rack", value: "STORED" },
                  { label: "Claimed / Released", value: "CLAIMED" },
                ],
              },
            ]}
            bulkActions={[
              {
                label: "Export Baggage Log (CSV)",
                icon: Download,
                onClick: (selected) => {
                  const headers = ["Claim Tag,Guest,Room,Pieces,Rack,Deposited,Status"]
                  const rows = selected.map(
                    (r) =>
                      `"${r.claim_check_number}","${r.guest_name}","${r.room_number || ""}","${r.number_of_pieces}","${r.storage_location_rack}","${r.date_time_deposited}","${r.status}"`
                  )
                  const blob = new Blob([[headers, ...rows].join("\n")], {
                    type: "text/csv;charset=utf-8;",
                  })
                  const url = URL.createObjectURL(blob)
                  const link = document.createElement("a")
                  link.href = url
                  link.download = `luggage-log-${new Date().toISOString().slice(0, 10)}.csv`
                  link.click()
                },
              },
            ]}
            emptyMessage="No baggage currently stored at the Bell Desk."
            pageSize={10}
          />
        </Card>
      )}

      {/* WAKE-UP CALLS TABLE */}
      {activeSubTab === "wakeup" && (
        <Card className="p-4 rounded-2xl border shadow-xs bg-card space-y-4">
          <div>
            <CardTitle className="text-base font-semibold">
              Daily Wake-Up Call Sheet (Form 4)
            </CardTitle>
            <CardDescription className="text-xs">
              Front Office / PBX scheduled telephone wake-up calls.
            </CardDescription>
          </div>

          <DataTable
            columns={wakeUpColumns}
            data={wakeUpList}
            searchPlaceholder="Search wake-up calls by guest, room, date..."
            facetedFilters={[
              {
                columnId: "status",
                title: "Status",
                options: [
                  { label: "Pending", value: "PENDING" },
                  { label: "Completed", value: "COMPLETED" },
                  { label: "Cancelled", value: "CANCELLED" },
                ],
              },
            ]}
            bulkActions={[
              {
                label: "Mark Selected Executed",
                icon: CheckCircle,
                onClick: async (selected) => {
                  const pending = selected.filter((c) => c.status === "PENDING")
                  for (const c of pending) {
                    await onUpdateWakeUpStatus(c.id, "COMPLETED")
                  }
                },
              },
              {
                label: "Export Wake-Up Sheet (CSV)",
                icon: Download,
                onClick: (selected) => {
                  const headers = ["Date,Time,Room,Guest,Shift,Status"]
                  const rows = selected.map(
                    (r) =>
                      `"${r.target_date}","${r.requested_time}","${r.room_number || ""}","${r.guest_name}","${r.shift}","${r.status}"`
                  )
                  const blob = new Blob([[headers, ...rows].join("\n")], {
                    type: "text/csv;charset=utf-8;",
                  })
                  const url = URL.createObjectURL(blob)
                  const link = document.createElement("a")
                  link.href = url
                  link.download = `wakeup-sheet-${new Date().toISOString().slice(0, 10)}.csv`
                  link.click()
                },
              },
            ]}
            emptyMessage="No wake-up calls scheduled for today."
            pageSize={10}
          />
        </Card>
      )}

      {/* DEPOSIT LUGGAGE MODAL */}
      <Dialog open={isDepositModalOpen} onOpenChange={setIsDepositModalOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="text-base font-heading">
              Deposit Left Luggage (Form 3)
            </DialogTitle>
            <DialogDescription className="text-xs">
              Issue claim tag for guest luggage storage.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleDepositSubmit} className="space-y-3 pt-2">
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Guest Name *</Label>
              <Input
                required
                placeholder="e.g. Eleanor Vance"
                value={luggageGuestName}
                onChange={(e) => setLuggageGuestName(e.target.value)}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">Room Number</Label>
                <Input
                  placeholder="201"
                  value={luggageRoomNumber}
                  onChange={(e) => setLuggageRoomNumber(e.target.value)}
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">Number of Pieces</Label>
                <Input
                  type="number"
                  min="1"
                  required
                  value={luggagePieces}
                  onChange={(e) => setLuggagePieces(Number(e.target.value))}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">Storage Rack Slot</Label>
                <Input
                  required
                  placeholder="RACK-A01"
                  value={luggageRack}
                  onChange={(e) => setLuggageRack(e.target.value)}
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">Receiving Bellman</Label>
                <Input
                  required
                  value={bellmanName}
                  onChange={(e) => setBellmanName(e.target.value)}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Condition Notes</Label>
              <Input
                placeholder="Suitcase in good condition, minor zipper scuff"
                value={luggageNotes}
                onChange={(e) => setLuggageNotes(e.target.value)}
              />
            </div>

            <DialogFooter className="pt-2">
              <Button type="button" variant="outline" onClick={() => setIsDepositModalOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                Issue Luggage Tag
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* SCHEDULE WAKE-UP MODAL */}
      <Dialog open={isWakeUpModalOpen} onOpenChange={setIsWakeUpModalOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="text-base font-heading">
              Schedule Guest Wake-Up Call (Form 4)
            </DialogTitle>
            <DialogDescription className="text-xs">
              Register morning or shift wake-up reminder for in-house room.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleWakeUpSubmit} className="space-y-3 pt-2">
            <div className="space-y-1.5">
              <AppSelect
                label="Select Room *"
                value={wakeUpRoomId}
                onValueChange={setWakeUpRoomId}
                options={rooms.map((rm) => ({
                  value: rm.id,
                  label: `Room ${rm.room_number} • ${rm.room_type.replace("_", " ")}`,
                }))}
                triggerClassName="h-9"
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Guest Name</Label>
              <Input
                placeholder="Mr. Thomas Wayne"
                value={wakeUpGuestName}
                onChange={(e) => setWakeUpGuestName(e.target.value)}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">Target Date</Label>
                <Input
                  type="date"
                  required
                  value={wakeUpDate}
                  onChange={(e) => setWakeUpDate(e.target.value)}
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">Requested Time (24h)</Label>
                <Input
                  type="time"
                  required
                  value={wakeUpTime}
                  onChange={(e) => setWakeUpTime(e.target.value)}
                />
              </div>
            </div>

            <DialogFooter className="pt-2">
              <Button type="button" variant="outline" onClick={() => setIsWakeUpModalOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                Schedule Call
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
