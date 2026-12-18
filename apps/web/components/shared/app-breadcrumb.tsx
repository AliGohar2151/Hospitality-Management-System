"use client"

import * as React from "react"
import { ChevronRight } from "lucide-react"
import { cn } from "@workspace/ui/lib/utils"

export interface BreadcrumbItem {
  label: string
  href?: string
  icon?: React.ReactNode
  onClick?: () => void
}

interface AppBreadcrumbProps {
  items: BreadcrumbItem[]
  className?: string
}

export function AppBreadcrumb({ items, className }: AppBreadcrumbProps) {
  return (
    <nav aria-label="Breadcrumb" className={cn("flex items-center gap-1.5 text-xs", className)}>
      {items.map((item, index) => {
        const isLast = index === items.length - 1

        return (
          <React.Fragment key={index}>
            {index > 0 && (
              <ChevronRight className="size-3 text-muted-foreground/60 shrink-0" />
            )}
            {item.onClick || item.href ? (
              <button
                type="button"
                onClick={item.onClick}
                className="flex items-center gap-1.5 font-medium text-muted-foreground hover:text-foreground transition-colors cursor-pointer outline-none focus-visible:ring-1 focus-visible:ring-primary rounded-md px-1 py-0.5"
              >
                {item.icon}
                <span className="truncate max-w-[140px] sm:max-w-none">{item.label}</span>
              </button>
            ) : (
              <span
                className={cn(
                  "flex items-center gap-1.5 px-1 py-0.5 rounded-md",
                  isLast
                    ? "font-semibold text-foreground"
                    : "font-medium text-muted-foreground"
                )}
              >
                {item.icon}
                <span className="truncate max-w-[140px] sm:max-w-none">{item.label}</span>
              </span>
            )}
          </React.Fragment>
        )
      })}
    </nav>
  )
}
