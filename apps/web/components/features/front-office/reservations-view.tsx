"use client"

import * as React from "react"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@workspace/ui/components/card"
import { Badge } from "@workspace/ui/components/badge"
import { Button } from "@workspace/ui/components/button"
import { Input } from "@workspace/ui/components/input"
import { Label } from "@workspace/ui/components/label"
import { Textarea } from "@workspace/ui/components/textarea"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@workspace/ui/components/dialog"
import { formatPKR } from "@/lib/utils/currency"
import { AppSelect, type SelectOption } from "@/components/shared/app-select"
import {
  DataTable,
  createSelectColumn,
  DataTableColumnHeader,
  DataTableRowActions,
  type DataTableBulkAction,
  type DataTableFacetedFilterConfig,
} from "@/components/shared/data-table"
import type { ColumnDef } from "@tanstack/react-table"
import type { Reservation, ReservationStatus, RoomType, MealPlan, BookingChannel, PaymentMethod } from "@workspace/types"
import {
  PlusCircle,
  FileCheck,
  Edit,
  XCircle,
  Calendar,
  User,
  Phone,
  Mail,
  DollarSign,
  Download,
  UserX,
  RotateCcw,
} from "lucide-react"

interface ReservationsViewProps {
  reservations: Reservation[]
  isNewModalOpen?: boolean
  onCloseNewModal?: () => void
  onOpenNewModal: () => void
  onCreateReservation: (data: any) => Promise<void>
  onAmendReservation: (id: string, data: any) => Promise<void>
  onCancelReservation: (id: string, data: any) => Promise<void>
  onStartCheckIn: (res: Reservation) => void
  onOpenEditReservation?: (res: Reservation) => void
}

