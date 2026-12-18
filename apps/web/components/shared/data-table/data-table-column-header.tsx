"use client"

import * as React from "react"
import type { Column } from "@tanstack/react-table"
import { ArrowDown, ArrowUp, ChevronsUpDown, EyeOff } from "lucide-react"
import { cn } from "@workspace/ui/lib/utils"
import { Button } from "@workspace/ui/components/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@workspace/ui/components/dropdown-menu"

interface DataTableColumnHeaderProps<TData, TValue>
  extends React.HTMLAttributes<HTMLDivElement> {
  column: Column<TData, TValue>
  title: string
}

export function DataTableColumnHeader<TData, TValue>({
  column,
  title,
  className,
}: DataTableColumnHeaderProps<TData, TValue>) {
  if (!column.getCanSort()) {
    return <div className={cn("text-xs font-semibold uppercase tracking-wider text-muted-foreground", className)}>{title}</div>
  }

  const isSorted = column.getIsSorted()

  return (
    <div className={cn("flex items-center gap-1.5", className)}>
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button
              variant="ghost"
              size="sm"
              className="-ml-2 h-7.5 data-[state=open]:bg-accent text-xs font-semibold tracking-wider uppercase text-muted-foreground hover:text-foreground"
            >
              <span>{title}</span>
              {isSorted === "desc" ? (
                <ArrowDown className="ml-1.5 size-3.5 text-primary" />
              ) : isSorted === "asc" ? (
                <ArrowUp className="ml-1.5 size-3.5 text-primary" />
              ) : (
                <ChevronsUpDown className="ml-1.5 size-3.5 text-muted-foreground/60" />
              )}
            </Button>
          }
        />
        <DropdownMenuContent align="start" className="w-38 shadow-lg">
          <DropdownMenuGroup>
            <DropdownMenuItem
              onClick={() => column.toggleSorting(false)}
              className="gap-2 text-xs"
            >
              <ArrowUp className="size-3.5 text-muted-foreground" />
              Asc
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={() => column.toggleSorting(true)}
              className="gap-2 text-xs"
            >
              <ArrowDown className="size-3.5 text-muted-foreground" />
              Desc
            </DropdownMenuItem>
            {column.getCanHide() && (
              <>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={() => column.toggleVisibility(false)}
                  className="gap-2 text-xs text-muted-foreground"
                >
                  <EyeOff className="size-3.5" />
                  Hide Column
                </DropdownMenuItem>
              </>
            )}
          </DropdownMenuGroup>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  )
}
