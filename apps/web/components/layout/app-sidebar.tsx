"use client"

import * as React from "react"
import {
  LayoutDashboard,
  CalendarRange,
  CalendarDays,
  FileCheck,
  CreditCard,
  Luggage,
  Key,
  Building2,
  Moon,
  Sparkles,
  UtensilsCrossed,
  Wrench,
  Calculator,
  ShieldCheck,
  User,
  CheckCircle2,
  ClipboardCheck,
  Layers,
  CalendarCheck,
  Activity,
  FileText,
  Users,
  TrendingUp,
  Receipt,
  ConciergeBell,
  Armchair,
  Flame,
  History,
  BookOpen,
  PieChart,
  Shirt,
  PackageSearch,
} from "lucide-react"
import { cn } from "@workspace/ui/lib/utils"

import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
} from "@workspace/ui/components/sidebar"
import { DepartmentSwitcher, DEPARTMENTS } from "@/components/layout/department-switcher"
import { Avatar, AvatarFallback } from "@workspace/ui/components/avatar"

export interface NavItem {
  id: string
  label: string
  icon: React.ComponentType<{ className?: string }>
  badge?: string | number
}

export interface NavGroup {
  title: string
  items: NavItem[]
}

interface AppSidebarProps {
  selectedDepartmentId: string
  onSelectDepartment: (deptId: string) => void
  activeView: string
  onSelectView: (viewId: string) => void
  reservationsCount?: number
  posOccupiedTablesCount?: number
  posTotalTablesCount?: number
  posActiveKdsCount?: number
  hkDirtyRoomsCount?: number
  hkUnclaimedLostFoundCount?: number
  mgmtPendingLeavesCount?: number
  maintOpenOrdersCount?: number
  accOpenArCount?: number
}

