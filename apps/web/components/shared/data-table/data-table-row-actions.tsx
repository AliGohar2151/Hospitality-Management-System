"use client"

import * as React from "react"
import { MoreHorizontal } from "lucide-react"
import { Button } from "@workspace/ui/components/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@workspace/ui/components/dropdown-menu"
import { cn } from "@workspace/ui/lib/utils"

export interface DataTableRowActionItem<TData> {
  label: string
  icon?: React.ComponentType<{ className?: string }>
  onClick?: (row: TData) => void | Promise<void>
  variant?: "default" | "destructive"
  separator?: boolean
  disabled?: boolean
  hidden?: boolean | ((row: TData) => boolean)
}

interface DataTableRowActionsProps<TData> {
  row: TData
  actions: DataTableRowActionItem<TData>[]
  align?: "start" | "center" | "end"
}

export function DataTableRowActions<TData>({
  row,
  actions,
  align = "end",
}: DataTableRowActionsProps<TData>) {
  const visibleActions = actions.filter((action) => {
    if (typeof action.hidden === "function") {
      return !action.hidden(row)
    }
    return !action.hidden
  })

  if (visibleActions.length === 0) return null

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            variant="ghost"
            size="icon"
            className="size-8 rounded-full text-muted-foreground hover:text-foreground data-[state=open]:bg-muted"
          >
            <MoreHorizontal className="size-4" />
            <span className="sr-only">Open menu</span>
          </Button>
        }
      />
      <DropdownMenuContent align={align} className="w-44 p-1 shadow-lg rounded-2xl">
        <DropdownMenuGroup>
          {visibleActions.map((action, idx) => {
            const Icon = action.icon
            const isDestructive = action.variant === "destructive"

            return (
              <React.Fragment key={idx}>
                {action.separator && idx > 0 && (
                  <DropdownMenuSeparator className="my-1" />
                )}
                <DropdownMenuItem
                  disabled={action.disabled}
                  onClick={(e) => {
                    e.stopPropagation()
                    action.onClick?.(row)
                  }}
                  className={cn(
                    "flex items-center gap-2 px-2.5 py-1.5 text-xs rounded-lg cursor-pointer transition-colors",
                    isDestructive
                      ? "text-destructive hover:bg-destructive/10 focus:bg-destructive/10 focus:text-destructive"
                      : "text-foreground"
                  )}
                >
                  {Icon && (
                    <Icon
                      className={cn(
                        "size-3.5",
                        isDestructive ? "text-destructive" : "text-muted-foreground"
                      )}
                    />
                  )}
                  <span>{action.label}</span>
                </DropdownMenuItem>
              </React.Fragment>
            )
          })}
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
