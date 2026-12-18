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
  createSelectColumn,
} from "@/components/shared/data-table"
import { AppSelect, type SelectOption } from "@/components/shared/app-select"
import type { ColumnDef } from "@tanstack/react-table"
import type {
  MaintAssetCategory,
  MaintDashboardSummary,
  MaintSparePart,
  MaintUtilityLog,
} from "@workspace/types"
import { formatPKR } from "@/lib/utils/currency"
import {
  Zap,
  Fuel,
  ThermometerSnowflake,
  PackageOpen,
  Plus,
  ArrowUpDown,
} from "lucide-react"

interface MaintHvacViewProps {
  summary: MaintDashboardSummary | null
  utilityLogs: MaintUtilityLog[]
  spareParts: MaintSparePart[]
  onCreateUtilityLog: (payload: any) => Promise<void>
  onCreateSparePart: (payload: any) => Promise<void>
  onAdjustSparePart: (id: string, delta: number) => Promise<void>
}

const SHIFT_OPTIONS: SelectOption[] = [
  { value: "MORNING", label: "Morning Shift" },
  { value: "EVENING", label: "Evening Shift" },
  { value: "NIGHT", label: "Night Shift" },
]

const PART_CATEGORY_OPTIONS: SelectOption[] = [
  { value: "HVAC", label: "HVAC" },
  { value: "ELECTRICAL", label: "Electrical" },
  { value: "PLUMBING", label: "Plumbing" },
  { value: "GENERATOR", label: "Generator" },
  { value: "FIRE_SAFETY", label: "Fire Safety" },
  { value: "KITCHEN_EQUIPMENT", label: "Kitchen Equipment" },
  { value: "ELEVATOR", label: "Elevator" },
  { value: "OTHER", label: "Other" },
]

