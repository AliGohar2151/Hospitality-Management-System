"use client"

import * as React from "react"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@workspace/ui/components/dialog"
import { Button } from "@workspace/ui/components/button"
import { Input } from "@workspace/ui/components/input"
import { Label } from "@workspace/ui/components/label"
import { Badge } from "@workspace/ui/components/badge"
import { formatPKR } from "@/lib/utils/currency"
import { AppSelect, type SelectOption } from "@/components/shared/app-select"
import type { Reservation, Room, BillingArrangement } from "@workspace/types"
import {
  FileCheck,
  ShieldAlert,
  Key,
  CreditCard,
  User,
  Building,
  CheckCircle2,
  Calendar,
  Sparkles,
  Phone,
  Mail,
  PenTool,
} from "lucide-react"

interface CheckInModalProps {
  isOpen: boolean
  onClose: () => void
  reservation: Reservation | null
  availableRooms?: Room[]
  rooms?: Room[]
  onExecuteCheckIn: (payload: any) => Promise<any>
  onSuccess?: (completedData: any) => void
}

export function CheckInModal({
  isOpen,
  onClose,
  reservation,
  availableRooms = [],
  rooms = [],
  onExecuteCheckIn,
  onSuccess,
}: CheckInModalProps) {
  const billingOptions: SelectOption[] = [
    { value: "DIRECT_GUEST", label: "Direct Guest Settlement" },
    { value: "COMPANY_ACCOUNT", label: "Company Corporate Account" },
    { value: "OTA_PREPAID_VCC", label: "OTA Virtual Credit Card (Prepaid)" },
  ]

  // Form State
  const [selectedRoomId, setSelectedRoomId] = React.useState<string>("")
  const [guestName, setGuestName] = React.useState("")
  const [passportOrCnic, setPassportOrCnic] = React.useState("")
  const [phone, setPhone] = React.useState("")
  const [email, setEmail] = React.useState("")
  const [nationality, setNationality] = React.useState("Pakistani")
  const [rankOrDesignation, setRankOrDesignation] = React.useState("")
  const [companyName, setCompanyName] = React.useState("")
  const [purposeOfVisit, setPurposeOfVisit] = React.useState("OFFICIAL_DUTY")
  const [vehicleRegNo, setVehicleRegNo] = React.useState("")

  const [billingArrangement, setBillingArrangement] =
    React.useState<BillingArrangement>("DIRECT_GUEST")
  const [creditCardMasked, setCreditCardMasked] = React.useState("**** **** **** 4242")
  const [preAuthAmount, setPreAuthAmount] = React.useState<number>(15000)
  const [keyCardCode, setKeyCardCode] = React.useState("")
  const [issueKeyCard, setIssueKeyCard] = React.useState(true)

  const [inRoomSafeAck, setInRoomSafeAck] = React.useState(true)
  const [nonSmokingAck, setNonSmokingAck] = React.useState(true)
  const [acceptedTerms, setAcceptedTerms] = React.useState(true)
  const [digitalSignature, setDigitalSignature] = React.useState("")
  const [agentId, setAgentId] = React.useState("AGENT-FO-01")
  const [isSubmitting, setIsSubmitting] = React.useState(false)
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null)

  // Compute assignable rooms: combine rooms array or availableRooms
  const assignableRooms = React.useMemo(() => {
    const pool = rooms.length > 0 ? rooms : availableRooms
    if (pool.length === 0) return []

    // Allow rooms that are not occupied or OOO, or the room that is currently assigned to this reservation
    return pool.filter((r) => {
      if (reservation?.assigned_room_id && r.id === reservation.assigned_room_id) {
        return true
      }
      return r.pms_status !== "OC" && r.pms_status !== "OD" && r.pms_status !== "OOO"
    })
  }, [rooms, availableRooms, reservation])

  // Populate values when reservation changes or opens
  React.useEffect(() => {
    if (reservation) {
      setGuestName(reservation.guest?.full_name || "")
      setPassportOrCnic(reservation.guest?.passport_or_cnic || "")
      setPhone((reservation.guest as any)?.phone || reservation.guest?.contact_number || "")
      setEmail(reservation.guest?.email || "")
      setNationality(reservation.guest?.nationality || "Pakistani")
      setRankOrDesignation(reservation.guest?.rank_or_designation || "")
      setCompanyName(reservation.guest?.company_name || "")
      setDigitalSignature(reservation.guest?.full_name || "")

      // Default room selection: prefer assigned_room_id, otherwise first available
      if (reservation.assigned_room_id) {
        setSelectedRoomId(reservation.assigned_room_id)
      } else if (assignableRooms.length > 0) {
        setSelectedRoomId(assignableRooms[0]?.id || "")
      }

      setErrorMsg(null)
    }
  }, [reservation, assignableRooms])

  // Update default key card code when selected room changes
  React.useEffect(() => {
    if (selectedRoomId) {
      const rm = assignableRooms.find((r) => r.id === selectedRoomId)
      if (rm) {
        setKeyCardCode(`KEY-${rm.room_number}`)
      }
    }
  }, [selectedRoomId, assignableRooms])

  if (!reservation) return null

  const selectedRoom = assignableRooms.find((r) => r.id === selectedRoomId)
  const nightlyRate = selectedRoom?.base_rate || 0
  const estimatedStayTotal = nightlyRate * (reservation.total_nights || 1)
  const depositPaid = Number(reservation.deposit_amount) || 0

  const roomOptions: SelectOption[] = assignableRooms.map((rm) => {
    const isCurrentlyAssigned = rm.id === reservation.assigned_room_id
    const statusLabel = rm.pms_status === "VC" ? "Clean" : rm.pms_status
    return {
      value: rm.id,
      label: `Room ${rm.room_number} • ${rm.room_type.replace(/_/g, " ")} • Floor ${rm.floor} [${statusLabel}] - ${formatPKR(rm.base_rate)}/nt${
        isCurrentlyAssigned ? " ★ (Pre-Assigned)" : ""
      }`,
    }
  })

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedRoomId) {
      setErrorMsg("Please select an available room for check-in.")
      return
    }
    if (!acceptedTerms || !nonSmokingAck || !inRoomSafeAck) {
      setErrorMsg("All mandatory regulatory and hotel policy acknowledgments must be accepted.")
      return
    }

    setIsSubmitting(true)
    setErrorMsg(null)
    try {
      const payload = {
        reservation_id: reservation.id,
        room_id: selectedRoomId,
        assigned_room_id: selectedRoomId,
        billing_arrangement: billingArrangement,
        credit_card_type: "VISA",
        credit_card_masked: creditCardMasked,
        credit_card_expiry: "12/28",
        pre_auth_amount: Number(preAuthAmount),
        pre_auth_receipt_no: `AUTH-${Date.now().toString().slice(-6)}`,
        accepted_terms: acceptedTerms,
        in_room_safe_acknowledged: inRoomSafeAck,
        non_smoking_agreed: nonSmokingAck,
        guest_digital_signature: digitalSignature || guestName || "ELECTRONICALLY_SIGNED",
        processed_by_agent_id: agentId || "AGENT-FO-01",
        supervisor_verified_by: "DUTY_MANAGER",
        key_card_code: issueKeyCard ? keyCardCode : undefined,
        guest_name: guestName,
        passport_or_cnic: passportOrCnic,
        phone,
        email,
        nationality,
        rank_or_designation: rankOrDesignation,
        company_name: companyName,
        purpose_of_visit: purposeOfVisit,
        vehicle_registration_no: vehicleRegNo,
      }

      const result = await onExecuteCheckIn(payload)
      if (onSuccess) {
        onSuccess({
          ...payload,
          bookingReference: reservation.booking_reference,
          roomNumber: selectedRoom?.room_number || "",
          roomType: selectedRoom?.room_type || "",
          floor: selectedRoom?.floor,
          ratePerNight: nightlyRate,
          checkInDate: reservation.check_in_date,
          checkOutDate: reservation.check_out_date,
          totalNights: reservation.total_nights,
          arrivalDateTime: new Date().toISOString(),
          advanceDeposit: depositPaid,
          folioNumber: result?.folio?.folio_number,
          registrationId: result?.registration?.id,
        })
      }
      onClose()
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to execute check-in. Please review the details.")
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-2xl max-h-[92vh] overflow-y-auto p-0 border shadow-2xl">
        <DialogHeader className="p-6 border-b bg-muted/20">
          <div className="flex items-center justify-between">
            <div className="space-y-1">
              <DialogTitle className="text-xl font-heading flex items-center gap-2">
                <FileCheck className="size-5 text-emerald-600" />
                AMSC Training Centre &bull; Guest Registration Card
              </DialogTitle>
              <DialogDescription className="text-xs">
                NASTP Kamra &bull; Front Office Operations &bull; Guest Registration & License
              </DialogDescription>
            </div>
            <Badge variant="outline" className="font-mono text-xs px-2.5 py-1">
              {reservation.booking_reference}
            </Badge>
          </div>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {errorMsg && (
            <div className="p-3.5 rounded-xl border border-destructive/40 bg-destructive/10 text-destructive text-xs flex items-center gap-2">
              <ShieldAlert className="size-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Section 1: Guest Identity & Verification */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                <User className="size-3.5 text-primary" />
                1. Guest Identity Verification
              </Label>
              <Badge variant="secondary" className="text-[10px] uppercase font-mono">
                Mandatory Regulatory Record
              </Badge>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-2xl border bg-muted/20 p-4">
              <div className="space-y-1.5 sm:col-span-2">
                <Label className="text-xs font-semibold">Guest Full Name (Block Letters) *</Label>
                <Input
                  required
                  value={guestName}
                  onChange={(e) => setGuestName(e.target.value)}
                  placeholder="e.g. Robert Thorne"
                  className="h-9 text-xs font-medium"
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">Passport / CNIC Number *</Label>
                <Input
                  required
                  value={passportOrCnic}
                  onChange={(e) => setPassportOrCnic(e.target.value)}
                  placeholder="e.g. 42101-1234567-1 or A12345678"
                  className="h-9 text-xs font-mono"
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">Nationality</Label>
                <Input
                  value={nationality}
                  onChange={(e) => setNationality(e.target.value)}
                  placeholder="e.g. Pakistani"
                  className="h-9 text-xs"
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-semibold flex items-center gap-1">
                  <Phone className="size-3 text-muted-foreground" />
                  Mobile / Phone
                </Label>
                <Input
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+92 300 1234567"
                  className="h-9 text-xs"
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-semibold flex items-center gap-1">
                  <Mail className="size-3 text-muted-foreground" />
                  Email Address
                </Label>
                <Input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="guest@example.com"
                  className="h-9 text-xs"
                />
              </div>
            </div>
          </div>

          {/* Section 2: Room Allocation & Stay Duration */}
          <div className="space-y-3">
            <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
              <Building className="size-3.5 text-primary" />
              2. Room Assignment & Stay Details
            </Label>

            <div className="rounded-2xl border bg-muted/20 p-4 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between text-xs pb-3 border-b border-border/50 gap-2">
                <div>
                  <span className="text-muted-foreground block text-[11px]">Stay Schedule</span>
                  <span className="font-semibold text-foreground flex items-center gap-1.5 mt-0.5">
                    <Calendar className="size-3.5 text-primary" />
                    {reservation.check_in_date} &rarr; {reservation.check_out_date}
                    <Badge variant="outline" className="text-[10px] ml-1">
                      {reservation.total_nights} Nights
                    </Badge>
                  </span>
                </div>
                {depositPaid > 0 && (
                  <div className="text-left sm:text-right">
                    <span className="text-muted-foreground block text-[11px]">Advance Deposit on File</span>
                    <Badge variant="secondary" className="font-mono text-xs text-emerald-600 bg-emerald-500/10 mt-0.5">
                      +{formatPKR(depositPaid)} Credited to Folio
                    </Badge>
                  </div>
                )}
              </div>

              <div className="space-y-1.5">
                <AppSelect
                  label="Select Room to Allocate *"
                  value={selectedRoomId}
                  onValueChange={setSelectedRoomId}
                  placeholder="Choose ready room..."
                  options={roomOptions}
                  triggerClassName="h-10 text-xs font-medium"
                />
                {assignableRooms.length === 0 && (
                  <p className="text-xs text-destructive flex items-center gap-1 pt-1">
                    <ShieldAlert className="size-3.5" />
                    No ready rooms currently available in PMS. Inspect or prepare rooms first.
                  </p>
                )}
              </div>

              {selectedRoom && (
                <div className="flex items-center justify-between pt-2 text-xs bg-background/50 rounded-xl p-3 border border-border/40">
                  <div>
                    <span className="text-muted-foreground text-[11px] block">Nightly Tariff</span>
                    <span className="font-bold text-foreground">
                      {formatPKR(nightlyRate)} / night
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="text-muted-foreground text-[11px] block">Est. Room Charges ({reservation.total_nights} nts)</span>
                    <span className="font-bold text-foreground">
                      {formatPKR(estimatedStayTotal)}
                    </span>
                  </div>
                </div>
              )}
            </div>
          </div>

          
            {/* FO-01: Purpose of Visit & Vehicle Registration */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-2xl border bg-muted/20 p-4">
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">Purpose of Visit</Label>
                <select
                  value={purposeOfVisit}
                  onChange={(e) => setPurposeOfVisit(e.target.value)}
                  className="w-full h-9 rounded-xl border border-input bg-background px-3 text-xs font-medium text-foreground cursor-pointer shadow-2xs"
                >
                  <option value="TRAINING_COURSE">Training / Course</option>
                  <option value="OFFICIAL_DUTY">Official Duty / Mission</option>
                  <option value="CONFERENCE">Conference / Meeting</option>
                  <option value="OTHER">Other / Personal</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">Vehicle Registration No. (If Applicable)</Label>
                <Input
                  value={vehicleRegNo}
                  onChange={(e) => setVehicleRegNo(e.target.value)}
                  placeholder="e.g. ISB-ABC-1234 or Official Pool Car"
                  className="h-9 text-xs font-mono"
                />
              </div>
            </div>

          {/* Section 3: Billing Arrangement & Settlement Guarantee */}
          <div className="space-y-3">
            <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
              <CreditCard className="size-3.5 text-primary" />
              3. Billing Guarantee & Key Issuance
            </Label>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-2xl border bg-muted/20 p-4">
              <div className="space-y-1.5">
                <AppSelect
                  label="Billing Settlement Method"
                  value={billingArrangement}
                  onValueChange={(val) => setBillingArrangement(val as BillingArrangement)}
                  options={billingOptions}
                  triggerClassName="h-9"
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">Card Guarantee / Voucher Reference</Label>
                <Input
                  value={creditCardMasked}
                  onChange={(e) => setCreditCardMasked(e.target.value)}
                  placeholder="**** **** **** 4242"
                  className="h-9 text-xs font-mono"
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">Incidentals Pre-Auth Amount (PKR)</Label>
                <Input
                  type="number"
                  value={preAuthAmount}
                  onChange={(e) => setPreAuthAmount(Number(e.target.value))}
                  className="h-9 text-xs font-mono"
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <Label className="text-xs font-semibold">Key Card RFID Code</Label>
                  <label className="flex items-center gap-1 text-[11px] text-muted-foreground cursor-pointer">
                    <input
                      type="checkbox"
                      checked={issueKeyCard}
                      onChange={(e) => setIssueKeyCard(e.target.checked)}
                      className="rounded border-input text-primary size-3.5"
                    />
                    <span>Issue RFID Key</span>
                  </label>
                </div>
                <Input
                  disabled={!issueKeyCard}
                  value={keyCardCode}
                  onChange={(e) => setKeyCardCode(e.target.value)}
                  placeholder="e.g. KEY-101"
                  className="h-9 text-xs font-mono"
                />
              </div>
            </div>
          </div>

          {/* Section 4: Terms & Regulatory Acknowledgment */}
          <div className="space-y-2.5 rounded-2xl border p-4 bg-muted/20">
            <div className="text-xs font-bold text-foreground uppercase tracking-wide">
              Mandatory Legal & Safety Acknowledgment (Form 2 e-GRC)
            </div>

            <label className="flex items-start gap-2.5 text-xs text-muted-foreground cursor-pointer">
              <input
                type="checkbox"
                required
                checked={acceptedTerms}
                onChange={(e) => setAcceptedTerms(e.target.checked)}
                className="mt-0.5 rounded border-input size-4"
              />
              <span>
                Guest Undertaking: I hereby agree to abide by the rules and security regulations of AMSC Training Centre, NASTP Kamra. Check-out time is 12:00 Noon. The Management is not responsible for valuables not deposited in the Front Office safe locker.
              </span>
            </label>

            <label className="flex items-start gap-2.5 text-xs text-muted-foreground cursor-pointer">
              <input
                type="checkbox"
                required
                checked={nonSmokingAck}
                onChange={(e) => setNonSmokingAck(e.target.checked)}
                className="mt-0.5 rounded border-input size-4"
              />
              <span>
                Strict Non-Smoking Room Policy acknowledged (penalty restoration cleaning fee applies).
              </span>
            </label>

            <label className="flex items-start gap-2.5 text-xs text-muted-foreground cursor-pointer">
              <input
                type="checkbox"
                required
                checked={inRoomSafeAck}
                onChange={(e) => setInRoomSafeAck(e.target.checked)}
                className="mt-0.5 rounded border-input size-4"
              />
              <span>
                Availability of in-room electronic safe acknowledged for personal valuables.
              </span>
            </label>

            {/* Digital Signature Field */}
            <div className="pt-2 border-t space-y-1.5">
              <Label className="text-xs font-semibold flex items-center gap-1.5">
                <PenTool className="size-3 text-primary" />
                Guest Digital Signature / Verification String *
              </Label>
              <Input
                required
                value={digitalSignature}
                onChange={(e) => setDigitalSignature(e.target.value)}
                placeholder="Full name as digital signature"
                className="h-9 text-xs font-medium"
              />
              <p className="text-[10px] text-muted-foreground">
                Signing confirms acknowledgment of the above conditions and authorizes folio charges.
              </p>
            </div>
          </div>

          <DialogFooter className="p-0 pt-2 flex items-center justify-between">
            <Button type="button" variant="outline" onClick={onClose} disabled={isSubmitting}>
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={isSubmitting || assignableRooms.length === 0}
              className="gap-2 bg-emerald-600 hover:bg-emerald-700 text-white"
            >
              <CheckCircle2 className="size-4" />
              {isSubmitting ? "Executing e-GRC..." : "Complete Check-In & Issue e-GRC"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
