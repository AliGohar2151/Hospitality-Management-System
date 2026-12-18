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
import { Textarea } from "@workspace/ui/components/textarea"
import { Badge } from "@workspace/ui/components/badge"
import { AppSelect, type SelectOption } from "@/components/shared/app-select"
import type { PosOrder, PosOrderType, PosPaymentMethod, Room } from "@workspace/types"
import {
  formatPosPrice,
  ORDER_TYPE_LABELS,
  PAYMENT_METHOD_LABELS,
  USD_EXCHANGE_RATE,
  type PosCurrency,
} from "./pos-utils"
import {
  Banknote,
  CreditCard,
  Smartphone,
  BedDouble,
  CheckCircle2,
  Printer,
  Flame,
  StickyNote,
} from "lucide-react"

// ==========================================
// 1. KITCHEN NOTE MODAL
// ==========================================

interface KitchenNoteModalProps {
  isOpen: boolean
  itemName: string
  initialNote: string
  onClose: () => void
  onSave: (note: string) => void
}

const QUICK_NOTES = [
  "Less spicy",
  "Extra spicy",
  "No onions",
  "Well done",
  "No ice",
  "Extra raita",
]

export function KitchenNoteModal({
  isOpen,
  itemName,
  initialNote,
  onClose,
  onSave,
}: KitchenNoteModalProps) {
  const [note, setNote] = React.useState(initialNote)

  React.useEffect(() => {
    if (isOpen) {
      setNote(initialNote)
    }
  }, [isOpen, initialNote])

  const appendQuick = (text: string) => {
    setNote((prev) => (prev.trim() ? `${prev.trim()}, ${text}` : text))
  }

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-md rounded-3xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-base font-bold">
            <StickyNote className="size-4 text-amber-500" />
            Kitchen Modifier / Note
          </DialogTitle>
          <DialogDescription className="text-xs text-primary font-semibold">
            {itemName}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="flex flex-wrap gap-1.5">
            {QUICK_NOTES.map((qn) => (
              <Button
                key={qn}
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => appendQuick(qn)}
                className="h-7 px-3 text-xs rounded-full cursor-pointer"
              >
                {qn}
              </Button>
            ))}
          </div>

          <Textarea
            rows={3}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Enter special instructions for the kitchen..."
            className="rounded-2xl text-xs"
          />
        </div>

        <DialogFooter className="gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            className="rounded-full cursor-pointer"
          >
            Cancel
          </Button>
          <Button
            type="button"
            onClick={() => {
              onSave(note.trim())
              onClose()
            }}
            className="rounded-full cursor-pointer"
          >
            Save Note
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

// ==========================================
// 2. CHECKOUT & PAYMENT MODAL
// ==========================================

interface CheckoutModalProps {
  isOpen: boolean
  currency: PosCurrency
  orderType: PosOrderType
  tableNumber?: number | null
  selectedRoomId: string
  guestName: string
  grandTotalPkr: number
  occupiedRooms: Room[]
  isSubmitting: boolean
  onClose: () => void
  onConfirm: (payload: {
    payment_method: Exclude<PosPaymentMethod, "UNPAID">
    amount_tendered?: number
    room_id?: string | null
  }) => Promise<void>
}

