"use client"

import * as React from "react"
import type { Table } from "@tanstack/react-table"
import { SlidersHorizontal } from "lucide-react"
import { Button } from "@workspace/ui/components/button"
import { Checkbox } from "@workspace/ui/components/checkbox"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@workspace/ui/components/dropdown-menu"
import { cn } from "@workspace/ui/lib/utils"

interface DataTableViewOptionsProps<TData> {
  table: Table<TData>
}

export function DataTableViewOptions<TData>({
  table,
}: DataTableViewOptionsProps<TData>) {
  const columns = table
    .getAllColumns()
    .filter(
      (column) =>
        typeof column.accessorFn !== "undefined" && column.getCanHide()
    )

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            variant="outline"
            size="sm"
            className="ml-auto h-8.5 rounded-full border-dashed px-3 text-xs font-medium hover:border-primary/50 transition-colors"
          >
            <SlidersHorizontal className="mr-1.5 size-3.5 text-muted-foreground" />
            Columns
          </Button>
        }
      />
      <DropdownMenuContent align="end" className="w-48 p-1.5 shadow-xl rounded-2xl">
        <DropdownMenuGroup>
          <DropdownMenuLabel className="px-2 py-1 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Toggle Columns
          </DropdownMenuLabel>
          <DropdownMenuSeparator className="my-1" />
          <div className="max-h-60 overflow-y-auto flex flex-col gap-0.5">
            {columns.map((column) => {
              const isVisible = column.getIsVisible()
              const headerTitle =
                typeof column.columnDef.header === "string"
                  ? column.columnDef.header
                  : column.id.replace(/_/g, " ")

              return (
                <div
                  key={column.id}
                  onClick={() => column.toggleVisibility(!isVisible)}
                  className={cn(
                    "flex items-center gap-2 rounded-lg px-2 py-1.5 text-xs cursor-pointer select-none transition-colors capitalize",
                    isVisible
                      ? "text-foreground font-medium"
                      : "text-muted-foreground hover:bg-muted/60 hover:text-foreground"
                  )}
                >
                  <Checkbox checked={isVisible} />
                  <span className="truncate">{headerTitle}</span>
                </div>
              )
            })}
          </div>
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
