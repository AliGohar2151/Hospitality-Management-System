"use client"

import * as React from "react"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@workspace/ui/components/card"
import { Badge } from "@workspace/ui/components/badge"
import { Button } from "@workspace/ui/components/button"
import { Input } from "@workspace/ui/components/input"
import { Label } from "@workspace/ui/components/label"
import { Textarea } from "@workspace/ui/components/textarea"
import type {
  Reservation,
  ReservationStatus,
  Room,
  RoomType,
  MealPlan,
  BookingChannel,
  PaymentMethod,
} from "@workspace/types"
import { formatPKR } from "@/lib/utils/currency"
import { AppSelect, type SelectOption } from "@/components/shared/app-select"
import {
  ArrowLeft,
  Calendar,
  User,
  Phone,
  Mail,
  CreditCard,
  BedDouble,
  FileCheck,
  Check,
  XCircle,
  Clock,
  Sparkles,
  ShieldCheck,
  Shield,
  Briefcase,
  Building,
  Save,
  AlertCircle,
  Hash,
  Globe,
} from "lucide-react"

export interface ReservationFormPageProps {
  mode: "create" | "edit"
  reservation?: Reservation | null
  initialRoomId?: string
  initialCheckInDate?: string
  initialCheckOutDate?: string
  initialNights?: number
  rooms: Room[]
  returnViewLabel?: string
  onBack: () => void
  onSave: (payload: any) => Promise<void>
  onCancelReservation?: (id: string, reason: string) => Promise<void>
  onStartCheckIn?: (reservation: Reservation) => void
  onInspectEgrc?: (reservation: Reservation) => void
}

function addDays(dateStr: string, days: number): string {
  if (!dateStr) return ""
  try {
    const d = new Date(dateStr)
    if (isNaN(d.getTime())) return ""
    d.setDate(d.getDate() + days)
    return d.toISOString().slice(0, 10)
  } catch {
    return ""
  }
}

function calculateNights(checkIn: string, checkOut: string): number {
  if (!checkIn || !checkOut) return 1
  try {
    const d1 = new Date(checkIn)
    const d2 = new Date(checkOut)
    if (isNaN(d1.getTime()) || isNaN(d2.getTime())) return 1
    return Math.max(1, Math.round((d2.getTime() - d1.getTime()) / (1000 * 60 * 60 * 24)))
  } catch {
    return 1
  }
}

