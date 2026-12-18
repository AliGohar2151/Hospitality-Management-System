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
  MgmtDeptAuditRating,
  MgmtGuestFeedback,
  MgmtQualityAudit,
} from "@workspace/types"
import { ShieldCheck, MessageSquare, Plus, CheckCircle2, Star } from "lucide-react"

interface MgmtSopViewProps {
  audits: MgmtQualityAudit[]
  feedbackList: MgmtGuestFeedback[]
  onCreateAudit: (payload: any) => Promise<void>
  onCreateFeedback: (payload: any) => Promise<void>
  onResolveFeedback: (id: string, capaAction: string) => Promise<void>
}

const DEFAULT_SIX_DEPTS: MgmtDeptAuditRating[] = [
  {
    department: "Front Office",
    indicators: "Check-in speed, folio accuracy, zero FO/HK discrepancy",
    grade: "A",
    bottleneck_or_achievement: "",
  },
  {
    department: "Housekeeping",
    indicators: "VCI inspection pass rate, deep cleaning, public areas",
    grade: "A",
    bottleneck_or_achievement: "",
  },
  {
    department: "Linen & Laundry",
    indicators: "4-Par stock integrity, rewash %, uniform turnout",
    grade: "A",
    bottleneck_or_achievement: "",
  },
  {
    department: "Kitchen & F&B",
    indicators: "Food cost %, HACCP temp logs, buffet quality, wastage",
    grade: "A",
    bottleneck_or_achievement: "",
  },
  {
    department: "Central Store",
    indicators: "GRN inspection, FIFO compliance, zero stock-outs",
    grade: "B",
    bottleneck_or_achievement: "",
  },
  {
    department: "HR & Security",
    indicators: "Staff attendance, base security passes, discipline",
    grade: "A",
    bottleneck_or_achievement: "",
  },
]

