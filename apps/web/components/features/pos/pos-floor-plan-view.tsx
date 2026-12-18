"use client"

import * as React from "react"
import { Card } from "@workspace/ui/components/card"
import { Badge } from "@workspace/ui/components/badge"
import type { PosTable } from "@workspace/types"
import { formatPosPrice, type PosCurrency } from "./pos-utils"
import { Users } from "lucide-react"

interface PosFloorPlanViewProps {
  tables: PosTable[]
  currency: PosCurrency
  onSelectTable: (table: PosTable) => void
}

export function PosFloorPlanView({
  tables,
  currency,
  onSelectTable,
}: PosFloorPlanViewProps) {
  return (
    <div className="space-y-5">
      {/* Legend Header */}
      <Card className="p-4 rounded-3xl border shadow-xs flex flex-wrap items-center justify-between gap-4">
        <div>
          <h3 className="text-base font-bold text-foreground">Dining Floor Plan</h3>
          <p className="text-xs text-muted-foreground">
            Click an available table to start an order, or an occupied/held table to resume it in the POS Register.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs font-semibold">
          <span className="flex items-center gap-1.5 text-foreground">
            <span className="size-3 rounded-full bg-emerald-500" /> Available
          </span>
          <span className="flex items-center gap-1.5 text-foreground">
            <span className="size-3 rounded-full bg-blue-500" /> Occupied
          </span>
          <span className="flex items-center gap-1.5 text-foreground">
            <span className="size-3 rounded-full bg-amber-500" /> Held / Billed
          </span>
        </div>
      </Card>

      {/* 12-Table Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
        {tables.map((table) => {
          const isHeld = table.status === "HELD"
          const isOccupied = table.status === "OCCUPIED"

          const cardClasses = isHeld
            ? "border-amber-500/40 bg-amber-500/5 hover:border-amber-500"
            : isOccupied
              ? "border-blue-500/40 bg-blue-500/5 hover:border-blue-500"
              : "border-emerald-500/30 bg-card hover:border-emerald-500"

          const badgeClasses = isHeld
            ? "bg-amber-500/15 text-amber-700 dark:text-amber-300"
            : isOccupied
              ? "bg-blue-500/15 text-blue-700 dark:text-blue-300"
              : "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"

          const statusLabel = isHeld
            ? "Held / Billed"
            : isOccupied
              ? "Occupied"
              : "Available"

          return (
            <button
              key={table.id}
              type="button"
              onClick={() => onSelectTable(table)}
              className={`text-left p-5 rounded-3xl border-2 transition-all shadow-xs hover:shadow-md cursor-pointer flex flex-col justify-between min-h-[144px] ${cardClasses}`}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-lg font-extrabold text-foreground font-heading">
                    Table {table.table_number}
                  </span>
                  <Badge className={`text-[11px] font-bold rounded-full ${badgeClasses}`}>
                    {statusLabel}
                  </Badge>
                </div>
                <p className="text-xs text-muted-foreground mt-1 flex items-center gap-1.5">
                  <Users className="size-3.5" />
                  {table.capacity} Seats
                </p>
                {table.guest_name && table.status !== "AVAILABLE" && (
                  <p className="text-xs font-medium text-foreground mt-1 truncate">
                    Guest: {table.guest_name}
                  </p>
                )}
              </div>

              {table.status !== "AVAILABLE" && (table.item_count || 0) > 0 ? (
                <div className="mt-3 pt-2.5 border-t border-border/60 flex items-center justify-between">
                  <span className="text-xs font-semibold text-muted-foreground">
                    {table.item_count} item{table.item_count === 1 ? "" : "s"}
                  </span>
                  <span className="text-sm font-extrabold font-mono text-foreground">
                    {formatPosPrice(table.subtotal || 0, currency)}
                  </span>
                </div>
              ) : (
                <p className="text-xs text-muted-foreground mt-3">Ready for seating</p>
              )}
            </button>
          )
        })}
      </div>
    </div>
  )
}