export function AppSidebar({
  selectedDepartmentId,
  onSelectDepartment,
  activeView,
  onSelectView,
  reservationsCount = 0,
  posOccupiedTablesCount = 0,
  posTotalTablesCount = 12,
  posActiveKdsCount = 0,
  hkDirtyRoomsCount = 0,
  hkUnclaimedLostFoundCount = 0,
  mgmtPendingLeavesCount = 0,
  maintOpenOrdersCount = 0,
  accOpenArCount = 0,
}: AppSidebarProps) {
  // Navigation structure tailored for Front Office core + department modules
  const getNavGroups = (): NavGroup[] => {
    switch (selectedDepartmentId) {
      case "fo":
        return [
          {
            title: "Front Desk Core",
            items: [
              { id: "overview", label: "Executive Overview", icon: LayoutDashboard },
              { id: "tape-chart", label: "Tape Chart & Rack", icon: CalendarRange },
              {
                id: "reservations",
                label: "Reservation Form",
                icon: CalendarDays,
                badge: reservationsCount > 0 ? reservationsCount : undefined,
              },
              { id: "check-in", label: "Registration Card", icon: FileCheck },
            ],
          },
          {
            title: "Guest Services & Billing",
            items: [
              { id: "cashiering", label: "Folio Statement", icon: CreditCard },
              { id: "belldesk", label: "Baggage Claim", icon: Luggage },
              { id: "keys", label: "Key Control Register", icon: Key },
            ],
          },
          {
            title: "Operations & Audit",
            items: [
              { id: "interdept", label: "Interdepartmental", icon: Building2 },
              { id: "night-audit", label: "Night Audit Run", icon: Moon },
            ],
          },
        ]
      case "hk":
        return [
          {
            title: "Room Operations",
            items: [
              {
                id: "hk-rooms",
                label: "Room Cleaning Schedule",
                icon: Sparkles,
                badge: hkDirtyRoomsCount > 0 ? hkDirtyRoomsCount : undefined,
              },
              { id: "hk-inspections", label: "Supervisor Audits", icon: ClipboardCheck },
            ],
          },
          {
            title: "Guest Services",
            items: [
              { id: "hk-guest-services", label: "Laundry & Minibar", icon: Shirt },
              {
                id: "hk-lost-found",
                label: "Lost & Found Register",
                icon: PackageSearch,
                badge: hkUnclaimedLostFoundCount > 0 ? hkUnclaimedLostFoundCount : undefined,
              },
            ],
          },
          {
            title: "Linen & Assets",
            items: [
              { id: "hk-linen", label: "Linen & Uniform Control", icon: Layers },
            ],
          },
        ]
      case "fb":
        return [
          {
            title: "POS Operations",
            items: [
              { id: "fb-pos", label: "POS Register", icon: UtensilsCrossed },
              {
                id: "fb-tables",
                label: "Floor Plan",
                icon: Armchair,
                badge: `${posOccupiedTablesCount}/${posTotalTablesCount}`,
              },
              {
                id: "fb-kds",
                label: "Kitchen (KDS)",
                icon: Flame,
                badge: posActiveKdsCount > 0 ? posActiveKdsCount : undefined,
              },
            ],
          },
          {
            title: "Management & Reports",
            items: [
              { id: "fb-history", label: "Order History", icon: History },
              { id: "fb-menu", label: "Menu Manager", icon: BookOpen },
              { id: "fb-sales", label: "Daily Sales", icon: PieChart },
            ],
          },
        ]
      case "maintenance":
        return [
          {
            title: "Engineering & Utilities",
            items: [
              {
                id: "maint-orders",
                label: "Active Work Orders",
                icon: Wrench,
                badge: maintOpenOrdersCount > 0 ? maintOpenOrdersCount : undefined,
              },
              { id: "maint-preventive", label: "Preventive Maintenance", icon: ShieldCheck },
              { id: "maint-hvac", label: "HVAC & Energy Logs", icon: Activity },
            ],
          },
        ]
      case "accounts":
        return [
          {
            title: "Finance & Cashiering",
            items: [
              {
                id: "acc-cityledger",
                label: "City Ledger & AR",
                icon: Calculator,
                badge: accOpenArCount > 0 ? accOpenArCount : undefined,
              },
              { id: "acc-nightaudit", label: "Night Audit Journal", icon: Receipt },
              { id: "acc-tax", label: "Sales Tax & Reconciliation", icon: FileText },
            ],
          },
        ]
      case "management":
        return [
          {
            title: "Executive Intelligence",
            items: [
              { id: "mgmt-kpi", label: "Executive KPIs & Daily Report", icon: TrendingUp },
              { id: "mgmt-financial", label: "Financial P&L & Board", icon: Calculator },
            ],
          },
          {
            title: "Quality & Workforce",
            items: [
              { id: "mgmt-sop", label: "QMS Audits & CAPA", icon: ShieldCheck },
              {
                id: "mgmt-staff",
                label: "HR, Rosters & Appraisals",
                icon: Users,
                badge: mgmtPendingLeavesCount > 0 ? mgmtPendingLeavesCount : undefined,
              },
            ],
          },
        ]
      default:
        return []
    }
  }

  const navGroups = getNavGroups()

  return (
    <Sidebar collapsible="icon" className="border-r border-sidebar-border bg-sidebar select-none">
      {/* Sidebar Header with Team/Department Switcher */}
      <SidebarHeader className="p-2 h-16 flex items-center justify-center border-b border-sidebar-border/60">
        <DepartmentSwitcher
          selectedDepartmentId={selectedDepartmentId}
          onSelectDepartment={(deptId) => {
            onSelectDepartment(deptId)
            if (deptId === "fo") {
              onSelectView("tape-chart")
            } else if (deptId === "fb") {
              onSelectView("fb-pos")
            } else if (deptId === "hk") {
              onSelectView("hk-rooms")
            } else if (deptId === "management") {
              onSelectView("mgmt-kpi")
            } else if (deptId === "maintenance") {
              onSelectView("maint-orders")
            } else if (deptId === "accounts") {
              onSelectView("acc-cityledger")
            } else {
              onSelectView("dept-placeholder")
            }
          }}
        />
      </SidebarHeader>

      {/* Main Navigation Groups */}
      <SidebarContent>
        {navGroups.map((group) => (
          <SidebarGroup key={group.title} className="py-2 group-data-[collapsible=icon]:py-1">
            <SidebarGroupLabel className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground/80 px-2 group-data-[collapsible=icon]:hidden">
              {group.title}
            </SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu className="gap-1">
                {group.items.map((item) => {
                  const Icon = item.icon
                  const isActive = activeView === item.id

                  return (
                    <SidebarMenuItem key={item.id}>
                      <SidebarMenuButton
                        isActive={isActive}
                        onClick={() => onSelectView(item.id)}
                        tooltip={item.label}
                        className={cn(
                          "cursor-pointer font-medium transition-colors",
                          isActive
                            ? "bg-primary text-primary-foreground font-semibold hover:bg-primary/95 hover:text-primary-foreground"
                            : "hover:bg-sidebar-accent hover:text-sidebar-accent-foreground text-sidebar-foreground"
                        )}
                      >
                        <Icon className="size-4 shrink-0" />
                        <span className="truncate text-xs group-data-[collapsible=icon]:hidden">
                          {item.label}
                        </span>
                      </SidebarMenuButton>
                      {item.badge !== undefined && (
                        <SidebarMenuBadge className="text-[10px] font-semibold bg-primary/10 text-primary border border-primary/20 rounded-full px-1.5 py-0.2 group-data-[collapsible=icon]:hidden">
                          {item.badge}
                        </SidebarMenuBadge>
                      )}
                    </SidebarMenuItem>
                  )
                })}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        ))}
      </SidebarContent>

      {/* Sidebar Footer with Duty Cashier / Manager Status */}
      <SidebarFooter className="p-2 h-16 flex items-center justify-center border-t border-sidebar-border/60">
        <SidebarMenu className="w-full">
          <SidebarMenuItem className="group-data-[collapsible=icon]:flex group-data-[collapsible=icon]:justify-center">
            <SidebarMenuButton
              size="lg"
              tooltip="Duty Front Desk • Morning Shift (07:00 - 15:00)"
              className="rounded-xl p-2 group-data-[collapsible=icon]:p-0! group-data-[collapsible=icon]:size-8! group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:items-center hover:bg-sidebar-accent cursor-default"
            >
              <Avatar className="size-8 rounded-lg bg-primary/10 text-primary border border-primary/20 shrink-0">
                <AvatarFallback className="rounded-lg text-xs font-bold">
                  DM
                </AvatarFallback>
              </Avatar>
              <div className="grid flex-1 text-left text-xs leading-tight group-data-[collapsible=icon]:hidden">
                <div className="flex items-center gap-1.5">
                  <span className="truncate font-semibold text-foreground">
                    Duty Front Desk
                  </span>
                  <CheckCircle2 className="size-3 text-emerald-500 shrink-0" />
                </div>
                <span className="truncate text-[10px] text-muted-foreground">
                  Morning Shift (07:00 - 15:00)
                </span>
              </div>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>

      {/* Collapse Drag Rail */}
      <SidebarRail />
    </Sidebar>
  )
}
