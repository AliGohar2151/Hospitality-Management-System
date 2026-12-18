"use client"

import * as React from "react"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@workspace/ui/components/card"
import { Badge } from "@workspace/ui/components/badge"
import { Button } from "@workspace/ui/components/button"
import type { ExecutiveKpiSummary } from "@workspace/types"
import { formatPKR } from "@/lib/utils/currency"
import {
  BedDouble,
  Banknote,
  TrendingUp,
  Users,
  LogIn,
  LogOut,
  AlertTriangle,
  Sparkles,
  CheckCircle2,
  CalendarDays,
  PlusCircle,
  FileCheck,
  Moon,
} from "lucide-react"

interface KpiDashboardProps {
  kpis: ExecutiveKpiSummary | null
  onOpenNewReservation: () => void
  onOpenCheckIn: () => void
  onOpenNightAudit: () => void
  onSelectTab: (tab: string) => void
}

export function KpiDashboard({
  kpis,
  onOpenNewReservation,
  onOpenCheckIn,
  onOpenNightAudit,
  onSelectTab,
}: KpiDashboardProps) {
  if (!kpis) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 animate-pulse">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="h-32 rounded-3xl bg-muted/60" />
        ))}
      </div>
    )
  }

  const occupancy = kpis.occupancyPercent || 0

  return (
    <div className="space-y-6">
      {/* Top Banner Quick Actions */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-5 rounded-3xl bg-gradient-to-r from-primary/10 via-background to-secondary/10 border">
        <div>
          <h2 className="text-xl font-heading font-semibold tracking-tight">
            Front Desk Operational Status
          </h2>
          <p className="text-sm text-muted-foreground">
            Business date {kpis.businessDate} &bull; {kpis.occupiedRooms} rooms occupied out of {kpis.totalRooms}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button onClick={onOpenNewReservation} className="gap-2 shadow-sm">
            <PlusCircle className="size-4" />
            New Reservation
          </Button>
          <Button onClick={onOpenCheckIn} variant="secondary" className="gap-2">
            <FileCheck className="size-4" />
            e-GRC Check-In
          </Button>
          <Button onClick={() => onSelectTab("tape-chart")} variant="outline" className="gap-2">
            <CalendarDays className="size-4" />
            Tape Chart
          </Button>
          <Button onClick={onOpenNightAudit} variant="ghost" className="gap-2">
            <Moon className="size-4 text-primary" />
            Night Audit
          </Button>
        </div>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Occupancy Rate */}
        <Card className="hover:shadow-lg transition-all duration-200">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Occupancy Rate
            </CardTitle>
            <div className="size-8 rounded-full bg-primary/10 flex items-center justify-center text-primary">
              <TrendingUp className="size-4" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="flex items-baseline justify-between">
              <div className="text-3xl font-heading font-bold">{occupancy}%</div>
              <Badge variant="outline" className="text-xs">
                {kpis.occupiedRooms}/{kpis.totalRooms} Rooms
              </Badge>
            </div>
            {/* Occupancy visual bar */}
            <div className="w-full bg-muted rounded-full h-2 mt-3 overflow-hidden">
              <div
                className="bg-primary h-2 rounded-full transition-all duration-500"
                style={{ width: `${Math.min(occupancy, 100)}%` }}
              />
            </div>
          </CardContent>
        </Card>

        {/* Financial: ADR & RevPAR */}
        <Card className="hover:shadow-lg transition-all duration-200">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Daily Room Yield
            </CardTitle>
            <div className="size-8 rounded-full bg-emerald-500/10 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
              <Banknote className="size-4" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="flex items-baseline justify-between">
              <div>
                <span className="text-xs text-muted-foreground block uppercase font-medium">ADR (PKR)</span>
                <span className="text-xl font-heading font-bold">{formatPKR(kpis.averageDailyRate)}</span>
              </div>
              <div className="text-right">
                <span className="text-xs text-muted-foreground block uppercase font-medium">RevPAR (PKR)</span>
                <span className="text-xl font-heading font-bold text-emerald-600 dark:text-emerald-400">
                  {formatPKR(kpis.revPar)}
                </span>
              </div>
            </div>
            <p className="text-[11px] text-muted-foreground mt-3">
              Average Daily Rate &bull; Revenue Per Available Room
            </p>
          </CardContent>
        </Card>

        {/* In-House Guest Traffic */}
        <Card className="hover:shadow-lg transition-all duration-200">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Guest Movement
            </CardTitle>
            <div className="size-8 rounded-full bg-blue-500/10 flex items-center justify-center text-blue-600 dark:text-blue-400">
              <Users className="size-4" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-heading font-bold">{kpis.inHouseGuests}</div>
            <div className="flex items-center gap-3 mt-2 text-xs">
              <span className="flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-medium">
                <LogIn className="size-3.5" />
                {kpis.arrivalsToday} Arrivals
              </span>
              <span className="flex items-center gap-1 text-amber-600 dark:text-amber-400 font-medium">
                <LogOut className="size-3.5" />
                {kpis.departuresToday} Departures
              </span>
            </div>
            <p className="text-[11px] text-muted-foreground mt-2">
              Registered in-house guests currently checked-in
            </p>
          </CardContent>
        </Card>

        {/* Room Inventory Status Breakdown */}
        <Card className="hover:shadow-lg transition-all duration-200">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Inventory State
            </CardTitle>
            <div className="size-8 rounded-full bg-purple-500/10 flex items-center justify-center text-purple-600 dark:text-purple-400">
              <BedDouble className="size-4" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-3 gap-1.5 text-center">
              <div className="rounded-xl border bg-emerald-500/10 p-1.5 text-emerald-700 dark:text-emerald-300">
                <div className="text-sm font-bold">{kpis.vacantCleanRooms}</div>
                <div className="text-[10px] uppercase font-semibold">VC Ready</div>
              </div>
              <div className="rounded-xl border bg-amber-500/10 p-1.5 text-amber-700 dark:text-amber-300">
                <div className="text-sm font-bold">{kpis.vacantDirtyRooms}</div>
                <div className="text-[10px] uppercase font-semibold">VD Dirty</div>
              </div>
              <div className="rounded-xl border bg-rose-500/10 p-1.5 text-rose-700 dark:text-rose-300">
                <div className="text-sm font-bold">{kpis.outOfOrderRooms}</div>
                <div className="text-[10px] uppercase font-semibold">OOO Block</div>
              </div>
            </div>
            <p className="text-[11px] text-muted-foreground mt-2 text-center">
              Ready for immediate front desk allocation
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
