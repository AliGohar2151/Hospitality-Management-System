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
import { Badge } from "@workspace/ui/components/badge"
import { formatPKR } from "@/lib/utils/currency"
import {
  FileCheck,
  Printer,
  Building,
  Key,
  ShieldCheck,
  CreditCard,
  User,
  CheckCircle2,
  Car,
  Briefcase,
} from "lucide-react"

export interface EgrcCardData {
  id?: string
  registrationId?: string
  bookingReference: string
  guestName: string
  rankOrDesignation?: string
  organizationOrCompany?: string
  purposeOfVisit?: string
  vehicleRegistrationNo?: string
  passportOrCnic?: string
  phone?: string
  email?: string
  nationality?: string
  address?: string
  roomNumber: string
  roomType: string
  floor?: number
  ratePerNight: number
  checkInDate: string
  checkOutDate: string
  totalNights: number
  arrivalDateTime?: string
  billingArrangement: string
  creditCardMasked?: string
  preAuthAmount?: number
  advanceDeposit?: number
  folioNumber?: string
  keyCardCode?: string
  digitalSignature?: string
  agentId?: string
  supervisor?: string
  acceptedTerms?: boolean
  nonSmokingAgreed?: boolean
  inRoomSafeAck?: boolean
}

interface EgrcCardModalProps {
  isOpen: boolean
  onClose: () => void
  data: EgrcCardData | null
}

