"use client"

import * as React from "react"
import { Card, CardTitle, CardDescription } from "@workspace/ui/components/card"
import { Badge } from "@workspace/ui/components/badge"
import { Button } from "@workspace/ui/components/button"
import { Input } from "@workspace/ui/components/input"
import { Label } from "@workspace/ui/components/label"
import { Textarea } from "@workspace/ui/components/textarea"
import { Tabs, TabsList, TabsTrigger } from "@workspace/ui/components/tabs"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@workspace/ui/components/dialog"
import {
  DataTable,
  createSelectColumn,
  DataTableColumnHeader,
} from "@/components/shared/data-table"
import { AppSelect } from "@/components/shared/app-select"
import type { ColumnDef } from "@tanstack/react-table"
import type {
  MgmtDutyRosterEntry,
  MgmtEmployee,
  MgmtEmployeeDept,
  MgmtLeaveRequest,
  MgmtLeaveType,
  MgmtShiftCode,
  MgmtStaffAppraisal,
} from "@workspace/types"
import { formatPKR } from "@/lib/utils/currency"
import {
  Users,
  CalendarClock,
  Award,
  Plus,
  CheckCircle2,
  XCircle,
  Star,
} from "lucide-react"

interface MgmtStaffViewProps {
  employees: MgmtEmployee[]
  roster: MgmtDutyRosterEntry[]
  leaveRequests: MgmtLeaveRequest[]
  appraisals: MgmtStaffAppraisal[]
  onCreateEmployee: (payload: any) => Promise<void>
  onUpdateVetting: (id: string, payload: any) => Promise<void>
  onUpsertRoster: (payload: any) => Promise<void>
  onCreateLeave: (payload: any) => Promise<void>
  onUpdateLeaveStatus: (id: string, status: "APPROVED" | "REJECTED") => Promise<void>
  onCreateAppraisal: (payload: any) => Promise<void>
}

const SHIFT_CYCLE: MgmtShiftCode[] = ["M", "E", "N", "G", "OFF", "CL", "AL"]

const DEPT_LABELS: Record<MgmtEmployeeDept, string> = {
  FO: "Front Office",
  HK: "Housekeeping",
  POS_FB: "POS & Messing",
  STORE_ACCOUNTS: "Store & Accounts",
  MAINT_ADMIN: "Maint & Admin",
}