export function MaintHvacView({
  summary,
  utilityLogs,
  spareParts,
  onCreateUtilityLog,
  onCreateSparePart,
  onAdjustSparePart,
}: MaintHvacViewProps) {
  const [activeTab, setActiveTab] = React.useState<"utilities" | "parts">("utilities")
  const [isLogOpen, setIsLogOpen] = React.useState(false)
  const [isPartOpen, setIsPartOpen] = React.useState(false)
  const [adjustTarget, setAdjustTarget] = React.useState<MaintSparePart | null>(null)
  const [adjustDelta, setAdjustDelta] = React.useState("1")
  const [isSubmitting, setIsSubmitting] = React.useState(false)

  // Utility Reading Form
  const [logDate, setLogDate] = React.useState(new Date().toISOString().slice(0, 10))
  const [shift, setShift] = React.useState<"MORNING" | "EVENING" | "NIGHT">("MORNING")
  const [recordedBy, setRecordedBy] = React.useState("Engr. Kamran Siddiqui")
  const [gridKwh, setGridKwh] = React.useState("1150")
  const [solarKwh, setSolarKwh] = React.useState("260")
  const [genHours, setGenHours] = React.useState("0.5")
  const [genFuel, setGenFuel] = React.useState("18")
  const [waterPct, setWaterPct] = React.useState("90")
  const [pumpPsi, setPumpPsi] = React.useState("52")
  const [chillerSupply, setChillerSupply] = React.useState("6.9")
  const [chillerReturn, setChillerReturn] = React.useState("11.4")
  const [gasUnits, setGasUnits] = React.useState("40")
  const [logRemarks, setLogRemarks] = React.useState("")

  // Spare Part Form
  const [partName, setPartName] = React.useState("")
  const [partCat, setPartCat] = React.useState<MaintAssetCategory>("HVAC")
  const [partUnit, setPartUnit] = React.useState("pcs")
  const [partStock, setPartStock] = React.useState("10")
  const [partPar, setPartPar] = React.useState("5")
  const [partCost, setPartCost] = React.useState("1500")
  const [partLoc, setPartLoc] = React.useState("Eng Store Rack A1")

  const handleLogSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!recordedBy.trim()) return
    setIsSubmitting(true)
    try {
      await onCreateUtilityLog({
        log_date: logDate,
        shift,
        recorded_by: recordedBy.trim(),
        grid_electricity_kwh: Number(gridKwh) || 0,
        solar_generation_kwh: Number(solarKwh) || 0,
        generator_runtime_hrs: Number(genHours) || 0,
        generator_fuel_liters: Number(genFuel) || 0,
        water_tank_level_pct: Number(waterPct) || 0,
        water_pump_pressure_psi: Number(pumpPsi) || 0,
        chiller_supply_temp_c: Number(chillerSupply) || 0,
        chiller_return_temp_c: Number(chillerReturn) || 0,
        gas_units_consumed: Number(gasUnits) || 0,
        remarks: logRemarks.trim() || undefined,
      })
      setIsLogOpen(false)
      setLogRemarks("")
    } finally {
      setIsSubmitting(false)
    }
  }

  const handlePartSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!partName.trim() || !partLoc.trim()) return
    setIsSubmitting(true)
    try {
      await onCreateSparePart({
        item_name: partName.trim(),
        category: partCat,
        unit: partUnit.trim() || "pcs",
        current_stock: Number(partStock) || 0,
        min_par_level: Number(partPar) || 5,
        unit_cost_pkr: Number(partCost) || 0,
        storage_location: partLoc.trim(),
      })
      setIsPartOpen(false)
      setPartName("")
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleAdjustSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!adjustTarget) return
    const delta = Number(adjustDelta)
    if (!delta) return
    setIsSubmitting(true)
    try {
      await onAdjustSparePart(adjustTarget.id, delta)
      setAdjustTarget(null)
    } finally {
      setIsSubmitting(false)
    }
  }

  const utilityColumns: ColumnDef<MaintUtilityLog>[] = React.useMemo(
    () => [
      createSelectColumn<MaintUtilityLog>(),
      {
        accessorKey: "log_date",
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Date & Shift" />
        ),
        cell: ({ row }) => (
          <div>
            <div className="font-mono text-xs font-semibold">
              {row.original.log_date}
            </div>
            <div className="text-[11px] text-muted-foreground">
              {row.original.shift} • {row.original.recorded_by}
            </div>
          </div>
        ),
      },
      {
        accessorKey: "grid_electricity_kwh",
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Power (Grid / Solar)" />
        ),
        cell: ({ row }) => (
          <div className="text-xs font-mono">
            <div>{row.original.grid_electricity_kwh} kWh Grid</div>
            <div className="text-[11px] text-emerald-600 dark:text-emerald-400">
              +{row.original.solar_generation_kwh} kWh Solar
            </div>
          </div>
        ),
      },
      {
        accessorKey: "generator_fuel_liters",
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="DG Set (Run / Fuel)" />
        ),
        cell: ({ row }) => (
          <div className="text-xs font-mono">
            <div>{row.original.generator_runtime_hrs} hrs</div>
            <div className="text-[11px] text-muted-foreground">
              {row.original.generator_fuel_liters} L diesel
            </div>
          </div>
        ),
      },
      {
        accessorKey: "chiller_supply_temp_c",
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Chiller & Water" />
        ),
        cell: ({ row }) => (
          <div className="text-xs font-mono">
            <div>
              {row.original.chiller_supply_temp_c}°C → {row.original.chiller_return_temp_c}°C
            </div>
            <div className="text-[11px] text-muted-foreground">
              Tank {row.original.water_tank_level_pct}% • {row.original.water_pump_pressure_psi} PSI
            </div>
          </div>
        ),
      },
      {
        accessorKey: "estimated_cost_pkr",
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Est. Cost" />
        ),
        cell: ({ row }) => (
          <span className="font-mono text-xs font-semibold">
            {formatPKR(row.original.estimated_cost_pkr)}
          </span>
        ),
      },
    ],
    []
  )

  const partColumns: ColumnDef<MaintSparePart>[] = React.useMemo(
    () => [
      createSelectColumn<MaintSparePart>(),
      {
        accessorKey: "sku",
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="SKU" />
        ),
        cell: ({ row }) => (
          <span className="font-mono text-xs font-semibold">
            {row.original.sku}
          </span>
        ),
      },
      {
        accessorKey: "item_name",
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Spare Part & Store" />
        ),
        cell: ({ row }) => (
          <div>
            <div className="text-xs font-medium">{row.original.item_name}</div>
            <div className="text-[11px] text-muted-foreground">
              {row.original.storage_location} • {formatPKR(row.original.unit_cost_pkr)} / {row.original.unit}
            </div>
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
        accessorKey: "current_stock",
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Stock / Par" />
        ),
        cell: ({ row }) => {
          const isLow = row.original.current_stock <= row.original.min_par_level
          return (
            <div className="flex items-center gap-2">
              <span className="font-mono text-xs font-semibold">
                {row.original.current_stock} / {row.original.min_par_level}{" "}
                {row.original.unit}
              </span>
              <Badge
                variant="outline"
                className={`rounded-full text-[10px] ${
                  isLow
                    ? "border-rose-500/40 bg-rose-500/10 text-rose-600 dark:text-rose-400"
                    : "border-emerald-500/40 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                }`}
              >
                {isLow ? "LOW STOCK" : "IN STOCK"}
              </Badge>
            </div>
          )
        },
      },
      {
        id: "actions",
        header: () => <span className="sr-only">Actions</span>,
        cell: ({ row }) => (
          <div className="flex justify-end">
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                setAdjustTarget(row.original)
                setAdjustDelta("1")
              }}
              className="h-7 px-3 rounded-full text-xs gap-1 cursor-pointer"
            >
              <ArrowUpDown className="size-3" /> Restock / Issue
            </Button>
          </div>
        ),
      },
    ],
    []
  )

  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="p-4 rounded-3xl border shadow-xs flex items-start justify-between">
          <div className="space-y-1">
            <p className="text-xs font-medium text-muted-foreground">
              Latest Grid Draw
            </p>
            <p className="text-2xl font-bold font-heading">
              {summary?.latest_grid_kwh ?? 0} kWh
            </p>
            <p className="text-[11px] text-muted-foreground">
              Period utility cost: {formatPKR(summary?.total_utility_cost_pkr ?? 0)}
            </p>
          </div>
          <div className="size-10 rounded-2xl bg-amber-500/10 flex items-center justify-center text-amber-600 dark:text-amber-400">
            <Zap className="size-5" />
          </div>
        </Card>

        <Card className="p-4 rounded-3xl border shadow-xs flex items-start justify-between">
          <div className="space-y-1">
            <p className="text-xs font-medium text-muted-foreground">
              Latest Generator Fuel
            </p>
            <p className="text-2xl font-bold font-heading">
              {summary?.latest_generator_fuel_liters ?? 0} L
            </p>
            <p className="text-[11px] text-muted-foreground">
              Last shift DG diesel consumption
            </p>
          </div>
          <div className="size-10 rounded-2xl bg-sky-500/10 flex items-center justify-center text-sky-600 dark:text-sky-400">
            <Fuel className="size-5" />
          </div>
        </Card>

        <Card className="p-4 rounded-3xl border shadow-xs flex items-start justify-between">
          <div className="space-y-1">
            <p className="text-xs font-medium text-muted-foreground">
              Chiller Supply Temp
            </p>
            <p className="text-2xl font-bold font-heading text-emerald-600 dark:text-emerald-400">
              {summary?.latest_chiller_supply_temp_c ?? 0}°C
            </p>
            <p className="text-[11px] text-muted-foreground">
              Target envelope 6.5°C – 7.5°C
            </p>
          </div>
          <div className="size-10 rounded-2xl bg-emerald-500/10 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
            <ThermometerSnowflake className="size-5" />
          </div>
        </Card>

        <Card className="p-4 rounded-3xl border shadow-xs flex items-start justify-between">
          <div className="space-y-1">
            <p className="text-xs font-medium text-muted-foreground">
              Low-Stock Spare Parts
            </p>
            <p className="text-2xl font-bold font-heading text-rose-600 dark:text-rose-400">
              {summary?.low_stock_parts_count ?? 0}
            </p>
            <p className="text-[11px] text-muted-foreground">
              At or below minimum par level
            </p>
          </div>
          <div className="size-10 rounded-2xl bg-rose-500/10 flex items-center justify-center text-rose-600 dark:text-rose-400">
            <PackageOpen className="size-5" />
          </div>
        </Card>
      </div>

      {/* Tabs & Primary CTA */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <Tabs
          value={activeTab}
          onValueChange={(v) => setActiveTab(v as "utilities" | "parts")}
          className="w-auto"
        >
          <TabsList className="h-9 p-1 bg-muted/80 border border-border/40 rounded-full">
            <TabsTrigger
              value="utilities"
              className="text-xs font-semibold gap-1.5 px-4 rounded-full cursor-pointer"
            >
              <Zap className="size-3.5" />
              HVAC &amp; Energy Logs ({utilityLogs.length})
            </TabsTrigger>
            <TabsTrigger
              value="parts"
              className="text-xs font-semibold gap-1.5 px-4 rounded-full cursor-pointer"
            >
              <PackageOpen className="size-3.5" />
              Spare Parts Inventory ({spareParts.length})
            </TabsTrigger>
          </TabsList>
        </Tabs>

        <div>
          {activeTab === "utilities" ? (
            <Button
              type="button"
              onClick={() => setIsLogOpen(true)}
              className="rounded-full text-xs font-bold gap-1.5 cursor-pointer"
            >
              <Plus className="size-4" /> Log Utility Reading
            </Button>
          ) : (
            <Button
              type="button"
              onClick={() => setIsPartOpen(true)}
              className="rounded-full text-xs font-bold gap-1.5 cursor-pointer"
            >
              <Plus className="size-4" /> Add Spare Part
            </Button>
          )}
        </div>
      </div>

      {activeTab === "utilities" && (
        <Card className="p-4 sm:p-5 rounded-3xl border shadow-xs space-y-4">
          <div>
            <CardTitle className="text-base font-semibold">
              Daily HVAC, Powerhouse, Solar &amp; Water Readings
            </CardTitle>
            <CardDescription className="text-xs">
              Tracks daily grid kWh, solar generation, DG diesel runtime, water header pressure, and chiller delta-T.
            </CardDescription>
          </div>
          <DataTable
            columns={utilityColumns}
            data={utilityLogs}
            searchPlaceholder="Search date, shift, technician..."
            emptyMessage="No utility readings logged yet."
            pageSize={10}
          />
        </Card>
      )}

      {activeTab === "parts" && (
        <Card className="p-4 sm:p-5 rounded-3xl border shadow-xs space-y-4">
          <div>
            <CardTitle className="text-base font-semibold">
              Engineering Spare Parts &amp; Consumables Store
            </CardTitle>
            <CardDescription className="text-xs">
              Track critical HVAC, electrical, plumbing, and generator parts against par thresholds.
            </CardDescription>
          </div>
          <DataTable
            columns={partColumns}
            data={spareParts}
            searchPlaceholder="Search SKU, part name, storage bin..."
            facetedFilters={[
              {
                columnId: "category",
                title: "System",
                options: PART_CATEGORY_OPTIONS.map((o) => ({
                  label: o.label,
                  value: o.value,
                })),
              },
            ]}
            emptyMessage="No spare parts found."
            pageSize={10}
          />
        </Card>
      )}

      {/* Modal: Log Utility Reading */}
      <Dialog open={isLogOpen} onOpenChange={setIsLogOpen}>
        <DialogContent className="sm:max-w-lg rounded-3xl">
          <DialogHeader>
            <DialogTitle>Record Daily HVAC &amp; Energy Log</DialogTitle>
            <DialogDescription className="text-xs">
              Log shift utility meter and plant readings; estimated cost in PKR calculates automatically.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleLogSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs">Date *</Label>
                <Input
                  type="date"
                  value={logDate}
                  onChange={(e) => setLogDate(e.target.value)}
                  className="rounded-full"
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Shift</Label>
                <AppSelect
                  value={shift}
                  onValueChange={(v) => setShift(v as "MORNING" | "EVENING" | "NIGHT")}
                  options={SHIFT_OPTIONS}
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Recorded By *</Label>
                <Input
                  value={recordedBy}
                  onChange={(e) => setRecordedBy(e.target.value)}
                  className="rounded-full"
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs">Grid (kWh)</Label>
                <Input
                  type="number"
                  step="0.1"
                  value={gridKwh}
                  onChange={(e) => setGridKwh(e.target.value)}
                  className="rounded-full"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Solar (kWh)</Label>
                <Input
                  type="number"
                  step="0.1"
                  value={solarKwh}
                  onChange={(e) => setSolarKwh(e.target.value)}
                  className="rounded-full"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Gas (MMBTU/U)</Label>
                <Input
                  type="number"
                  step="0.1"
                  value={gasUnits}
                  onChange={(e) => setGasUnits(e.target.value)}
                  className="rounded-full"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">DG Runtime (hrs)</Label>
                <Input
                  type="number"
                  step="0.1"
                  value={genHours}
                  onChange={(e) => setGenHours(e.target.value)}
                  className="rounded-full"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">DG Fuel (L)</Label>
                <Input
                  type="number"
                  step="0.1"
                  value={genFuel}
                  onChange={(e) => setGenFuel(e.target.value)}
                  className="rounded-full"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Water Tank (%)</Label>
                <Input
                  type="number"
                  value={waterPct}
                  onChange={(e) => setWaterPct(e.target.value)}
                  className="rounded-full"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Pump Header (PSI)</Label>
                <Input
                  type="number"
                  value={pumpPsi}
                  onChange={(e) => setPumpPsi(e.target.value)}
                  className="rounded-full"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Chiller Supply (°C)</Label>
                <Input
                  type="number"
                  step="0.1"
                  value={chillerSupply}
                  onChange={(e) => setChillerSupply(e.target.value)}
                  className="rounded-full"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Chiller Return (°C)</Label>
                <Input
                  type="number"
                  step="0.1"
                  value={chillerReturn}
                  onChange={(e) => setChillerReturn(e.target.value)}
                  className="rounded-full"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs">Plant Remarks</Label>
              <Textarea
                value={logRemarks}
                onChange={(e) => setLogRemarks(e.target.value)}
                rows={2}
                className="rounded-2xl"
              />
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsLogOpen(false)}
                className="rounded-full text-xs"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={isSubmitting}
                className="rounded-full text-xs font-bold"
              >
                {isSubmitting ? "Saving..." : "Record Log"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Modal: Add Spare Part */}
      <Dialog open={isPartOpen} onOpenChange={setIsPartOpen}>
        <DialogContent className="sm:max-w-lg rounded-3xl">
          <DialogHeader>
            <DialogTitle>Add Engineering Spare Part</DialogTitle>
            <DialogDescription className="text-xs">
              Register a new consumable or spare item with minimum par alert level.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handlePartSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs">Item Name *</Label>
                <Input
                  value={partName}
                  onChange={(e) => setPartName(e.target.value)}
                  placeholder="e.g. Contactor 40A 3-Pole"
                  className="rounded-full"
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">System Category</Label>
                <AppSelect
                  value={partCat}
                  onValueChange={(v) => setPartCat(v as MaintAssetCategory)}
                  options={PART_CATEGORY_OPTIONS}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs">Unit</Label>
                <Input
                  value={partUnit}
                  onChange={(e) => setPartUnit(e.target.value)}
                  className="rounded-full"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Initial Stock</Label>
                <Input
                  type="number"
                  min={0}
                  value={partStock}
                  onChange={(e) => setPartStock(e.target.value)}
                  className="rounded-full"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Min Par</Label>
                <Input
                  type="number"
                  min={1}
                  value={partPar}
                  onChange={(e) => setPartPar(e.target.value)}
                  className="rounded-full"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Unit Cost (PKR)</Label>
                <Input
                  type="number"
                  min={0}
                  value={partCost}
                  onChange={(e) => setPartCost(e.target.value)}
                  className="rounded-full"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs">Storage Location *</Label>
              <Input
                value={partLoc}
                onChange={(e) => setPartLoc(e.target.value)}
                className="rounded-full"
                required
              />
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsPartOpen(false)}
                className="rounded-full text-xs"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={isSubmitting}
                className="rounded-full text-xs font-bold"
              >
                {isSubmitting ? "Saving..." : "Add Part"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Modal: Adjust Spare Part Stock */}
      <Dialog
        open={!!adjustTarget}
        onOpenChange={(open) => !open && setAdjustTarget(null)}
      >
        <DialogContent className="sm:max-w-md rounded-3xl">
          <DialogHeader>
            <DialogTitle>Restock or Issue Spare Part</DialogTitle>
            <DialogDescription className="text-xs">
              {adjustTarget?.sku} • {adjustTarget?.item_name} (Current:{" "}
              {adjustTarget?.current_stock} {adjustTarget?.unit})
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleAdjustSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <Label className="text-xs">
                Quantity Change (+ to Restock, - to Issue) *
              </Label>
              <Input
                type="number"
                value={adjustDelta}
                onChange={(e) => setAdjustDelta(e.target.value)}
                className="rounded-full"
                required
              />
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setAdjustTarget(null)}
                className="rounded-full text-xs"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={isSubmitting}
                className="rounded-full text-xs font-bold"
              >
                {isSubmitting ? "Updating..." : "Apply Stock Change"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
