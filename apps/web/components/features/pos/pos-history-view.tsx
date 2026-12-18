"use client"

import * as React from "react"
import { Card, CardTitle, CardDescription } from "@workspace/ui/components/card"
import { Badge } from "@workspace/ui/components/badge"
import { Button } from "@workspace/ui/components/button"
import {
  DataTable,
  createSelectColumn,
  DataTableColumnHeader,
} from "@/components/shared/data-table"
import type { ColumnDef } from "@tanstack/react-table"
import type { PosOrder } from "@workspace/types"
import {
  formatPosPrice,
  ORDER_TYPE_LABELS,
  PAYMENT_METHOD_LABELS,
  type PosCurrency,
} from "./pos-utils"
import { Download, Play, Receipt } from "lucide-react"

interface PosHistoryViewProps {
  orders: PosOrder[]
  currency: PosCurrency
  onResumeHeldOrder: (orderId: string) => Promise<void>
  onViewReceipt: (order: PosOrder) => void
}

export function PosHistoryView({
  orders,
  currency,
  onResumeHeldOrder,
  onViewReceipt,
}: PosHistoryViewProps) {
  const columns = React.useMemo<ColumnDef<PosOrder>[]>(
    () => [
      createSelectColumn<PosOrder>(),
      {
        accessorKey: "order_number",
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Order ID" />
        ),
        cell: ({ row }) => (
          <span className="font-mono font-bold text-foreground">
            {row.getValue("order_number")}
          </span>
        ),
        enableSorting: true,
      },
      {
        accessorKey: "created_at",
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Date & Time" />
        ),
        cell: ({ row }) => (
          <span className="text-xs text-muted-foreground font-mono">
            {new Date(row.getValue("created_at")).toLocaleString()}
          </span>
        ),
        enableSorting: true,
      },
      {
        accessorKey: "order_type",
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Type / Table" />
        ),
        cell: ({ row }) => {
          const ord = row.original
          return (
            <div>
              <span className="text-xs font-semibold text-foreground">
                {ORDER_TYPE_LABELS[ord.order_type]}
                {ord.table_number ? ` • T${ord.table_number}` : ""}
                {ord.room_number ? ` • Rm ${ord.room_number}` : ""}
              </span>
              <p className="text-[11px] text-muted-foreground">{ord.guest_name}</p>
            </div>
          )
        },
        filterFn: (row, id, value: string[]) => value.includes(row.getValue(id)),
        enableSorting: true,
      },
      {
        accessorKey: "payment_method",
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Payment" />
        ),
        cell: ({ row }) => (
          <Badge variant="outline" className="rounded-full text-[11px]">
            {PAYMENT_METHOD_LABELS[row.getValue("payment_method") as PosOrder["payment_method"]]}
          </Badge>
        ),
        filterFn: (row, id, value: string[]) => value.includes(row.getValue(id)),
        enableSorting: true,
      },
      {
        accessorKey: "grand_total",
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Total" />
        ),
        cell: ({ row }) => (
          <span className="font-mono font-bold text-foreground">
            {formatPosPrice(row.getValue("grand_total"), currency)}
          </span>
        ),
        enableSorting: true,
      },
      {
        accessorKey: "status",
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Status" />
        ),
        cell: ({ row }) => {
          const status = row.getValue("status") as PosOrder["status"]
          return (
            <Badge
              className={
                status === "COMPLETED"
                  ? "rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                  : "rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-300"
              }
            >
              {status}
            </Badge>
          )
        },
        filterFn: (row, id, value: string[]) => value.includes(row.getValue(id)),
        enableSorting: true,
      },
      {
        id: "actions",
        header: () => <span className="sr-only">Actions</span>,
        cell: ({ row }) => {
          const ord = row.original
          return (
            <div className="flex items-center justify-end gap-1.5">
              {ord.status === "HELD" ? (
                <Button
                  size="sm"
                  onClick={() => onResumeHeldOrder(ord.id)}
                  className="h-7 px-3 rounded-full text-xs font-bold gap-1 bg-amber-500 hover:bg-amber-600 text-white cursor-pointer"
                >
                  <Play className="size-3" />
                  Resume
                </Button>
              ) : (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => onViewReceipt(ord)}
                  className="h-7 px-3 rounded-full text-xs font-semibold gap-1 cursor-pointer"
                >
                  <Receipt className="size-3" />
                  View Receipt
                </Button>
              )}
            </div>
          )
        },
        enableSorting: false,
        enableHiding: false,
      },
    ],
    [currency, onResumeHeldOrder, onViewReceipt]
  )

  return (
    <Card className="p-4 rounded-3xl border shadow-xs bg-card space-y-4">
      <div>
        <CardTitle className="text-base font-semibold">
          Order History &amp; Held Orders
        </CardTitle>
        <CardDescription className="text-xs">
          View completed POS receipts or resume held orders directly back into the register.
        </CardDescription>
      </div>

      <DataTable
        columns={columns}
        data={orders}
        searchPlaceholder="Search by order #, guest, room, or payment..."
        facetedFilters={[
          {
            columnId: "status",
            title: "Status",
            options: [
              { label: "Completed", value: "COMPLETED" },
              { label: "Held", value: "HELD" },
            ],
          },
          {
            columnId: "order_type",
            title: "Order Type",
            options: [
              { label: "Dine-In", value: "DINE_IN" },
              { label: "Takeaway", value: "TAKEAWAY" },
              { label: "Delivery", value: "DELIVERY" },
              { label: "Room Service", value: "ROOM_SERVICE" },
            ],
          },
          {
            columnId: "payment_method",
            title: "Payment",
            options: [
              { label: "Cash", value: "CASH" },
              { label: "Card", value: "CARD" },
              { label: "Digital Wallet", value: "DIGITAL_WALLET" },
              { label: "Room Charge", value: "ROOM_CHARGE" },
              { label: "Unpaid", value: "UNPAID" },
            ],
          },
        ]}
        bulkActions={[
          {
            label: "Export Orders (CSV)",
            icon: Download,
            onClick: (selected) => {
              const headers = ["Order#,Date,Type,Guest,Payment,Subtotal,Tax,Discount,Total,Status"]
              const rows = selected.map(
                (o) =>
                  `"${o.order_number}","${o.created_at}","${o.order_type}","${o.guest_name}","${o.payment_method}",${o.subtotal},${o.tax_amount},${o.discount_amount},${o.grand_total},"${o.status}"`
              )
              const blob = new Blob([[headers, ...rows].join("\n")], {
                type: "text/csv;charset=utf-8;",
              })
              const url = URL.createObjectURL(blob)
              const link = document.createElement("a")
              link.href = url
              link.download = `pos-orders-${new Date().toISOString().slice(0, 10)}.csv`
              link.click()
            },
          },
        ]}
        emptyMessage="No POS orders recorded yet."
        pageSize={10}
      />
    </Card>
  )
}