export function MgmtStaffView({
  employees,
  roster,
  leaveRequests,
  appraisals,
  onCreateEmployee,
  onUpdateVetting,
  onUpsertRoster,
  onCreateLeave,
  onUpdateLeaveStatus,
  onCreateAppraisal,
}: MgmtStaffViewProps) {
  const [activeTab, setActiveTab] = React.useState<
    "employees" | "roster" | "leaves"
  >("employees")
  const [isEmpOpen, setIsEmpOpen] = React.useState(false)
  const [isLeaveOpen, setIsLeaveOpen] = React.useState(false)
  const [isAppOpen, setIsAppOpen] = React.useState(false)
  const [isSubmitting, setIsSubmitting] = React.useState(false)

  // Employee Form
  const [empServiceId, setEmpServiceId] = React.useState("")
  const [empName, setEmpName] = React.useState("")
  const [empCnic, setEmpCnic] = React.useState("")
  const [empMobile, setEmpMobile] = React.useState("")
  const [empDesig, setEmpDesig] = React.useState("")
  const [empDept, setEmpDept] = React.useState<MgmtEmployeeDept>("FO")
  const [empSalary, setEmpSalary] = React.useState(50000)

  // Leave Form
  const [lvEmpId, setLvEmpId] = React.useState("")
  const [lvType, setLvType] = React.useState<MgmtLeaveType>("CL")
  const [lvFrom, setLvFrom] = React.useState(new Date().toISOString().slice(0, 10))
  const [lvTo, setLvTo] = React.useState(new Date().toISOString().slice(0, 10))
  const [lvDays, setLvDays] = React.useState(1)
  const [lvReason, setLvReason] = React.useState("")

  // Appraisal Form
  const [appEmpId, setAppEmpId] = React.useState("")
  const [appPeriod, setAppPeriod] = React.useState("Q4 2026")
  const [appTurnout, setAppTurnout] = React.useState(5)
  const [appPunctuality, setAppPunctuality] = React.useState(5)
  const [appSkill, setAppSkill] = React.useState(4)
  const [appCourtesy, setAppCourtesy] = React.useState(5)
  const [appRemarks, setAppRemarks] = React.useState("")

  React.useEffect(() => {
    if (employees.length > 0) {
      if (!lvEmpId) setLvEmpId(employees[0]!.id)
      if (!appEmpId) setAppEmpId(employees[0]!.id)
    }
  }, [employees, lvEmpId, appEmpId])

  const handleEmpSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!empName.trim() || !empServiceId.trim() || !empCnic.trim()) return
    setIsSubmitting(true)
    try {
      await onCreateEmployee({
        service_id: empServiceId.trim(),
        full_name: empName.trim(),
        cnic: empCnic.trim(),
        mobile: empMobile.trim() || "+92 300 0000000",
        designation: empDesig.trim() || "Operations Staff",
        department: empDept,
        gross_salary_pkr: empSalary,
        employment_category: "REGULAR",
      })
      setEmpServiceId("")
      setEmpName("")
      setEmpCnic("")
      setEmpMobile("")
      setEmpDesig("")
      setIsEmpOpen(false)
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleLeaveSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!lvEmpId || !lvReason.trim()) return
    setIsSubmitting(true)
    try {
      await onCreateLeave({
        employee_id: lvEmpId,
        leave_type: lvType,
        from_date: lvFrom,
        to_date: lvTo,
        total_days: lvDays,
        reason: lvReason.trim(),
      })
      setLvReason("")
      setIsLeaveOpen(false)
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleAppSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!appEmpId) return
    setIsSubmitting(true)
    try {
      await onCreateAppraisal({
        employee_id: appEmpId,
        review_period: appPeriod,
        turnout_score: appTurnout,
        punctuality_score: appPunctuality,
        skill_sop_score: appSkill,
        courtesy_score: appCourtesy,
        evaluator_name: "Department Head",
        remarks: appRemarks.trim() || undefined,
      })
      setAppRemarks("")
      setIsAppOpen(false)
    } finally {
      setIsSubmitting(false)
    }
  }

  const cycleShift = (
    entry: MgmtDutyRosterEntry,
    day: "mon" | "tue" | "wed" | "thu" | "fri" | "sat" | "sun"
  ) => {
    const current = entry[day]
    const nextIdx = (SHIFT_CYCLE.indexOf(current) + 1) % SHIFT_CYCLE.length
    const nextCode = SHIFT_CYCLE[nextIdx] || "M"
    onUpsertRoster({
      employee_id: entry.employee_id,
      mon: entry.mon,
      tue: entry.tue,
      wed: entry.wed,
      thu: entry.thu,
      fri: entry.fri,
      sat: entry.sat,
      sun: entry.sun,
      overtime_hours: entry.overtime_hours,
      [day]: nextCode,
    })
  }

  const employeeColumns = React.useMemo<ColumnDef<MgmtEmployee>[]>(
    () => [
      createSelectColumn<MgmtEmployee>(),
      {
        accessorKey: "full_name",
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Employee & ID" />
        ),
        cell: ({ row }) => {
          const emp = row.original
          return (
            <div>
              <span className="font-bold text-foreground">{emp.full_name}</span>
              <p className="text-[11px] text-muted-foreground font-mono">
                {emp.service_id} &bull; {emp.cnic}
              </p>
            </div>
          )
        },
        enableSorting: true,
      },
      {
        accessorKey: "department",
        header: "Role & Dept",
        cell: ({ row }) => {
          const emp = row.original
          return (
            <div>
              <span className="text-xs font-semibold text-foreground">
                {emp.designation}
              </span>
              <p className="text-[11px] text-muted-foreground">
                {DEPT_LABELS[emp.department]} &bull; {formatPKR(emp.gross_salary_pkr)}
              </p>
            </div>
          )
        },
        filterFn: (row, id, value: string[]) => value.includes(row.getValue(id)),
      },
      {
        id: "vetting",
        header: "Base Security Vetting (Click to Toggle)",
        cell: ({ row }) => {
          const emp = row.original
          const v = emp.security_vetting
          const passOk = v.base_security_pass === "CLEARED"
          const policeOk = v.police_verification === "VERIFIED"
          const medOk = v.medical_fitness === "FIT"
          return (
            <div className="flex flex-wrap gap-1.5">
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={() =>
                  onUpdateVetting(emp.id, {
                    base_security_pass: passOk ? "PENDING" : "CLEARED",
                  })
                }
                className="p-0 h-auto rounded-full cursor-pointer"
              >
                <Badge
                  className={`rounded-full text-[10px] ${
                    passOk
                      ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                      : "bg-amber-500/15 text-amber-700 dark:text-amber-300"
                  }`}
                >
                  Pass: {v.base_security_pass}
                </Badge>
              </Button>
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={() =>
                  onUpdateVetting(emp.id, {
                    police_verification: policeOk ? "PENDING" : "VERIFIED",
                  })
                }
                className="p-0 h-auto rounded-full cursor-pointer"
              >
                <Badge
                  className={`rounded-full text-[10px] ${
                    policeOk
                      ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                      : "bg-amber-500/15 text-amber-700 dark:text-amber-300"
                  }`}
                >
                  Police: {v.police_verification}
                </Badge>
              </Button>
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={() =>
                  onUpdateVetting(emp.id, {
                    medical_fitness: medOk ? "PENDING" : "FIT",
                  })
                }
                className="p-0 h-auto rounded-full cursor-pointer"
              >
                <Badge
                  className={`rounded-full text-[10px] ${
                    medOk
                      ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                      : "bg-amber-500/15 text-amber-700 dark:text-amber-300"
                  }`}
                >
                  Med: {v.medical_fitness}
                </Badge>
              </Button>
            </div>
          )
        },
      },
      {
        accessorKey: "status",
        header: "Status",
        cell: ({ row }) => {
          const st = row.getValue("status") as string
          return (
            <Badge
              className={`rounded-full text-[11px] ${
                st === "ACTIVE"
                  ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                  : "bg-amber-500/15 text-amber-700 dark:text-amber-300"
              }`}
            >
              {st.replace(/_/g, " ")}
            </Badge>
          )
        },
      },
    ],
    [onUpdateVetting]
  )

  const leaveColumns = React.useMemo<ColumnDef<MgmtLeaveRequest>[]>(
    () => [
      createSelectColumn<MgmtLeaveRequest>(),
      {
        accessorKey: "employee_name",
        header: "Employee",
        cell: ({ row }) => (
          <div>
            <span className="font-bold text-foreground">
              {row.original.employee_name}
            </span>
            <p className="text-[11px] text-muted-foreground">
              {DEPT_LABELS[row.original.department]}
            </p>
          </div>
        ),
      },
      {
        accessorKey: "leave_type",
        header: "Type & Dates",
        cell: ({ row }) => (
          <div>
            <Badge variant="outline" className="rounded-full text-[10px]">
              {row.original.leave_type} ({row.original.total_days}d)
            </Badge>
            <p className="text-[11px] font-mono text-muted-foreground mt-0.5">
              {row.original.from_date} &rarr; {row.original.to_date}
            </p>
          </div>
        ),
      },
      {
        accessorKey: "reason",
        header: "Reason",
        cell: ({ row }) => (
          <span className="text-xs text-muted-foreground">{row.getValue("reason")}</span>
        ),
      },
      {
        accessorKey: "status",
        header: "Status",
        cell: ({ row }) => {
          const st = row.getValue("status") as string
          const cls =
            st === "APPROVED"
              ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
              : st === "REJECTED"
                ? "bg-rose-500/15 text-rose-700 dark:text-rose-300"
                : "bg-amber-500/15 text-amber-700 dark:text-amber-300"
          return <Badge className={`rounded-full text-[11px] ${cls}`}>{st}</Badge>
        },
      },
      {
        id: "actions",
        header: () => <span className="sr-only">Actions</span>,
        cell: ({ row }) => {
          const lv = row.original
          if (lv.status !== "PENDING") return null
          return (
            <div className="flex justify-end gap-1.5">
              <Button
                size="sm"
                onClick={() => onUpdateLeaveStatus(lv.id, "APPROVED")}
                className="h-7 px-2.5 rounded-full text-xs gap-1 bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer"
              >
                <CheckCircle2 className="size-3" /> Sanction
              </Button>
              <Button
                size="icon-xs"
                variant="ghost"
                onClick={() => onUpdateLeaveStatus(lv.id, "REJECTED")}
                className="size-7 rounded-full text-destructive cursor-pointer"
              >
                <XCircle className="size-3.5" />
              </Button>
            </div>
          )
        },
      },
    ],
    [onUpdateLeaveStatus]
  )

  const appraisalColumns = React.useMemo<ColumnDef<MgmtStaffAppraisal>[]>(
    () => [
      createSelectColumn<MgmtStaffAppraisal>(),
      {
        accessorKey: "employee_name",
        header: "Employee",
        cell: ({ row }) => (
          <div>
            <span className="font-bold text-foreground">
              {row.original.employee_name}
            </span>
            <p className="text-[11px] text-muted-foreground">
              {row.original.review_period}
            </p>
          </div>
        ),
      },
      {
        id: "factors",
        header: "4-Factor Ratings (Turnout / Punctuality / SOP / Courtesy)",
        cell: ({ row }) => {
          const a = row.original
          return (
            <span className="font-mono text-xs text-muted-foreground">
              {a.turnout_score} / {a.punctuality_score} / {a.skill_sop_score} /{" "}
              {a.courtesy_score}
            </span>
          )
        },
      },
      {
        accessorKey: "average_score",
        header: "Overall",
        cell: ({ row }) => (
          <Badge className="rounded-full font-mono text-xs bg-primary/15 text-primary gap-1">
            <Star className="size-3 fill-primary" />
            {row.getValue("average_score")} / 5.0
          </Badge>
        ),
      },
      {
        accessorKey: "remarks",
        header: "Evaluator Remarks",
        cell: ({ row }) => (
          <span className="text-xs text-muted-foreground">
            {row.getValue("remarks") || "—"}
          </span>
        ),
      },
    ],
    []
  )

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <Tabs
          value={activeTab}
          onValueChange={(v) => setActiveTab(v as any)}
          className="w-auto"
        >
          <TabsList className="h-9 p-1 bg-muted/80 border border-border/40 rounded-full">
            <TabsTrigger
              value="employees"
              className="text-xs font-semibold gap-1.5 px-4 rounded-full cursor-pointer"
            >
              <Users className="size-3.5" />
              Staff &amp; Security Vetting
            </TabsTrigger>
            <TabsTrigger
              value="roster"
              className="text-xs font-semibold gap-1.5 px-4 rounded-full cursor-pointer"
            >
              <CalendarClock className="size-3.5" />
              Weekly Duty Roster
            </TabsTrigger>
            <TabsTrigger
              value="leaves"
              className="text-xs font-semibold gap-1.5 px-4 rounded-full cursor-pointer"
            >
              <Award className="size-3.5" />
              Leaves &amp; Appraisals
            </TabsTrigger>
          </TabsList>
        </Tabs>

        <div className="flex flex-wrap gap-2">
          {activeTab === "employees" && (
            <Button
              type="button"
              onClick={() => setIsEmpOpen(true)}
              className="rounded-full text-xs font-bold gap-1.5 cursor-pointer"
            >
              <Plus className="size-4" /> Onboard New Staff
            </Button>
          )}
          {activeTab === "leaves" && (
            <>
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsAppOpen(true)}
                className="rounded-full text-xs font-bold gap-1.5 cursor-pointer"
              >
                <Plus className="size-4" /> Log Appraisal
              </Button>
              <Button
                type="button"
                onClick={() => setIsLeaveOpen(true)}
                className="rounded-full text-xs font-bold gap-1.5 cursor-pointer"
              >
                <Plus className="size-4" /> Apply Leave / Out-Pass
              </Button>
            </>
          )}
        </div>
      </div>

      {activeTab === "employees" && (
        <Card className="p-4 rounded-3xl border shadow-xs space-y-4">
          <div>
            <CardTitle className="text-base font-semibold">
              Staff Onboarding Dossiers &amp; Base Security Vetting
            </CardTitle>
            <CardDescription className="text-xs">
              Tracks employee particulars, PKR compensation, and Base Security / Police / Medical vetting status.
            </CardDescription>
          </div>
          <DataTable
            columns={employeeColumns}
            data={employees}
            searchPlaceholder="Search employee name, ID, CNIC..."
            facetedFilters={[
              {
                columnId: "department",
                title: "Department",
                options: Object.entries(DEPT_LABELS).map(([value, label]) => ({
                  label,
                  value,
                })),
              },
            ]}
            emptyMessage="No employees onboarded yet."
            pageSize={10}
          />
        </Card>
      )}

      {activeTab === "roster" && (
        <Card className="p-5 rounded-3xl border shadow-xs space-y-4">
          <div>
            <CardTitle className="text-base font-semibold">
              Weekly Departmental Shift Roster &amp; Overtime Matrix
            </CardTitle>
            <CardDescription className="text-xs">
              Click any day badge to cycle shifts (M = Morning, E = Evening, N = Night, G = General, OFF = Rest, CL/AL = Leave).
            </CardDescription>
          </div>

          <div className="overflow-x-auto rounded-2xl border">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-muted/40 text-muted-foreground border-b">
                  <th className="py-3 px-4 font-bold">Employee</th>
                  <th className="py-3 px-2 text-center font-bold">MON</th>
                  <th className="py-3 px-2 text-center font-bold">TUE</th>
                  <th className="py-3 px-2 text-center font-bold">WED</th>
                  <th className="py-3 px-2 text-center font-bold">THU</th>
                  <th className="py-3 px-2 text-center font-bold">FRI</th>
                  <th className="py-3 px-2 text-center font-bold">SAT</th>
                  <th className="py-3 px-2 text-center font-bold">SUN</th>
                  <th className="py-3 px-3 text-right font-bold">OT Hrs</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {roster.map((row) => (
                  <tr key={row.id} className="hover:bg-muted/20">
                    <td className="py-3 px-4">
                      <span className="font-bold text-foreground">
                        {row.employee_name}
                      </span>
                      <p className="text-[11px] text-muted-foreground">
                        {row.designation} &bull; {DEPT_LABELS[row.department]}
                      </p>
                    </td>
                    {(
                      ["mon", "tue", "wed", "thu", "fri", "sat", "sun"] as const
                    ).map((day) => {
                      const code = row[day]
                      const cls =
                        code === "OFF" || code === "CL" || code === "AL"
                          ? "bg-amber-500/15 text-amber-700 dark:text-amber-300"
                          : code === "N"
                            ? "bg-purple-500/15 text-purple-700 dark:text-purple-300"
                            : "bg-primary/15 text-primary"
                      return (
                        <td key={day} className="py-3 px-2 text-center">
                          <Button
                            type="button"
                            size="sm"
                            variant="ghost"
                            onClick={() => cycleShift(row, day)}
                            className="p-0 h-auto rounded-full cursor-pointer"
                          >
                            <Badge className={`rounded-full font-mono text-[11px] ${cls}`}>
                              {code}
                            </Badge>
                          </Button>
                        </td>
                      )
                    })}
                    <td className="py-3 px-3 text-right font-mono font-bold">
                      {row.overtime_hours}h
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {activeTab === "leaves" && (
        <div className="space-y-6">
          <Card className="p-4 rounded-3xl border shadow-xs space-y-4">
            <div>
              <CardTitle className="text-base font-semibold">
                Employee Leave &amp; Station Out-Pass Applications
              </CardTitle>
              <CardDescription className="text-xs">
                Approve or reject Casual, Annual, Medical, and Compensatory leave applications.
              </CardDescription>
            </div>
            <DataTable
              columns={leaveColumns}
              data={leaveRequests}
              searchPlaceholder="Search employee or reason..."
              emptyMessage="No leave applications recorded."
              pageSize={6}
            />
          </Card>

          <Card className="p-4 rounded-3xl border shadow-xs space-y-4">
            <div>
              <CardTitle className="text-base font-semibold">
                Staff Performance &amp; Grooming Appraisals
              </CardTitle>
              <CardDescription className="text-xs">
                4-Factor periodic evaluation covering Turnout, Punctuality, Trade Skill &amp; Guest Courtesy.
              </CardDescription>
            </div>
            <DataTable
              columns={appraisalColumns}
              data={appraisals}
              searchPlaceholder="Search employee or review period..."
              emptyMessage="No staff appraisals logged yet."
              pageSize={6}
            />
          </Card>
        </div>
      )}

      {/* MODAL: ONBOARD STAFF */}
      <Dialog open={isEmpOpen} onOpenChange={setIsEmpOpen}>
        <DialogContent className="max-w-md rounded-3xl">
          <DialogHeader>
            <DialogTitle>Onboard New Staff Member</DialogTitle>
            <DialogDescription className="text-xs">
              Creates staff dossier, base vetting checklist, and weekly roster entry.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleEmpSubmit} className="space-y-3.5">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">Service / ID # *</Label>
                <Input
                  required
                  value={empServiceId}
                  onChange={(e) => setEmpServiceId(e.target.value)}
                  placeholder="e.g. HK-110"
                  className="h-9 rounded-full text-xs font-mono"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">Full Name *</Label>
                <Input
                  required
                  value={empName}
                  onChange={(e) => setEmpName(e.target.value)}
                  className="h-9 rounded-full text-xs"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">CNIC *</Label>
                <Input
                  required
                  value={empCnic}
                  onChange={(e) => setEmpCnic(e.target.value)}
                  placeholder="37101-1234567-1"
                  className="h-9 rounded-full text-xs font-mono"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">Mobile</Label>
                <Input
                  value={empMobile}
                  onChange={(e) => setEmpMobile(e.target.value)}
                  className="h-9 rounded-full text-xs"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <AppSelect
                label="Department"
                value={empDept}
                onValueChange={(v) => setEmpDept(v as MgmtEmployeeDept)}
                options={Object.entries(DEPT_LABELS).map(([value, label]) => ({
                  value,
                  label,
                }))}
                triggerClassName="h-9 rounded-full text-xs"
              />
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">Gross Salary (PKR)</Label>
                <Input
                  type="number"
                  min={15000}
                  value={empSalary}
                  onChange={(e) => setEmpSalary(Number(e.target.value) || 45000)}
                  className="h-9 rounded-full text-xs font-mono"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Job Title / Designation</Label>
              <Input
                value={empDesig}
                onChange={(e) => setEmpDesig(e.target.value)}
                placeholder="e.g. Front Desk Associate"
                className="h-9 rounded-full text-xs"
              />
            </div>

            <DialogFooter className="gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsEmpOpen(false)}
                className="rounded-full cursor-pointer"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={isSubmitting}
                className="rounded-full cursor-pointer"
              >
                Onboard Staff
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* MODAL: APPLY LEAVE */}
      <Dialog open={isLeaveOpen} onOpenChange={setIsLeaveOpen}>
        <DialogContent className="max-w-md rounded-3xl">
          <DialogHeader>
            <DialogTitle>Employee Leave &amp; Out-Pass Application</DialogTitle>
            <DialogDescription className="text-xs">
              Submit leave request for OIC / HR sanction.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleLeaveSubmit} className="space-y-3.5">
            <AppSelect
              label="Employee *"
              value={lvEmpId}
              onValueChange={setLvEmpId}
              options={employees.map((e) => ({
                value: e.id,
                label: `${e.full_name} (${e.service_id})`,
              }))}
              triggerClassName="h-9 rounded-full text-xs"
            />
            <div className="grid grid-cols-2 gap-3">
              <AppSelect
                label="Leave Type"
                value={lvType}
                onValueChange={(v) => setLvType(v as MgmtLeaveType)}
                options={[
                  { value: "CL", label: "Casual Leave (CL)" },
                  { value: "AL", label: "Earned / Annual (AL)" },
                  { value: "ML", label: "Medical Leave (ML)" },
                  { value: "C_OFF", label: "Compensatory Off" },
                  { value: "SHORT_OUT_PASS", label: "Short Out-Pass" },
                ]}
                triggerClassName="h-9 rounded-full text-xs"
              />
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">Total Days</Label>
                <Input
                  type="number"
                  min={1}
                  value={lvDays}
                  onChange={(e) => setLvDays(Math.max(1, Number(e.target.value) || 1))}
                  className="h-9 rounded-full text-xs font-mono"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">From Date</Label>
                <Input
                  type="date"
                  value={lvFrom}
                  onChange={(e) => setLvFrom(e.target.value)}
                  className="h-9 rounded-full text-xs font-mono"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">To Date</Label>
                <Input
                  type="date"
                  value={lvTo}
                  onChange={(e) => setLvTo(e.target.value)}
                  className="h-9 rounded-full text-xs font-mono"
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Reason *</Label>
              <Textarea
                required
                rows={2}
                value={lvReason}
                onChange={(e) => setLvReason(e.target.value)}
                className="rounded-2xl text-xs"
              />
            </div>
            <DialogFooter className="gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsLeaveOpen(false)}
                className="rounded-full cursor-pointer"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={isSubmitting}
                className="rounded-full cursor-pointer"
              >
                Submit Leave
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* MODAL: STAFF APPRAISAL */}
      <Dialog open={isAppOpen} onOpenChange={setIsAppOpen}>
        <DialogContent className="max-w-md rounded-3xl">
          <DialogHeader>
            <DialogTitle>Staff Performance &amp; Grooming Appraisal</DialogTitle>
            <DialogDescription className="text-xs">
              Rate 1 (Poor) to 5 (Excellent) across key service criteria.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleAppSubmit} className="space-y-3.5">
            <div className="grid grid-cols-2 gap-3">
              <AppSelect
                label="Employee *"
                value={appEmpId}
                onValueChange={setAppEmpId}
                options={employees.map((e) => ({
                  value: e.id,
                  label: `${e.full_name} (${e.service_id})`,
                }))}
                triggerClassName="h-9 rounded-full text-xs"
              />
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">Review Quarter</Label>
                <Input
                  value={appPeriod}
                  onChange={(e) => setAppPeriod(e.target.value)}
                  className="h-9 rounded-full text-xs"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <Label className="text-[11px]">Turnout &amp; Hygiene (1-5)</Label>
                <Input
                  type="number"
                  min={1}
                  max={5}
                  value={appTurnout}
                  onChange={(e) => setAppTurnout(Number(e.target.value) || 3)}
                  className="h-8 rounded-full font-mono text-center"
                />
              </div>
              <div>
                <Label className="text-[11px]">Punctuality (1-5)</Label>
                <Input
                  type="number"
                  min={1}
                  max={5}
                  value={appPunctuality}
                  onChange={(e) => setAppPunctuality(Number(e.target.value) || 3)}
                  className="h-8 rounded-full font-mono text-center"
                />
              </div>
              <div>
                <Label className="text-[11px]">Trade Skill &amp; SOP (1-5)</Label>
                <Input
                  type="number"
                  min={1}
                  max={5}
                  value={appSkill}
                  onChange={(e) => setAppSkill(Number(e.target.value) || 3)}
                  className="h-8 rounded-full font-mono text-center"
                />
              </div>
              <div>
                <Label className="text-[11px]">Guest Courtesy (1-5)</Label>
                <Input
                  type="number"
                  min={1}
                  max={5}
                  value={appCourtesy}
                  onChange={(e) => setAppCourtesy(Number(e.target.value) || 3)}
                  className="h-8 rounded-full font-mono text-center"
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Evaluator Remarks</Label>
              <Textarea
                rows={2}
                value={appRemarks}
                onChange={(e) => setAppRemarks(e.target.value)}
                className="rounded-2xl text-xs"
              />
            </div>
            <DialogFooter className="gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsAppOpen(false)}
                className="rounded-full cursor-pointer"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={isSubmitting}
                className="rounded-full cursor-pointer"
              >
                Save Appraisal
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
