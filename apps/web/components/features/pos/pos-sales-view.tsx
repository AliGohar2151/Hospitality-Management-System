"use client"

import * as React from "react"
import { Card, CardTitle, CardDescription } from "@workspace/ui/components/card"
import { Button } from "@workspace/ui/components/button"
import type { PosDailySalesSummary } from "@workspace/types"
import {
  formatPosPrice,
  PAYMENT_METHOD_LABELS,
  type PosCurrency,
} from "./pos-utils"
import { Wallet, Receipt, TrendingUp, Coins } from "lucide-react"

interface PosSalesViewProps {
  sales: PosDailySalesSummary | null
  currency: PosCurrency
  onChangeCurrency: (curr: PosCurrency) => void
}

export function PosSalesView({
  sales,
  currency,
  onChangeCurrency,
}: PosSalesViewProps) {
  const totalRevenue = sales?.total_revenue ?? 0
  const completedOrders = sales?.completed_orders ?? 0
  const aov = sales?.average_order_value ?? 0
  const paymentSplit = sales?.payment_split ?? {
    CASH: 0,
    CARD: 0,
    DIGITAL_WALLET: 0,
    ROOM_CHARGE: 0,
  }
  const topItems = sales?.top_selling_items ?? []
  const maxQty = topItems[0]?.quantity_sold || 1

  return (
    <div className="space-y-5">
      {/* Header + Currency Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-bold text-foreground">
            Daily Sales Summary
          </h3>
          <p className="text-xs text-muted-foreground">
            Revenue, average order value, payment method split, and top-selling dishes.
          </p>
        </div>

        <div className="inline-flex items-center bg-muted p-1 rounded-full border border-border/60">
          <Button
            type="button"
            size="sm"
            variant={currency === "PKR" ? "default" : "ghost"}
            onClick={() => onChangeCurrency("PKR")}
            className="h-7 px-3 rounded-full text-xs font-bold cursor-pointer"
          >
            PKR (Rs.)
          </Button>
          <Button
            type="button"
            size="sm"
            variant={currency === "USD" ? "default" : "ghost"}
            onClick={() => onChangeCurrency("USD")}
            className="h-7 px-3 rounded-full text-xs font-bold cursor-pointer"
          >
            USD ($)
          </Button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="p-5 rounded-3xl border shadow-xs space-y-2">
          <div className="flex items-center justify-between text-muted-foreground text-xs font-semibold uppercase">
            <span>Revenue</span>
            <span className="size-8 rounded-full bg-primary/10 text-primary flex items-center justify-center">
              <Wallet className="size-4" />
            </span>
          </div>
          <p className="text-2xl font-extrabold text-foreground font-mono">
            {formatPosPrice(totalRevenue, currency)}
          </p>
        </Card>

        <Card className="p-5 rounded-3xl border shadow-xs space-y-2">
          <div className="flex items-center justify-between text-muted-foreground text-xs font-semibold uppercase">
            <span>Completed Orders</span>
            <span className="size-8 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <Receipt className="size-4" />
            </span>
          </div>
          <p className="text-2xl font-extrabold text-foreground font-heading">
            {completedOrders}
          </p>
        </Card>

        <Card className="p-5 rounded-3xl border shadow-xs space-y-2">
          <div className="flex items-center justify-between text-muted-foreground text-xs font-semibold uppercase">
            <span>Avg. Order Value</span>
            <span className="size-8 rounded-full bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center">
              <TrendingUp className="size-4" />
            </span>
          </div>
          <p className="text-2xl font-extrabold text-foreground font-mono">
            {formatPosPrice(aov, currency)}
          </p>
        </Card>

        <Card className="p-5 rounded-3xl border shadow-xs space-y-2">
          <div className="flex items-center justify-between text-muted-foreground text-xs font-semibold uppercase">
            <span>Payment Split</span>
            <span className="size-8 rounded-full bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center">
              <Coins className="size-4" />
            </span>
          </div>
          <div className="text-xs space-y-1">
            {Object.entries(paymentSplit).map(([key, val]) => (
              <div key={key} className="flex justify-between">
                <span className="text-muted-foreground">
                  {PAYMENT_METHOD_LABELS[key as keyof typeof PAYMENT_METHOD_LABELS] || key}:
                </span>
                <span className="font-bold font-mono text-foreground">
                  {formatPosPrice(val, currency)}
                </span>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* Top Selling Items */}
      <Card className="p-5 rounded-3xl border shadow-xs space-y-4">
        <div>
          <CardTitle className="text-base font-semibold">Top Selling Items</CardTitle>
          <CardDescription className="text-xs">
            Ranked by total quantity sold across completed POS orders.
          </CardDescription>
        </div>

        {topItems.length === 0 ? (
          <p className="text-sm text-muted-foreground py-4">
            Complete orders to see top-selling items.
          </p>
        ) : (
          <div className="space-y-3">
            {topItems.map((item, idx) => (
              <div key={item.item_name} className="flex items-center gap-4">
                <span className="size-7 rounded-full bg-muted text-foreground font-bold text-xs flex items-center justify-center shrink-0">
                  {idx + 1}
                </span>
                <div className="flex-1 min-w-0">
                  <div className="flex justify-between text-xs font-bold text-foreground mb-1.5 gap-2">
                    <span className="truncate">{item.item_name}</span>
                    <span className="font-mono shrink-0">
                      {item.quantity_sold} sold &bull;{" "}
                      {formatPosPrice(item.revenue, currency)}
                    </span>
                  </div>
                  <div className="w-full h-2 bg-muted rounded-full overflow-hidden">
                    <div
                      className="h-full bg-primary rounded-full transition-all"
                      style={{ width: `${(item.quantity_sold / maxQty) * 100}%` }}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  )
}
