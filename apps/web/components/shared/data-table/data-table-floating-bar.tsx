"use client"

import * as React from "react"
import type { Table } from "@tanstack/react-table"
import { X } from "lucide-react"
import { Badge } from "@workspace/ui/components/badge"
import { Button } from "@workspace/ui/components/button"
import { Separator } from "@workspace/ui/components/separator"

export interface DataTableBulkAction<TData> {
  label: string
  icon?: React.ComponentType<{ className?: string }>
  variant?: "default" | "secondary" | "destructive" | "outline" | "ghost"
  onClick: (selectedRows: TData[]) => void | Promise<void>
}

interface DataTableFloatingBarProps<TData> {
  table: Table<TData>
  bulkActions?: DataTableBulkAction<TData>[]
}

export function DataTableFloatingBar<TData>({
  table,
  bulkActions = [],
}: DataTableFloatingBarProps<TData>) {
  const selectedRows = table.getFilteredSelectedRowModel().rows
  const selectedCount = selectedRows.length
  const [isPending, startTransition] = React.useTransition()

  if (selectedCount === 0) {
    return null
  }

  const selectedData = selectedRows.map((r) => r.original)

  return (
    <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 animate-in fade-in-0 slide-in-from-bottom-5 duration-200 max-w-[92vw]">
      <div className="flex items-center gap-2.5 bg-background/95 dark:bg-card/95 backdrop-blur-md border border-border/80 shadow-2xl rounded-full px-4 py-2">
        <div className="flex items-center gap-2 pl-1 pr-1">
          <Badge
            variant="default"
            className="rounded-full px-2.5 py-0.5 text-xs font-semibold shadow-xs"
          >
            {selectedCount} Selected
          </Badge>
        </div>

        <Separator orientation="vertical" className="h-5" />

        <div className="flex items-center gap-1.5 flex-wrap">
          {bulkActions.map((action, idx) => {
            const Icon = action.icon
            return (
              <Button
                key={idx}
                variant={action.variant || "outline"}
                size="sm"
                disabled={isPending}
                onClick={() => {
                  startTransition(async () => {
                    await action.onClick(selectedData)
                  })
                }}
                className="h-8 rounded-full text-xs gap-1.5 font-medium shadow-xs px-3"
              >
                {Icon && <Icon className="size-3.5 shrink-0" />}
                <span>{action.label}</span>
              </Button>
            )
          })}
        </div>

        <Separator orientation="vertical" className="h-5" />

        <Button
          variant="ghost"
          size="sm"
          onClick={() => table.toggleAllRowsSelected(false)}
          className="h-8 rounded-full text-xs text-muted-foreground hover:text-foreground hover:bg-muted/80 gap-1 px-3 font-medium"
        >
          <X className="size-3.5" />
          <span>Deselect</span>
        </Button>
      </div>
    </div>
  )
}
