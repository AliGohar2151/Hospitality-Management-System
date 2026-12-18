"use client"

import * as React from "react"
import { useTheme } from "next-themes"
import { Button } from "@workspace/ui/components/button"
import { Badge } from "@workspace/ui/components/badge"
import { Separator } from "@workspace/ui/components/separator"
import { SidebarTrigger } from "@workspace/ui/components/sidebar"
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@workspace/ui/components/breadcrumb"
import { DEPARTMENTS } from "@/components/layout/department-switcher"
import {
  Sun,
  Moon,
  Calendar,
  Clock,
  RefreshCw,
  Building2,
} from "lucide-react"

interface AppHeaderProps {
  selectedDepartmentId: string
  activeViewTitle: string
  businessDate: string
  isApiConnected: boolean
  onRefresh: () => void
  isRefreshing?: boolean
}

export function AppHeader({
  selectedDepartmentId,
  activeViewTitle,
  businessDate,
  isApiConnected,
  onRefresh,
  isRefreshing = false,
}: AppHeaderProps) {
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

  const currentDept =
    DEPARTMENTS.find((d) => d.id === selectedDepartmentId) || DEPARTMENTS[0]!

  return (
    <header className="sticky top-0 z-20 flex h-16 shrink-0 items-center justify-between gap-3 border-b bg-background/95 px-4 backdrop-blur-md">
      {/* Left: Sidebar trigger, separator, and dynamic breadcrumbs */}
      <div className="flex items-center gap-2 overflow-hidden">
        <SidebarTrigger className="-ml-1 size-8 rounded-full cursor-pointer" />
        <Separator
          orientation="vertical"
          className="mr-2 data-[orientation=vertical]:h-4"
        />
        <Breadcrumb>
          <BreadcrumbList className="text-xs">
            <BreadcrumbItem className="hidden md:inline-flex items-center gap-1.5">
              <Building2 className="size-3.5 text-muted-foreground" />
              <BreadcrumbLink
                href="#"
                onClick={(e) => e.preventDefault()}
                className="hover:text-foreground font-medium"
              >
                AMSC Training Centre • NASTP Kamra
              </BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator className="hidden md:inline-flex" />
            <BreadcrumbItem>
              <BreadcrumbLink
                href="#"
                onClick={(e) => e.preventDefault()}
                className="text-foreground/80 hover:text-foreground font-medium"
              >
                {currentDept.name}
              </BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbPage className="font-semibold text-foreground truncate max-w-[200px] sm:max-w-none">
                {activeViewTitle}
              </BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
      </div>

      {/* Right: Operational Status Badges & Quick Controls */}
      <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
        {/* Business Date */}
        <div className="hidden lg:flex items-center gap-1.5 rounded-full border bg-muted/30 px-3 py-1.5 text-xs">
          <Calendar className="size-3.5 text-muted-foreground" />
          <span className="text-muted-foreground font-medium">Business Date:</span>
          <span className="font-semibold text-foreground font-mono">{businessDate}</span>
        </div>

        {/* Real-time Clock */}
        <div className="hidden xl:flex items-center gap-1.5 rounded-full border bg-muted/30 px-3 py-1.5 text-xs font-mono">
          <Clock className="size-3.5 text-muted-foreground" />
          <span className="text-foreground">{currentTime || "12:00:00 PM"}</span>
        </div>

        {/* Backend Connection Indicator */}
        <div className="flex items-center">
          {isApiConnected ? (
            <Badge
              variant="secondary"
              className="gap-1.5 text-emerald-700 dark:text-emerald-400 bg-emerald-500/10 border-emerald-500/20 text-[11px] font-medium py-1 px-3 rounded-full"
            >
              <span className="size-1.5 rounded-full bg-emerald-500 animate-pulse" />
              <span className="hidden sm:inline">API Live</span>
            </Badge>
          ) : (
            <Badge
              variant="destructive"
              className="gap-1.5 text-[11px] py-1 px-3 rounded-full"
            >
              <span className="size-1.5 rounded-full bg-destructive animate-ping" />
              <span className="hidden sm:inline">API Offline</span>
            </Badge>
          )}
        </div>

        {/* Manual Refresh */}
        <Button
          variant="outline"
          size="sm"
          onClick={onRefresh}
          disabled={isRefreshing}
          className="size-8 p-0 rounded-full cursor-pointer"
          title="Refresh Operational State"
        >
          <RefreshCw
            className={`size-3.5 ${isRefreshing ? "animate-spin text-primary" : ""}`}
          />
        </Button>

        {/* Dark / Light Mode Switch */}
        {mounted && (
          <Button
            variant="outline"
            size="sm"
            onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
            className="size-8 p-0 rounded-full cursor-pointer"
            title="Toggle Light/Dark Theme"
          >
            {theme === "dark" ? (
              <Sun className="size-3.5 text-amber-400" />
            ) : (
              <Moon className="size-3.5 text-slate-700" />
            )}
          </Button>
        )}
      </div>
    </header>
  )
}
