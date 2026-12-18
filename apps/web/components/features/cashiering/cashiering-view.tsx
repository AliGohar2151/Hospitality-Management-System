"use client"

import * as React from "react"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@workspace/ui/components/card"
import { Badge } from "@workspace/ui/components/badge"
import { Button } from "@workspace/ui/components/button"
import { Input } from "@workspace/ui/components/input"
import { Label } from "@workspace/ui/components/label"
import {
  Table,
  TableHeader,
  TableBody,
  TableHead,
  TableRow,
  TableCell,
} from "@workspace/ui/components/table"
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
import type { GuestFolio, FolioCategory, PaymentMethod, ShiftType } from "@workspace/types"
import {
  Receipt,
  PlusCircle,
  CreditCard,
  Banknote,
  MinusCircle,
  FileSpreadsheet,
  CheckCircle2,
  DollarSign,
  ArrowDownCircle,
  ArrowUpCircle,
  Lock,
} from "lucide-react"

interface CashieringViewProps {
  rooms: any[]
  currentFolio: GuestFolio | null
  onLoadFolioByRoom: (roomId: string) => void
  onPostCharge: (folioId: string, data: any) => Promise<void>
  onPostPayment: (folioId: string, data: any) => Promise<void>
  onSettleFolio: (folioId: string, data: any) => Promise<void>
  onPostPaidOut: (data: any) => Promise<void>
  onPostAllowance: (data: any) => Promise<void>
  onSubmitShiftReport: (data: any) => Promise<void>
}

