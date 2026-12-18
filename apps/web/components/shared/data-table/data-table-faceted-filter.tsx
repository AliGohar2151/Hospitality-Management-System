"use client"

import * as React from "react"
import type { Column } from "@tanstack/react-table"
import { Filter, PlusCircle, X } from "lucide-react"
import { cn } from "@workspace/ui/lib/utils"
import { Badge } from "@workspace/ui/components/badge"
import { Button } from "@workspace/ui/components/button"
import { Checkbox } from "@workspace/ui/components/checkbox"
import { Input } from "@workspace/ui/components/input"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@workspace/ui/components/popover"
import { Separator } from "@workspace/ui/components/separator"

export interface FacetedFilterOption {
  label: string
  value: string
  icon?: React.ComponentType<{ className?: string }>
}

interface DataTableFacetedFilterProps<TData, TValue> {
  column?: Column<TData, TValue>
  title?: string
  options: FacetedFilterOption[]
}

export function DataTableFacetedFilter<TData, TValue>({
  column,
  title,
  options,
}: DataTableFacetedFilterProps<TData, TValue>) {
  const [filterSearch, setFilterSearch] = React.useState("")
  const facets = column?.getFacetedUniqueValues()
  const selectedValues = new Set((column?.getFilterValue() as string[]) || [])

  const filteredOptions = React.useMemo(() => {
    if (!filterSearch) return options
    return options.filter((opt) =>
      opt.label.toLowerCase().includes(filterSearch.toLowerCase())
    )
  }, [options, filterSearch])

  return (
    <Popover>
      <PopoverTrigger
        render={
          <Button
            variant="outline"
            size="sm"
            className="h-8.5 border-dashed rounded-full px-3 text-xs font-medium hover:border-primary/50 transition-colors"
          >
            <PlusCircle className="mr-1.5 size-3.5 text-muted-foreground" />
            <span className="font-medium text-foreground">{title}</span>
            {selectedValues.size > 0 && (
              <>
                <Separator orientation="vertical" className="mx-1.5 h-3.5" />
                <Badge
                  variant="secondary"
                  className="rounded-full px-1.5 font-normal lg:hidden text-[10px]"
                >
                  {selectedValues.size}
                </Badge>
                <div className="hidden items-center gap-1 lg:flex">
                  {selectedValues.size > 2 ? (
                    <Badge
                      variant="secondary"
                      className="rounded-full px-2 py-0 text-[11px] font-medium"
                    >
                      {selectedValues.size} selected
                    </Badge>
                  ) : (
                    options
                      .filter((opt) => selectedValues.has(opt.value))
                      .map((opt) => (
                        <Badge
                          variant="secondary"
                          key={opt.value}
                          className="rounded-full px-2 py-0 text-[11px] font-medium"
                        >
                          {opt.label}
                        </Badge>
                      ))
                  )}
                </div>
              </>
            )}
          </Button>
        }
      />
      <PopoverContent className="w-56 p-2 gap-2 rounded-2xl" align="start">
        <div className="flex items-center gap-1.5 px-2 py-1">
          <Filter className="size-3.5 text-muted-foreground shrink-0" />
          <Input
            placeholder={`Filter ${title?.toLowerCase()}...`}
            value={filterSearch}
            onChange={(e) => setFilterSearch(e.target.value)}
            className="h-7 text-xs border-none bg-transparent shadow-none px-1 focus-visible:ring-0"
          />
          {filterSearch && (
            <button
              onClick={() => setFilterSearch("")}
              className="text-muted-foreground hover:text-foreground p-0.5 rounded transition-colors"
            >
              <X className="size-3" />
            </button>
          )}
        </div>
        <Separator />
        <div className="max-h-56 overflow-y-auto flex flex-col gap-0.5 py-0.5">
          {filteredOptions.length === 0 ? (
            <div className="p-3 text-center text-xs text-muted-foreground">
              No options found
            </div>
          ) : (
            filteredOptions.map((option) => {
              const isSelected = selectedValues.has(option.value)
              const count = facets?.get(option.value) ?? 0

              return (
                <div
                  key={option.value}
                  onClick={() => {
                    if (isSelected) {
                      selectedValues.delete(option.value)
                    } else {
                      selectedValues.add(option.value)
                    }
                    const filterValues = Array.from(selectedValues)
                    column?.setFilterValue(
                      filterValues.length ? filterValues : undefined
                    )
                  }}
                  className={cn(
                    "flex items-center gap-2 rounded-lg px-2 py-1.5 text-xs cursor-pointer select-none transition-colors",
                    isSelected
                      ? "bg-accent/80 text-foreground font-medium"
                      : "text-muted-foreground hover:bg-muted/60 hover:text-foreground"
                  )}
                >
                  <Checkbox checked={isSelected} />
                  {option.icon && (
                    <option.icon className="size-3.5 text-muted-foreground" />
                  )}
                  <span className="flex-1 truncate">{option.label}</span>
                  {typeof count === "number" && count > 0 && (
                    <span className="ml-auto text-[10px] font-mono text-muted-foreground bg-muted/60 px-1.5 py-0.5 rounded-full">
                      {count}
                    </span>
                  )}
                </div>
              )
            })
          )}
        </div>
        {selectedValues.size > 0 && (
          <>
            <Separator />
            <Button
              variant="ghost"
              size="sm"
              onClick={() => column?.setFilterValue(undefined)}
              className="w-full justify-center text-xs text-muted-foreground hover:text-foreground h-7 rounded-full"
            >
              Clear filters
            </Button>
          </>
        )}
      </PopoverContent>
    </Popover>
  )
}