export function ReservationFormPage({
  mode,
  reservation,
  initialRoomId,
  initialCheckInDate,
  initialCheckOutDate,
  initialNights = 1,
  rooms,
  returnViewLabel = "Tape Chart",
  onBack,
  onSave,
  onCancelReservation,
  onStartCheckIn,
  onInspectEgrc,
}: ReservationFormPageProps) {
  const isEdit = mode === "edit" && !!reservation

  // Selected Room
  const defaultRoomId = isEdit
    ? reservation.assigned_room_id || "UNASSIGNED"
    : initialRoomId || "UNASSIGNED"
  const [assignedRoomId, setAssignedRoomId] = React.useState<string>(defaultRoomId)

  const selectedRoom = rooms.find((r) => r.id === assignedRoomId)

  // Room Type
  const defaultRoomType = isEdit
    ? reservation.room_type_requested
    : selectedRoom?.room_type || "STANDARD_SINGLE"
  const [roomType, setRoomType] = React.useState<RoomType>(defaultRoomType)

  // Guest Details
  const [title, setTitle] = React.useState(reservation?.guest?.title || "Mr.")
  const [guestName, setGuestName] = React.useState(reservation?.guest?.full_name || "")
  const [guestPhone, setGuestPhone] = React.useState(
    reservation?.guest?.contact_number || "+92-300-1234567"
  )
  const [guestEmail, setGuestEmail] = React.useState(reservation?.guest?.email || "")
  const [passportOrCnic, setPassportOrCnic] = React.useState(
    reservation?.guest?.passport_or_cnic || `PK-${Date.now().toString().slice(-6)}`
  )
  const [nationality, setNationality] = React.useState(
    reservation?.guest?.nationality || "Pakistani"
  )
  const [permanentAddress, setPermanentAddress] = React.useState(
    reservation?.guest?.permanent_address || "Islamabad, Pakistan"
  )
  const [rankOrDesignation, setRankOrDesignation] = React.useState(
    reservation?.guest?.rank_or_designation || ""
  )
  const [companyOrOrganization, setCompanyOrOrganization] = React.useState(
    reservation?.guest?.company_name || ""
  )
  const [bookedByName, setBookedByName] = React.useState(
    reservation?.booked_by_name || ""
  )
  const [bookerContact, setBookerContact] = React.useState(
    reservation?.booker_contact || ""
  )
  const [expectedArrivalTime, setExpectedArrivalTime] = React.useState(
    reservation?.expected_arrival_time || "14:00"
  )
  const [guaranteeType, setGuaranteeType] = React.useState<string>(
    reservation?.guarantee_type || "ADVANCE_DEPOSIT"
  )
  const [depositReceiptNo, setDepositReceiptNo] = React.useState(
    reservation?.deposit_receipt_no || ""
  )
  const [baseGatePass, setBaseGatePass] = React.useState(
    Boolean(reservation?.logistics_requirements?.includes("BASE_GATE_PASS"))
  )
  const [pickDropTransport, setPickDropTransport] = React.useState(
    Boolean(reservation?.logistics_requirements?.includes("PICK_DROP"))
  )
  const [earlyCheckIn, setEarlyCheckIn] = React.useState(
    Boolean(reservation?.logistics_requirements?.includes("EARLY_CHECKIN"))
  )
  const [extraBed, setExtraBed] = React.useState(
    Boolean(reservation?.logistics_requirements?.includes("EXTRA_BED"))
  )
  const [vipStatus, setVipStatus] = React.useState(Boolean(reservation?.guest?.vip_status))
  const [specialRequests, setSpecialRequests] = React.useState(
    reservation?.special_requests || ""
  )
  const [resStatus, setResStatus] = React.useState<ReservationStatus>(
    reservation?.status || "CONFIRMED"
  )

  // Dates & Duration
  const defaultCheckIn = isEdit
    ? reservation.check_in_date
    : initialCheckInDate || new Date().toISOString().slice(0, 10)
  const defaultNights = isEdit
    ? reservation.total_nights
    : initialNights || 1
  const defaultCheckOut = isEdit
    ? reservation.check_out_date
    : initialCheckOutDate || addDays(defaultCheckIn, defaultNights)

  const [checkInDate, setCheckInDate] = React.useState(defaultCheckIn)
  const [checkOutDate, setCheckOutDate] = React.useState(defaultCheckOut)
  const [adultsCount, setAdultsCount] = React.useState(reservation?.adults_count ?? 1)
  const [childrenCount, setChildrenCount] = React.useState(reservation?.children_count ?? 0)

  // Rate & Financials
  const defaultRate = isEdit
    ? reservation.agreed_room_rate
    : selectedRoom?.base_rate || 18000
  const [rate, setRate] = React.useState(defaultRate)
  const [mealPlan, setMealPlan] = React.useState<MealPlan>(reservation?.meal_plan || "EP")
  const [bookingChannel, setBookingChannel] = React.useState<BookingChannel>(
    reservation?.booking_channel || "DIRECT_WALK_IN"
  )
  const [depositAmount, setDepositAmount] = React.useState(reservation?.deposit_amount ?? 0)
  const [depositMethod, setDepositMethod] = React.useState<PaymentMethod>(
    (reservation?.deposit_payment_method as PaymentMethod) || "CASH"
  )

  // Amendment Reason (for Edit mode)
  const [amendReason, setAmendReason] = React.useState("")
  const [isSaving, setIsSaving] = React.useState(false)

  // When room selection changes in create mode, automatically update roomType & default base rate
  const handleRoomSelect = (roomId: string) => {
    setAssignedRoomId(roomId)
    if (roomId !== "UNASSIGNED") {
      const r = rooms.find((rm) => rm.id === roomId)
      if (r) {
        setRoomType(r.room_type)
        if (!isEdit) {
          setRate(r.base_rate)
        }
      }
    }
  }

  // Quick stay duration chip handler
  const setStayDuration = (nights: number) => {
    if (checkInDate) {
      setCheckOutDate(addDays(checkInDate, nights))
    }
  }

  const nights = calculateNights(checkInDate, checkOutDate)
  const totalAccommodation = rate * nights
  const balanceDue = Math.max(0, totalAccommodation - depositAmount)

  // Dropdown Options
  const roomOptions: SelectOption[] = [
    { value: "UNASSIGNED", label: "Auto / Unassigned (Assign at Check-in)" },
    ...rooms.map((r) => ({
      value: r.id,
      label: `Room ${r.room_number} • ${r.room_type.replace(/_/g, " ")} (Floor ${r.floor}) • ${formatPKR(r.base_rate)}/nt`,
    })),
  ]

  const roomTypeOptions: SelectOption[] = [
    { value: "STANDARD_SINGLE", label: "Standard Single" },
    { value: "DELUXE_DOUBLE", label: "Deluxe Double" },
    { value: "TWIN", label: "Twin Room" },
    { value: "EXECUTIVE_SUITE", label: "Executive Suite" },
  ]

  const mealPlanOptions: SelectOption[] = [
    { value: "EP", label: "EP • Room Only (European Plan)" },
    { value: "CP", label: "CP • Bed & Breakfast (Continental Plan)" },
    { value: "MAP", label: "MAP • Half Board (Breakfast + Dinner)" },
    { value: "AP", label: "AP • Full Board / All Inclusive" },
  ]

  const channelOptions: SelectOption[] = [
    { value: "DIRECT_WALK_IN", label: "Front Desk Walk-in" },
    { value: "PHONE", label: "Direct Phone Reservation" },
    { value: "EMAIL", label: "Direct Email Inquiry" },
    { value: "OFFICIAL_WEBSITE", label: "Hotel Web Booking Engine" },
    { value: "OTA", label: "OTA (Booking.com / Agoda)" },
  ]

  const guaranteeOptions: SelectOption[] = [
    { value: "ADVANCE_DEPOSIT", label: "Advance Deposit (PKR)" },
    { value: "OFFICIAL_LETTER_SIGNAL", label: "Official Letter / Signal (Official/Military Booking)" },
    { value: "CARD_GUARANTEE", label: "Credit Card Guarantee / Pre-Auth" },
  ]
  const paymentMethodOptions: SelectOption[] = [
    { value: "CASH", label: "Cash Currency (PKR)" },
    { value: "CREDIT_CARD", label: "Credit / Debit Card" },
    { value: "BANK_TRANSFER", label: "Online Bank Wire / Transfer" },
    { value: "CITY_LEDGER", label: "City Ledger (Direct Bill)" },
  ]

  const statusOptions: SelectOption[] = [
    { value: "CONFIRMED", label: "CONFIRMED" },
    { value: "CHECKED_IN", label: "CHECKED IN" },
    { value: "CHECKED_OUT", label: "CHECKED OUT" },
    { value: "CANCELLED", label: "CANCELLED" },
    { value: "NO_SHOW", label: "NO SHOW" },
  ]

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!guestName.trim()) return

    setIsSaving(true)
    const logisticsList = [
      baseGatePass && "BASE_GATE_PASS",
      pickDropTransport && "PICK_DROP",
      earlyCheckIn && "EARLY_CHECKIN",
      extraBed && "EXTRA_BED",
    ].filter(Boolean).join(",")

    try {
      if (isEdit && reservation) {
        // Edit / Amend payload
        await onSave({
          reservation_id: reservation.id,
          new_status: resStatus,
          new_assigned_room_id: assignedRoomId === "UNASSIGNED" ? null : assignedRoomId,
          new_arrival_date: checkInDate,
          new_departure_date: checkOutDate,
          new_room_type: roomType,
          new_rate: Number(rate),
          meal_plan: mealPlan,
          special_requests: specialRequests || null,
          expected_arrival_time: expectedArrivalTime,
          booked_by_name: bookedByName || null,
          booker_contact: bookerContact || null,
          logistics_requirements: logisticsList || null,
          guarantee_type: guaranteeType,
          deposit_receipt_no: depositReceiptNo || null,
          adults_count: adultsCount,
          children_count: childrenCount,
          reason: amendReason || "Reservation details modified from Reservation Form",
          processed_by_agent: "Front Desk Agent",
          supervisor_approval_name: "Duty Manager",
          guest_signature_present: true,
          guest: {
            full_name: guestName.trim(),
            contact_number: guestPhone || "+92-300-1234567",
            email: guestEmail || `${guestName.toLowerCase().replace(/\s+/g, ".")}@example.com`,
            passport_or_cnic: passportOrCnic,
            nationality,
            permanent_address: permanentAddress,
            company_name: companyOrOrganization || null,
            rank_or_designation: rankOrDesignation || null,
          },
        })
      } else {
        // Create payload
        await onSave({
          guest: {
            title,
            full_name: guestName.trim(),
            contact_number: guestPhone || "+92-300-1234567",
            email: guestEmail || `${guestName.toLowerCase().replace(/\s+/g, ".")}@example.com`,
            passport_or_cnic: passportOrCnic || `PK-${Date.now().toString().slice(-6)}`,
            nationality,
            permanent_address: permanentAddress,
            company_name: companyOrOrganization || null,
            rank_or_designation: rankOrDesignation || null,
            vip_status: vipStatus,
            special_notes: specialRequests || null,
          },
          assigned_room_id: assignedRoomId === "UNASSIGNED" ? null : assignedRoomId,
          room_type_requested: roomType,
          booking_channel: bookingChannel,
          check_in_date: checkInDate,
          check_out_date: checkOutDate,
          expected_arrival_time: expectedArrivalTime,
          booked_by_name: bookedByName || null,
          booker_contact: bookerContact || null,
          logistics_requirements: logisticsList || null,
          guarantee_type: guaranteeType,
          deposit_receipt_no: depositReceiptNo || null,
          agreed_room_rate: Number(rate),
          meal_plan: mealPlan,
          adults_count: adultsCount,
          children_count: childrenCount,
          deposit_amount: Number(depositAmount),
          deposit_payment_method: depositAmount > 0 ? depositMethod : null,
          special_requests: specialRequests || null,
          created_by_agent: "Front Desk Agent",
        })
      }
      onBack()
    } catch {
      // Handled by parent toast
    } finally {
      setIsSaving(false)
    }
  }

  const getStatusBadgeStyle = (st: ReservationStatus) => {
    switch (st) {
      case "CHECKED_IN":
        return "bg-emerald-500/15 border-emerald-500/30 text-emerald-700 dark:text-emerald-300"
      case "CONFIRMED":
        return "bg-sky-500/15 border-sky-500/30 text-sky-700 dark:text-sky-300"
      case "CANCELLED":
        return "bg-rose-500/15 border-rose-500/30 text-rose-700 dark:text-rose-300"
      case "NO_SHOW":
        return "bg-amber-500/15 border-amber-500/30 text-amber-700 dark:text-amber-300"
      case "CHECKED_OUT":
        return "bg-purple-500/15 border-purple-500/30 text-purple-700 dark:text-purple-300"
      default:
        return "bg-muted text-foreground"
    }
  }

  return (
    <div className="space-y-6">
      {/* Top Header & Navigation Bar */}
      <div className="rounded-2xl border bg-card/70 p-4 sm:p-5 backdrop-blur-sm shadow-xs space-y-3.5">
        {/* Navigation & Context Sub-Row */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/60 pb-3">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onBack}
            className="h-8 gap-1.5 px-3 -ml-1 text-xs font-semibold text-muted-foreground hover:text-foreground cursor-pointer rounded-full hover:bg-muted"
          >
            <ArrowLeft className="size-3.5" />
            <span>Back to {returnViewLabel}</span>
          </Button>

          <div className="flex items-center gap-3 text-xs text-muted-foreground">
            {isEdit ? (
              <>
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="size-3" />
                  Booked on <strong className="text-foreground font-medium">{reservation.booking_date}</strong>
                </span>
                <span className="text-border">&bull;</span>
                <span className="hidden sm:inline-flex items-center gap-1.5">
                  <User className="size-3" />
                  Agent: <strong className="text-foreground font-medium">{reservation.created_by_agent}</strong>
                </span>
              </>
            ) : (
              <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                <Sparkles className="size-3 text-primary" />
                AMSC Training Centre &bull; Room Reservation Form
              </span>
            )}
          </div>
        </div>

        {/* Main Entity Row: Title, Reference, Status & Primary Actions */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          {/* Left: Title + Reference + Status + Live Stay Chips */}
          <div className="space-y-1.5 min-w-0">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-lg sm:text-xl font-heading font-black tracking-tight text-foreground whitespace-nowrap">
                {isEdit ? "Reservation Details" : "New Guest Reservation"}
              </h1>

              {isEdit && (
                <span className="font-mono text-xs font-bold px-3 py-1 rounded-full bg-muted/80 text-foreground border border-border/80 tracking-wide select-all">
                  {reservation.booking_reference}
                </span>
              )}

              {isEdit ? (
                <div className="w-38 shrink-0">
                  <AppSelect
                    value={resStatus}
                    onValueChange={(val) => setResStatus(val as ReservationStatus)}
                    options={statusOptions}
                    size="sm"
                    triggerClassName={`h-8 text-xs font-bold rounded-full border shadow-2xs ${getStatusBadgeStyle(resStatus)}`}
                  />
                </div>
              ) : (
                <Badge variant="outline" className="text-xs font-semibold px-3 py-0.5 rounded-full border-primary/30 text-primary bg-primary/5">
                  AMSC &bull; Room Reservation
                </Badge>
              )}
            </div>

            {/* Live Subtitle Info Chips */}
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1.5 font-medium text-foreground">
                <User className="size-3.5 text-muted-foreground" />
                {guestName.trim() || "Guest Name Pending"}
              </span>
              <span className="text-border">&bull;</span>
              <span className="inline-flex items-center gap-1.5">
                <BedDouble className="size-3.5 text-muted-foreground" />
                {assignedRoomId && assignedRoomId !== "UNASSIGNED"
                  ? `Room ${rooms.find((r) => r.id === assignedRoomId)?.room_number || "Selected"}`
                  : "Unassigned Room"}
              </span>
              <span className="text-border">&bull;</span>
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="size-3.5 text-muted-foreground" />
                {nights} Night{nights > 1 ? "s" : ""} ({checkInDate} &rarr; {checkOutDate})
              </span>
            </div>
          </div>

          {/* Right: Action Buttons */}
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {isEdit && reservation.status === "CHECKED_IN" && onInspectEgrc && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => onInspectEgrc(reservation)}
                className="h-9 px-3.5 text-xs font-semibold gap-1.5 rounded-full border-emerald-500/40 text-emerald-700 dark:text-emerald-400 bg-emerald-500/10 hover:bg-emerald-500/20 hover:border-emerald-500/60 cursor-pointer shadow-2xs"
              >
                <FileCheck className="size-3.5 text-emerald-600 dark:text-emerald-400" />
                <span>View e-GRC Slip</span>
              </Button>
            )}

            {isEdit && reservation.status === "CONFIRMED" && onStartCheckIn && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => onStartCheckIn(reservation)}
                className="h-9 px-3.5 text-xs font-semibold gap-1.5 rounded-full border-emerald-500/40 text-emerald-700 dark:text-emerald-400 bg-emerald-500/10 hover:bg-emerald-500/20 hover:border-emerald-500/60 cursor-pointer shadow-2xs"
              >
                <FileCheck className="size-3.5 text-emerald-600 dark:text-emerald-400" />
                <span>e-GRC Check-In</span>
              </Button>
            )}

            {isEdit && reservation.status === "CONFIRMED" && onCancelReservation && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  const reason = window.prompt("Enter cancellation reason for guest records:")
                  if (reason) {
                    onCancelReservation(reservation.id, reason).then(() => onBack())
                  }
                }}
                className="h-9 px-3.5 text-xs font-semibold gap-1.5 rounded-full border-rose-500/30 text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 hover:border-rose-500/50 cursor-pointer"
              >
                <XCircle className="size-3.5 text-rose-500" />
                <span>Cancel Booking</span>
              </Button>
            )}

            <Button
              form="reservation-form"
              type="submit"
              disabled={isSaving || !guestName.trim()}
              className="h-9 px-4 text-xs font-bold gap-1.5 rounded-full cursor-pointer shadow-xs"
            >
              {isSaving ? (
                <>
                  <Clock className="size-3.5 animate-spin" />
                  <span>Saving...</span>
                </>
              ) : isEdit ? (
                <>
                  <Save className="size-3.5" />
                  <span>Save Changes</span>
                </>
              ) : (
                <>
                  <Check className="size-3.5" />
                  <span>Confirm Booking</span>
                </>
              )}
            </Button>
          </div>
        </div>
      </div>

      {/* Main Form & Summary Split Grid */}
      <form id="reservation-form" onSubmit={handleSubmit}>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
          {/* Main 2-Column Form Body (2/3 width) */}
          <div className="lg:col-span-2 space-y-6">
            {/* Card 1: Guest Profile Information */}
            <Card className="rounded-2xl shadow-xs overflow-hidden">
              <CardHeader className="py-3 px-5 bg-muted/20 border-b">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <User className="size-4 text-primary" />
                    <div>
                      <CardTitle className="text-sm font-semibold">1. Guest & Sponsoring Organization Information</CardTitle>
                      <CardDescription className="text-xs">
                        AMSC Training Centre &bull; Primary guest details, rank/title, and sponsoring directorate/company
                      </CardDescription>
                    </div>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="p-5 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                  {/* Salutation / Title */}
                  <div className="sm:col-span-1 space-y-1.5">
                    <Label className="text-xs font-semibold">Title</Label>
                    <AppSelect
                      value={title}
                      onValueChange={setTitle}
                      options={[
                        { value: "Mr.", label: "Mr." },
                        { value: "Ms.", label: "Ms." },
                        { value: "Mrs.", label: "Mrs." },
                        { value: "Dr.", label: "Dr." },
                        { value: "Engr.", label: "Engr." },
                        { value: "Prof.", label: "Prof." },
                        { value: "Wing Cmdr.", label: "Wing Cmdr." },
                        { value: "Sqn Ldr.", label: "Sqn Ldr." },
                        { value: "Major", label: "Major" },
                        { value: "Col.", label: "Col." },
                        { value: "Director", label: "Director" },
                      ]}
                      triggerClassName="h-9 text-xs rounded-xl bg-background"
                    />
                  </div>

                  {/* Full Name */}
                  <div className="sm:col-span-3 space-y-1.5">
                    <Label htmlFor="res-guest-name" className="text-xs font-semibold">
                      Full Name *
                    </Label>
                    <div className="relative">
                      <User className="absolute left-3 top-1/2 -translate-y-1/2 size-3.5 text-muted-foreground" />
                      <Input
                        id="res-guest-name"
                        required
                        placeholder="e.g. Tariq Mehmood"
                        value={guestName}
                        onChange={(e) => setGuestName(e.target.value)}
                        className="h-9 pl-9 text-xs rounded-xl bg-background"
                      />
                    </div>
                  </div>
                </div>

                
                {/* FO-02: Rank & Sponsoring Organization Row */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="res-rank" className="text-xs font-semibold flex items-center gap-1.5">
                      <Shield className="size-3.5 text-muted-foreground" />
                      Rank / Title / Service No.
                    </Label>
                    <Input
                      id="res-rank"
                      placeholder="e.g. Wg Cdr / PAF-12345 or Director Operations"
                      value={rankOrDesignation}
                      onChange={(e) => setRankOrDesignation(e.target.value)}
                      className="h-9 text-xs rounded-xl bg-background font-medium"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="res-company" className="text-xs font-semibold flex items-center gap-1.5">
                      <Building className="size-3.5 text-muted-foreground" />
                      Department / Directorate / Company (Sponsor)
                    </Label>
                    <Input
                      id="res-company"
                      placeholder="e.g. NASTP Kamra, PAC, Aviation Directorate"
                      value={companyOrOrganization}
                      onChange={(e) => setCompanyOrOrganization(e.target.value)}
                      className="h-9 text-xs rounded-xl bg-background font-medium"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Contact Phone */}
                  <div className="space-y-1.5">
                    <Label htmlFor="res-guest-phone" className="text-xs font-semibold">
                      Contact Phone *
                    </Label>
                    <div className="relative">
                      <Phone className="absolute left-3 top-1/2 -translate-y-1/2 size-3.5 text-muted-foreground" />
                      <Input
                        id="res-guest-phone"
                        required
                        placeholder="+92-300-1234567"
                        value={guestPhone}
                        onChange={(e) => setGuestPhone(e.target.value)}
                        className="h-9 pl-9 text-xs rounded-xl bg-background"
                      />
                    </div>
                  </div>

                  {/* Email */}
                  <div className="space-y-1.5">
                    <Label htmlFor="res-guest-email" className="text-xs font-semibold">
                      Email Address
                    </Label>
                    <div className="relative">
                      <Mail className="absolute left-3 top-1/2 -translate-y-1/2 size-3.5 text-muted-foreground" />
                      <Input
                        id="res-guest-email"
                        type="email"
                        placeholder="guest@example.com"
                        value={guestEmail}
                        onChange={(e) => setGuestEmail(e.target.value)}
                        className="h-9 pl-9 text-xs rounded-xl bg-background"
                      />
                    </div>
                  </div>
                </div>

                
                {/* FO-02: Booked By & Booker Contact */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-3 rounded-xl border bg-muted/20">
                  <div className="space-y-1.5">
                    <Label htmlFor="res-booked-by" className="text-xs font-semibold flex items-center gap-1.5">
                      <Briefcase className="size-3.5 text-muted-foreground" />
                      Booked By (Name & Designation)
                    </Label>
                    <Input
                      id="res-booked-by"
                      placeholder="e.g. Flt Lt Usman (Admin Officer)"
                      value={bookedByName}
                      onChange={(e) => setBookedByName(e.target.value)}
                      className="h-9 text-xs rounded-xl bg-background"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="res-booker-contact" className="text-xs font-semibold">
                      Booker Contact / Official Email
                    </Label>
                    <Input
                      id="res-booker-contact"
                      placeholder="e.g. admin.amsc@nastp.gov.pk / Ext 204"
                      value={bookerContact}
                      onChange={(e) => setBookerContact(e.target.value)}
                      className="h-9 text-xs rounded-xl bg-background"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* CNIC / Passport */}
                  <div className="space-y-1.5">
                    <Label htmlFor="res-cnic" className="text-xs font-semibold">
                      CNIC / Passport Number
                    </Label>
                    <div className="relative">
                      <Hash className="absolute left-3 top-1/2 -translate-y-1/2 size-3.5 text-muted-foreground" />
                      <Input
                        id="res-cnic"
                        placeholder="61101-1234567-1 or Passport #"
                        value={passportOrCnic}
                        onChange={(e) => setPassportOrCnic(e.target.value)}
                        className="h-9 pl-9 text-xs rounded-xl bg-background"
                      />
                    </div>
                  </div>

                  {/* Nationality */}
                  <div className="space-y-1.5">
                    <Label htmlFor="res-nationality" className="text-xs font-semibold">
                      Nationality
                    </Label>
                    <div className="relative">
                      <Globe className="absolute left-3 top-1/2 -translate-y-1/2 size-3.5 text-muted-foreground" />
                      <Input
                        id="res-nationality"
                        placeholder="Pakistani"
                        value={nationality}
                        onChange={(e) => setNationality(e.target.value)}
                        className="h-9 pl-9 text-xs rounded-xl bg-background"
                      />
                    </div>
                  </div>
                </div>

                {/* Permanent Address */}
                <div className="space-y-1.5">
                  <Label htmlFor="res-address" className="text-xs font-semibold">
                    Permanent Address / City
                  </Label>
                  <Input
                    id="res-address"
                    placeholder="e.g. House #14, Sector F-7/2, Islamabad, Pakistan"
                    value={permanentAddress}
                    onChange={(e) => setPermanentAddress(e.target.value)}
                    className="h-9 text-xs rounded-xl bg-background"
                  />
                </div>

                {/* VIP Status & Preferences */}
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pt-2">
                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      id="res-vip"
                      checked={vipStatus}
                      onChange={(e) => setVipStatus(e.target.checked)}
                      className="size-4 rounded text-primary focus:ring-primary cursor-pointer"
                    />
                    <Label htmlFor="res-vip" className="text-xs font-semibold cursor-pointer">
                      Flag as VIP Guest (Managerial Welcome & Amenities)
                    </Label>
                  </div>
                </div>

                {/* Special Requests */}
                <div className="space-y-1.5 pt-1">
                  <Label htmlFor="res-requests" className="text-xs font-semibold">
                    Special Requests / Dietary / Room Preferences
                  </Label>
                  <Textarea
                    id="res-requests"
                    rows={2}
                    placeholder="e.g. Non-smoking room, high floor, extra pillows, early check-in requested."
                    value={specialRequests}
                    onChange={(e) => setSpecialRequests(e.target.value)}
                    className="text-xs rounded-xl bg-background resize-none"
                  />
                </div>
              </CardContent>
            </Card>

            {/* Card 2: Stay Dates & Room Allocation */}
            <Card className="rounded-2xl shadow-xs overflow-hidden">
              <CardHeader className="py-3 px-5 bg-muted/20 border-b">
                <div className="flex items-center gap-2">
                  <BedDouble className="size-4 text-primary" />
                  <div>
                    <CardTitle className="text-sm font-semibold">2. Accommodation & Stay Schedule</CardTitle>
                    <CardDescription className="text-xs">
                      Check-in dates, duration of stay, room type, and specific room selection
                    </CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="p-5 space-y-4">
                {/* Specific Room Assignment Dropdown */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <Label className="text-xs font-semibold">Assigned Hotel Room</Label>
                    {selectedRoom && (
                      <span className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 font-mono">
                        Base Rate: {formatPKR(selectedRoom.base_rate)}/night
                      </span>
                    )}
                  </div>
                  <AppSelect
                    value={assignedRoomId}
                    onValueChange={handleRoomSelect}
                    options={roomOptions}
                    triggerClassName="h-9 text-xs rounded-xl bg-background"
                  />
                  <span className="text-[11px] text-muted-foreground block">
                    Selecting a specific room reserves it exclusively on the Front Office Tape Chart timeline.
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Requested Room Category */}
                  <div className="space-y-1.5">
                    <Label className="text-xs font-semibold">Room Category</Label>
                    <AppSelect
                      value={roomType}
                      onValueChange={(val) => setRoomType(val as RoomType)}
                      options={roomTypeOptions}
                      triggerClassName="h-9 text-xs rounded-xl bg-background"
                    />
                  </div>

                  {/* Booking Channel */}
                  <div className="space-y-1.5">
                    <Label className="text-xs font-semibold">Booking Source / Channel</Label>
                    <AppSelect
                      value={bookingChannel}
                      onValueChange={(val) => setBookingChannel(val as BookingChannel)}
                      options={channelOptions}
                      triggerClassName="h-9 text-xs rounded-xl bg-background"
                    />
                  </div>
                </div>

                {/* Stay Dates & Duration */}
                <div className="p-4 rounded-2xl border bg-muted/30 space-y-3.5">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {/* Check In Date */}
                    <div className="space-y-1.5">
                      <Label htmlFor="res-checkin" className="text-xs font-semibold flex items-center gap-1.5">
                        <Calendar className="size-3.5 text-muted-foreground" />
                        Check-In Date (Arrival) *
                      </Label>
                      <Input
                        id="res-checkin"
                        type="date"
                        required
                        value={checkInDate}
                        onChange={(e) => {
                          const val = e.target.value
                          setCheckInDate(val)
                          if (val && checkOutDate <= val) {
                            setCheckOutDate(addDays(val, 1))
                          }
                        }}
                        className="h-9 text-xs rounded-xl bg-background font-semibold"
                      />
                    </div>

                    {/* Check Out Date */}
                    <div className="space-y-1.5">
                      <Label htmlFor="res-checkout" className="text-xs font-semibold flex items-center gap-1.5">
                        <Calendar className="size-3.5 text-muted-foreground" />
                        Check-Out Date (Departure) *
                      </Label>
                      <Input
                        id="res-checkout"
                        type="date"
                        required
                        value={checkOutDate}
                        onChange={(e) => setCheckOutDate(e.target.value)}
                        className="h-9 text-xs rounded-xl bg-background font-semibold"
                      />
                    </div>
                  </div>

                  
                    {/* Expected Arrival Time */}
                    <div className="space-y-1.5 sm:col-span-2">
                      <Label htmlFor="res-arr-time" className="text-xs font-semibold flex items-center gap-1.5">
                        <Clock className="size-3.5 text-muted-foreground" />
                        Expected Arrival Time
                      </Label>
                      <Input
                        id="res-arr-time"
                        value={expectedArrivalTime}
                        onChange={(e) => setExpectedArrivalTime(e.target.value)}
                        placeholder="e.g. 14:00 (Standard Check-in) or 16:30"
                        className="h-9 text-xs rounded-xl bg-background font-mono"
                      />
                    </div>

                  {/* Quick Nights Chips */}
                  <div className="flex items-center justify-between gap-2 pt-1 flex-wrap">
                    <span className="text-xs font-semibold text-muted-foreground">
                      Stay Duration: <span className="text-primary font-bold">{nights} Night{nights > 1 ? "s" : ""}</span>
                    </span>
                    <div className="flex items-center gap-1.5">
                      {[1, 2, 3, 5, 7, 14].map((n) => (
                        <Button
                          key={n}
                          type="button"
                          variant={nights === n ? "default" : "outline"}
                          size="sm"
                          onClick={() => setStayDuration(n)}
                          className="h-7 px-3 text-xs rounded-full font-medium cursor-pointer"
                        >
                          {n} {n === 1 ? "nt" : "nts"}
                        </Button>
                      ))}
                    </div>
                  </div>
                </div>

                
                {/* FO-02: Special Instructions / Logistics Requirements */}
                <div className="space-y-2.5 rounded-xl border p-4 bg-muted/20">
                  <div className="text-xs font-bold text-foreground uppercase tracking-wide flex items-center gap-1.5">
                    <Shield className="size-3.5 text-primary" />
                    Special Instructions / Logistics Requirements
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
                    <label className="flex items-center gap-2 text-xs text-foreground cursor-pointer">
                      <input
                        type="checkbox"
                        checked={baseGatePass}
                        onChange={(e) => setBaseGatePass(e.target.checked)}
                        className="size-3.5 rounded text-primary"
                      />
                      <span>Base Gate Security Pass</span>
                    </label>

                    <label className="flex items-center gap-2 text-xs text-foreground cursor-pointer">
                      <input
                        type="checkbox"
                        checked={pickDropTransport}
                        onChange={(e) => setPickDropTransport(e.target.checked)}
                        className="size-3.5 rounded text-primary"
                      />
                      <span>Pick & Drop Transport</span>
                    </label>

                    <label className="flex items-center gap-2 text-xs text-foreground cursor-pointer">
                      <input
                        type="checkbox"
                        checked={earlyCheckIn}
                        onChange={(e) => setEarlyCheckIn(e.target.checked)}
                        className="size-3.5 rounded text-primary"
                      />
                      <span>Early Check-In</span>
                    </label>

                    <label className="flex items-center gap-2 text-xs text-foreground cursor-pointer">
                      <input
                        type="checkbox"
                        checked={extraBed}
                        onChange={(e) => setExtraBed(e.target.checked)}
                        className="size-3.5 rounded text-primary"
                      />
                      <span>Extra Bed</span>
                    </label>
                  </div>
                </div>

                {/* Occupancy Counts */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="res-adults" className="text-xs font-semibold">
                      Adults
                    </Label>
                    <Input
                      id="res-adults"
                      type="number"
                      min={1}
                      max={6}
                      value={adultsCount}
                      onChange={(e) => setAdultsCount(Math.max(1, Number(e.target.value)))}
                      className="h-9 text-xs rounded-xl bg-background"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="res-children" className="text-xs font-semibold">
                      Children
                    </Label>
                    <Input
                      id="res-children"
                      type="number"
                      min={0}
                      max={4}
                      value={childrenCount}
                      onChange={(e) => setChildrenCount(Math.max(0, Number(e.target.value)))}
                      className="h-9 text-xs rounded-xl bg-background"
                    />
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Card 3: Rates, Meal Plan & Financials */}
            <Card className="rounded-2xl shadow-xs overflow-hidden">
              <CardHeader className="py-3 px-5 bg-muted/20 border-b">
                <div className="flex items-center gap-2">
                  <CreditCard className="size-4 text-primary" />
                  <div>
                    <CardTitle className="text-sm font-semibold">3. Guarantee, Deposit & Office Processing</CardTitle>
                    <CardDescription className="text-xs">
                      Room tariffs, dining inclusion, and advance booking deposits
                    </CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="p-5 space-y-4">

                {/* FO-02 Guarantee Type & Receipt */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pb-3 border-b">
                  <div className="space-y-1.5">
                    <AppSelect
                      label="Reservation Guarantee Type"
                      value={guaranteeType}
                      onValueChange={setGuaranteeType}
                      options={guaranteeOptions}
                      triggerClassName="h-9 text-xs rounded-xl bg-background font-medium"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="res-rcpt" className="text-xs font-semibold">
                      Advance Receipt No. (If Pre-Deposited)
                    </Label>
                    <Input
                      id="res-rcpt"
                      value={depositReceiptNo}
                      onChange={(e) => setDepositReceiptNo(e.target.value)}
                      placeholder="e.g. REC-20261108-01"
                      className="h-9 text-xs rounded-xl bg-background font-mono"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Nightly Agreed Rate */}
                  <div className="space-y-1.5">
                    <Label htmlFor="res-rate" className="text-xs font-semibold">
                      Agreed Rate / Night (PKR) *
                    </Label>
                    <Input
                      id="res-rate"
                      type="number"
                      min={0}
                      step={500}
                      required
                      value={rate}
                      onChange={(e) => setRate(Math.max(0, Number(e.target.value)))}
                      className="h-9 text-xs rounded-xl bg-background font-mono font-bold"
                    />
                  </div>

                  {/* Meal Plan */}
                  <div className="space-y-1.5">
                    <Label className="text-xs font-semibold">Meal Plan</Label>
                    <AppSelect
                      value={mealPlan}
                      onValueChange={(val) => setMealPlan(val as MealPlan)}
                      options={mealPlanOptions}
                      triggerClassName="h-9 text-xs rounded-xl bg-background"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                  {/* Advance Deposit */}
                  <div className="space-y-1.5">
                    <Label htmlFor="res-deposit" className="text-xs font-semibold">
                      Advance Deposit Received (PKR)
                    </Label>
                    <Input
                      id="res-deposit"
                      type="number"
                      min={0}
                      step={500}
                      value={depositAmount}
                      onChange={(e) => setDepositAmount(Math.max(0, Number(e.target.value)))}
                      className="h-9 text-xs rounded-xl bg-background font-mono"
                    />
                  </div>

                  {/* Deposit Payment Method */}
                  <div className="space-y-1.5">
                    <Label className="text-xs font-semibold">Deposit Payment Method</Label>
                    <AppSelect
                      value={depositMethod}
                      onValueChange={(val) => setDepositMethod(val as PaymentMethod)}
                      options={paymentMethodOptions}
                      triggerClassName="h-9 text-xs rounded-xl bg-background"
                    />
                  </div>
                </div>

                {/* Edit Mode Amendment Reason */}
                {isEdit && (
                  <div className="space-y-1.5 pt-3 border-t">
                    <Label htmlFor="res-amend-reason" className="text-xs font-semibold text-primary">
                      Modification / Amendment Reason *
                    </Label>
                    <Input
                      id="res-amend-reason"
                      placeholder="e.g. Guest requested extension of stay / Room change"
                      value={amendReason}
                      onChange={(e) => setAmendReason(e.target.value)}
                      className="h-9 text-xs rounded-xl bg-background"
                    />
                    <span className="text-[10px] text-muted-foreground block">
                      This will be recorded on the official reservation amendment slip (Form 3).
                    </span>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Right Summary Sidebar (1/3 width, sticky) */}
          <div className="space-y-5 lg:sticky lg:top-4">
            <Card className="rounded-2xl border bg-card shadow-sm overflow-hidden">
              <CardHeader className="py-3 px-4 bg-muted/40 border-b">
                <CardTitle className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  Reservation Billing Summary
                </CardTitle>
              </CardHeader>
              <CardContent className="p-4 space-y-4 text-xs">
                {/* Stay badge overview */}
                <div className="p-3 rounded-xl bg-muted/50 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-foreground">
                      {selectedRoom ? `Room ${selectedRoom.room_number}` : "Room Unassigned"}
                    </span>
                    <Badge variant="outline" className="text-[10px] font-bold">
                      {roomType.replace(/_/g, " ")}
                    </Badge>
                  </div>
                  <div className="text-[11px] text-muted-foreground flex items-center justify-between">
                    <span>{checkInDate} &rarr; {checkOutDate}</span>
                    <span className="font-bold text-primary">{nights} Night{nights > 1 ? "s" : ""}</span>
                  </div>
                </div>

                {/* Financial Breakdown */}
                <div className="space-y-2 pt-1 border-t">
                  <div className="flex items-center justify-between text-muted-foreground">
                    <span>Nightly Tariff</span>
                    <span className="font-mono font-medium text-foreground">{formatPKR(rate)}</span>
                  </div>
                  <div className="flex items-center justify-between text-muted-foreground">
                    <span>Stay Duration</span>
                    <span className="font-medium text-foreground">{nights} night{nights > 1 ? "s" : ""}</span>
                  </div>
                  <div className="flex items-center justify-between text-muted-foreground">
                    <span>Meal Plan</span>
                    <span className="font-medium text-foreground">{mealPlan}</span>
                  </div>
                  <div className="flex items-center justify-between font-semibold text-foreground pt-1 border-t">
                    <span>Accommodation Total</span>
                    <span className="font-mono text-sm">{formatPKR(totalAccommodation)}</span>
                  </div>
                  {depositAmount > 0 && (
                    <div className="flex items-center justify-between text-emerald-600 dark:text-emerald-400 font-medium">
                      <span>Advance Deposit Paid</span>
                      <span className="font-mono">-{formatPKR(depositAmount)}</span>
                    </div>
                  )}
                </div>

                {/* Total Balance Due Banner */}
                <div className="p-3.5 rounded-xl bg-primary/10 border border-primary/20 space-y-1">
                  <span className="text-[10px] uppercase font-bold tracking-wider text-muted-foreground block">
                    Estimated Balance Due at Check-In
                  </span>
                  <div className="text-xl font-heading font-black text-primary font-mono">
                    {formatPKR(balanceDue)}
                  </div>
                </div>

                {/* Bottom Submit CTA */}
                <div className="pt-2 space-y-2">
                  <Button
                    type="submit"
                    disabled={isSaving || !guestName.trim()}
                    className="w-full rounded-full h-10 font-bold gap-1.5 shadow-sm cursor-pointer"
                  >
                    {isSaving ? (
                      <>
                        <Clock className="size-4 animate-spin" />
                        Saving...
                      </>
                    ) : isEdit ? (
                      <>
                        <Save className="size-4" />
                        Save Changes
                      </>
                    ) : (
                      <>
                        <Check className="size-4" />
                        Confirm Reservation
                      </>
                    )}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={onBack}
                    className="w-full rounded-full h-9 text-xs cursor-pointer"
                  >
                    Discard & Return
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* PMS System Info Card */}
            <div className="p-3.5 rounded-2xl border bg-muted/20 text-[11px] text-muted-foreground space-y-1.5">
              <div className="font-semibold text-foreground flex items-center gap-1.5">
                <ShieldCheck className="size-3.5 text-emerald-500" />
                Front Desk PMS Compliance
              </div>
              <p>
                Reservations are validated against live room availability. Confirmed reservations appear instantly on the Tape Chart and Ledger.
              </p>
            </div>
          </div>
        </div>
      </form>
    </div>
  )
}