export function CashieringView({
  rooms,
  currentFolio,
  onLoadFolioByRoom,
  onPostCharge,
  onPostPayment,
  onSettleFolio,
  onPostPaidOut,
  onPostAllowance,
  onSubmitShiftReport,
}: CashieringViewProps) {
  const chargeCategoryOptions: SelectOption[] = [
    { value: "FOOD_AND_BEVERAGE", label: "Food & Beverage (Restaurant / Room Service)" },
    { value: "LAUNDRY", label: "Valet & Laundry Service" },
    { value: "MISC_SERVICE", label: "Spa & Wellness" },
    { value: "TELEPHONE", label: "Business Center / Telephone" },
    { value: "ROOM_CHARGE", label: "Room Accommodation Adjustment" },
  ]

  const cashierPaymentOptions: SelectOption[] = [
    { value: "CREDIT_CARD", label: "Credit Card (Visa / Mastercard / Amex)" },
    { value: "CASH", label: "Cash Currency" },
    { value: "BANK_TRANSFER", label: "Bank Wire / Electronic Transfer" },
    { value: "COMPANY_ACCOUNT", label: "Direct Corporate Bill" },
  ]

  const [selectedRoomId, setSelectedRoomId] = React.useState<string>("")

  // Modal dialog states
  const [isChargeModalOpen, setIsChargeModalOpen] = React.useState(false)
  const [isPaymentModalOpen, setIsPaymentModalOpen] = React.useState(false)
  const [isPaidOutModalOpen, setIsPaidOutModalOpen] = React.useState(false)
  const [isAllowanceModalOpen, setIsAllowanceModalOpen] = React.useState(false)
  const [isShiftModalOpen, setIsShiftModalOpen] = React.useState(false)
  const [isSubmitting, setIsSubmitting] = React.useState(false)

  // Form states
  const [chargeCategory, setChargeCategory] = React.useState<FolioCategory>("FOOD_AND_BEVERAGE")
  const [chargeDesc, setChargeDesc] = React.useState("Room Service Order #412")
  const [chargeAmount, setChargeAmount] = React.useState(4500)

  const [paymentMethod, setPaymentMethod] = React.useState<PaymentMethod>("CREDIT_CARD")
  const [paymentAmount, setPaymentAmount] = React.useState(0)
  const [paymentRef, setPaymentRef] = React.useState("TXN-CARD-890")

  const [paidOutAmount, setPaidOutAmount] = React.useState(2500)
  const [paidOutReason, setPaidOutReason] = React.useState("Guest Taxi Dispatch cash advance")
  const [paidOutRecipient, setPaidOutRecipient] = React.useState("City Cab Driver #22")

  const [allowanceAmount, setAllowanceAmount] = React.useState(3000)
  const [allowanceCategory, setAllowanceCategory] = React.useState("SERVICE_RECOVERY")
  const [allowanceReason, setAllowanceReason] = React.useState("Late room make-up courtesy discount")

  const [shiftOpeningFloat, setShiftOpeningFloat] = React.useState(50000)
  const [shiftCashCollected, setShiftCashCollected] = React.useState(125000)
  const [shiftCreditCardReceipts, setShiftCreditCardReceipts] = React.useState(340000)
  const [shiftPaidOutTotal, setShiftPaidOutTotal] = React.useState(8500)

  // Occupied rooms that likely have folios
  const occupiedRooms = React.useMemo(() => {
    return rooms.filter((r) => r.pms_status === "OC" || r.pms_status === "OD")
  }, [rooms])

  React.useEffect(() => {
    if (occupiedRooms.length > 0 && !selectedRoomId) {
      setSelectedRoomId(occupiedRooms[0].id)
      onLoadFolioByRoom(occupiedRooms[0].id)
    }
  }, [occupiedRooms, selectedRoomId, onLoadFolioByRoom])

  const handleRoomChange = (roomId: string) => {
    setSelectedRoomId(roomId)
    onLoadFolioByRoom(roomId)
  }

  const handleChargeSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!currentFolio) return
    setIsSubmitting(true)
    try {
      await onPostCharge(currentFolio.id, {
        category: chargeCategory,
        description: chargeDesc,
        amount: Number(chargeAmount),
        cashier_id: "CASHIER-FO-01",
      })
      setIsChargeModalOpen(false)
    } finally {
      setIsSubmitting(false)
    }
  }

  const handlePaymentSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!currentFolio) return
    setIsSubmitting(true)
    try {
      await onPostPayment(currentFolio.id, {
        amount: Number(paymentAmount),
        payment_method: paymentMethod,
        voucher_reference: paymentRef,
        cashier_id: "CASHIER-FO-01",
      })
      setIsPaymentModalOpen(false)
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleSettleSubmit = async () => {
    if (!currentFolio) return
    if (currentFolio.outstanding_balance > 0) {
      alert(`Cannot settle folio with remaining balance due of ${formatPKR(currentFolio.outstanding_balance)}. Please post a payment first.`)
      return
    }
    setIsSubmitting(true)
    try {
      await onSettleFolio(currentFolio.id, {
        settled_by_cashier: "CASHIER-FO-01",
        settlement_method: "CREDIT_CARD",
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  const handlePaidOutSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!currentFolio) return
    setIsSubmitting(true)
    try {
      await onPostPaidOut({
        folio_id: currentFolio.id,
        room_id: currentFolio.room_id,
        amount: Number(paidOutAmount),
        paid_to_name: paidOutRecipient,
        reason: paidOutReason,
        issued_by_cashier: "CASHIER-FO-01",
      })
      setIsPaidOutModalOpen(false)
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleAllowanceSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!currentFolio) return
    setIsSubmitting(true)
    try {
      await onPostAllowance({
        folio_id: currentFolio.id,
        room_id: currentFolio.room_id,
        amount: Number(allowanceAmount),
        category: allowanceCategory,
        reason: allowanceReason,
        approved_by_supervisor: "FO_DUTY_MANAGER",
        authorized_by_cashier: "CASHIER-FO-01",
      })
      setIsAllowanceModalOpen(false)
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleShiftSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSubmitting(true)
    try {
      await onSubmitShiftReport({
        business_date: new Date().toISOString().slice(0, 10),
        shift: "MORNING" as ShiftType,
        cashier_name: "Front Desk Cashier #1",
        opening_float: Number(shiftOpeningFloat),
        cash_collected: Number(shiftCashCollected),
        credit_card_receipts: Number(shiftCreditCardReceipts),
        city_ledger_charges: 0,
        paid_out_total: Number(shiftPaidOutTotal),
        allowances_rebates_total: 0,
        actual_cash_counted: Number(shiftOpeningFloat) + Number(shiftCashCollected) - Number(shiftPaidOutTotal),
        supervisor_verification_name: "Duty Manager Verification",
      })
      setIsShiftModalOpen(false)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="space-y-6">
      {/* Folio Selector & Global Cashiering Actions */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3 w-64">
          <AppSelect
            value={selectedRoomId}
            onValueChange={handleRoomChange}
            placeholder="Select Occupied Room..."
            options={occupiedRooms.map((rm) => ({
              value: rm.id,
              label: `Room ${rm.room_number} • ${rm.room_type.replace("_", " ")}`,
            }))}
            triggerClassName="h-9"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            size="sm"
            onClick={() => setIsChargeModalOpen(true)}
            disabled={!currentFolio || currentFolio.status === "SETTLED"}
            className="gap-1.5 shadow-sm"
          >
            <PlusCircle className="size-4" />
            Post Charge
          </Button>

          <Button
            size="sm"
            variant="secondary"
            onClick={() => {
              setPaymentAmount(currentFolio ? currentFolio.outstanding_balance : 0)
              setIsPaymentModalOpen(true)
            }}
            disabled={!currentFolio || currentFolio.status === "SETTLED"}
            className="gap-1.5"
          >
            <CreditCard className="size-4" />
            Receive Payment
          </Button>

          <Button
            size="sm"
            variant="outline"
            onClick={() => setIsPaidOutModalOpen(true)}
            disabled={!currentFolio || currentFolio.status === "SETTLED"}
            className="gap-1.5"
          >
            <ArrowDownCircle className="size-4 text-amber-500" />
            Paid-Out (Form 3)
          </Button>

          <Button
            size="sm"
            variant="outline"
            onClick={() => setIsAllowanceModalOpen(true)}
            disabled={!currentFolio || currentFolio.status === "SETTLED"}
            className="gap-1.5"
          >
            <ArrowUpCircle className="size-4 text-emerald-500" />
            Allowance (Form 4)
          </Button>

          <Button
            size="sm"
            variant="ghost"
            onClick={() => setIsShiftModalOpen(true)}
            className="gap-1.5 text-xs"
          >
            <FileSpreadsheet className="size-4" />
            Shift Reconciliation
          </Button>
        </div>
      </div>

      {/* Folio Ledger Details */}
      {currentFolio ? (
        <div className="space-y-6">
          {/* Folio Header Card */}
          <Card>
            <CardHeader className="bg-muted/20 pb-4">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <Receipt className="size-5 text-primary" />
                    <CardTitle className="text-lg font-heading font-bold">
                      Master Guest Folio &bull; #{currentFolio.folio_number}
                    </CardTitle>
                    <Badge
                      className={
                        currentFolio.status === "SETTLED"
                          ? "bg-muted text-muted-foreground"
                          : "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30"
                      }
                    >
                      {currentFolio.status}
                    </Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Master Folio &bull; Room ID: {currentFolio.room_id}
                  </p>
                </div>

                {/* Balance Due Display */}
                <div className="flex items-center gap-4 border rounded-2xl p-3 bg-card shadow-sm">
                  <div className="text-right">
                    <span className="text-[10px] uppercase font-bold text-muted-foreground block">
                      Net Balance Due
                    </span>
                    <span className="text-2xl font-heading font-black text-foreground font-mono">
                      {formatPKR(currentFolio.outstanding_balance)}
                    </span>
                  </div>
                  {currentFolio.status === "OPEN" && currentFolio.outstanding_balance === 0 && (
                    <Button
                      size="sm"
                      onClick={handleSettleSubmit}
                      disabled={isSubmitting}
                      className="gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white"
                    >
                      <Lock className="size-3.5" />
                      Close & Settle Folio
                    </Button>
                  )}
                </div>
              </div>
            </CardHeader>

            <CardContent className="p-0">
              <Table className="text-xs">
                <TableHeader>
                  <TableRow className="bg-muted/30">
                    <TableHead className="font-semibold">Date & Time</TableHead>
                    <TableHead className="font-semibold">Voucher Ref</TableHead>
                    <TableHead className="font-semibold">Category</TableHead>
                    <TableHead className="font-semibold">Description</TableHead>
                    <TableHead className="font-semibold text-right">Debit (+)</TableHead>
                    <TableHead className="font-semibold text-right">Credit (-)</TableHead>
                    <TableHead className="font-semibold text-center">Cashier</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {(!currentFolio.transactions || currentFolio.transactions.length === 0) ? (
                    <TableRow>
                      <TableCell colSpan={7} className="h-24 text-center text-muted-foreground">
                        No transactions recorded on this folio yet.
                      </TableCell>
                    </TableRow>
                  ) : (
                    currentFolio.transactions.map((txn) => {
                      const isDebit = txn.type === "DEBIT"
                      return (
                        <TableRow key={txn.id} className="hover:bg-muted/20">
                          <TableCell className="font-mono text-muted-foreground">
                            {txn.date_time.slice(0, 16).replace("T", " ")}
                          </TableCell>
                          <TableCell className="font-mono font-medium">
                            {txn.voucher_reference || "AUTO-SYS"}
                          </TableCell>
                          <TableCell>
                            <Badge variant="outline" className="text-[10px]">
                              {txn.category.replace(/_/g, " ")}
                            </Badge>
                          </TableCell>
                          <TableCell className="font-medium text-foreground">
                            {txn.description}
                          </TableCell>
                          <TableCell className="text-right font-semibold text-foreground font-mono">
                            {isDebit ? formatPKR(txn.amount) : "-"}
                          </TableCell>
                          <TableCell className="text-right font-semibold text-emerald-600 dark:text-emerald-400 font-mono">
                            {!isDebit ? formatPKR(txn.amount) : "-"}
                          </TableCell>
                          <TableCell className="text-center font-mono text-[10px] text-muted-foreground">
                            {txn.cashier_id}
                          </TableCell>
                        </TableRow>
                      )
                    })
                  )}
                </TableBody>
              </Table>

              {/* Total Ledger Summary Footer */}
              <div className="flex items-center justify-end gap-8 px-6 py-4 border-t bg-muted/10 text-xs font-semibold">
                <div>
                  <span className="text-muted-foreground mr-2">Total Debits:</span>
                  <span className="text-foreground font-mono">{formatPKR(currentFolio.total_charges)}</span>
                </div>
                <div>
                  <span className="text-muted-foreground mr-2">Total Credits:</span>
                  <span className="text-emerald-600 dark:text-emerald-400 font-mono">
                    {formatPKR(currentFolio.total_credits)}
                  </span>
                </div>
                <div className="text-sm font-bold pl-4 border-l">
                  <span className="text-muted-foreground mr-2">Balance Due:</span>
                  <span className="text-foreground font-mono">{formatPKR(currentFolio.outstanding_balance)}</span>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      ) : (
        <Card className="p-8 text-center text-muted-foreground text-sm">
          Please select an occupied room above to inspect its active Front Desk Folio.
        </Card>
      )}

      {/* POST CHARGE MODAL */}
      <Dialog open={isChargeModalOpen} onOpenChange={setIsChargeModalOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="text-base font-heading">
              Post Departmental Charge to Folio
            </DialogTitle>
            <DialogDescription className="text-xs">
              Add debit charge for Food & Beverage, Laundry, Minibar, or Services.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleChargeSubmit} className="space-y-3 pt-2">
            <div className="space-y-1.5">
              <AppSelect
                label="Department Category *"
                value={chargeCategory}
                onValueChange={(val) => setChargeCategory(val as FolioCategory)}
                options={chargeCategoryOptions}
                triggerClassName="h-9"
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Item Description *</Label>
              <Input
                required
                value={chargeDesc}
                onChange={(e) => setChargeDesc(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Charge Amount (PKR) *</Label>
              <Input
                type="number"
                step="0.01"
                required
                value={chargeAmount}
                onChange={(e) => setChargeAmount(Number(e.target.value))}
              />
            </div>

            <DialogFooter className="pt-2">
              <Button type="button" variant="outline" onClick={() => setIsChargeModalOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                Post Charge
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* POST PAYMENT MODAL */}
      <Dialog open={isPaymentModalOpen} onOpenChange={setIsPaymentModalOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="text-base font-heading">
              Receive Guest Payment / Settlement
            </DialogTitle>
            <DialogDescription className="text-xs">
              Post credit payment against outstanding folio balance.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handlePaymentSubmit} className="space-y-3 pt-2">
            <div className="space-y-1.5">
              <AppSelect
                label="Payment Method *"
                value={paymentMethod}
                onValueChange={(val) => setPaymentMethod(val as PaymentMethod)}
                options={cashierPaymentOptions}
                triggerClassName="h-9"
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Payment Amount (PKR) *</Label>
              <Input
                type="number"
                step="0.01"
                required
                value={paymentAmount}
                onChange={(e) => setPaymentAmount(Number(e.target.value))}
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Transaction / Card Reference</Label>
              <Input
                value={paymentRef}
                onChange={(e) => setPaymentRef(e.target.value)}
              />
            </div>

            <DialogFooter className="pt-2">
              <Button type="button" variant="outline" onClick={() => setIsPaymentModalOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={isSubmitting} className="bg-emerald-600 hover:bg-emerald-700 text-white">
                Record Payment
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* PAID OUT VOUCHER MODAL (FORM 3) */}
      <Dialog open={isPaidOutModalOpen} onOpenChange={setIsPaidOutModalOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="text-base font-heading">
              Paid-Out Cash Voucher (Form 3)
            </DialogTitle>
            <DialogDescription className="text-xs">
              Disburse cash from Front Desk cash drawer on behalf of guest.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handlePaidOutSubmit} className="space-y-3 pt-2">
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Paid To (Vendor/Driver) *</Label>
              <Input
                required
                value={paidOutRecipient}
                onChange={(e) => setPaidOutRecipient(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Reason for Advance *</Label>
              <Input
                required
                value={paidOutReason}
                onChange={(e) => setPaidOutReason(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Paid-Out Amount (PKR) *</Label>
              <Input
                type="number"
                step="0.01"
                required
                value={paidOutAmount}
                onChange={(e) => setPaidOutAmount(Number(e.target.value))}
              />
            </div>

            <DialogFooter className="pt-2">
              <Button type="button" variant="outline" onClick={() => setIsPaidOutModalOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                Issue Paid-Out Voucher
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* ALLOWANCE / REBATE VOUCHER MODAL (FORM 4) */}
      <Dialog open={isAllowanceModalOpen} onOpenChange={setIsAllowanceModalOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="text-base font-heading">
              Allowance & Rebate Voucher (Form 4)
            </DialogTitle>
            <DialogDescription className="text-xs">
              Credit guest account for billing dispute, rate adjustment, or service recovery.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleAllowanceSubmit} className="space-y-3 pt-2">
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Reason / Description *</Label>
              <Input
                required
                value={allowanceReason}
                onChange={(e) => setAllowanceReason(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Allowance Credit Amount (PKR) *</Label>
              <Input
                type="number"
                step="0.01"
                required
                value={allowanceAmount}
                onChange={(e) => setAllowanceAmount(Number(e.target.value))}
              />
            </div>

            <DialogFooter className="pt-2">
              <Button type="button" variant="outline" onClick={() => setIsAllowanceModalOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                Authorize Allowance
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* CASHIER SHIFT RECONCILIATION MODAL (FORM 2) */}
      <Dialog open={isShiftModalOpen} onOpenChange={setIsShiftModalOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="text-base font-heading">
              Cashier Shift Reconciliation Report (Form 2)
            </DialogTitle>
            <DialogDescription className="text-xs">
              Reconcile shift drawer balance, credit card receipts, and paid-outs.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleShiftSubmit} className="space-y-3 pt-2">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label className="text-xs">Opening Float (PKR)</Label>
                <Input
                  type="number"
                  value={shiftOpeningFloat}
                  onChange={(e) => setShiftOpeningFloat(Number(e.target.value))}
                />
              </div>

              <div className="space-y-1">
                <Label className="text-xs">Cash Collected (PKR)</Label>
                <Input
                  type="number"
                  value={shiftCashCollected}
                  onChange={(e) => setShiftCashCollected(Number(e.target.value))}
                />
              </div>

              <div className="space-y-1">
                <Label className="text-xs">Credit Card Receipts (PKR)</Label>
                <Input
                  type="number"
                  value={shiftCreditCardReceipts}
                  onChange={(e) => setShiftCreditCardReceipts(Number(e.target.value))}
                />
              </div>

              <div className="space-y-1">
                <Label className="text-xs">Paid-Outs Total (PKR)</Label>
                <Input
                  type="number"
                  value={shiftPaidOutTotal}
                  onChange={(e) => setShiftPaidOutTotal(Number(e.target.value))}
                />
              </div>
            </div>

            <div className="p-3 rounded-xl border bg-muted/20 text-xs">
              <div className="flex justify-between font-bold text-foreground">
                <span>Calculated Shift Net Drawer:</span>
                <span className="font-mono">
                  {formatPKR(
                    Number(shiftOpeningFloat) +
                    Number(shiftCashCollected) -
                    Number(shiftPaidOutTotal)
                  )}
                </span>
              </div>
            </div>

            <DialogFooter className="pt-2">
              <Button type="button" variant="outline" onClick={() => setIsShiftModalOpen(false)}>
                Close
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                Submit Shift Handover
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
