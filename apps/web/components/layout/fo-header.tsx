"use client"

import * as React from "react"
import { useTheme } from "next-themes"
import { Button } from "@workspace/ui/components/button"
import { Badge } from "@workspace/ui/components/badge"
import {
  Hotel,
  Sun,
  Moon,
  Activity,
  Calendar,
  Clock,
  ShieldCheck,
  RefreshCw,
} from "lucide-react"

interface FoHeaderProps {
  businessDate: string
  isApiConnected: boolean
  onRefresh: () => void
  isRefreshing?: boolean
}

export function FoHeader({
  businessDate,
  isApiConnected,
  onRefresh,
  isRefreshing = false,
}: FoHeaderProps) {
  const { theme, setTheme } = useTheme()
  const [mounted, setMounted] = React.useState(false)
  const [currentTime, setCurrentTime] = React.useState("")

  React.useEffect(() => {
    setMounted(true)
    const updateTime = () => {
      const now = new Date()
      setCurrentTime(
        now.toLocaleTimeString("en-US", {
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
          hour12: true,
        })
      )
    }
    updateTime()
    const timer = setInterval(updateTime, 1000)
    return () => clearInterval(timer)
  }, [])

  return (
    <header className="sticky top-0 z-40 w-full border-b bg-background/95 backdrop-blur-md supports-backdrop-filter:bg-background/80">
      <div className="flex h-16 items-center justify-between px-4 sm:px-8">
        {/* Brand & Property */}
        <div className="flex items-center gap-3">
          <div className="flex size-10 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm">
            <Hotel className="size-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-heading text-lg font-semibold tracking-tight">
                Grand Hotel & Resort
              </span>
              <Badge variant="outline" className="hidden sm:inline-flex text-[11px] font-normal">
                Property Management System
              </Badge>
            </div>
            <p className="text-xs text-muted-foreground">
              Front Office Operations & Departmental Hub
            </p>
          </div>
        </div>

        {/* Operational Status Badges & Controls */}
        <div className="flex items-center gap-2 sm:gap-4">
          {/* Business Date */}
          <div className="hidden md:flex items-center gap-1.5 rounded-lg border bg-muted/40 px-3 py-1.5 text-xs">
            <Calendar className="size-3.5 text-muted-foreground" />
            <span className="text-muted-foreground font-medium">Business Date:</span>
            <span className="font-semibold">{businessDate || "2026-11-08"}</span>
          </div>

          {/* Real-time Clock */}
          <div className="hidden lg:flex items-center gap-1.5 rounded-lg border bg-muted/40 px-3 py-1.5 text-xs font-mono">
            <Clock className="size-3.5 text-muted-foreground" />
            <span>{currentTime || "12:00:00 PM"}</span>
          </div>

          {/* Backend Connection State */}
          <div className="flex items-center gap-1.5">
            {isApiConnected ? (
              <Badge variant="secondary" className="gap-1.5 text-emerald-700 dark:text-emerald-400 bg-emerald-500/10 border-emerald-500/20">
                <span className="size-1.5 rounded-full bg-emerald-500 animate-pulse" />
                API Connected (4000)
              </Badge>
            ) : (
              <Badge variant="destructive" className="gap-1.5">
                <span className="size-1.5 rounded-full bg-destructive animate-ping" />
                Connecting API...
              </Badge>
            )}
          </div>

          {/* Manual Refresh */}
          <Button
            variant="outline"
            size="sm"
            onClick={onRefresh}
            disabled={isRefreshing}
            className="size-9 p-0"
            title="Refresh Data"
          >
            <RefreshCw className={`size-4 ${isRefreshing ? "animate-spin text-primary" : ""}`} />
          </Button>

          {/* Dark / Light Mode Switch */}
          {mounted && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
              className="size-9 p-0"
              title="Toggle Theme"
            >
              {theme === "dark" ? (
                <Sun className="size-4 text-amber-400" />
              ) : (
                <Moon className="size-4 text-slate-700" />
              )}
            </Button>
          )}
        </div>
      </div>
    </header>
  )
}