export function ReservationsView({
  reservations,
  isNewModalOpen = false,
  onCloseNewModal,
  onOpenNewModal,
  onCreateReservation,
  onAmendReservation,
  onCancelReservation,
  onStartCheckIn,
  onOpenEditReservation,
}: ReservationsViewProps) {



  // Amend Dialog State
  const [amendingRes, setAmendingRes] = React.useState<Reservation | null>(null)
  const [amendArrival, setAmendArrival] = React.useState("")
  const [amendDeparture, setAmendDeparture] = React.useState("")
  const [amendRate, setAmendRate] = React.useState(0)
  const [amendReason, setAmendReason] = React.useState("")

  // Cancel Dialog State
  const [cancellingRes, setCancellingRes] = React.useState<Reservation | null>(null)
  const [cancelReason, setCancelReason] = React.useState("")
  const [cancellationFee, setCancellationFee] = React.useState(0)


  const roomTypeFormOptions: SelectOption[] = [
    { value: "STANDARD_SINGLE", label: "Standard Single (PKR 18,000)" },
    { value: "DELUXE_DOUBLE", label: "Deluxe Double (PKR 28,000)" },
    { value: "EXECUTIVE_SUITE", label: "Executive Suite (PKR 55,000)" },
    { value: "TWIN", label: "Twin Room (PKR 22,000)" },
  ]

  const mealPlanFormOptions: SelectOption[] = [
    { value: "EP", label: "EP • European Plan (Room Only)" },
    { value: "CP", label: "CP • Continental Plan (Breakfast)" },
    { value: "MAP", label: "MAP • Half Board (Breakfast + Dinner)" },
    { value: "AP", label: "AP • American Plan (Full Board)" },
  ]

  const bookingChannelFormOptions: SelectOption[] = [
    { value: "DIRECT_WALK_IN", label: "Direct Walk-In" },
    { value: "PHONE", label: "Phone Reservation" },
    { value: "EMAIL", label: "Email Inquiry" },
    { value: "OFFICIAL_WEBSITE", label: "Brand Website" },
    { value: "OTA", label: "OTA / Travel Agent" },
    { value: "CORPORATE", label: "Corporate Account" },
  ]

  const paymentMethodFormOptions: SelectOption[] = [
    { value: "CREDIT_CARD", label: "Credit Card" },
    { value: "CASH", label: "Cash" },
    { value: "BANK_TRANSFER", label: "Bank Transfer" },
    { value: "COMPANY_ACCOUNT", label: "Company Direct Bill" },
  ]

  // New Reservation Form State
  const [newGuestName, setNewGuestName] = React.useState("")
  const [newGuestEmail, setNewGuestEmail] = React.useState("")
  const [newGuestPhone, setNewGuestPhone] = React.useState("")
  const [newNationality, setNewNationality] = React.useState("Pakistani")
  const [newPassportOrCnic, setNewPassportOrCnic] = React.useState("42101-1928301-1")
  const [newRoomType, setNewRoomType] = React.useState<RoomType>("DELUXE_DOUBLE")
  const [newCheckIn, setNewCheckIn] = React.useState(new Date().toISOString().slice(0, 10))
  const [newCheckOut, setNewCheckOut] = React.useState(() => {
    const d = new Date()
    d.setDate(d.getDate() + 2)
    return d.toISOString().slice(0, 10)
  })
  const [newRate, setNewRate] = React.useState(28000)
  const [newMealPlan, setNewMealPlan] = React.useState<MealPlan>("CP")
  const [newChannel, setNewChannel] = React.useState<BookingChannel>("DIRECT_WALK_IN")
  const [newDeposit, setNewDeposit] = React.useState(28000)
  const [newPaymentMethod, setNewPaymentMethod] = React.useState<PaymentMethod>("CREDIT_CARD")
  const [newSpecialRequests, setNewSpecialRequests] = React.useState("")
  const [isSubmitting, setIsSubmitting] = React.useState(false)



  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSubmitting(true)
    try {
      await onCreateReservation({
        guest: {
          full_name: newGuestName,
          email: newGuestEmail || `${newGuestName.toLowerCase().replace(/\s+/g, ".")}@example.com`,
          contact_number: newGuestPhone || "+1-555-0199",
          passport_or_cnic: newPassportOrCnic,
          nationality: newNationality,
          permanent_address: "123 Guest Way, City, State",
          vip_status: false,
        },
        reservation: {
          room_type_requested: newRoomType,
          booking_channel: newChannel,
          check_in_date: newCheckIn,
          check_out_date: newCheckOut,
          agreed_room_rate: Number(newRate),
          meal_plan: newMealPlan,
          deposit_amount: Number(newDeposit),
          deposit_payment_method: newPaymentMethod,
          special_requests: newSpecialRequests,
        },
      })
      onCloseNewModal?.()
      // reset form
      setNewGuestName("")
      setNewSpecialRequests("")
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleAmendSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!amendingRes) return
    setIsSubmitting(true)
    try {
      await onAmendReservation(amendingRes.id, {
        new_arrival_date: amendArrival,
        new_departure_date: amendDeparture,
        new_rate: Number(amendRate),
        reason: amendReason || "Guest requested schedule adjustment",
        supervisor_approval_name: "Front Desk Supervisor",
      })
      setAmendingRes(null)
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleCancelSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!cancellingRes) return
    setIsSubmitting(true)
    try {
      await onCancelReservation(cancellingRes.id, {
        reason: cancelReason || "Cancelled by guest request",
        cancellation_fee_applied: cancellationFee > 0,
        cancellation_fee_amount: Number(cancellationFee),
        supervisor_approval_name: "Front Office Manager",
      })
      setCancellingRes(null)
    } finally {
      setIsSubmitting(false)
    }
  }

  const getStatusBadge = (status: ReservationStatus) => {
    switch (status) {
      case "CONFIRMED":
        return <Badge className="bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/30">Confirmed</Badge>
      case "CHECKED_IN":
        return <Badge className="bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30">Checked In</Badge>
      case "CHECKED_OUT":
        return <Badge variant="secondary">Checked Out</Badge>
      case "CANCELLED":
        return <Badge variant="destructive">Cancelled</Badge>
      case "NO_SHOW":
        return <Badge className="bg-rose-500/20 text-rose-700 dark:text-rose-400">No Show</Badge>
      default:
        return <Badge variant="outline">{status}</Badge>
    }
  }



  // Table Columns Definition
  const columns = React.useMemo<ColumnDef<Reservation>[]>(
    () => [
      createSelectColumn<Reservation>(),
      {
        accessorKey: "booking_reference",
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Reference" />
        ),
        cell: ({ row }) => (
          <span className="font-mono font-semibold text-foreground">
            {row.getValue("booking_reference")}
          </span>
        ),
        enableSorting: true,
      },
      {
        id: "guest",
        accessorFn: (row) =>
          `${row.guest?.full_name || ""} ${row.guest?.rank_or_designation || ""} ${row.guest?.company_name || ""}`,
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Guest Name" />
        ),
        cell: ({ row }) => {
          const res = row.original
          return (
            <div>
              <div className="font-semibold text-foreground flex items-center gap-1.5">
                {res.guest?.full_name || "Guest Record"}
                {res.guest?.rank_or_designation && (
                  <span className="text-[10px] font-normal px-1.5 py-0.5 rounded bg-muted text-muted-foreground">
                    {res.guest.rank_or_designation}
                  </span>
                )}
              </div>
              <div className="text-[10px] text-muted-foreground flex items-center gap-1.5">
                <span>{res.guest?.contact_number || res.booking_channel}</span>
                {res.guest?.company_name && (
                  <span>&bull; {res.guest.company_name}</span>
                )}
              </div>
            </div>
          )
        },
        enableSorting: true,
      },
      {
        accessorKey: "room_type_requested",
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Room / Type" />
        ),
        cell: ({ row }) => {
          const res = row.original
          return (
            <div>
              <div className="font-medium text-foreground">
                {res.room_type_requested.replace(/_/g, " ")}
              </div>
              <div className="text-[10px] text-muted-foreground">
                {res.room?.room_number
                  ? `Assigned: Room ${res.room.room_number}`
                  : "Unassigned"}
              </div>
            </div>
          )
        },
        filterFn: (row, id, value: string[]) => {
          return value.includes(row.getValue(id))
        },
        enableSorting: true,
      },
      {
        accessorKey: "check_in_date",
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Stay Dates" />
        ),
        cell: ({ row }) => {
          const res = row.original
          return (
            <div>
              <div className="font-medium text-foreground">
                {res.check_in_date} &rarr; {res.check_out_date}
              </div>
              <div className="text-[10px] text-muted-foreground">
                {res.total_nights} Night{res.total_nights > 1 ? "s" : ""} &bull;{" "}
                {res.meal_plan}
              </div>
            </div>
          )
        },
        enableSorting: true,
      },
      {
        accessorKey: "agreed_room_rate",
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Rate" />
        ),
        cell: ({ row }) => {
          const res = row.original
          return (
            <div>
              <span className="font-medium text-foreground">
                {formatPKR(res.agreed_room_rate)}
              </span>
              <span className="text-[10px] text-muted-foreground block">
                Total: {formatPKR(res.total_accommodation_charge)}
              </span>
            </div>
          )
        },
        enableSorting: true,
      },
      {
        accessorKey: "deposit_amount",
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Deposit" />
        ),
        cell: ({ row }) => {
          const res = row.original
          return (
            <div>
              <span className="font-medium text-emerald-600 dark:text-emerald-400">
                {formatPKR(res.deposit_amount)}
              </span>
              <span className="text-[10px] text-muted-foreground block">
                {res.deposit_payment_method || "N/A"}
              </span>
            </div>
          )
        },
        enableSorting: true,
      },
      {
        accessorKey: "status",
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Status" />
        ),
        cell: ({ row }) => getStatusBadge(row.getValue("status")),
        filterFn: (row, id, value: string[]) => {
          return value.includes(row.getValue(id))
        },
        enableSorting: true,
      },
      {
        id: "actions",
        header: () => <span className="sr-only">Actions</span>,
        cell: ({ row }) => {
          const res = row.original
          return (
            <DataTableRowActions
              row={res}
              actions={[
                {
                  label: "Check-In (e-GRC)",
                  icon: FileCheck,
                  hidden: (r) => r.status !== "CONFIRMED",
                  onClick: (r) => onStartCheckIn(r),
                },
                {
                  label: "Edit Details",
                  icon: Edit,
                  onClick: (r) => {
                    if (onOpenEditReservation) {
                      onOpenEditReservation(r)
                    } else {
                      setAmendingRes(r)
                      setAmendArrival(r.check_in_date)
                      setAmendDeparture(r.check_out_date)
                      setAmendRate(r.agreed_room_rate)
                    }
                  },
                },
                {
                  label: "Mark as No-Show",
                  icon: UserX,
                  hidden: (r) => r.status !== "CONFIRMED",
                  onClick: (r) =>
                    onAmendReservation(r.id, {
                      new_status: "NO_SHOW",
                      reason: "Marked as No-Show by Front Desk Agent",
                    }),
                },
                {
                  label: "Reinstate Booking",
                  icon: RotateCcw,
                  hidden: (r) =>
                    r.status !== "NO_SHOW" && r.status !== "CANCELLED",
                  onClick: (r) =>
                    onAmendReservation(r.id, {
                      new_status: "CONFIRMED",
                      reason: "Reinstated back to Confirmed booking",
                    }),
                },
                {
                  label: "Cancel Reservation",
                  icon: XCircle,
                  variant: "destructive",
                  separator: true,
                  hidden: (r) => r.status !== "CONFIRMED",
                  onClick: (r) => {
                    setCancellingRes(r)
                    setCancelReason("Guest requested cancellation")
                    setCancellationFee(0)
                  },
                },
              ]}
            />
          )
        },
        enableSorting: false,
        enableHiding: false,
      },
    ],
    [
      onStartCheckIn,
      onOpenEditReservation,
      onAmendReservation,
    ]
  )

  // Dynamic Faceted Filters
  const facetedFilters: DataTableFacetedFilterConfig<Reservation>[] = [
    {
      columnId: "status",
      title: "Status",
      options: [
        { label: "Confirmed", value: "CONFIRMED" },
        { label: "Checked In", value: "CHECKED_IN" },
        { label: "Checked Out", value: "CHECKED_OUT" },
        { label: "Cancelled", value: "CANCELLED" },
        { label: "No Show", value: "NO_SHOW" },
      ],
    },
    {
      columnId: "room_type_requested",
      title: "Category",
      options: [
        { label: "Standard Single", value: "STANDARD_SINGLE" },
        { label: "Twin Room", value: "TWIN" },
        { label: "Deluxe Double", value: "DELUXE_DOUBLE" },
        { label: "Executive Suite", value: "EXECUTIVE_SUITE" },
      ],
    },
  ]

  // Floating Bulk Actions
  const bulkActions: DataTableBulkAction<Reservation>[] = [
    {
      label: "Export Selected (CSV)",
      icon: Download,
      onClick: (selected) => {
        const headers = [
          "Reference,Guest,Designation,Room Type,Check In,Check Out,Nights,Rate,Deposit,Status",
        ]
        const rows = selected.map(
          (r) =>
            `"${r.booking_reference}","${r.guest?.full_name || ""}","${r.guest?.rank_or_designation || ""}","${r.room_type_requested}","${r.check_in_date}","${r.check_out_date}",${r.total_nights},${r.agreed_room_rate},${r.deposit_amount},"${r.status}"`
        )
        const blob = new Blob([[headers, ...rows].join("\n")], {
          type: "text/csv;charset=utf-8;",
        })
        const url = URL.createObjectURL(blob)
        const link = document.createElement("a")
        link.href = url
        link.download = `reservations-ledger-${new Date().toISOString().slice(0, 10)}.csv`
        link.click()
      },
    },
    {
      label: "Mark as No-Show",
      icon: UserX,
      variant: "outline",
      onClick: async (selected) => {
        const confirmed = selected.filter((r) => r.status === "CONFIRMED")
        for (const res of confirmed) {
          await onAmendReservation(res.id, {
            new_status: "NO_SHOW",
            reason: "Bulk marked as No-Show via Ledger",
          })
        }
      },
    },
    {
      label: "Cancel Bookings",
      icon: XCircle,
      variant: "destructive",
      onClick: async (selected) => {
        const confirmed = selected.filter((r) => r.status === "CONFIRMED")
        for (const res of confirmed) {
          await onCancelReservation(res.id, {
            reason: "Bulk cancellation via Ledger",
            cancellation_fee_applied: false,
            cancellation_fee_amount: 0,
            supervisor_approval_name: "Front Office Manager",
          })
        }
      },
    },
  ]

  return (
    <div className="space-y-4">
      {/* Dynamic Data Table */}
      <Card className="p-4 rounded-3xl border shadow-xs bg-card">
        <DataTable
          columns={columns}
          data={reservations}
          searchPlaceholder="Search reference, guest name, contact, company..."
          facetedFilters={facetedFilters}
          bulkActions={bulkActions}
          toolbarActions={
            <Button
              onClick={onOpenNewModal}
              size="sm"
              className="h-8.5 gap-2 shadow-xs rounded-full font-medium text-xs px-3.5"
            >
              <PlusCircle className="size-3.5" />
              Create Reservation
            </Button>
          }
          onRowClick={(row) => onOpenEditReservation?.(row)}
          pageSize={10}
        />
      </Card>

      {/* CREATE RESERVATION MODAL */}
      <Dialog open={isNewModalOpen} onOpenChange={(open) => !open && onCloseNewModal?.()}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-lg font-heading">
              New Reservation Booking (Form 1)
            </DialogTitle>
            <DialogDescription className="text-xs">
              Record guest details, dates, requested room category, and advance deposit.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleCreateSubmit} className="space-y-4 pt-2">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="guestName" className="text-xs font-semibold">
                  Guest Full Name *
                </Label>
                <Input
                  id="guestName"
                  required
                  placeholder="e.g. Dr. Catherine Brooks"
                  value={newGuestName}
                  onChange={(e) => setNewGuestName(e.target.value)}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="guestPhone" className="text-xs font-semibold">
                  Contact Phone *
                </Label>
                <Input
                  id="guestPhone"
                  placeholder="+1-555-0144"
                  value={newGuestPhone}
                  onChange={(e) => setNewGuestPhone(e.target.value)}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="guestEmail" className="text-xs font-semibold">
                  Email Address
                </Label>
                <Input
                  id="guestEmail"
                  type="email"
                  placeholder="guest@example.com"
                  value={newGuestEmail}
                  onChange={(e) => setNewGuestEmail(e.target.value)}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="nationality" className="text-xs font-semibold">
                  Nationality / Passport
                </Label>
                <Input
                  id="nationality"
                  placeholder="United States"
                  value={newNationality}
                  onChange={(e) => setNewNationality(e.target.value)}
                />
              </div>

              <div className="space-y-1.5">
                <AppSelect
                  label="Room Category *"
                  value={newRoomType}
                  onValueChange={(val) => {
                    const roomType = val as RoomType
                    setNewRoomType(roomType)
                    if (roomType === "STANDARD_SINGLE") setNewRate(18000)
                    else if (roomType === "DELUXE_DOUBLE") setNewRate(28000)
                    else if (roomType === "EXECUTIVE_SUITE") setNewRate(55000)
                    else if (roomType === "TWIN") setNewRate(22000)
                  }}
                  options={roomTypeFormOptions}
                  triggerClassName="h-9"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="roomRate" className="text-xs font-semibold">
                  Agreed Room Rate (PKR/night) *
                </Label>
                <Input
                  id="roomRate"
                  type="number"
                  required
                  value={newRate}
                  onChange={(e) => setNewRate(Number(e.target.value))}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="checkInDate" className="text-xs font-semibold">
                  Arrival Date *
                </Label>
                <Input
                  id="checkInDate"
                  type="date"
                  required
                  value={newCheckIn}
                  onChange={(e) => setNewCheckIn(e.target.value)}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="checkOutDate" className="text-xs font-semibold">
                  Departure Date *
                </Label>
                <Input
                  id="checkOutDate"
                  type="date"
                  required
                  value={newCheckOut}
                  onChange={(e) => setNewCheckOut(e.target.value)}
                />
              </div>

              <div className="space-y-1.5">
                <AppSelect
                  label="Meal Plan"
                  value={newMealPlan}
                  onValueChange={(val) => setNewMealPlan(val as MealPlan)}
                  options={mealPlanFormOptions}
                  triggerClassName="h-9"
                />
              </div>

              <div className="space-y-1.5">
                <AppSelect
                  label="Booking Channel"
                  value={newChannel}
                  onValueChange={(val) => setNewChannel(val as BookingChannel)}
                  options={bookingChannelFormOptions}
                  triggerClassName="h-9"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="deposit" className="text-xs font-semibold">
                  Advance Deposit Amount (PKR)
                </Label>
                <Input
                  id="deposit"
                  type="number"
                  value={newDeposit}
                  onChange={(e) => setNewDeposit(Number(e.target.value))}
                />
              </div>

              <div className="space-y-1.5">
                <AppSelect
                  label="Deposit Payment Method"
                  value={newPaymentMethod}
                  onValueChange={(val) => setNewPaymentMethod(val as PaymentMethod)}
                  options={paymentMethodFormOptions}
                  triggerClassName="h-9"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="specialRequests" className="text-xs font-semibold">
                Special Requests & Preferences
              </Label>
              <Textarea
                id="specialRequests"
                rows={2}
                placeholder="High floor, quiet wing, feather pillows, late arrival..."
                value={newSpecialRequests}
                onChange={(e) => setNewSpecialRequests(e.target.value)}
              />
            </div>

            <DialogFooter className="pt-2">
              <Button type="button" variant="outline" onClick={onCloseNewModal} disabled={isSubmitting}>
                Cancel
              </Button>
              <Button type="submit" disabled={isSubmitting} className="gap-2">
                {isSubmitting ? "Generating Slip..." : "Confirm & Create Reservation"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* AMEND RESERVATION MODAL */}
      <Dialog open={!!amendingRes} onOpenChange={(open) => !open && setAmendingRes(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="text-base font-heading">
              Amend Reservation ({amendingRes?.booking_reference})
            </DialogTitle>
            <DialogDescription className="text-xs">
              Form 3 Reservation Amendment Slip. Modify dates or agreed room rate.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleAmendSubmit} className="space-y-3 pt-2">
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">New Arrival Date</Label>
              <Input
                type="date"
                required
                value={amendArrival}
                onChange={(e) => setAmendArrival(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">New Departure Date</Label>
              <Input
                type="date"
                required
                value={amendDeparture}
                onChange={(e) => setAmendDeparture(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">New Agreed Rate (PKR/night)</Label>
              <Input
                type="number"
                required
                value={amendRate}
                onChange={(e) => setAmendRate(Number(e.target.value))}
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Amendment Reason *</Label>
              <Input
                required
                placeholder="Guest requested extra day due to conference"
                value={amendReason}
                onChange={(e) => setAmendReason(e.target.value)}
              />
            </div>

            <DialogFooter className="pt-2">
              <Button type="button" variant="outline" onClick={() => setAmendingRes(null)} disabled={isSubmitting}>
                Back
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                Apply Amendment
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* CANCEL RESERVATION MODAL */}
      <Dialog open={!!cancellingRes} onOpenChange={(open) => !open && setCancellingRes(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="text-base font-heading text-destructive">
              Cancel Reservation ({cancellingRes?.booking_reference})
            </DialogTitle>
            <DialogDescription className="text-xs">
              Form 3 Cancellation Slip. Provide cancellation reason and optional fee.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleCancelSubmit} className="space-y-3 pt-2">
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Cancellation Reason *</Label>
              <Input
                required
                placeholder="Flight cancellation / change of travel plans"
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Cancellation Fee (PKR)</Label>
              <Input
                type="number"
                value={cancellationFee}
                onChange={(e) => setCancellationFee(Number(e.target.value))}
              />
            </div>

            <DialogFooter className="pt-2">
              <Button type="button" variant="outline" onClick={() => setCancellingRes(null)} disabled={isSubmitting}>
                Keep Reservation
              </Button>
              <Button type="submit" variant="destructive" disabled={isSubmitting}>
                Confirm Cancellation
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
