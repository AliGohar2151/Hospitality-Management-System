"use client"

import * as React from "react"
import { Card, CardTitle, CardDescription } from "@workspace/ui/components/card"
import { Badge } from "@workspace/ui/components/badge"
import { Button } from "@workspace/ui/components/button"
import { Input } from "@workspace/ui/components/input"
import { Label } from "@workspace/ui/components/label"
import { Checkbox } from "@workspace/ui/components/checkbox"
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
import { AppSelect, type SelectOption } from "@/components/shared/app-select"
import type { ColumnDef } from "@tanstack/react-table"
import type {
  HkLaundryOrder,
  HkLaundryServiceType,
  HkLaundrySpeed,
  HkLaundryStatus,
  HkMinibarSlip,
  Room,
} from "@workspace/types"
import { formatPKR } from "@/lib/utils/currency"
import { Shirt, Wine, Plus, Receipt, ArrowRight } from "lucide-react"

interface HkGuestServicesViewProps {
  rooms: Room[]
  laundryOrders: HkLaundryOrder[]
  minibarSlips: HkMinibarSlip[]
  onCreateLaundryOrder: (payload: any) => Promise<void>
  onUpdateLaundryStatus: (id: string, status: HkLaundryStatus) => Promise<void>
  onPostLaundryToFolio: (id: string) => Promise<void>
  onCreateMinibarSlip: (payload: any) => Promise<void>
}

const GARMENT_CATALOG: Array<{
  garment: string
  unit_price: number
  default_service: HkLaundryServiceType
}> = [
  { garment: "Uniform (Complete Set / Tunic)", unit_price: 450, default_service: "DRY_CLEAN" },
  { garment: "Two-Piece Lounge Suit / Blazer", unit_price: 750, default_service: "DRY_CLEAN" },
  { garment: "Shalwar Kameez (Gents / Ladies)", unit_price: 350, default_service: "WASH" },
  { garment: "Waistcoat / Sweater / Jacket", unit_price: 400, default_service: "DRY_CLEAN" },
  { garment: "Shirt / T-Shirt / Blouse", unit_price: 200, default_service: "WASH" },
  { garment: "Trousers / Jeans / Slacks", unit_price: 250, default_service: "WASH" },
  { garment: "Tracksuit / Sportswear", unit_price: 300, default_service: "WASH" },
  { garment: "Undergarments / Vest / Socks (Pair)", unit_price: 120, default_service: "WASH" },
  { garment: "Tie / Scarf / Dupatta / Cap", unit_price: 150, default_service: "PRESS" },
]

const MINIBAR_CATALOG = [
  { item_name: "Bottled Water (500ml)", unit_price: 120, default_before: 4 },
  { item_name: "Soft Drinks / Soda", unit_price: 200, default_before: 4 },
  { item_name: "Fruit Juice", unit_price: 250, default_before: 2 },
  { item_name: "Imported Chocolates", unit_price: 650, default_before: 2 },
  { item_name: "Assorted Snacks / Nuts", unit_price: 450, default_before: 2 },
]

const CARE_OPTIONS = ["No Starch", "Light Starch", "Return on Hanger", "Return Folded"]

