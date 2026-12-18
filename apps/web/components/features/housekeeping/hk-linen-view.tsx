"use client"

import * as React from "react"
import { Card, CardTitle, CardDescription } from "@workspace/ui/components/card"
import { Badge } from "@workspace/ui/components/badge"
import { Button } from "@workspace/ui/components/button"
import { Input } from "@workspace/ui/components/input"
import { Label } from "@workspace/ui/components/label"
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
import { AppSelect } from "@/components/shared/app-select"
import type { ColumnDef } from "@tanstack/react-table"
import type {
  HkLaundryDispatch,
  HkLinenCondemnation,
  HkLinenExchange,
  HkMasterLinenItem,
  HkShift,
  HkStaffUniformLog,
} from "@workspace/types"
import { formatPKR } from "@/lib/utils/currency"
import {
  Repeat,
  Truck,
  Layers,
  ShieldAlert,
  Plus,
  CheckCircle2,
  UserCheck,
} from "lucide-react"

interface HkLinenViewProps {
  exchanges: HkLinenExchange[]
  dispatches: HkLaundryDispatch[]
  inventory: HkMasterLinenItem[]
  condemnations: HkLinenCondemnation[]
  uniforms: HkStaffUniformLog[]
  onCreateExchange: (payload: any) => Promise<void>
  onCreateDispatch: (payload: any) => Promise<void>
  onReceiveDispatch: (id: string) => Promise<void>
  onUpdateInventory: (id: string, payload: any) => Promise<void>
  onCreateCondemnation: (payload: any) => Promise<void>
  onCreateUniform: (payload: any) => Promise<void>
  onReturnUniform: (id: string) => Promise<void>
}

const EXCHANGE_ARTICLES = [
  "Bed Sheet — King / Double",
  "Bed Sheet — Single",
  "Duvet Cover — Double / Single",
  "Pillow Slip / Case (Standard)",
  "Bath Towel (Large White)",
  "Hand Towel / Face Towel",
  "Bath Mat (Heavy Terry)",
  "Mess Table Cloth / Frill",
]

const DISPATCH_ARTICLES = [
  { article: "Bed Sheet — Large / Double", cost_per_pc: 80 },
  { article: "Bed Sheet — Single", cost_per_pc: 60 },
  { article: "Duvet Cover / Blanket", cost_per_pc: 120 },
  { article: "Pillow Case / Protector", cost_per_pc: 30 },
  { article: "Bath Towel / Hand Towel", cost_per_pc: 50 },
  { article: "Table Cloth / Banquet Frill", cost_per_pc: 90 },
  { article: "Staff Uniforms", cost_per_pc: 100 },
]