export function MgmtSopView({
  audits,
  feedbackList,
  onCreateAudit,
  onCreateFeedback,
  onResolveFeedback,
}: MgmtSopViewProps) {
  const [activeTab, setActiveTab] = React.useState<"audits" | "feedback">("audits")
  const [isAuditOpen, setIsAuditOpen] = React.useState(false)
  const [isFbOpen, setIsFbOpen] = React.useState(false)
  const [resolveTarget, setResolveTarget] =
    React.useState<MgmtGuestFeedback | null>(null)
  const [capaText, setCapaText] = React.useState("")
  const [isSubmitting, setIsSubmitting] = React.useState(false)

  // Audit Form
  const [qaOfficer, setQaOfficer] = React.useState("QA Officer Tariq")
  const [criticalRisks, setCriticalRisks] = React.useState("")
  const [ratings, setRatings] = React.useState<MgmtDeptAuditRating[]>(() =>
    DEFAULT_SIX_DEPTS.map((d) => ({ ...d }))
  )

  // Feedback Form
  const [fbGuest, setFbGuest] = React.useState("")
  const [fbSource, setFbSource] = React.useState("Front Desk Comment Card")
  const [fbType, setFbType] = React.useState<"COMMENDATION" | "COMPLAINT">(
    "COMPLAINT"
  )
  const [fbCategory, setFbCategory] = React.useState<
    "NOISE" | "SERVICE_SPEED" | "BILLING" | "ROOM_CLEANLINESS" | "OTHER"
  >("ROOM_CLEANLINESS")
  const [fbRating, setFbRating] = React.useState(4)
  const [fbComments, setFbComments] = React.useState("")

  const handleAuditSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSubmitting(true)
    try {
      await onCreateAudit({
        qa_officer: qaOfficer.trim() || "QA Officer",
        critical_risks: criticalRisks.trim() || undefined,
        department_ratings: ratings,
      })
      setCriticalRisks("")
      setRatings(DEFAULT_SIX_DEPTS.map((d) => ({ ...d })))
      setIsAuditOpen(false)
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleFbSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!fbGuest.trim() || !fbComments.trim()) return
    setIsSubmitting(true)
    try {
      await onCreateFeedback({
        guest_name: fbGuest.trim(),
        source: fbSource,
        feedback_type: fbType,
        category: fbCategory,
        rating: fbRating,
        comments: fbComments.trim(),
      })
      setFbGuest("")
      setFbComments("")
      setIsFbOpen(false)
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleResolveSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!resolveTarget || !capaText.trim()) return
    setIsSubmitting(true)
    try {
      await onResolveFeedback(resolveTarget.id, capaText.trim())
      setCapaText("")
      setResolveTarget(null)
    } finally {
      setIsSubmitting(false)
    }
  }

  const auditColumns = React.useMemo<ColumnDef<MgmtQualityAudit>[]>(
    () => [
      createSelectColumn<MgmtQualityAudit>(),
      {
        accessorKey: "audit_date",
        header: "Audit Date",
        cell: ({ row }) => (
          <div>
            <span className="font-mono font-bold text-foreground">
              {row.original.audit_date}
            </span>
            <p className="text-[11px] text-muted-foreground">
              Period: {row.original.review_period}
            </p>
          </div>
        ),
      },
      {
        accessorKey: "overall_score_percent",
        header: "Score",
        cell: ({ row }) => (
          <Badge className="rounded-full font-mono text-xs bg-primary/15 text-primary">
            {row.getValue("overall_score_percent")}%
          </Badge>
        ),
      },
      {
        id: "grades",
        header: "6-Dept Grades",
        cell: ({ row }) => (
          <div className="flex flex-wrap gap-1">
            {row.original.department_ratings.map((r) => (
              <Badge key={r.department} variant="outline" className="rounded-full text-[10px]">
                {r.department}: {r.grade}
              </Badge>
            ))}
          </div>
        ),
      },
      {
        accessorKey: "compliance_status",
        header: "Compliance",
        cell: ({ row }) => {
          const st = row.getValue("compliance_status") as string
          return (
            <Badge
              className={`rounded-full text-[11px] ${
                st === "SATISFACTORY"
                  ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                  : "bg-amber-500/15 text-amber-700 dark:text-amber-300"
              }`}
            >
              {st.replace(/_/g, " ")}
            </Badge>
          )
        },
      },
      {
        accessorKey: "qa_officer",
        header: "QA Officer",
        cell: ({ row }) => (
          <span className="text-xs text-muted-foreground">
            {row.getValue("qa_officer")}
          </span>
        ),
      },
    ],
    []
  )

  const feedbackColumns = React.useMemo<ColumnDef<MgmtGuestFeedback>[]>(
    () => [
      createSelectColumn<MgmtGuestFeedback>(),
      {
        accessorKey: "guest_name",
        header: "Guest & Comments",
        cell: ({ row }) => {
          const fb = row.original
          return (
            <div>
              <span className="font-bold text-foreground">
                {fb.guest_name} &bull; {fb.source}
              </span>
              <p className="text-xs text-muted-foreground">{fb.comments}</p>
              {fb.capa_action && (
                <p className="text-[11px] text-emerald-600 dark:text-emerald-400 mt-0.5">
                  CAPA: {fb.capa_action}
                </p>
              )}
            </div>
          )
        },
      },
      {
        accessorKey: "rating",
        header: "Rating",
        cell: ({ row }) => (
          <Badge variant="outline" className="rounded-full text-xs gap-1">
            <Star className="size-3 text-amber-500 fill-amber-500" />
            {row.getValue("rating")}/5
          </Badge>
        ),
      },
      {
        accessorKey: "feedback_type",
        header: "Type",
        cell: ({ row }) => {
          const t = row.getValue("feedback_type") as string
          return (
            <Badge
              variant={t === "COMPLAINT" ? "destructive" : "secondary"}
              className="rounded-full text-[11px]"
            >
              {t}
            </Badge>
          )
        },
        filterFn: (row, id, value: string[]) => value.includes(row.getValue(id)),
      },
      {
        accessorKey: "status",
        header: "CAPA Status",
        cell: ({ row }) => {
          const st = row.getValue("status") as string
          return (
            <Badge
              className={`rounded-full text-[11px] ${
                st === "RESOLVED"
                  ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                  : "bg-amber-500/15 text-amber-700 dark:text-amber-300"
              }`}
            >
              {st}
            </Badge>
          )
        },
        filterFn: (row, id, value: string[]) => value.includes(row.getValue(id)),
      },
      {
        id: "actions",
        header: () => <span className="sr-only">Actions</span>,
        cell: ({ row }) => {
          const fb = row.original
          if (fb.status === "RESOLVED") return null
          return (
            <div className="flex justify-end">
              <Button
                size="sm"
                onClick={() => setResolveTarget(fb)}
                className="h-7 px-3 rounded-full text-xs gap-1 bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer"
              >
                <CheckCircle2 className="size-3" /> Resolve CAPA
              </Button>
            </div>
          )
        },
      },
    ],
    []
  )

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <Tabs
          value={activeTab}
          onValueChange={(v) => setActiveTab(v as any)}
          className="w-auto"
        >
          <TabsList className="h-9 p-1 bg-muted/80 border border-border/40 rounded-full">
            <TabsTrigger
              value="audits"
              className="text-xs font-semibold gap-1.5 px-4 rounded-full cursor-pointer"
            >
              <ShieldCheck className="size-3.5" />
              6-Dept Quality Audits
            </TabsTrigger>
            <TabsTrigger
              value="feedback"
              className="text-xs font-semibold gap-1.5 px-4 rounded-full cursor-pointer"
            >
              <MessageSquare className="size-3.5" />
              Guest Feedback &amp; CAPA
            </TabsTrigger>
          </TabsList>
        </Tabs>

        <div>
          {activeTab === "audits" ? (
            <Button
              type="button"
              onClick={() => setIsAuditOpen(true)}
              className="rounded-full text-xs font-bold gap-1.5 cursor-pointer"
            >
              <Plus className="size-4" /> New 6-Department Audit
            </Button>
          ) : (
            <Button
              type="button"
              onClick={() => setIsFbOpen(true)}
              className="rounded-full text-xs font-bold gap-1.5 cursor-pointer"
            >
              <Plus className="size-4" /> Log Guest Feedback
            </Button>
          )}
        </div>
      </div>

      {activeTab === "audits" && (
        <Card className="p-4 rounded-3xl border shadow-xs space-y-4">
          <div>
            <CardTitle className="text-base font-semibold">
              Six-Department Operational Health &amp; Quality Audit Matrix
            </CardTitle>
            <CardDescription className="text-xs">
              Scores Front Office, Housekeeping, Linen &amp; Laundry, Kitchen &amp; F&amp;B, Central Store, and HR &amp; Security on A/B/C standards.
            </CardDescription>
          </div>
          <DataTable
            columns={auditColumns}
            data={audits}
            searchPlaceholder="Search audits by officer, period..."
            emptyMessage="No quality audits recorded yet."
            pageSize={8}
          />
        </Card>
      )}

      {activeTab === "feedback" && (
        <Card className="p-4 rounded-3xl border shadow-xs space-y-4">
          <div>
            <CardTitle className="text-base font-semibold">
              Guest Feedback, Commendations &amp; CAPA Register
            </CardTitle>
            <CardDescription className="text-xs">
              Tracks guest satisfaction ratings, complaint root-cause analysis, and preventative CAPA actions.
            </CardDescription>
          </div>
          <DataTable
            columns={feedbackColumns}
            data={feedbackList}
            searchPlaceholder="Search guest name, comments..."
            facetedFilters={[
              {
                columnId: "feedback_type",
                title: "Type",
                options: [
                  { label: "Commendation", value: "COMMENDATION" },
                  { label: "Complaint", value: "COMPLAINT" },
                ],
              },
              {
                columnId: "status",
                title: "CAPA Status",
                options: [
                  { label: "Open", value: "OPEN" },
                  { label: "Resolved", value: "RESOLVED" },
                ],
              },
            ]}
            emptyMessage="No guest feedback entries yet."
            pageSize={8}
          />
        </Card>
      )}

      {/* MODAL: 6-DEPT AUDIT */}
      <Dialog open={isAuditOpen} onOpenChange={setIsAuditOpen}>
        <DialogContent className="max-w-3xl max-h-[92vh] overflow-y-auto rounded-3xl">
          <DialogHeader>
            <DialogTitle>Six-Department Quality &amp; SOP Audit</DialogTitle>
            <DialogDescription className="text-xs">
              Grade each operational department (A / B / C) and note bottlenecks or achievements.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleAuditSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">QA Officer Name *</Label>
              <Input
                required
                value={qaOfficer}
                onChange={(e) => setQaOfficer(e.target.value)}
                className="h-9 rounded-full text-xs"
              />
            </div>

            <div className="rounded-2xl border p-3 bg-muted/20 space-y-2">
              {ratings.map((item, idx) => (
                <div
                  key={item.department}
                  className="grid grid-cols-1 md:grid-cols-12 gap-2 items-center p-2.5 rounded-2xl bg-card border text-xs"
                >
                  <div className="md:col-span-5">
                    <p className="font-bold text-foreground">{item.department}</p>
                    <p className="text-[11px] text-muted-foreground">{item.indicators}</p>
                  </div>
                  <div className="md:col-span-3 flex gap-1">
                    {(["A", "B", "C"] as const).map((g) => (
                      <Button
                        key={g}
                        type="button"
                        size="sm"
                        variant={item.grade === g ? "default" : "outline"}
                        onClick={() =>
                          setRatings((prev) =>
                            prev.map((r, i) => (i === idx ? { ...r, grade: g } : r))
                          )
                        }
                        className="size-8 rounded-full text-xs font-bold cursor-pointer"
                      >
                        {g}
                      </Button>
                    ))}
                  </div>
                  <Input
                    value={item.bottleneck_or_achievement || ""}
                    onChange={(e) =>
                      setRatings((prev) =>
                        prev.map((r, i) =>
                          i === idx
                            ? { ...r, bottleneck_or_achievement: e.target.value }
                            : r
                        )
                      )
                    }
                    placeholder="Key finding / bottleneck..."
                    className="md:col-span-4 h-8 rounded-full text-xs"
                  />
                </div>
              ))}
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Critical Risks / Upgrades Needed</Label>
              <Textarea
                rows={2}
                value={criticalRisks}
                onChange={(e) => setCriticalRisks(e.target.value)}
                className="rounded-2xl text-xs"
              />
            </div>

            <DialogFooter className="gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsAuditOpen(false)}
                className="rounded-full cursor-pointer"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={isSubmitting}
                className="rounded-full cursor-pointer"
              >
                Save Quality Audit
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* MODAL: LOG FEEDBACK */}
      <Dialog open={isFbOpen} onOpenChange={setIsFbOpen}>
        <DialogContent className="max-w-md rounded-3xl">
          <DialogHeader>
            <DialogTitle>Log Guest Feedback / Incident</DialogTitle>
            <DialogDescription className="text-xs">
              Record commendations or service complaints for CAPA tracking.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleFbSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">Guest Name *</Label>
                <Input
                  required
                  value={fbGuest}
                  onChange={(e) => setFbGuest(e.target.value)}
                  className="h-9 rounded-full text-xs"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">Channel / Source</Label>
                <Input
                  value={fbSource}
                  onChange={(e) => setFbSource(e.target.value)}
                  className="h-9 rounded-full text-xs"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <AppSelect
                label="Type"
                value={fbType}
                onValueChange={(v) => setFbType(v as any)}
                options={[
                  { value: "COMPLAINT", label: "Complaint" },
                  { value: "COMMENDATION", label: "Commendation" },
                ]}
                triggerClassName="h-9 rounded-full text-xs"
              />
              <AppSelect
                label="Category"
                value={fbCategory}
                onValueChange={(v) => setFbCategory(v as any)}
                options={[
                  { value: "ROOM_CLEANLINESS", label: "Cleanliness" },
                  { value: "SERVICE_SPEED", label: "Service Speed" },
                  { value: "BILLING", label: "Billing" },
                  { value: "NOISE", label: "Noise" },
                  { value: "OTHER", label: "Other" },
                ]}
                triggerClassName="h-9 rounded-full text-xs"
              />
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">Rating (1-5)</Label>
                <Input
                  type="number"
                  min={1}
                  max={5}
                  value={fbRating}
                  onChange={(e) =>
                    setFbRating(Math.min(5, Math.max(1, Number(e.target.value) || 5)))
                  }
                  className="h-9 rounded-full text-xs text-center font-mono"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Comments / Issue Details *</Label>
              <Textarea
                required
                rows={3}
                value={fbComments}
                onChange={(e) => setFbComments(e.target.value)}
                className="rounded-2xl text-xs"
              />
            </div>

            <DialogFooter className="gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsFbOpen(false)}
                className="rounded-full cursor-pointer"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={isSubmitting}
                className="rounded-full cursor-pointer"
              >
                Save Feedback
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* MODAL: RESOLVE CAPA */}
      <Dialog
        open={!!resolveTarget}
        onOpenChange={(o) => !o && setResolveTarget(null)}
      >
        <DialogContent className="max-w-md rounded-3xl">
          <DialogHeader>
            <DialogTitle>Resolve CAPA Complaint</DialogTitle>
            <DialogDescription className="text-xs">
              {resolveTarget?.guest_name}: {resolveTarget?.comments}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleResolveSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">
                Corrective &amp; Preventative Action (CAPA) Taken *
              </Label>
              <Textarea
                required
                rows={3}
                value={capaText}
                onChange={(e) => setCapaText(e.target.value)}
                placeholder="Describe root cause fix and preventative measure..."
                className="rounded-2xl text-xs"
              />
            </div>
            <DialogFooter className="gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setResolveTarget(null)}
                className="rounded-full cursor-pointer"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={isSubmitting}
                className="rounded-full bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer"
              >
                Mark Resolved
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