export function HkGuestServicesView({
  rooms,
  laundryOrders,
  minibarSlips,
  onCreateLaundryOrder,
  onUpdateLaundryStatus,
  onPostLaundryToFolio,
  onCreateMinibarSlip,
}: HkGuestServicesViewProps) {
  const [activeTab, setActiveTab] = React.useState<"laundry" | "minibar">("laundry")
  const [isLaundryOpen, setIsLaundryOpen] = React.useState(false)
  const [isMinibarOpen, setIsMinibarOpen] = React.useState(false)
  const [isSubmitting, setIsSubmitting] = React.useState(false)

  // Laundry Form State
  const [lndRoomId, setLndRoomId] = React.useState("")
  const [lndGuestName, setLndGuestName] = React.useState("")
  const [lndValetName, setLndValetName] = React.useState("Valet Rashid")
  const [lndSpeed, setLndSpeed] = React.useState<HkLaundrySpeed>("REGULAR")
  const [lndPostFolio, setLndPostFolio] = React.useState(true)
  const [lndCare, setLndCare] = React.useState<string[]>(["Return on Hanger"])
  const [lndRows, setLndRows] = React.useState(() =>
    GARMENT_CATALOG.map((g) => ({
      garment: g.garment,
      guest_count: 0,
      service_type: g.default_service,
      unit_price: g.unit_price,
    }))
  )

  // Minibar Form State
  const [mbRoomId, setMbRoomId] = React.useState("")
  const [mbGuestName, setMbGuestName] = React.useState("")
  const [mbAttendant, setMbAttendant] = React.useState("Sajid Mehmood")
  const [mbPostFolio, setMbPostFolio] = React.useState(true)
  const [mbRows, setMbRows] = React.useState(() =>
    MINIBAR_CATALOG.map((m) => ({
      item_name: m.item_name,
      stock_before: m.default_before,
      stock_after: m.default_before,
      unit_price: m.unit_price,
    }))
  )

  const occupiedRooms = React.useMemo(
    () => rooms.filter((r) => r.pms_status === "OC" || r.pms_status === "OD"),
    [rooms]
  )

  React.useEffect(() => {
    const defaultRoom = occupiedRooms[0]?.id || rooms[0]?.id || ""
    if (defaultRoom) {
      if (!lndRoomId) setLndRoomId(defaultRoom)
      if (!mbRoomId) setMbRoomId(defaultRoom)
    }
  }, [occupiedRooms, rooms, lndRoomId, mbRoomId])

  const roomOptions: SelectOption[] = (occupiedRooms.length > 0 ? occupiedRooms : rooms).map(
    (r) => ({
      value: r.id,
      label: `Room ${r.room_number} • ${r.room_type.replace(/_/g, " ")} (${r.pms_status})`,
    })
  )

  const lndSubtotal = lndRows.reduce((s, r) => s + r.guest_count * r.unit_price, 0)
  const lndSurcharge = lndSpeed === "EXPRESS_50" ? Math.round(lndSubtotal * 0.5) : 0
  const lndTotal = lndSubtotal + lndSurcharge

  const mbTotal = mbRows.reduce(
    (s, r) => s + Math.max(0, r.stock_before - r.stock_after) * r.unit_price,
    0
  )

  const handleLaundrySubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!lndRoomId) return
    setIsSubmitting(true)
    try {
      await onCreateLaundryOrder({
        room_id: lndRoomId,
        guest_name: lndGuestName.trim() || undefined,
        valet_name: lndValetName.trim() || "Valet Attendant",
        service_speed: lndSpeed,
        items: lndRows.filter((r) => r.guest_count > 0),
        care_instructions: lndCare,
        post_to_folio: lndPostFolio,
      })
      setLndRows(
        GARMENT_CATALOG.map((g) => ({
          garment: g.garment,
          guest_count: 0,
          service_type: g.default_service,
          unit_price: g.unit_price,
        }))
      )
      setLndGuestName("")
      setIsLaundryOpen(false)
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleMinibarSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!mbRoomId) return
    setIsSubmitting(true)
    try {
      await onCreateMinibarSlip({
        room_id: mbRoomId,
        guest_name: mbGuestName.trim() || undefined,
        checked_by: mbAttendant.trim() || "Room Attendant",
        items: mbRows,
        post_to_folio: mbPostFolio,
      })
      setMbRows(
        MINIBAR_CATALOG.map((m) => ({
          item_name: m.item_name,
          stock_before: m.default_before,
          stock_after: m.default_before,
          unit_price: m.unit_price,
        }))
      )
      setMbGuestName("")
      setIsMinibarOpen(false)
    } finally {
      setIsSubmitting(false)
    }
  }

  const laundryColumns = React.useMemo<ColumnDef<HkLaundryOrder>[]>(
    () => [
      createSelectColumn<HkLaundryOrder>(),
      {
        accessorKey: "slip_number",
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Slip #" />
        ),
        cell: ({ row }) => (
          <span className="font-mono font-bold text-foreground">
            {row.getValue("slip_number")}
          </span>
        ),
        enableSorting: true,
      },
      {
        accessorKey: "room_number",
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Room / Guest" />
        ),
        cell: ({ row }) => {
          const ord = row.original
          return (
            <div>
              <span className="font-bold text-foreground">Room {ord.room_number}</span>
              <p className="text-[11px] text-muted-foreground">{ord.guest_name}</p>
            </div>
          )
        },
        enableSorting: true,
      },
      {
        accessorKey: "service_speed",
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Speed" />
        ),
        cell: ({ row }) => (
          <Badge variant="outline" className="rounded-full text-[11px]">
            {String(row.getValue("service_speed")).replace(/_/g, " ")}
          </Badge>
        ),
      },
      {
        accessorKey: "total_amount",
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Total (PKR)" />
        ),
        cell: ({ row }) => (
          <span className="font-mono font-bold text-foreground">
            {formatPKR(row.getValue("total_amount"))}
          </span>
        ),
        enableSorting: true,
      },
      {
        accessorKey: "posted_to_folio",
        header: "Folio",
        cell: ({ row }) => {
          const posted = row.original.posted_to_folio
          return posted ? (
            <Badge className="rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 text-[11px]">
              Posted to Folio
            </Badge>
          ) : (
            <Badge variant="secondary" className="rounded-full text-[11px]">
              Pending Post
            </Badge>
          )
        },
      },
      {
        accessorKey: "status",
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Status" />
        ),
        cell: ({ row }) => (
          <Badge variant="outline" className="rounded-full text-[11px]">
            {String(row.getValue("status")).replace(/_/g, " ")}
          </Badge>
        ),
      },
      {
        id: "actions",
        header: () => <span className="sr-only">Actions</span>,
        cell: ({ row }) => {
          const ord = row.original
          return (
            <div className="flex items-center justify-end gap-1.5">
              {!ord.posted_to_folio && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => onPostLaundryToFolio(ord.id)}
                  className="h-7 px-2.5 rounded-full text-xs gap-1 cursor-pointer"
                >
                  <Receipt className="size-3" />
                  Post Folio
                </Button>
              )}
              {ord.status === "COLLECTED" && (
                <Button
                  size="sm"
                  onClick={() => onUpdateLaundryStatus(ord.id, "IN_LAUNDRY")}
                  className="h-7 px-2.5 rounded-full text-xs gap-1 cursor-pointer"
                >
                  In Laundry <ArrowRight className="size-3" />
                </Button>
              )}
              {ord.status === "IN_LAUNDRY" && (
                <Button
                  size="sm"
                  onClick={() => onUpdateLaundryStatus(ord.id, "DELIVERED")}
                  className="h-7 px-2.5 rounded-full text-xs gap-1 bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer"
                >
                  Mark Delivered
                </Button>
              )}
            </div>
          )
        },
        enableSorting: false,
        enableHiding: false,
      },
    ],
    [onPostLaundryToFolio, onUpdateLaundryStatus]
  )

  const minibarColumns = React.useMemo<ColumnDef<HkMinibarSlip>[]>(
    () => [
      createSelectColumn<HkMinibarSlip>(),
      {
        accessorKey: "slip_number",
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Slip #" />
        ),
        cell: ({ row }) => (
          <span className="font-mono font-bold text-foreground">
            {row.getValue("slip_number")}
          </span>
        ),
        enableSorting: true,
      },
      {
        accessorKey: "room_number",
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Room / Guest" />
        ),
        cell: ({ row }) => {
          const slip = row.original
          return (
            <div>
              <span className="font-bold text-foreground">Room {slip.room_number}</span>
              <p className="text-[11px] text-muted-foreground">{slip.guest_name}</p>
            </div>
          )
        },
        enableSorting: true,
      },
      {
        id: "consumed",
        header: "Consumed Items",
        cell: ({ row }) => (
          <span className="text-xs text-muted-foreground">
            {row.original.items
              .map((i) => `${i.qty_consumed}x ${i.item_name}`)
              .join(", ")}
          </span>
        ),
      },
      {
        accessorKey: "total_charge",
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Total (PKR)" />
        ),
        cell: ({ row }) => (
          <span className="font-mono font-bold text-foreground">
            {formatPKR(row.getValue("total_charge"))}
          </span>
        ),
        enableSorting: true,
      },
      {
        accessorKey: "posted_to_folio",
        header: "Folio",
        cell: ({ row }) =>
          row.original.posted_to_folio ? (
            <Badge className="rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 text-[11px]">
              Posted to Folio
            </Badge>
          ) : (
            <Badge variant="secondary" className="rounded-full text-[11px]">
              Logged Only
            </Badge>
          ),
      },
      {
        accessorKey: "service_date",
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Date" />
        ),
        cell: ({ row }) => (
          <span className="text-xs font-mono text-muted-foreground">
            {row.getValue("service_date")}
          </span>
        ),
      },
    ],
    []
  )

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <Tabs
          value={activeTab}
          onValueChange={(v) => setActiveTab(v as "laundry" | "minibar")}
          className="w-auto"
        >
          <TabsList className="h-9 p-1 bg-muted/80 border border-border/40 rounded-full">
            <TabsTrigger
              value="laundry"
              className="text-xs font-semibold gap-1.5 px-4 rounded-full cursor-pointer"
            >
              <Shirt className="size-3.5" />
              Guest Valet Laundry
            </TabsTrigger>
            <TabsTrigger
              value="minibar"
              className="text-xs font-semibold gap-1.5 px-4 rounded-full cursor-pointer"
            >
              <Wine className="size-3.5" />
              Minibar Replenishment
            </TabsTrigger>
          </TabsList>
        </Tabs>

        <div>
          {activeTab === "laundry" ? (
            <Button
              type="button"
              onClick={() => setIsLaundryOpen(true)}
              className="rounded-full text-xs font-bold gap-1.5 cursor-pointer"
            >
              <Plus className="size-4" />
              New Guest Laundry Slip
            </Button>
          ) : (
            <Button
              type="button"
              onClick={() => setIsMinibarOpen(true)}
              className="rounded-full text-xs font-bold gap-1.5 cursor-pointer"
            >
              <Plus className="size-4" />
              Log Minibar Replenishment
            </Button>
          )}
        </div>
      </div>

      {activeTab === "laundry" && (
        <Card className="p-4 rounded-3xl border shadow-xs space-y-4">
          <div>
            <CardTitle className="text-base font-semibold">
              Guest Valet Laundry Slips
            </CardTitle>
            <CardDescription className="text-xs">
              Tracks guest garments collected, express surcharges, and direct charges to open Guest Folios.
            </CardDescription>
          </div>
          <DataTable
            columns={laundryColumns}
            data={laundryOrders}
            searchPlaceholder="Search laundry slips by room, guest, slip #..."
            emptyMessage="No guest laundry orders recorded yet."
            pageSize={10}
          />
        </Card>
      )}

      {activeTab === "minibar" && (
        <Card className="p-4 rounded-3xl border shadow-xs space-y-4">
          <div>
            <CardTitle className="text-base font-semibold">
              Minibar Inventory &amp; Replenishment Slips
            </CardTitle>
            <CardDescription className="text-xs">
              Records minibar consumption per room during housekeeping service and posts F&amp;B charges to Guest Folios.
            </CardDescription>
          </div>
          <DataTable
            columns={minibarColumns}
            data={minibarSlips}
            searchPlaceholder="Search minibar slips by room, guest, slip #..."
            emptyMessage="No minibar consumption slips recorded yet."
            pageSize={10}
          />
        </Card>
      )}

      {/* GUEST LAUNDRY MODAL */}
      <Dialog open={isLaundryOpen} onOpenChange={setIsLaundryOpen}>
        <DialogContent className="max-w-3xl max-h-[92vh] overflow-y-auto rounded-3xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Shirt className="size-5 text-primary" />
              Guest Laundry Slip
            </DialogTitle>
            <DialogDescription className="text-xs">
              Itemize garments, select service speed, and optionally post immediately to the Guest Folio.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleLaundrySubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <AppSelect
                label="Room *"
                value={lndRoomId}
                onValueChange={setLndRoomId}
                options={roomOptions}
                triggerClassName="rounded-full h-9 text-xs"
              />
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">Guest Full Name &amp; Rank</Label>
                <Input
                  value={lndGuestName}
                  onChange={(e) => setLndGuestName(e.target.value)}
                  placeholder="Auto-filled from folio if blank"
                  className="h-9 rounded-full text-xs"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">Valet / Attendant</Label>
                <Input
                  value={lndValetName}
                  onChange={(e) => setLndValetName(e.target.value)}
                  className="h-9 rounded-full text-xs"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Service Speed
              </Label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {[
                  { id: "REGULAR" as HkLaundrySpeed, label: "Regular (Next Day)" },
                  { id: "EXPRESS_50" as HkLaundrySpeed, label: "Express (+50% Surcharge)" },
                  { id: "PRESS_ONLY" as HkLaundrySpeed, label: "Pressing / Ironing Only" },
                ].map((sp) => (
                  <Button
                    key={sp.id}
                    type="button"
                    variant={lndSpeed === sp.id ? "default" : "outline"}
                    onClick={() => setLndSpeed(sp.id)}
                    className="h-9 rounded-full text-xs font-semibold cursor-pointer"
                  >
                    {sp.label}
                  </Button>
                ))}
              </div>
            </div>

            {/* Garments Table */}
            <div className="rounded-2xl border p-3 bg-muted/20 space-y-2">
              {lndRows.map((row, idx) => (
                <div
                  key={row.garment}
                  className="grid grid-cols-12 gap-2 items-center p-2 rounded-2xl bg-card border text-xs"
                >
                  <span className="col-span-5 font-semibold truncate">{row.garment}</span>
                  <div className="col-span-3">
                    <AppSelect
                      value={row.service_type}
                      onValueChange={(v) =>
                        setLndRows((prev) =>
                          prev.map((r, i) =>
                            i === idx
                              ? { ...r, service_type: v as HkLaundryServiceType }
                              : r
                          )
                        )
                      }
                      options={[
                        { value: "WASH", label: "Wash" },
                        { value: "DRY_CLEAN", label: "Dry Clean" },
                        { value: "PRESS", label: "Press" },
                      ]}
                      triggerClassName="h-8 rounded-full text-[11px]"
                    />
                  </div>
                  <div className="col-span-2">
                    <Input
                      type="number"
                      min={0}
                      value={row.guest_count}
                      onChange={(e) =>
                        setLndRows((prev) =>
                          prev.map((r, i) =>
                            i === idx
                              ? { ...r, guest_count: Math.max(0, Number(e.target.value) || 0) }
                              : r
                          )
                        )
                      }
                      className="h-8 rounded-full text-center font-mono text-xs"
                    />
                  </div>
                  <span className="col-span-2 text-right font-mono font-bold">
                    {formatPKR(row.guest_count * row.unit_price)}
                  </span>
                </div>
              ))}
            </div>

            {/* Care Instructions & Summary */}
            <div className="flex flex-wrap gap-3 items-center justify-between pt-1">
              <div className="flex flex-wrap gap-3">
                {CARE_OPTIONS.map((c) => (
                  <label key={c} className="flex items-center gap-1.5 text-xs cursor-pointer">
                    <Checkbox
                      checked={lndCare.includes(c)}
                      onCheckedChange={(checked) =>
                        setLndCare((prev) =>
                          checked ? [...prev, c] : prev.filter((x) => x !== c)
                        )
                      }
                    />
                    <span>{c}</span>
                  </label>
                ))}
              </div>
              <div className="text-right">
                <p className="text-xs text-muted-foreground">
                  Subtotal: {formatPKR(lndSubtotal)}
                  {lndSurcharge > 0 ? ` + Express ${formatPKR(lndSurcharge)}` : ""}
                </p>
                <p className="text-base font-extrabold font-mono text-primary">
                  Total: {formatPKR(lndTotal)}
                </p>
              </div>
            </div>

            <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
              <Checkbox
                checked={lndPostFolio}
                onCheckedChange={(v) => setLndPostFolio(Boolean(v))}
              />
              <span>Post charge immediately to occupied room&apos;s Guest Folio</span>
            </label>

            <DialogFooter className="gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsLaundryOpen(false)}
                className="rounded-full cursor-pointer"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={isSubmitting || lndTotal <= 0}
                className="rounded-full cursor-pointer"
              >
                {isSubmitting ? "Saving Slip..." : "Create Laundry Slip"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* MINIBAR MODAL */}
      <Dialog open={isMinibarOpen} onOpenChange={setIsMinibarOpen}>
        <DialogContent className="max-w-2xl max-h-[92vh] overflow-y-auto rounded-3xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Wine className="size-5 text-primary" />
              Minibar Inventory &amp; Replenishment Slip
            </DialogTitle>
            <DialogDescription className="text-xs">
              Enter remaining stock after service to calculate consumption and post to the room folio.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleMinibarSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <AppSelect
                label="Room *"
                value={mbRoomId}
                onValueChange={setMbRoomId}
                options={roomOptions}
                triggerClassName="rounded-full h-9 text-xs"
              />
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">Guest Name</Label>
                <Input
                  value={mbGuestName}
                  onChange={(e) => setMbGuestName(e.target.value)}
                  placeholder="Auto-filled from folio if blank"
                  className="h-9 rounded-full text-xs"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">Checked By</Label>
                <Input
                  value={mbAttendant}
                  onChange={(e) => setMbAttendant(e.target.value)}
                  className="h-9 rounded-full text-xs"
                />
              </div>
            </div>

            <div className="rounded-2xl border p-3 bg-muted/20 space-y-2">
              <div className="grid grid-cols-12 gap-2 px-2 text-[11px] font-bold uppercase text-muted-foreground">
                <span className="col-span-4">Item</span>
                <span className="col-span-2 text-center">Before</span>
                <span className="col-span-2 text-center">After</span>
                <span className="col-span-2 text-center">Used</span>
                <span className="col-span-2 text-right">Charge</span>
              </div>
              {mbRows.map((row, idx) => {
                const used = Math.max(0, row.stock_before - row.stock_after)
                return (
                  <div
                    key={row.item_name}
                    className="grid grid-cols-12 gap-2 items-center p-2 rounded-2xl bg-card border text-xs"
                  >
                    <div className="col-span-4">
                      <p className="font-semibold">{row.item_name}</p>
                      <p className="text-[10px] text-muted-foreground font-mono">
                        {formatPKR(row.unit_price)}/ea
                      </p>
                    </div>
                    <Input
                      type="number"
                      min={0}
                      value={row.stock_before}
                      onChange={(e) =>
                        setMbRows((prev) =>
                          prev.map((r, i) =>
                            i === idx
                              ? { ...r, stock_before: Math.max(0, Number(e.target.value) || 0) }
                              : r
                          )
                        )
                      }
                      className="col-span-2 h-8 rounded-full text-center font-mono text-xs"
                    />
                    <Input
                      type="number"
                      min={0}
                      max={row.stock_before}
                      value={row.stock_after}
                      onChange={(e) =>
                        setMbRows((prev) =>
                          prev.map((r, i) =>
                            i === idx
                              ? {
                                  ...r,
                                  stock_after: Math.max(
                                    0,
                                    Math.min(r.stock_before, Number(e.target.value) || 0)
                                  ),
                                }
                              : r
                          )
                        )
                      }
                      className="col-span-2 h-8 rounded-full text-center font-mono text-xs"
                    />
                    <span className="col-span-2 text-center font-mono font-bold text-primary">
                      {used}
                    </span>
                    <span className="col-span-2 text-right font-mono font-bold">
                      {formatPKR(used * row.unit_price)}
                    </span>
                  </div>
                )
              })}
            </div>

            <div className="flex items-center justify-between">
              <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
                <Checkbox
                  checked={mbPostFolio}
                  onCheckedChange={(v) => setMbPostFolio(Boolean(v))}
                />
                <span>Post Minibar charges directly to Guest Folio</span>
              </label>

              <p className="text-base font-extrabold font-mono text-primary">
                Total: {formatPKR(mbTotal)}
              </p>
            </div>

            <DialogFooter className="gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsMinibarOpen(false)}
                className="rounded-full cursor-pointer"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={isSubmitting || mbTotal <= 0}
                className="rounded-full cursor-pointer"
              >
                {isSubmitting ? "Saving Slip..." : "Save Replenishment Slip"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