export function EgrcCardModal({ isOpen, onClose, data }: EgrcCardModalProps) {
  if (!data) return null

  const handlePrint = () => {
    window.print()
  }

  const arrivalStr = data.arrivalDateTime
    ? new Date(data.arrivalDateTime).toLocaleString("en-US", {
        dateStyle: "medium",
        timeStyle: "short",
      })
    : `${data.checkInDate} (Standard 14:00)`

  const formatPurpose = (p?: string) => {
    switch (p) {
      case "TRAINING_COURSE":
        return "Training / Course"
      case "OFFICIAL_DUTY":
        return "Official Duty / Mission"
      case "CONFERENCE":
        return "Conference / Meeting"
      case "OTHER":
        return "Other / Personal"
      default:
        return p || "Official Duty"
    }
  }

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-3xl max-h-[92vh] overflow-y-auto p-0 border shadow-2xl">
        <DialogHeader className="p-6 border-b bg-muted/20">
          <div className="flex items-center justify-between">
            <div className="space-y-1">
              <DialogTitle className="text-xl font-heading flex items-center gap-2">
                <FileCheck className="size-5 text-emerald-600" />
                AMSC Training Centre &bull; Guest Registration Card
              </DialogTitle>
              <DialogDescription className="text-xs">
                NASTP Kamra &bull; Front Office Operations &bull; Guest Registration Card
              </DialogDescription>
            </div>
            <div className="flex items-center gap-2">
              <Badge variant="outline" className="font-mono text-xs px-2.5 py-1">
                REF: {data.bookingReference}
              </Badge>
              <Button
                variant="outline"
                size="sm"
                onClick={handlePrint}
                className="gap-1.5 h-8 text-xs font-medium cursor-pointer"
              >
                <Printer className="size-3.5" />
                Print Registration Card
              </Button>
            </div>
          </div>
        </DialogHeader>

        {/* Printable Card Body */}
        <div className="p-6 sm:p-8 space-y-6 text-foreground print:p-0 print:m-0" id="egrc-printable-area">
          {/* Header Banner */}
          <div className="border-b pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold tracking-tight text-foreground uppercase">
                AMSC TRAINING CENTRE
              </h2>
              <p className="text-xs text-muted-foreground font-medium">
                NASTP Kamra &bull; Front Office Operations &bull; Guest Registration Card
              </p>
            </div>
            <div className="text-left sm:text-right space-y-0.5">
              <div className="text-xs font-mono font-bold text-emerald-600">
                REG NO. #{data.registrationId ? data.registrationId.slice(0, 10).toUpperCase() : `FO01-${data.bookingReference}`}
              </div>
              <div className="text-xs text-muted-foreground">
                Folio: <span className="font-mono font-medium text-foreground">{data.folioNumber || "PENDING"}</span>
              </div>
            </div>
          </div>

          {/* Section 1: Guest Personal Details */}
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-2 flex items-center gap-1.5">
              <User className="size-3.5 text-primary" />
              1. Guest Personal Details
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 rounded-xl border bg-card p-4 text-xs">
              <div>
                <span className="text-muted-foreground block text-[11px]">Guest Full Name (Block Letters)</span>
                <span className="font-bold text-foreground text-sm uppercase">{data.guestName}</span>
              </div>
              <div>
                <span className="text-muted-foreground block text-[11px]">Rank / Designation</span>
                <span className="font-semibold text-foreground">
                  {data.rankOrDesignation || "Guest / Participant"}
                </span>
              </div>
              <div>
                <span className="text-muted-foreground block text-[11px]">Organization / Unit / Company</span>
                <span className="font-semibold text-foreground">
                  {data.organizationOrCompany || "NASTP Kamra / Sponsoring Unit"}
                </span>
              </div>
              <div>
                <span className="text-muted-foreground block text-[11px]">CNIC / Passport Number</span>
                <span className="font-mono font-semibold text-foreground">
                  {data.passportOrCnic || "VERIFIED ON ARRIVAL"}
                </span>
              </div>
              <div>
                <span className="text-muted-foreground block text-[11px]">Nationality</span>
                <span className="font-medium text-foreground">{data.nationality || "Pakistani"}</span>
              </div>
              <div>
                <span className="text-muted-foreground block text-[11px]">Contact / Mobile Number</span>
                <span className="font-medium text-foreground">{data.phone || "Not Provided"}</span>
              </div>
              <div className="sm:col-span-2">
                <span className="text-muted-foreground block text-[11px]">Email Address</span>
                <span className="font-medium text-foreground">{data.email || "Not Provided"}</span>
              </div>
              <div>
                <span className="text-muted-foreground block text-[11px]">Permanent / Official Residential Address</span>
                <span className="font-medium text-foreground">{data.address || "On File in Records"}</span>
              </div>
            </div>
          </div>

          {/* Section 2: Stay & Accommodation Particulars */}
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-2 flex items-center gap-1.5">
              <Building className="size-3.5 text-primary" />
              2. Stay & Accommodation Particulars
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 rounded-xl border bg-card p-4 text-xs">
              <div>
                <span className="text-muted-foreground block text-[11px]">Assigned Room</span>
                <span className="font-bold text-base text-primary">
                  Room {data.roomNumber}
                </span>
                {data.floor && (
                  <span className="text-[10px] text-muted-foreground block">Floor {data.floor}</span>
                )}
              </div>
              <div>
                <span className="text-muted-foreground block text-[11px]">Room Type</span>
                <span className="font-medium text-foreground capitalize">
                  {data.roomType.replace(/_/g, " ").toLowerCase()}
                </span>
              </div>
              <div>
                <span className="text-muted-foreground block text-[11px]">Room Tariff / Rate</span>
                <span className="font-bold text-foreground">
                  {formatPKR(data.ratePerNight)}
                  <span className="text-[10px] font-normal text-muted-foreground">/nt</span>
                </span>
              </div>
              <div>
                <span className="text-muted-foreground block text-[11px]">Stay Duration</span>
                <span className="font-bold text-foreground">{data.totalNights} Nights</span>
              </div>
              <div className="col-span-2 pt-2 border-t">
                <span className="text-muted-foreground block text-[11px]">Check-In Date & Time</span>
                <span className="font-medium text-foreground">{arrivalStr}</span>
              </div>
              <div className="col-span-2 pt-2 border-t">
                <span className="text-muted-foreground block text-[11px]">Expected Check-Out</span>
                <span className="font-medium text-foreground">
                  {data.checkOutDate} &bull; 12:00 Noon
                </span>
              </div>
              <div className="col-span-2 pt-2 border-t">
                <span className="text-muted-foreground block text-[11px]">Purpose of Visit</span>
                <Badge variant="secondary" className="font-medium text-xs mt-0.5">
                  {formatPurpose(data.purposeOfVisit)}
                </Badge>
              </div>
              <div className="col-span-2 pt-2 border-t">
                <span className="text-muted-foreground block text-[11px]">Vehicle Registration No.</span>
                <span className="font-mono font-medium text-foreground">
                  {data.vehicleRegistrationNo || "None / Official Transport"}
                </span>
              </div>
            </div>
          </div>

          {/* Section 3: Settlement & Verification */}
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-2 flex items-center gap-1.5">
              <CreditCard className="size-3.5 text-primary" />
              3. Settlement & Verification
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 rounded-xl border bg-card p-4 text-xs">
              <div>
                <span className="text-muted-foreground block text-[11px]">Mode of Payment</span>
                <span className="font-semibold text-foreground capitalize">
                  {data.billingArrangement.replace(/_/g, " ").toLowerCase()}
                </span>
              </div>
              <div>
                <span className="text-muted-foreground block text-[11px]">Card / Voucher Ref</span>
                <span className="font-mono text-foreground font-medium">
                  {data.creditCardMasked || "Guaranteed / Cash"}
                </span>
              </div>
              <div>
                <span className="text-muted-foreground block text-[11px]">Incidentals Pre-Auth</span>
                <span className="font-semibold text-foreground">
                  {formatPKR(data.preAuthAmount ?? 0)}
                </span>
              </div>
              {data.advanceDeposit !== undefined && data.advanceDeposit > 0 && (
                <div className="sm:col-span-3 pt-2 border-t flex items-center justify-between text-xs">
                  <span className="text-muted-foreground">Advance Deposit Credited:</span>
                  <Badge variant="secondary" className="font-mono text-xs text-emerald-600 bg-emerald-500/10">
                    +{formatPKR(data.advanceDeposit)}
                  </Badge>
                </div>
              )}
            </div>
          </div>

          {/* Key Card Issuance */}
          <div className="flex items-center justify-between rounded-xl border bg-card p-4 text-xs">
            <div className="flex items-center gap-3">
              <div className="size-9 rounded-xl bg-emerald-500/10 text-emerald-600 flex items-center justify-center">
                <Key className="size-4" />
              </div>
              <div>
                <div className="font-bold text-foreground">
                  RFID Key Card Issued: {data.keyCardCode || `KEY-${data.roomNumber}`}
                </div>
                <div className="text-[11px] text-muted-foreground">
                  Room Key Access Validated through {data.checkOutDate} 12:00 Noon
                </div>
              </div>
            </div>
            <Badge variant="outline" className="text-emerald-600 border-emerald-500/30 bg-emerald-500/5">
              <CheckCircle2 className="size-3 mr-1" />
              Verified & Issued
            </Badge>
          </div>

          {/* Guest Undertaking (Verbatim Form FO-01) */}
          <div className="rounded-xl border border-muted/80 bg-muted/20 p-4 text-xs text-muted-foreground space-y-1.5">
            <div className="font-bold text-foreground uppercase tracking-wide text-[11px]">
              Guest Undertaking
            </div>
            <p className="italic text-foreground">
              "I hereby agree to abide by the rules and security regulations of AMSC Training Centre, NASTP Kamra. Check-out time is 12:00 Noon. The Management is not responsible for valuables not deposited in the Front Office safe locker."
            </p>
          </div>

          {/* Signatures Row */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
            <div className="rounded-xl border p-3 bg-muted/10 space-y-1.5">
              <span className="text-[10px] text-muted-foreground uppercase font-bold tracking-wider block">
                Guest Signature
              </span>
              <div className="h-12 border rounded-lg bg-background flex flex-col items-center justify-center px-2 font-serif text-xs font-bold text-primary border-dashed">
                {data.digitalSignature || data.guestName}
              </div>
            </div>

            <div className="rounded-xl border p-3 bg-muted/10 space-y-1.5">
              <span className="text-[10px] text-muted-foreground uppercase font-bold tracking-wider block">
                Front Desk Officer ID
              </span>
              <div className="h-12 border rounded-lg bg-background flex flex-col items-center justify-center px-2 font-mono text-xs font-semibold text-foreground border-dashed">
                {data.agentId || "AGENT-FO-01"}
              </div>
            </div>

            <div className="rounded-xl border p-3 bg-muted/10 space-y-1.5">
              <span className="text-[10px] text-muted-foreground uppercase font-bold tracking-wider block">
                Duty Manager Authorization
              </span>
              <div className="h-12 border rounded-lg bg-background flex flex-col items-center justify-center px-2 text-xs font-medium text-emerald-600 border-dashed">
                {data.supervisor || "Duty Manager / OIC"}
              </div>
            </div>
          </div>
        </div>

        <DialogFooter className="p-4 border-t bg-muted/20 flex items-center justify-between">
          <Button variant="outline" size="sm" onClick={onClose}>
            Close
          </Button>
          <Button
            size="sm"
            onClick={handlePrint}
            className="gap-2 bg-emerald-600 hover:bg-emerald-700 text-white"
          >
            <Printer className="size-4" />
            Print Registration Card
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