export function HkLinenView({
  exchanges,
  dispatches,
  inventory,
  condemnations,
  uniforms,
  onCreateExchange,
  onCreateDispatch,
  onReceiveDispatch,
  onUpdateInventory,
  onCreateCondemnation,
  onCreateUniform,
  onReturnUniform,
}: HkLinenViewProps) {
  const [activeTab, setActiveTab] = React.useState<
    "exchange" | "dispatch" | "inventory" | "condemnation"
  >("exchange")

  const [isExchOpen, setIsExchOpen] = React.useState(false)
  const [isDispOpen, setIsDispOpen] = React.useState(false)
  const [isCondOpen, setIsCondOpen] = React.useState(false)
  const [isUniOpen, setIsUniOpen] = React.useState(false)
  const [isSubmitting, setIsSubmitting] = React.useState(false)

  // Exchange Form
  const [exFloor, setExFloor] = React.useState("Floor 1 & 2")
  const [exShift, setExShift] = React.useState<HkShift>("MORNING")
  const [exDept, setExDept] = React.useState("Guest Room Floors")
  const [exHanded, setExHanded] = React.useState("Sajid Mehmood")
  const [exIssued, setExIssued] = React.useState("Linen Keeper Tariq")
  const [exRows, setExRows] = React.useState(() =>
    EXCHANGE_ARTICLES.map((article) => ({
      article,
      floor_par: 24,
      soiled_in: 0,
      fresh_out: 0,
      stain_damage: 0,
    }))
  )

  // Dispatch Form
  const [dispVendorType, setDispVendorType] = React.useState<"IN_HOUSE" | "CONTRACTOR">(
    "IN_HOUSE"
  )
  const [dispVendorName, setDispVendorName] = React.useState("On-Premise Central Laundry")
  const [dispDispatchedBy, setDispDispatchedBy] = React.useState("Linen Keeper Tariq")
  const [dispRows, setDispRows] = React.useState(() =>
    DISPATCH_ARTICLES.map((d) => ({
      article: d.article,
      soiled_sent: 0,
      cost_per_pc: d.cost_per_pc,
    }))
  )

  // Condemnation Form
  const [cndArticle, setCndArticle] = React.useState("Bath Towel (Large)")
  const [cndSection, setCndSection] = React.useState("Housekeeping")
  const [cndQty, setCndQty] = React.useState(2)
  const [cndCause, setCndCause] = React.useState<
    "TORN" | "STAINED" | "BURN" | "WORN_OUT"
  >("WORN_OUT")
  const [cndAction, setCndAction] = React.useState<
    "CLEANING_DUSTERS" | "TAILOR_REPAIR" | "SCRAP_WRITEOFF"
  >("CLEANING_DUSTERS")
  const [cndInspectedBy, setCndInspectedBy] = React.useState("Linen Keeper Tariq")

  // Uniform Form
  const [uniName, setUniName] = React.useState("")
  const [uniId, setUniId] = React.useState("")
  const [uniDesignation, setUniDesignation] = React.useState("")
  const [uniDept, setUniDept] = React.useState<
    "FO" | "HK" | "KITCHEN_FB" | "SECURITY_MAINT"
  >("HK")
  const [uniGarment, setUniGarment] = React.useState("Tunic & Trousers Set")
  const [uniSize, setUniSize] = React.useState("L")
  const [uniQty, setUniQty] = React.useState(1)

  const handleExchSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSubmitting(true)
    try {
      await onCreateExchange({
        floor_wing: exFloor,
        shift: exShift,
        department_section: exDept,
        handed_over_by: exHanded,
        issued_by: exIssued,
        items: exRows.filter((r) => r.soiled_in > 0 || r.fresh_out > 0),
      })
      setExRows(
        EXCHANGE_ARTICLES.map((article) => ({
          article,
          floor_par: 24,
          soiled_in: 0,
          fresh_out: 0,
          stain_damage: 0,
        }))
      )
      setIsExchOpen(false)
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleDispSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSubmitting(true)
    try {
      await onCreateDispatch({
        vendor_type: dispVendorType,
        vendor_name: dispVendorName,
        dispatched_by: dispDispatchedBy,
        items: dispRows
          .filter((r) => r.soiled_sent > 0)
          .map((r) => ({
            article: r.article,
            soiled_sent: r.soiled_sent,
            wash_cost_pkr: r.soiled_sent * r.cost_per_pc,
          })),
      })
      setDispRows(
        DISPATCH_ARTICLES.map((d) => ({
          article: d.article,
          soiled_sent: 0,
          cost_per_pc: d.cost_per_pc,
        }))
      )
      setIsDispOpen(false)
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleCondSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSubmitting(true)
    try {
      await onCreateCondemnation({
        department_section: cndSection,
        article_description: cndArticle,
        quantity: cndQty,
        damage_cause: cndCause,
        disposal_action: cndAction,
        charge_or_writeoff: "Write-Off",
        inspected_by: cndInspectedBy,
      })
      setIsCondOpen(false)
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleUniSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!uniName.trim() || !uniGarment.trim()) return
    setIsSubmitting(true)
    try {
      await onCreateUniform({
        employee_name: uniName.trim(),
        service_id: uniId.trim() || "EMP-01",
        designation: uniDesignation.trim() || "Staff",
        department: uniDept,
        garment_type: uniGarment.trim(),
        size: uniSize,
        quantity: uniQty,
        issued_by: "Uniform Room Attendant",
      })
      setUniName("")
      setUniId("")
      setUniDesignation("")
      setIsUniOpen(false)
    } finally {
      setIsSubmitting(false)
    }
  }

  const exchangeColumns = React.useMemo<ColumnDef<HkLinenExchange>[]>(
    () => [
      createSelectColumn<HkLinenExchange>(),
      {
        accessorKey: "voucher_number",
        header: "Voucher #",
        cell: ({ row }) => (
          <span className="font-mono font-bold text-foreground">
            {row.getValue("voucher_number")}
          </span>
        ),
      },
      {
        accessorKey: "floor_wing",
        header: "Floor / Section",
        cell: ({ row }) => (
          <div>
            <span className="font-semibold text-foreground">
              {row.original.floor_wing}
            </span>
            <p className="text-[11px] text-muted-foreground">
              {row.original.department_section}
            </p>
          </div>
        ),
      },
      {
        accessorKey: "shift",
        header: "Shift",
        cell: ({ row }) => (
          <Badge variant="outline" className="rounded-full text-[11px]">
            {row.getValue("shift")}
          </Badge>
        ),
      },
      {
        accessorKey: "total_exchanged",
        header: "Fresh Issued",
        cell: ({ row }) => (
          <span className="font-mono font-bold text-primary">
            {row.getValue("total_exchanged")} pcs
          </span>
        ),
      },
      {
        accessorKey: "handed_over_by",
        header: "Attendant / Keeper",
        cell: ({ row }) => (
          <span className="text-xs text-muted-foreground">
            {row.original.handed_over_by} &rarr; {row.original.issued_by}
          </span>
        ),
      },
      {
        accessorKey: "exchange_date",
        header: "Date",
        cell: ({ row }) => (
          <span className="text-xs font-mono text-muted-foreground">
            {row.getValue("exchange_date")}
          </span>
        ),
      },
    ],
    []
  )

  const dispatchColumns = React.useMemo<ColumnDef<HkLaundryDispatch>[]>(
    () => [
      createSelectColumn<HkLaundryDispatch>(),
      {
        accessorKey: "challan_number",
        header: "Challan #",
        cell: ({ row }) => (
          <span className="font-mono font-bold text-foreground">
            {row.getValue("challan_number")}
          </span>
        ),
      },
      {
        accessorKey: "vendor_type",
        header: "Laundry Plant",
        cell: ({ row }) => (
          <div>
            <span className="font-semibold text-foreground">
              {row.original.vendor_name || row.original.vendor_type}
            </span>
            <p className="text-[11px] text-muted-foreground">
              {row.original.vendor_type.replace(/_/g, " ")}
            </p>
          </div>
        ),
      },
      {
        accessorKey: "total_sent",
        header: "Sent / Recv",
        cell: ({ row }) => (
          <span className="font-mono text-xs font-semibold">
            {row.original.total_sent} sent / {row.original.total_received} clean
          </span>
        ),
      },
      {
        accessorKey: "total_wash_cost",
        header: "Wash Cost",
        cell: ({ row }) => (
          <span className="font-mono font-bold text-foreground">
            {formatPKR(row.getValue("total_wash_cost"))}
          </span>
        ),
      },
      {
        accessorKey: "status",
        header: "Status",
        cell: ({ row }) => {
          const st = row.getValue("status") as HkLaundryDispatch["status"]
          const cls =
            st === "RECEIVED"
              ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
              : "bg-amber-500/15 text-amber-700 dark:text-amber-300"
          return <Badge className={`rounded-full text-[11px] ${cls}`}>{st}</Badge>
        },
      },
      {
        id: "actions",
        header: () => <span className="sr-only">Actions</span>,
        cell: ({ row }) => {
          const disp = row.original
          return disp.status !== "RECEIVED" ? (
            <div className="flex justify-end">
              <Button
                size="sm"
                onClick={() => onReceiveDispatch(disp.id)}
                className="h-7 px-3 rounded-full text-xs gap-1 bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer"
              >
                <CheckCircle2 className="size-3" />
                Receive Clean Batch
              </Button>
            </div>
          ) : null
        },
      },
    ],
    [onReceiveDispatch]
  )

  const inventoryColumns = React.useMemo<ColumnDef<HkMasterLinenItem>[]>(
    () => [
      createSelectColumn<HkMasterLinenItem>(),
      {
        accessorKey: "article_name",
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Linen Article" />
        ),
        cell: ({ row }) => (
          <span className="font-bold text-foreground">{row.getValue("article_name")}</span>
        ),
        enableSorting: true,
      },
      {
        accessorKey: "required_par",
        header: "Req. 4-Par",
        cell: ({ row }) => (
          <span className="font-mono font-semibold">{row.getValue("required_par")}</span>
        ),
      },
      {
        accessorKey: "in_rooms",
        header: "In Rooms",
        cell: ({ row }) => {
          const item = row.original
          return (
            <Input
              type="number"
              min={0}
              defaultValue={item.in_rooms}
              onBlur={(e) => {
                const next = Math.max(0, Number(e.target.value) || 0)
                if (next !== item.in_rooms) onUpdateInventory(item.id, { in_rooms: next })
              }}
              className="w-20 h-8 rounded-full font-mono text-xs text-center"
            />
          )
        },
      },
      {
        accessorKey: "in_linen_room",
        header: "Linen Rm",
        cell: ({ row }) => {
          const item = row.original
          return (
            <Input
              type="number"
              min={0}
              defaultValue={item.in_linen_room}
              onBlur={(e) => {
                const next = Math.max(0, Number(e.target.value) || 0)
                if (next !== item.in_linen_room)
                  onUpdateInventory(item.id, { in_linen_room: next })
              }}
              className="w-20 h-8 rounded-full font-mono text-xs text-center"
            />
          )
        },
      },
      {
        accessorKey: "in_laundry",
        header: "In Laundry",
        cell: ({ row }) => {
          const item = row.original
          return (
            <Input
              type="number"
              min={0}
              defaultValue={item.in_laundry}
              onBlur={(e) => {
                const next = Math.max(0, Number(e.target.value) || 0)
                if (next !== item.in_laundry)
                  onUpdateInventory(item.id, { in_laundry: next })
              }}
              className="w-20 h-8 rounded-full font-mono text-xs text-center"
            />
          )
        },
      },
      {
        accessorKey: "total_actual",
        header: "Actual",
        cell: ({ row }) => (
          <span className="font-mono font-bold text-foreground">
            {row.getValue("total_actual")}
          </span>
        ),
      },
      {
        accessorKey: "variance",
        header: "Short / Surp",
        cell: ({ row }) => {
          const variance = Number(row.getValue("variance"))
          return (
            <Badge
              className={`rounded-full font-mono text-xs ${
                variance >= 0
                  ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                  : "bg-rose-500/15 text-rose-700 dark:text-rose-300"
              }`}
            >
              {variance >= 0 ? `+${variance}` : variance}
            </Badge>
          )
        },
      },
    ],
    [onUpdateInventory]
  )

  const condemnationColumns = React.useMemo<ColumnDef<HkLinenCondemnation>[]>(
    () => [
      createSelectColumn<HkLinenCondemnation>(),
      {
        accessorKey: "ref_number",
        header: "Ref #",
        cell: ({ row }) => (
          <span className="font-mono font-bold text-foreground">
            {row.getValue("ref_number")}
          </span>
        ),
      },
      {
        accessorKey: "article_description",
        header: "Article",
        cell: ({ row }) => (
          <span className="font-semibold text-foreground">
            {row.getValue("article_description")}
          </span>
        ),
      },
      {
        accessorKey: "quantity",
        header: "Qty",
        cell: ({ row }) => (
          <span className="font-mono font-bold">{row.getValue("quantity")}</span>
        ),
      },
      {
        accessorKey: "damage_cause",
        header: "Cause",
        cell: ({ row }) => (
          <Badge variant="outline" className="rounded-full text-[11px]">
            {String(row.getValue("damage_cause")).replace(/_/g, " ")}
          </Badge>
        ),
      },
      {
        accessorKey: "disposal_action",
        header: "Disposal Action",
        cell: ({ row }) => (
          <Badge variant="secondary" className="rounded-full text-[11px]">
            {String(row.getValue("disposal_action")).replace(/_/g, " ")}
          </Badge>
        ),
      },
    ],
    []
  )

  const uniformColumns = React.useMemo<ColumnDef<HkStaffUniformLog>[]>(
    () => [
      createSelectColumn<HkStaffUniformLog>(),
      {
        accessorKey: "employee_name",
        header: "Staff Member",
        cell: ({ row }) => (
          <div>
            <span className="font-bold text-foreground">
              {row.original.employee_name}
            </span>
            <p className="text-[11px] text-muted-foreground">
              {row.original.service_id} &bull; {row.original.designation}
            </p>
          </div>
        ),
      },
      {
        accessorKey: "department",
        header: "Dept",
        cell: ({ row }) => (
          <Badge variant="outline" className="rounded-full text-[11px]">
            {row.getValue("department")}
          </Badge>
        ),
      },
      {
        accessorKey: "garment_type",
        header: "Garment & Size",
        cell: ({ row }) => (
          <span className="text-xs font-medium">
            {row.original.quantity}x {row.original.garment_type} ({row.original.size})
          </span>
        ),
      },
      {
        accessorKey: "status",
        header: "Status",
        cell: ({ row }) => {
          const st = row.getValue("status") as HkStaffUniformLog["status"]
          return (
            <Badge
              className={`rounded-full text-[11px] ${
                st === "RETURNED"
                  ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                  : "bg-blue-500/15 text-blue-700 dark:text-blue-300"
              }`}
            >
              {st}
            </Badge>
          )
        },
      },
      {
        id: "actions",
        header: () => <span className="sr-only">Actions</span>,
        cell: ({ row }) =>
          row.original.status === "ISSUED" ? (
            <div className="flex justify-end">
              <Button
                size="sm"
                variant="outline"
                onClick={() => onReturnUniform(row.original.id)}
                className="h-7 px-3 rounded-full text-xs gap-1 cursor-pointer"
              >
                <UserCheck className="size-3" />
                Mark Returned
              </Button>
            </div>
          ) : null,
      },
    ],
    [onReturnUniform]
  )

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <Tabs
          value={activeTab}
          onValueChange={(v) => setActiveTab(v as any)}
          className="w-auto"
        >
          <TabsList className="h-9 p-1 bg-muted/80 border border-border/40 rounded-full flex-wrap">
            <TabsTrigger
              value="exchange"
              className="text-xs font-semibold gap-1.5 px-3 rounded-full cursor-pointer"
            >
              <Repeat className="size-3.5" />
              Daily Linen Exchange
            </TabsTrigger>
            <TabsTrigger
              value="dispatch"
              className="text-xs font-semibold gap-1.5 px-3 rounded-full cursor-pointer"
            >
              <Truck className="size-3.5" />
              Laundry Dispatch
            </TabsTrigger>
            <TabsTrigger
              value="inventory"
              className="text-xs font-semibold gap-1.5 px-3 rounded-full cursor-pointer"
            >
              <Layers className="size-3.5" />
              Master Par Inventory
            </TabsTrigger>
            <TabsTrigger
              value="condemnation"
              className="text-xs font-semibold gap-1.5 px-3 rounded-full cursor-pointer"
            >
              <ShieldAlert className="size-3.5" />
              Condemnation &amp; Uniforms
            </TabsTrigger>
          </TabsList>
        </Tabs>

        <div className="flex flex-wrap gap-2">
          {activeTab === "exchange" && (
            <Button
              type="button"
              onClick={() => setIsExchOpen(true)}
              className="rounded-full text-xs font-bold gap-1.5 cursor-pointer"
            >
              <Plus className="size-4" />
              New 1:1 Exchange Voucher
            </Button>
          )}
          {activeTab === "dispatch" && (
            <Button
              type="button"
              onClick={() => setIsDispOpen(true)}
              className="rounded-full text-xs font-bold gap-1.5 cursor-pointer"
            >
              <Plus className="size-4" />
              New Laundry Challan
            </Button>
          )}
          {activeTab === "condemnation" && (
            <>
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsCondOpen(true)}
                className="rounded-full text-xs font-bold gap-1.5 cursor-pointer"
              >
                <Plus className="size-4" />
                Log Condemned Linen
              </Button>
              <Button
                type="button"
                onClick={() => setIsUniOpen(true)}
                className="rounded-full text-xs font-bold gap-1.5 cursor-pointer"
              >
                <Plus className="size-4" />
                Issue Staff Uniform
              </Button>
            </>
          )}
        </div>
      </div>

      {activeTab === "exchange" && (
        <Card className="p-4 rounded-3xl border shadow-xs space-y-4">
          <div>
            <CardTitle className="text-base font-semibold">
              Daily Floor &amp; F&amp;B Linen Exchange (1:1 Clean-for-Dirty)
            </CardTitle>
            <CardDescription className="text-xs">
              Tracks soiled linen returned vs fresh linen issued to guest floors and dining sections.
            </CardDescription>
          </div>
          <DataTable
            columns={exchangeColumns}
            data={exchanges}
            searchPlaceholder="Search exchange vouchers..."
            emptyMessage="No daily linen exchange vouchers recorded yet."
            pageSize={10}
          />
        </Card>
      )}

      {activeTab === "dispatch" && (
        <Card className="p-4 rounded-3xl border shadow-xs space-y-4">
          <div>
            <CardTitle className="text-base font-semibold">
              Central Laundry Dispatch &amp; Receiving Challans
            </CardTitle>
            <CardDescription className="text-xs">
              Pre-sorted soiled linen batches sent to In-House or Contractor plants, washing bill, and rewash balance.
            </CardDescription>
          </div>
          <DataTable
            columns={dispatchColumns}
            data={dispatches}
            searchPlaceholder="Search challans..."
            emptyMessage="No laundry dispatch challans recorded."
            pageSize={10}
          />
        </Card>
      )}

      {activeTab === "inventory" && (
        <Card className="p-4 rounded-3xl border shadow-xs space-y-4">
          <div>
            <CardTitle className="text-base font-semibold">
              Master Linen Par Stock Inventory (4-Par Circulation)
            </CardTitle>
            <CardDescription className="text-xs">
              1st Par: In Rooms • 2nd Par: Floor Pantries / Linen Room • 3rd Par: In Laundry • 4th Par: Reserve. Edit counts inline to recalculate variances.
            </CardDescription>
          </div>
          <DataTable
            columns={inventoryColumns}
            data={inventory}
            searchPlaceholder="Search linen articles..."
            emptyMessage="No master linen items found."
            pageSize={12}
          />
        </Card>
      )}

      {activeTab === "condemnation" && (
        <div className="space-y-6">
          <Card className="p-4 rounded-3xl border shadow-xs space-y-4">
            <div>
              <CardTitle className="text-base font-semibold">
                Damaged / Condemned Linen Write-Off &amp; Repurposing
              </CardTitle>
              <CardDescription className="text-xs">
                Logs torn, chemical-stained, or worn-out items repurposed to cleaning dusters or written off.
              </CardDescription>
            </div>
            <DataTable
              columns={condemnationColumns}
              data={condemnations}
              searchPlaceholder="Search condemnation logs..."
              emptyMessage="No condemned linen write-offs recorded."
              pageSize={5}
            />
          </Card>

          <Card className="p-4 rounded-3xl border shadow-xs space-y-4">
            <div>
              <CardTitle className="text-base font-semibold">
                Staff Uniform Issue &amp; Return Register
              </CardTitle>
              <CardDescription className="text-xs">
                Tracks uniform issuances, sizing, and returns across FO, HK, Kitchen/F&amp;B, and Engineering.
              </CardDescription>
            </div>
            <DataTable
              columns={uniformColumns}
              data={uniforms}
              searchPlaceholder="Search employee name, service ID, garment..."
              emptyMessage="No staff uniforms issued yet."
              pageSize={8}
            />
          </Card>
        </div>
      )}

      {/* MODAL: NEW EXCHANGE */}
      <Dialog open={isExchOpen} onOpenChange={setIsExchOpen}>
        <DialogContent className="max-w-2xl max-h-[92vh] overflow-y-auto rounded-3xl">
          <DialogHeader>
            <DialogTitle>Daily Linen Exchange Voucher</DialogTitle>
            <DialogDescription className="text-xs">
              1:1 Clean-for-Dirty exchange log.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleExchSubmit} className="space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">Floor / Wing</Label>
                <Input
                  value={exFloor}
                  onChange={(e) => setExFloor(e.target.value)}
                  className="h-9 rounded-full text-xs"
                />
              </div>
              <AppSelect
                label="Shift"
                value={exShift}
                onValueChange={(v) => setExShift(v as HkShift)}
                options={[
                  { value: "MORNING", label: "Morning" },
                  { value: "EVENING", label: "Evening" },
                ]}
                triggerClassName="h-9 rounded-full text-xs"
              />
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">Section</Label>
                <Input
                  value={exDept}
                  onChange={(e) => setExDept(e.target.value)}
                  className="h-9 rounded-full text-xs"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">Handed Over By</Label>
                <Input
                  value={exHanded}
                  onChange={(e) => setExHanded(e.target.value)}
                  className="h-9 rounded-full text-xs"
                />
              </div>
            </div>

            <div className="rounded-2xl border p-3 bg-muted/20 space-y-2">
              <div className="grid grid-cols-12 gap-2 px-2 text-[11px] font-bold uppercase text-muted-foreground">
                <span className="col-span-6">Article</span>
                <span className="col-span-2 text-center">Soiled In</span>
                <span className="col-span-2 text-center">Fresh Out</span>
                <span className="col-span-2 text-center">Damaged</span>
              </div>
              {exRows.map((row, idx) => (
                <div
                  key={row.article}
                  className="grid grid-cols-12 gap-2 items-center p-2 rounded-2xl bg-card border text-xs"
                >
                  <span className="col-span-6 font-medium truncate">{row.article}</span>
                  <Input
                    type="number"
                    min={0}
                    value={row.soiled_in}
                    onChange={(e) =>
                      setExRows((prev) =>
                        prev.map((r, i) =>
                          i === idx
                            ? {
                                ...r,
                                soiled_in: Math.max(0, Number(e.target.value) || 0),
                                fresh_out: Math.max(0, Number(e.target.value) || 0),
                              }
                            : r
                        )
                      )
                    }
                    className="col-span-2 h-8 rounded-full text-center font-mono text-xs"
                  />
                  <Input
                    type="number"
                    min={0}
                    value={row.fresh_out}
                    onChange={(e) =>
                      setExRows((prev) =>
                        prev.map((r, i) =>
                          i === idx
                            ? { ...r, fresh_out: Math.max(0, Number(e.target.value) || 0) }
                            : r
                        )
                      )
                    }
                    className="col-span-2 h-8 rounded-full text-center font-mono text-xs"
                  />
                  <Input
                    type="number"
                    min={0}
                    value={row.stain_damage}
                    onChange={(e) =>
                      setExRows((prev) =>
                        prev.map((r, i) =>
                          i === idx
                            ? {
                                ...r,
                                stain_damage: Math.max(0, Number(e.target.value) || 0),
                              }
                            : r
                        )
                      )
                    }
                    className="col-span-2 h-8 rounded-full text-center font-mono text-xs"
                  />
                </div>
              ))}
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Issued By (Linen Keeper)</Label>
              <Input
                value={exIssued}
                onChange={(e) => setExIssued(e.target.value)}
                className="h-9 rounded-full text-xs"
              />
            </div>

            <DialogFooter className="gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsExchOpen(false)}
                className="rounded-full cursor-pointer"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={isSubmitting}
                className="rounded-full cursor-pointer"
              >
                {isSubmitting ? "Saving..." : "Save Exchange Voucher"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* MODAL: NEW DISPATCH CHALLAN */}
      <Dialog open={isDispOpen} onOpenChange={setIsDispOpen}>
        <DialogContent className="max-w-xl max-h-[92vh] overflow-y-auto rounded-3xl">
          <DialogHeader>
            <DialogTitle>New Laundry Dispatch Challan</DialogTitle>
            <DialogDescription className="text-xs">
              Log soiled linen batch sent to laundry plant.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleDispSubmit} className="space-y-4">
            <div className="grid grid-cols-3 gap-3">
              <AppSelect
                label="Plant Type"
                value={dispVendorType}
                onValueChange={(v) => setDispVendorType(v as "IN_HOUSE" | "CONTRACTOR")}
                options={[
                  { value: "IN_HOUSE", label: "In-House" },
                  { value: "CONTRACTOR", label: "Contractor" },
                ]}
                triggerClassName="h-9 rounded-full text-xs"
              />
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">Vendor / Plant</Label>
                <Input
                  value={dispVendorName}
                  onChange={(e) => setDispVendorName(e.target.value)}
                  className="h-9 rounded-full text-xs"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">Dispatched By</Label>
                <Input
                  value={dispDispatchedBy}
                  onChange={(e) => setDispDispatchedBy(e.target.value)}
                  className="h-9 rounded-full text-xs"
                />
              </div>
            </div>

            <div className="rounded-2xl border p-3 bg-muted/20 space-y-2">
              {dispRows.map((row, idx) => (
                <div
                  key={row.article}
                  className="grid grid-cols-12 gap-2 items-center p-2 rounded-2xl bg-card border text-xs"
                >
                  <span className="col-span-6 font-medium truncate">{row.article}</span>
                  <Input
                    type="number"
                    min={0}
                    value={row.soiled_sent}
                    onChange={(e) =>
                      setDispRows((prev) =>
                        prev.map((r, i) =>
                          i === idx
                            ? { ...r, soiled_sent: Math.max(0, Number(e.target.value) || 0) }
                            : r
                        )
                      )
                    }
                    className="col-span-3 h-8 rounded-full text-center font-mono text-xs"
                  />
                  <span className="col-span-3 text-right font-mono font-semibold text-primary">
                    {formatPKR(row.soiled_sent * row.cost_per_pc)}
                  </span>
                </div>
              ))}
            </div>

            <DialogFooter className="gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsDispOpen(false)}
                className="rounded-full cursor-pointer"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={isSubmitting}
                className="rounded-full cursor-pointer"
              >
                {isSubmitting ? "Dispatching..." : "Create Dispatch Challan"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* MODAL: CONDEMNATION */}
      <Dialog open={isCondOpen} onOpenChange={setIsCondOpen}>
        <DialogContent className="max-w-md rounded-3xl">
          <DialogHeader>
            <DialogTitle>Damaged / Condemned Linen Write-Off</DialogTitle>
            <DialogDescription className="text-xs">
              Log condemned items removed from circulation.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCondSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Linen Article Description *</Label>
              <Input
                required
                value={cndArticle}
                onChange={(e) => setCndArticle(e.target.value)}
                className="h-9 rounded-full text-xs"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">Quantity *</Label>
                <Input
                  required
                  type="number"
                  min={1}
                  value={cndQty}
                  onChange={(e) => setCndQty(Math.max(1, Number(e.target.value) || 1))}
                  className="h-9 rounded-full text-xs font-mono"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">Section</Label>
                <Input
                  value={cndSection}
                  onChange={(e) => setCndSection(e.target.value)}
                  className="h-9 rounded-full text-xs"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <AppSelect
                label="Cause"
                value={cndCause}
                onValueChange={(v) => setCndCause(v as any)}
                options={[
                  { value: "TORN", label: "Torn" },
                  { value: "STAINED", label: "Chemical Stain" },
                  { value: "BURN", label: "Burn" },
                  { value: "WORN_OUT", label: "Worn Out" },
                ]}
                triggerClassName="h-9 rounded-full text-xs"
              />
              <AppSelect
                label="Disposal Action"
                value={cndAction}
                onValueChange={(v) => setCndAction(v as any)}
                options={[
                  { value: "CLEANING_DUSTERS", label: "Convert to Dusters" },
                  { value: "TAILOR_REPAIR", label: "Tailor Repair" },
                  { value: "SCRAP_WRITEOFF", label: "Scrap Write-Off" },
                ]}
                triggerClassName="h-9 rounded-full text-xs"
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Inspected By</Label>
              <Input
                value={cndInspectedBy}
                onChange={(e) => setCndInspectedBy(e.target.value)}
                className="h-9 rounded-full text-xs"
              />
            </div>

            <DialogFooter className="gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsCondOpen(false)}
                className="rounded-full cursor-pointer"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={isSubmitting}
                className="rounded-full cursor-pointer"
              >
                {isSubmitting ? "Saving..." : "Log Condemnation"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* MODAL: STAFF UNIFORM */}
      <Dialog open={isUniOpen} onOpenChange={setIsUniOpen}>
        <DialogContent className="max-w-md rounded-3xl">
          <DialogHeader>
            <DialogTitle>Issue Staff Uniform</DialogTitle>
            <DialogDescription className="text-xs">
              Record uniform issuance and sizing for hotel staff.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleUniSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">Employee Name *</Label>
                <Input
                  required
                  value={uniName}
                  onChange={(e) => setUniName(e.target.value)}
                  className="h-9 rounded-full text-xs"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">Service / ID #</Label>
                <Input
                  value={uniId}
                  onChange={(e) => setUniId(e.target.value)}
                  placeholder="e.g. HK-105"
                  className="h-9 rounded-full text-xs font-mono"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">Designation</Label>
                <Input
                  value={uniDesignation}
                  onChange={(e) => setUniDesignation(e.target.value)}
                  placeholder="e.g. Room Attendant"
                  className="h-9 rounded-full text-xs"
                />
              </div>
              <AppSelect
                label="Department"
                value={uniDept}
                onValueChange={(v) => setUniDept(v as any)}
                options={[
                  { value: "HK", label: "Housekeeping" },
                  { value: "FO", label: "Front Office" },
                  { value: "KITCHEN_FB", label: "Kitchen / F&B" },
                  { value: "SECURITY_MAINT", label: "Security / Maint." },
                ]}
                triggerClassName="h-9 rounded-full text-xs"
              />
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div className="col-span-2 space-y-1.5">
                <Label className="text-xs font-semibold">Garment Type *</Label>
                <Input
                  required
                  value={uniGarment}
                  onChange={(e) => setUniGarment(e.target.value)}
                  className="h-9 rounded-full text-xs"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">Size</Label>
                <Input
                  value={uniSize}
                  onChange={(e) => setUniSize(e.target.value)}
                  className="h-9 rounded-full text-xs"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Quantity</Label>
              <Input
                type="number"
                min={1}
                value={uniQty}
                onChange={(e) => setUniQty(Math.max(1, Number(e.target.value) || 1))}
                className="h-9 rounded-full text-xs font-mono"
              />
            </div>

            <DialogFooter className="gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsUniOpen(false)}
                className="rounded-full cursor-pointer"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={isSubmitting}
                className="rounded-full cursor-pointer"
              >
                {isSubmitting ? "Issuing..." : "Issue Uniform"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