export function CheckoutModal({
  isOpen,
  currency,
  orderType,
  tableNumber,
  selectedRoomId,
  guestName,
  grandTotalPkr,
  occupiedRooms,
  isSubmitting,
  onClose,
  onConfirm,
}: CheckoutModalProps) {
  const [paymentMethod, setPaymentMethod] = React.useState<
    Exclude<PosPaymentMethod, "UNPAID">
  >(orderType === "ROOM_SERVICE" ? "ROOM_CHARGE" : "CASH")
  const [splitGuests, setSplitGuests] = React.useState(1)
  const [tenderedInput, setTenderedInput] = React.useState("")
  const [chargeRoomId, setChargeRoomId] = React.useState(selectedRoomId || "")

  React.useEffect(() => {
    if (isOpen) {
      const defaultMethod = orderType === "ROOM_SERVICE" ? "ROOM_CHARGE" : "CASH"
      setPaymentMethod(defaultMethod)
      setSplitGuests(1)
      setTenderedInput(
        currency === "USD"
          ? (grandTotalPkr / USD_EXCHANGE_RATE).toFixed(2)
          : String(Math.round(grandTotalPkr))
      )
      setChargeRoomId(selectedRoomId || occupiedRooms[0]?.id || "")
    }
  }, [isOpen, orderType, currency, grandTotalPkr, selectedRoomId, occupiedRooms])

  const tenderedPkr =
    currency === "USD"
      ? (Number(tenderedInput) || 0) * USD_EXCHANGE_RATE
      : Number(tenderedInput) || 0
  const changeDuePkr = Math.max(0, tenderedPkr - grandTotalPkr)
  const isCashShort = paymentMethod === "CASH" && tenderedPkr < grandTotalPkr - 1
  const isRoomMissing = paymentMethod === "ROOM_CHARGE" && !chargeRoomId

  const quickAmounts =
    currency === "USD" ? [10, 20, 50, 100] : [500, 1000, 2000, 5000]

  const roomOptions: SelectOption[] = occupiedRooms.map((r) => ({
    value: r.id,
    label: `Room ${r.room_number} • ${r.room_type.replace(/_/g, " ")}`,
  }))

  const paymentMethods: Array<{
    id: Exclude<PosPaymentMethod, "UNPAID">
    label: string
    icon: React.ComponentType<{ className?: string }>
  }> = [
    { id: "CASH", label: "Cash", icon: Banknote },
    { id: "CARD", label: "Card", icon: CreditCard },
    { id: "DIGITAL_WALLET", label: "Wallet", icon: Smartphone },
    { id: "ROOM_CHARGE", label: "Room Charge", icon: BedDouble },
  ]

  const metaParts = [ORDER_TYPE_LABELS[orderType]]
  if (orderType === "DINE_IN" && tableNumber) metaParts.push(`Table ${tableNumber}`)
  if (guestName.trim()) metaParts.push(guestName.trim())

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-lg rounded-3xl max-h-[92vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-lg font-bold">Checkout & Payment</DialogTitle>
          <DialogDescription className="text-xs">{metaParts.join(" • ")}</DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {/* Total Payable & Split Bill */}
          <div className="rounded-2xl bg-primary/10 border border-primary/20 p-4 flex items-center justify-between gap-4">
            <div>
              <span className="text-[11px] uppercase font-bold tracking-wider text-muted-foreground block">
                Total Payable
              </span>
              <span className="text-2xl font-extrabold text-primary font-mono">
                {formatPosPrice(grandTotalPkr, currency)}
              </span>
            </div>

            <div className="text-right space-y-1">
              <Label className="text-[11px] text-muted-foreground block">
                Split Bill (Guests)
              </Label>
              <div className="flex items-center justify-end gap-2">
                <Input
                  type="number"
                  min={1}
                  max={20}
                  value={splitGuests}
                  onChange={(e) =>
                    setSplitGuests(Math.max(1, Number(e.target.value) || 1))
                  }
                  className="w-16 h-8 rounded-full text-center text-xs font-bold bg-background"
                />
                {splitGuests > 1 && (
                  <Badge className="rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 text-[11px]">
                    {formatPosPrice(grandTotalPkr / splitGuests, currency)} / guest
                  </Badge>
                )}
              </div>
            </div>
          </div>

          {/* Payment Method Grid */}
          <div className="space-y-2">
            <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              Payment Method
            </Label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {paymentMethods.map((pm) => {
                const Icon = pm.icon
                const active = paymentMethod === pm.id
                return (
                  <Button
                    key={pm.id}
                    type="button"
                    variant={active ? "default" : "outline"}
                    onClick={() => setPaymentMethod(pm.id)}
                    className="h-auto py-3 rounded-2xl flex flex-col items-center gap-1.5 text-xs font-bold cursor-pointer"
                  >
                    <Icon className="size-4" />
                    <span>{pm.label}</span>
                  </Button>
                )
              })}
            </div>
          </div>

          {/* Cash Tendered Section */}
          {paymentMethod === "CASH" && (
            <div className="rounded-2xl border bg-muted/30 p-4 space-y-3">
              <div className="flex items-center justify-between gap-3">
                <Label className="text-xs font-bold">
                  Cash Tendered ({currency})
                </Label>
                <Input
                  type="number"
                  min={0}
                  step="any"
                  value={tenderedInput}
                  onChange={(e) => setTenderedInput(e.target.value)}
                  className="w-36 h-9 rounded-full text-right font-mono font-bold bg-background"
                />
              </div>

              <div className="flex flex-wrap gap-1.5">
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  onClick={() =>
                    setTenderedInput(
                      currency === "USD"
                        ? (grandTotalPkr / USD_EXCHANGE_RATE).toFixed(2)
                        : String(Math.round(grandTotalPkr))
                    )
                  }
                  className="h-7 px-3 rounded-full text-xs font-bold cursor-pointer"
                >
                  Exact
                </Button>
                {quickAmounts.map((amt) => (
                  <Button
                    key={amt}
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => setTenderedInput(String(amt))}
                    className="h-7 px-3 rounded-full text-xs font-semibold cursor-pointer"
                  >
                    {currency === "USD" ? `$${amt}` : `Rs. ${amt}`}
                  </Button>
                ))}
              </div>

              <div className="flex items-center justify-between pt-2 border-t text-xs">
                <span className="font-semibold text-muted-foreground">Change Due</span>
                <span className="text-base font-extrabold font-mono text-emerald-600 dark:text-emerald-400">
                  {formatPosPrice(changeDuePkr, currency)}
                </span>
              </div>
              {isCashShort && (
                <p className="text-[11px] font-medium text-destructive">
                  Cash tendered is less than the total payable.
                </p>
              )}
            </div>
          )}

          {/* Room Folio Charge Section */}
          {paymentMethod === "ROOM_CHARGE" && (
            <div className="rounded-2xl border bg-muted/30 p-4 space-y-2.5">
              <Label className="text-xs font-bold">
                Post Charge to Occupied Hotel Room Folio
              </Label>
              {occupiedRooms.length === 0 ? (
                <p className="text-xs text-destructive">
                  No currently occupied (checked-in) rooms available to post a Room Charge.
                </p>
              ) : (
                <AppSelect
                  value={chargeRoomId}
                  onValueChange={setChargeRoomId}
                  placeholder="Select occupied room..."
                  options={roomOptions}
                  triggerClassName="rounded-full h-9 text-xs bg-background"
                />
              )}
              <p className="text-[11px] text-muted-foreground">
                Amount ({formatPosPrice(grandTotalPkr, currency)}) will be debited directly to the guest's open folio under Food & Beverage.
              </p>
            </div>
          )}
        </div>

        <DialogFooter className="gap-2 pt-2">
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            className="rounded-full cursor-pointer"
          >
            Cancel
          </Button>
          <Button
            type="button"
            disabled={isSubmitting || isCashShort || isRoomMissing}
            onClick={() =>
              onConfirm({
                payment_method: paymentMethod,
                amount_tendered: paymentMethod === "CASH" ? tenderedPkr : grandTotalPkr,
                room_id: paymentMethod === "ROOM_CHARGE" ? chargeRoomId : undefined,
              })
            }
            className="rounded-full gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer"
          >
            <CheckCircle2 className="size-4" />
            {isSubmitting ? "Processing..." : "Confirm Payment"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

// ==========================================
// 3. THERMAL RECEIPT & KOT MODAL
// ==========================================

interface ThermalReceiptModalProps {
  order: PosOrder | null
  currency: PosCurrency
  onClose: () => void
}

export function ThermalReceiptModal({
  order,
  currency,
  onClose,
}: ThermalReceiptModalProps) {
  const [docMode, setDocMode] = React.useState<"receipt" | "kot">("receipt")

  React.useEffect(() => {
    if (order) {
      setDocMode("receipt")
    }
  }, [order])

  const handlePrint = (mode: "receipt" | "kot") => {
    setDocMode(mode)
    setTimeout(() => {
      window.print()
    }, 60)
  }

  return (
    <Dialog open={!!order} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-sm rounded-3xl p-0 overflow-hidden">
        <style>{`
          @media print {
            body * { visibility: hidden !important; }
            #pos-print-area, #pos-print-area * { visibility: visible !important; }
            #pos-print-area {
              position: fixed !important;
              left: 0 !important;
              top: 0 !important;
              width: 80mm !important;
              padding: 8px !important;
              margin: 0 !important;
              background: white !important;
              color: black !important;
              box-shadow: none !important;
              border: none !important;
            }
          }
        `}</style>

        <DialogHeader className="p-4 border-b bg-muted/30">
          <DialogTitle className="text-sm font-bold uppercase tracking-wider">
            {docMode === "kot" ? "Kitchen Order Ticket" : "Thermal Receipt Preview"}
          </DialogTitle>
          <DialogDescription className="text-xs">
            Order {order?.order_number}
          </DialogDescription>
        </DialogHeader>

        {order && (
          <div className="p-5 bg-muted/40 flex justify-center max-h-[65vh] overflow-y-auto">
            <div
              id="pos-print-area"
              className="bg-white text-slate-900 w-[300px] p-5 shadow-md font-mono text-xs leading-relaxed rounded-xl"
            >
              {docMode === "kot" ? (
                <>
                  <div className="text-center border-b border-dashed border-slate-400 pb-2 mb-2">
                    <p className="font-bold text-sm">*** KITCHEN ORDER TICKET ***</p>
                    <p className="text-[11px]">
                      Order: {order.order_number} | {ORDER_TYPE_LABELS[order.order_type]}
                      {order.table_number ? ` (T${order.table_number})` : ""}
                      {order.room_number ? ` (Rm ${order.room_number})` : ""}
                    </p>
                    <p className="text-[11px]">
                      {new Date(order.created_at).toLocaleString()}
                    </p>
                  </div>
                  <div className="space-y-2 border-b border-dashed border-slate-400 pb-2 mb-2">
                    {order.items.map((item, idx) => (
                      <div key={idx}>
                        <div className="flex justify-between font-bold">
                          <span>
                            {item.quantity}x {item.item_name}
                          </span>
                        </div>
                        {item.kitchen_note && (
                          <p className="text-[11px] pl-3">Note: {item.kitchen_note}</p>
                        )}
                      </div>
                    ))}
                  </div>
                  <p className="text-center text-[11px]">Guest: {order.guest_name}</p>
                </>
              ) : (
                <>
                  <div className="text-center border-b border-dashed border-slate-400 pb-3 mb-3">
                    <p className="font-extrabold text-sm tracking-wide">
                      GRAND HOTEL &amp; BISTRO
                    </p>
                    <p className="text-[11px]">AMSC Training Centre • NASTP Kamra</p>
                    <p className="text-[11px]">Food &amp; Beverage POS</p>
                  </div>
                  <div className="text-[11px] space-y-0.5 border-b border-dashed border-slate-400 pb-2 mb-2">
                    <div className="flex justify-between">
                      <span>Order:</span>
                      <span className="font-bold">{order.order_number}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Date:</span>
                      <span>
                        {new Date(order.completed_at || order.created_at).toLocaleString()}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span>Type:</span>
                      <span>
                        {ORDER_TYPE_LABELS[order.order_type]}
                        {order.table_number ? ` (T${order.table_number})` : ""}
                        {order.room_number ? ` (Rm ${order.room_number})` : ""}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span>Guest:</span>
                      <span>{order.guest_name}</span>
                    </div>
                  </div>
                  <div className="border-b border-dashed border-slate-400 pb-2 mb-2 space-y-1">
                    <div className="flex justify-between font-bold text-[11px] border-b border-slate-200 pb-1">
                      <span>Item</span>
                      <span>Total</span>
                    </div>
                    {order.items.map((item, idx) => (
                      <div key={idx} className="flex justify-between text-[11px]">
                        <span>
                          {item.quantity}x {item.item_name}
                        </span>
                        <span>
                          {formatPosPrice(item.unit_price * item.quantity, currency)}
                        </span>
                      </div>
                    ))}
                  </div>
                  <div className="space-y-1 text-[11px] border-b border-dashed border-slate-400 pb-2 mb-2">
                    <div className="flex justify-between">
                      <span>Subtotal</span>
                      <span>{formatPosPrice(order.subtotal, currency)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Tax ({order.tax_rate}%)</span>
                      <span>{formatPosPrice(order.tax_amount, currency)}</span>
                    </div>
                    {order.discount_amount > 0 && (
                      <div className="flex justify-between">
                        <span>Discount</span>
                        <span>-{formatPosPrice(order.discount_amount, currency)}</span>
                      </div>
                    )}
                    <div className="flex justify-between font-extrabold text-sm pt-1 border-t border-slate-300">
                      <span>TOTAL</span>
                      <span>{formatPosPrice(order.grand_total, currency)}</span>
                    </div>
                  </div>
                  <div className="text-[11px] space-y-0.5 mb-3">
                    <div className="flex justify-between">
                      <span>Payment:</span>
                      <span className="font-bold">
                        {PAYMENT_METHOD_LABELS[order.payment_method]}
                      </span>
                    </div>
                    {order.payment_method === "CASH" && (
                      <>
                        <div className="flex justify-between">
                          <span>Tendered:</span>
                          <span>{formatPosPrice(order.amount_tendered, currency)}</span>
                        </div>
                        <div className="flex justify-between">
                          <span>Change:</span>
                          <span>{formatPosPrice(order.change_due, currency)}</span>
                        </div>
                      </>
                    )}
                  </div>
                  <div className="text-center text-[11px] pt-2 border-t border-dashed border-slate-400">
                    <p className="font-bold">Thank you for dining with us!</p>
                    <p>Hospitality ERP • F&amp;B POS</p>
                  </div>
                </>
              )}
            </div>
          </div>
        )}

        <DialogFooter className="p-4 border-t bg-card flex-wrap gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => handlePrint("kot")}
            className="rounded-full gap-1.5 cursor-pointer"
          >
            <Flame className="size-3.5" />
            Print KOT
          </Button>
          <Button
            type="button"
            onClick={() => handlePrint("receipt")}
            className="rounded-full gap-1.5 cursor-pointer flex-1"
          >
            <Printer className="size-3.5" />
            Print Receipt
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
