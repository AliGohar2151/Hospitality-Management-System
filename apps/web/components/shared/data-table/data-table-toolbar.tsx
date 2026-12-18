"use client"

import * as React from "react"
import type { Table } from "@tanstack/react-table"
import { Search, X, RotateCcw } from "lucide-react"
import { Button } from "@workspace/ui/components/button"
import { Input } from "@workspace/ui/components/input"
import {
  DataTableFacetedFilter,
  type FacetedFilterOption,
} from "./data-table-faceted-filter"
import { DataTableViewOptions } from "./data-table-view-options"

export interface DataTableFacetedFilterConfig<TData> {
  columnId: string
  title: string
  options: FacetedFilterOption[]
}

interface DataTableToolbarProps<TData> {
  table: Table<TData>
  searchKey?: string
  searchPlaceholder?: string
  facetedFilters?: DataTableFacetedFilterConfig<TData>[]
  toolbarActions?: React.ReactNode
}

export function DataTableToolbar<TData>({
  table,
  searchKey,
  searchPlaceholder = "Search records...",
  facetedFilters = [],
  toolbarActions,
}: DataTableToolbarProps<TData>) {
  const isColumnSearch = Boolean(searchKey && table.getColumn(searchKey))
  const searchColumn = searchKey ? table.getColumn(searchKey) : null

  const searchValue = isColumnSearch
    ? ((searchColumn?.getFilterValue() as string) ?? "")
    : ((table.getState().globalFilter as string) ?? "")

  const handleSearchChange = (value: string) => {
    if (isColumnSearch && searchColumn) {
      searchColumn.setFilterValue(value || undefined)
    } else {
      table.setGlobalFilter(value || undefined)
    }
  }

  const isFiltered =
    table.getState().columnFilters.length > 0 ||
    Boolean(table.getState().globalFilter)

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between px-1 py-1">
      <div className="flex flex-1 flex-wrap items-center gap-2">
        <div className="relative w-full sm:w-64 md:w-80">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground pointer-events-none" />
          <Input
            placeholder={searchPlaceholder}
            value={searchValue}
            onChange={(e) => handleSearchChange(e.target.value)}
            className="h-9 pl-9 pr-8 text-xs rounded-full bg-background border-input"
          />
          {searchValue && (
            <button
              onClick={() => handleSearchChange("")}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground p-0.5 rounded-full transition-colors"
            >
              <X className="size-3.5" />
            </button>
          )}
        </div>

        {facetedFilters.map((filter) => {
          const col = table.getColumn(filter.columnId)
          if (!col) return null
          return (
            <DataTableFacetedFilter
              key={filter.columnId}
              column={col}
              title={filter.title}
              options={filter.options}
            />
          )
        })}

        {isFiltered && (
          <Button
            variant="ghost"
            onClick={() => {
              table.resetColumnFilters()
              table.setGlobalFilter(undefined)
            }}
            className="h-8.5 px-2.5 lg:px-3 text-xs text-muted-foreground hover:text-foreground gap-1.5 rounded-full"
          >
            <RotateCcw className="size-3.5" />
            Reset
          </Button>
        )}
      </div>

      <div className="flex items-center gap-2 self-end sm:self-auto">
        {toolbarActions}
        <DataTableViewOptions table={table} />
      </div>
    </div>
  )
}
