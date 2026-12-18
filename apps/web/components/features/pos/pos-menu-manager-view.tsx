"use client"

import * as React from "react"
import { Card, CardTitle, CardDescription } from "@workspace/ui/components/card"
import { Badge } from "@workspace/ui/components/badge"
import { Button } from "@workspace/ui/components/button"
import { Input } from "@workspace/ui/components/input"
import {
  DataTable,
  createSelectColumn,
  DataTableColumnHeader,
} from "@/components/shared/data-table"
import { AppSelect, type SelectOption } from "@/components/shared/app-select"
import type { ColumnDef } from "@tanstack/react-table"
import type { PosMenuCategory, PosMenuItem } from "@workspace/types"
import { POS_MENU_CATEGORY_OPTIONS } from "./pos-utils"
import { Plus, Trash2 } from "lucide-react"

interface PosMenuManagerViewProps {
  menuItems: PosMenuItem[]
  onCreateItem: (payload: {
    name: string
    category: PosMenuCategory
    price_pkr: number
  }) => Promise<void>
  onUpdateItem: (
    id: string,
    payload: Partial<{ price_pkr: number; in_stock: boolean }>
  ) => Promise<void>
  onDeleteItem: (id: string) => Promise<void>
}

export function PosMenuManagerView({
  menuItems,
  onCreateItem,
  onUpdateItem,
  onDeleteItem,
}: PosMenuManagerViewProps) {
  const [name, setName] = React.useState("")
  const [category, setCategory] = React.useState<PosMenuCategory>("Mains")
  const [price, setPrice] = React.useState("")
  const [isSaving, setIsSaving] = React.useState(false)

  const categoryOptions: SelectOption[] = POS_MENU_CATEGORY_OPTIONS.map((c) => ({
    value: c,
    label: c,
  }))

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault()
    const numPrice = Number(price)
    if (!name.trim() || !Number.isFinite(numPrice) || numPrice <= 0) return
    setIsSaving(true)
    try {
      await onCreateItem({
        name: name.trim(),
        category,
        price_pkr: numPrice,
      })
      setName("")
      setPrice("")
    } finally {
      setIsSaving(false)
    }
  }

  const columns = React.useMemo<ColumnDef<PosMenuItem>[]>(
    () => [
      createSelectColumn<PosMenuItem>(),
      {
        accessorKey: "name",
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Item Name" />
        ),
        cell: ({ row }) => (
          <span className="font-bold text-foreground">{row.getValue("name")}</span>
        ),
        enableSorting: true,
      },
      {
        accessorKey: "category",
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Category" />
        ),
        cell: ({ row }) => (
          <Badge variant="secondary" className="rounded-full text-[11px]">
            {row.getValue("category")}
          </Badge>
        ),
        filterFn: (row, id, value: string[]) => value.includes(row.getValue(id)),
        enableSorting: true,
      },
      {
        accessorKey: "price_pkr",
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Base Price (PKR)" />
        ),
        cell: ({ row }) => {
          const item = row.original
          return (
            <Input
              type="number"
              min={1}
              defaultValue={item.price_pkr}
              onBlur={(e) => {
                const next = Number(e.target.value)
                if (Number.isFinite(next) && next > 0 && next !== item.price_pkr) {
                  onUpdateItem(item.id, { price_pkr: next })
                }
              }}
              className="w-28 h-8 rounded-full font-mono text-xs font-bold"
            />
          )
        },
        enableSorting: true,
      },
      {
        accessorKey: "in_stock",
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Availability" />
        ),
        cell: ({ row }) => {
          const item = row.original
          return (
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={() => onUpdateItem(item.id, { in_stock: !item.in_stock })}
              className="p-0 h-auto rounded-full cursor-pointer"
            >
              <Badge
                className={
                  item.in_stock
                    ? "rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                    : "rounded-full bg-rose-500/15 text-rose-700 dark:text-rose-300"
                }
              >
                {item.in_stock ? "In Stock" : "Out of Stock"}
              </Badge>
            </Button>
          )
        },
        enableSorting: true,
      },
      {
        id: "actions",
        header: () => <span className="sr-only">Actions</span>,
        cell: ({ row }) => {
          const item = row.original
          return (
            <div className="flex justify-end">
              <Button
                type="button"
                size="icon-sm"
                variant="ghost"
                onClick={() => onDeleteItem(item.id)}
                className="rounded-full text-muted-foreground hover:text-destructive cursor-pointer"
                title="Delete item"
              >
                <Trash2 className="size-4" />
              </Button>
            </div>
          )
        },
        enableSorting: false,
        enableHiding: false,
      },
    ],
    [onUpdateItem, onDeleteItem]
  )

  return (
    <div className="space-y-5">
      {/* Add New Menu Item Card */}
      <Card className="p-5 rounded-3xl border shadow-xs bg-card space-y-3">
        <div>
          <CardTitle className="text-base font-semibold">Add New Menu Item</CardTitle>
          <CardDescription className="text-xs">
            Create dishes or beverages available in the Restaurant POS catalog.
          </CardDescription>
        </div>

        <form
          onSubmit={handleAdd}
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3"
        >
          <Input
            required
            placeholder="Item Name (e.g., Chicken Handi)"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="lg:col-span-2 h-9 rounded-full text-xs"
          />
          <AppSelect
            value={category}
            onValueChange={(val) => setCategory(val as PosMenuCategory)}
            options={categoryOptions}
            triggerClassName="h-9 rounded-full text-xs"
          />
          <Input
            required
            type="number"
            min={1}
            step="any"
            placeholder="Price (PKR)"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            className="h-9 rounded-full text-xs font-mono"
          />
          <Button
            type="submit"
            disabled={isSaving}
            className="h-9 rounded-full text-xs font-bold gap-1.5 cursor-pointer"
          >
            <Plus className="size-4" />
            {isSaving ? "Adding..." : "Add Item"}
          </Button>
        </form>
      </Card>

      {/* Menu Catalog Table */}
      <Card className="p-4 rounded-3xl border shadow-xs bg-card space-y-4">
        <div className="flex items-center justify-between">
          <CardTitle className="text-base font-semibold">Menu Catalog</CardTitle>
          <Badge variant="secondary" className="rounded-full text-xs">
            {menuItems.length} items
          </Badge>
        </div>

        <DataTable
          columns={columns}
          data={menuItems}
          searchPlaceholder="Search menu catalog..."
          facetedFilters={[
            {
              columnId: "category",
              title: "Category",
              options: POS_MENU_CATEGORY_OPTIONS.map((c) => ({ label: c, value: c })),
            },
          ]}
          emptyMessage="No menu items in catalog."
          pageSize={10}
        />
      </Card>
    </div>
  )
}
