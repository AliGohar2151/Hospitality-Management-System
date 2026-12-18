"use client"

import * as React from "react"
import {
  ChevronsUpDown,
  Check,
  ConciergeBell,
  Sparkles,
  UtensilsCrossed,
  Wrench,
  Calculator,
  ShieldCheck,
  Building2,
} from "lucide-react"

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@workspace/ui/components/dropdown-menu"
import {
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@workspace/ui/components/sidebar"

export interface DepartmentItem {
  id: string
  name: string
  subtitle: string
  icon: React.ComponentType<{ className?: string }>
  badge?: string
}

export const DEPARTMENTS: DepartmentItem[] = [
  {
    id: "fo",
    name: "Front Office",
    subtitle: "Rooms & Reception",
    icon: ConciergeBell,
    badge: "Active",
  },
  {
    id: "hk",
    name: "Housekeeping",
    subtitle: "Cleaning & Room Inspections",
    icon: Sparkles,
  },
  {
    id: "fb",
    name: "POS",
    subtitle: "Restaurant, Floor Plan & KDS",
    icon: UtensilsCrossed,
  },
  {
    id: "maintenance",
    name: "Maintenance",
    subtitle: "Repairs & Engineering",
    icon: Wrench,
  },
  {
    id: "accounts",
    name: "Accounts & Finance",
    subtitle: "Ledgers & Invoicing",
    icon: Calculator,
  },
  {
    id: "management",
    name: "General Management",
    subtitle: "Executive KPIs & Audits",
    icon: ShieldCheck,
  },
]

interface DepartmentSwitcherProps {
  selectedDepartmentId: string
  onSelectDepartment: (deptId: string) => void
}

export function DepartmentSwitcher({
  selectedDepartmentId,
  onSelectDepartment,
}: DepartmentSwitcherProps) {
  const { isMobile } = useSidebar()
  const activeDept =
    DEPARTMENTS.find((d) => d.id === selectedDepartmentId) || DEPARTMENTS[0]!
  const ActiveIcon = activeDept.icon

  return (
    <SidebarMenu>
      <SidebarMenuItem className="group-data-[collapsible=icon]:flex group-data-[collapsible=icon]:justify-center">
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <SidebarMenuButton
                size="lg"
                tooltip={activeDept.name}
                className="data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground cursor-pointer group-data-[collapsible=icon]:p-0! group-data-[collapsible=icon]:size-8! group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:items-center"
              />
            }
          >
            <div className="flex aspect-square size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-xs shrink-0">
              <ActiveIcon className="size-4" />
            </div>
            <div className="grid flex-1 text-left text-sm leading-tight group-data-[collapsible=icon]:hidden">
              <span className="truncate font-semibold text-foreground">
                {activeDept.name}
              </span>
              <span className="truncate text-[11px] text-muted-foreground">
                {activeDept.subtitle}
              </span>
            </div>
            <ChevronsUpDown className="ml-auto size-4 text-muted-foreground group-data-[collapsible=icon]:hidden" />
          </DropdownMenuTrigger>
          <DropdownMenuContent
            className="w-(--anchor-width) min-w-64 rounded-2xl p-2"
            align="start"
            side={isMobile ? "bottom" : "right"}
            sideOffset={6}
          >
            <DropdownMenuGroup className="space-y-0.5">
              <DropdownMenuLabel className="text-xs font-semibold uppercase tracking-wider text-muted-foreground px-2 py-1.5">
                Hotel Departments
              </DropdownMenuLabel>
              {DEPARTMENTS.map((dept, index) => {
                const Icon = dept.icon
                const isSelected = dept.id === activeDept.id

                return (
                  <DropdownMenuItem
                    key={dept.id}
                    onClick={() => onSelectDepartment(dept.id)}
                    className="flex items-center justify-between gap-3 px-2.5 py-2 rounded-xl cursor-pointer"
                  >
                    <div className="flex items-center gap-3 truncate">
                      <div
                        className={`flex aspect-square size-7 items-center justify-center rounded-lg border ${
                          isSelected
                            ? "bg-primary text-primary-foreground border-primary"
                            : "bg-muted text-muted-foreground"
                        }`}
                      >
                        <Icon className="size-3.5" />
                      </div>
                      <div className="flex flex-col text-left truncate">
                        <span
                          className={`truncate text-xs font-medium ${
                            isSelected ? "font-semibold text-foreground" : ""
                          }`}
                        >
                          {dept.name}
                        </span>
                        <span className="truncate text-[10px] text-muted-foreground">
                          {dept.subtitle}
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {isSelected ? (
                        <Check className="size-3.5 text-primary" />
                      ) : (
                        <kbd className="hidden sm:inline-flex text-[10px] text-muted-foreground/60 border rounded px-1">
                          ⌘{index + 1}
                        </kbd>
                      )}
                    </div>
                  </DropdownMenuItem>
                )
              })}
            </DropdownMenuGroup>
            <DropdownMenuSeparator className="my-1.5" />
            <DropdownMenuItem
              className="flex items-center gap-2.5 px-2.5 py-1.5 text-xs text-muted-foreground cursor-pointer"
              disabled
            >
              <Building2 className="size-3.5" />
              <span>Grand Hotel ERP • Multi-Property</span>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarMenuItem>
    </SidebarMenu>
  )
}
