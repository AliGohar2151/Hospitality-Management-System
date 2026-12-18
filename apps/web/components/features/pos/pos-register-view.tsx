"use client"

import * as React from "react"
import { Card } from "@workspace/ui/components/card"
import { Badge } from "@workspace/ui/components/badge"
import { Button } from "@workspace/ui/components/button"
import { Input } from "@workspace/ui/components/input"
import { Checkbox } from "@workspace/ui/components/checkbox"
import { AppSelect, type SelectOption } from "@/components/shared/app-select"
import type {
  PosMenuCategory,
  PosMenuItem,
  PosOrder,
  PosOrderItem,
  PosOrderType,
  PosPaymentMethod,
  PosTable,
  Room,
} from "@workspace/types"
import {
  POS_CATEGORIES,
  ORDER_TYPE_LABELS,
  USD_EXCHANGE_RATE,
  formatPosPrice,
  type PosCurrency,
} from "./pos-utils"
import { KitchenNoteModal, CheckoutModal } from "./pos-modals"
import {
  Search,
  User,
  Trash2,
  Plus,
  Minus,
  X,
  StickyNote,
  Flame,
  Pause,
  CreditCard,
  ShoppingBasket,
} from "lucide-react"

interface PosRegisterViewProps {
  menuItems: PosMenuItem[]
  tables: PosTable[]
  rooms: Room[]
  currency: PosCurrency
  onChangeCurrency: (curr: PosCurrency) => void
  selectedTableId: string
  onSelectTableId: (tableId: string) => void
  resumedOrder: PosOrder | null
  onClearResumedOrder: () => void
  onSyncTableOrder: (
    tableId: string,
    payload: { guest_name: string; items: PosOrderItem[] }
  ) => Promise<void>
  onSendToKitchen: (payload: {
    order_id?: string | null
    order_type: PosOrderType
    table_id?: string | null
    room_id?: string | null
    guest_name: string
    items: PosOrderItem[]
  }) => Promise<void>
  onHoldOrder: (payload: {
    order_id?: string
    order_type: PosOrderType
    table_id?: string | null
    room_id?: string | null
    guest_name: string
    items: PosOrderItem[]
    tax_rate: number
    discount_amount: number
  }) => Promise<void>
  onCheckoutOrder: (payload: {
    order_id?: string
    order_type: PosOrderType
    table_id?: string | null
    room_id?: string | null
    guest_name: string
    items: PosOrderItem[]
    tax_rate: number
    discount_amount: number
    payment_method: Exclude<PosPaymentMethod, "UNPAID">
    amount_tendered?: number
  }) => Promise<void>
  onShowToast: (msg: string, type?: "success" | "error") => void
}

export function PosRegisterView({
  menuItems,
  tables,
  rooms,
  currency,
  onChangeCurrency,
  selectedTableId,
  onSelectTableId,
  resumedOrder,
  onClearResumedOrder,
  onSyncTableOrder,
  onSendToKitchen,
  onHoldOrder,
  onCheckoutOrder,
  onShowToast,
}: PosRegisterViewProps) {
  const [searchQuery, setSearchQuery] = React.useState("")
  const [selectedCategory, setSelectedCategory] = React.useState<
    "All" | PosMenuCategory
  >("All")
  const [orderType, setOrderType] = React.useState<PosOrderType>("DINE_IN")
  const [selectedRoomId, setSelectedRoomId] = React.useState("")
  const [guestName, setGuestName] = React.useState("")
  const [cart, setCart] = React.useState<PosOrderItem[]>([])
  const [activeOrderId, setActiveOrderId] = React.useState<string | undefined>(
    undefined
  )

  const [taxEnabled, setTaxEnabled] = React.useState(true)
  const [taxRate, setTaxRate] = React.useState(15)
  const [discountVal, setDiscountVal] = React.useState(0)
  const [discountType, setDiscountType] = React.useState<"percent" | "flat">(
    "percent"
  )

  const [noteModalIdx, setNoteModalIdx] = React.useState<number | null>(null)
  const [isCheckoutOpen, setIsCheckoutOpen] = React.useState(false)
  const [isSubmitting, setIsSubmitting] = React.useState(false)

  const occupiedRooms = React.useMemo(
    () => rooms.filter((r) => r.pms_status === "OC" || r.pms_status === "OD"),
    [rooms]
  )

  // Default selected room for room service if needed
  React.useEffect(() => {
    if (!selectedRoomId && occupiedRooms.length > 0) {
      setSelectedRoomId(occupiedRooms[0]!.id)
    }
  }, [occupiedRooms, selectedRoomId])

  // Load resumed held order into POS register
  React.useEffect(() => {
    if (!resumedOrder) return
    setActiveOrderId(resumedOrder.id)
    setOrderType(resumedOrder.order_type)
    if (resumedOrder.table_id) {
      onSelectTableId(resumedOrder.table_id)
    }
    if (resumedOrder.room_id) {
      setSelectedRoomId(resumedOrder.room_id)
    }
    setGuestName(
      resumedOrder.guest_name === "Walk-in Guest" ? "" : resumedOrder.guest_name
    )
    setCart(resumedOrder.items.map((i) => ({ ...i })))
    setTaxRate(resumedOrder.tax_rate ?? 15)
    setTaxEnabled((resumedOrder.tax_rate ?? 15) > 0)
    onClearResumedOrder()
  }, [resumedOrder, onSelectTableId, onClearResumedOrder])

  // Load table cart when switching tables in DINE_IN mode
  const lastLoadedTableRef = React.useRef<string>("")
  React.useEffect(() => {
    if (orderType !== "DINE_IN" || !selectedTableId) return
    if (lastLoadedTableRef.current === selectedTableId) return

    const tbl = tables.find((t) => t.id === selectedTableId)
    if (tbl) {
      lastLoadedTableRef.current = selectedTableId
      setActiveOrderId(tbl.active_order_id || undefined)
      setCart(tbl.items ? tbl.items.map((i) => ({ ...i })) : [])
      setGuestName(
        tbl.guest_name && tbl.guest_name !== "Walk-in Guest"
          ? tbl.guest_name
          : ""
      )
    }
  }, [orderType, selectedTableId, tables])

  const selectedTable = React.useMemo(
    () => tables.find((t) => t.id === selectedTableId) || tables[0],
    [tables, selectedTableId]
  )

  const syncTableDebounced = React.useCallback(
    async (
      nextCart: PosOrderItem[],
      nextGuestName: string,
      tableIdToSync: string
    ) => {
      if (!tableIdToSync) return
      try {
        await onSyncTableOrder(tableIdToSync, {
          guest_name: nextGuestName.trim() || "Walk-in Guest",
          items: nextCart,
        })
      } catch {
        // Non-blocking sync
      }
    },
    [onSyncTableOrder]
  )

  const handleOrderTypeChange = (nextType: PosOrderType) => {
    setOrderType(nextType)
    if (nextType === "DINE_IN" && selectedTable) {
      lastLoadedTableRef.current = selectedTable.id
      setActiveOrderId(selectedTable.active_order_id || undefined)
      setCart(selectedTable.items ? selectedTable.items.map((i) => ({ ...i })) : [])
      setGuestName(
        selectedTable.guest_name && selectedTable.guest_name !== "Walk-in Guest"
          ? selectedTable.guest_name
          : ""
      )
    } else {
      lastLoadedTableRef.current = ""
      setActiveOrderId(undefined)
      setCart([])
      setGuestName("")
    }
  }

  const handleSelectTable = (nextTableId: string) => {
    lastLoadedTableRef.current = ""
    onSelectTableId(nextTableId)
  }

  const addToCart = (item: PosMenuItem) => {
    if (!item.in_stock) return
    const nextCart = [...cart]
    const existingIdx = nextCart.findIndex(
      (c) => c.menu_item_id === item.id && !c.kitchen_note
    )
    if (existingIdx >= 0) {
      nextCart[existingIdx] = {
        ...nextCart[existingIdx]!,
        quantity: nextCart[existingIdx]!.quantity + 1,
      }
    } else {
      nextCart.push({
        menu_item_id: item.id,
        item_name: item.name,
        unit_price: item.price_pkr,
        quantity: 1,
        kitchen_note: "",
      })
    }
    setCart(nextCart)
    if (orderType === "DINE_IN" && selectedTable) {
      syncTableDebounced(nextCart, guestName, selectedTable.id)
    }
  }

  const updateCartQty = (idx: number, delta: number) => {
    const nextCart = [...cart]
    const target = nextCart[idx]
    if (!target) return
    const nextQty = target.quantity + delta
    if (nextQty <= 0) {
      nextCart.splice(idx, 1)
    } else {
      nextCart[idx] = { ...target, quantity: nextQty }
    }
    setCart(nextCart)
    if (orderType === "DINE_IN" && selectedTable) {
      syncTableDebounced(nextCart, guestName, selectedTable.id)
    }
  }

  const removeCartItem = (idx: number) => {
    const nextCart = cart.filter((_, i) => i !== idx)
    setCart(nextCart)
    if (orderType === "DINE_IN" && selectedTable) {
      syncTableDebounced(nextCart, guestName, selectedTable.id)
    }
  }

  const saveKitchenNote = (idx: number, note: string) => {
    const nextCart = cart.map((item, i) =>
      i === idx ? { ...item, kitchen_note: note } : item
    )
    setCart(nextCart)
    if (orderType === "DINE_IN" && selectedTable) {
      syncTableDebounced(nextCart, guestName, selectedTable.id)
    }
  }

  const clearCart = () => {
    if (cart.length === 0) return
    setCart([])
    setGuestName("")
    setActiveOrderId(undefined)
    if (orderType === "DINE_IN" && selectedTable) {
      syncTableDebounced([], "", selectedTable.id)
    }
    onShowToast("Order cleared")
  }

  // Filtering Menu
  const filteredMenu = React.useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return menuItems.filter((item) => {
      const matchCat =
        selectedCategory === "All" || item.category === selectedCategory
      const matchSearch =
        !q ||
        item.name.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q)
      return matchCat && matchSearch
    })
  }, [menuItems, selectedCategory, searchQuery])

  // Billing Calculations
  const subtotal = React.useMemo(
    () => cart.reduce((sum, i) => sum + i.unit_price * i.quantity, 0),
    [cart]
  )
  const effectiveTaxRate = taxEnabled ? Math.max(0, taxRate) : 0
  const taxAmount = Math.round(subtotal * (effectiveTaxRate / 100) * 100) / 100
  const rawDiscount =
    discountType === "percent"
      ? subtotal * (Math.min(100, Math.max(0, discountVal)) / 100)
      : currency === "USD"
        ? Math.max(0, discountVal) * USD_EXCHANGE_RATE
        : Math.max(0, discountVal)
  const discountAmount = Math.min(subtotal + taxAmount, Math.round(rawDiscount * 100) / 100)
  const grandTotal = Math.max(0, Math.round((subtotal + taxAmount - discountAmount) * 100) / 100)

  const totalItemCount = cart.reduce((s, i) => s + i.quantity, 0)

  const tableOptions: SelectOption[] = tables.map((t) => {
    const labelStatus =
      t.status === "HELD"
        ? "Held"
        : t.status === "OCCUPIED"
          ? "Occupied"
          : "Available"
    return {
      value: t.id,
      label: `Table ${t.table_number} (${labelStatus})`,
    }
  })

  const roomOptions: SelectOption[] = occupiedRooms.map((r) => ({
    value: r.id,
    label: `Room ${r.room_number} • ${r.room_type.replace(/_/g, " ")}`,
  }))

  const activeBadgeLabel =
    orderType === "DINE_IN" && selectedTable
      ? `Dine-In • T${selectedTable.table_number}`
      : orderType === "ROOM_SERVICE"
        ? `Room Service${
            selectedRoomId
              ? ` • Rm ${rooms.find((r) => r.id === selectedRoomId)?.room_number || ""}`
              : ""
          }`
        : ORDER_TYPE_LABELS[orderType]

  const handleSendKds = async () => {
    if (cart.length === 0) {
      onShowToast("Add items to the order first", "error")
      return
    }
    setIsSubmitting(true)
    try {
      await onSendToKitchen({
        order_id: activeOrderId || selectedTable?.active_order_id || null,
        order_type: orderType,
        table_id: orderType === "DINE_IN" ? selectedTable?.id || null : null,
        room_id: orderType === "ROOM_SERVICE" ? selectedRoomId || null : null,
        guest_name: guestName.trim() || "Walk-in Guest",
        items: cart,
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleHold = async () => {
    if (cart.length === 0) {
      onShowToast("Cannot hold an empty order", "error")
      return
    }
    setIsSubmitting(true)
    try {
      await onHoldOrder({
        order_id: activeOrderId || selectedTable?.active_order_id || undefined,
        order_type: orderType,
        table_id: orderType === "DINE_IN" ? selectedTable?.id || null : null,
        room_id: orderType === "ROOM_SERVICE" ? selectedRoomId || null : null,
        guest_name: guestName.trim() || "Walk-in Guest",
        items: cart,
        tax_rate: effectiveTaxRate,
        discount_amount: discountAmount,
      })
      if (orderType !== "DINE_IN") {
        setCart([])
        setGuestName("")
        setActiveOrderId(undefined)
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleCheckoutConfirm = async (paymentPayload: {
    payment_method: Exclude<PosPaymentMethod, "UNPAID">
    amount_tendered?: number
    room_id?: string | null
  }) => {
    setIsSubmitting(true)
    try {
      await onCheckoutOrder({
        order_id: activeOrderId || selectedTable?.active_order_id || undefined,
        order_type: orderType,
        table_id: orderType === "DINE_IN" ? selectedTable?.id || null : null,
        room_id:
          paymentPayload.room_id ||
          (orderType === "ROOM_SERVICE" ? selectedRoomId || null : null),
        guest_name: guestName.trim() || "Walk-in Guest",
        items: cart,
        tax_rate: effectiveTaxRate,
        discount_amount: discountAmount,
        payment_method: paymentPayload.payment_method,
        amount_tendered: paymentPayload.amount_tendered,
      })
      setCart([])
      setGuestName("")
      setDiscountVal(0)
      setActiveOrderId(undefined)
      lastLoadedTableRef.current = ""
      setIsCheckoutOpen(false)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      {/* LEFT PANE: MENU & ORDER CONTROLS (8 cols) */}
      <div className="lg:col-span-8 space-y-4">
        <Card className="p-4 rounded-3xl border shadow-xs space-y-3">
          {/* Top Filter Row */}
          <div className="flex flex-wrap items-center gap-2.5">
            {/* Search */}
            <div className="relative flex-1 min-w-[200px]">
              <Search className="size-4 text-muted-foreground absolute left-3.5 top-1/2 -translate-y-1/2" />
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search menu items..."
                className="pl-9 h-9 rounded-full text-xs"
              />
            </div>

            {/* Currency Toggle */}
            <div className="inline-flex items-center bg-muted p-1 rounded-full border border-border/60 shrink-0">
              <Button
                type="button"
                size="sm"
                variant={currency === "PKR" ? "default" : "ghost"}
                onClick={() => onChangeCurrency("PKR")}
                className="h-7 px-3 rounded-full text-xs font-bold cursor-pointer"
              >
                PKR (Rs.)
              </Button>
              <Button
                type="button"
                size="sm"
                variant={currency === "USD" ? "default" : "ghost"}
                onClick={() => onChangeCurrency("USD")}
                className="h-7 px-3 rounded-full text-xs font-bold cursor-pointer"
              >
                USD ($)
              </Button>
            </div>
          </div>

          {/* Second Control Row: Order Type, Table/Room, Guest Name */}
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="inline-flex flex-wrap items-center bg-muted p-1 rounded-full border border-border/60">
              {(["DINE_IN", "TAKEAWAY", "DELIVERY", "ROOM_SERVICE"] as PosOrderType[]).map(
                (otype) => (
                  <Button
                    key={otype}
                    type="button"
                    size="sm"
                    variant={orderType === otype ? "default" : "ghost"}
                    onClick={() => handleOrderTypeChange(otype)}
                    className="h-7 px-3 rounded-full text-xs font-semibold cursor-pointer"
                  >
                    {ORDER_TYPE_LABELS[otype]}
                  </Button>
                )
              )}
            </div>

            {orderType === "DINE_IN" && tables.length > 0 && (
              <div className="w-44 shrink-0">
                <AppSelect
                  value={selectedTable?.id || tables[0]?.id}
                  onValueChange={handleSelectTable}
                  options={tableOptions}
                  triggerClassName="h-9 rounded-full text-xs font-semibold"
                />
              </div>
            )}

            {orderType === "ROOM_SERVICE" && (
              <div className="w-52 shrink-0">
                <AppSelect
                  value={selectedRoomId}
                  onValueChange={setSelectedRoomId}
                  placeholder={
                    occupiedRooms.length === 0
                      ? "No occupied rooms"
                      : "Select room..."
                  }
                  options={roomOptions}
                  triggerClassName="h-9 rounded-full text-xs font-semibold"
                />
              </div>
            )}

            <div className="relative flex-1 min-w-[160px]">
              <User className="size-3.5 text-muted-foreground absolute left-3.5 top-1/2 -translate-y-1/2" />
              <Input
                value={guestName}
                onChange={(e) => {
                  const val = e.target.value
                  setGuestName(val)
                  if (orderType === "DINE_IN" && selectedTable && cart.length > 0) {
                    syncTableDebounced(cart, val, selectedTable.id)
                  }
                }}
                placeholder="Guest name"
                className="pl-9 h-9 rounded-full text-xs"
              />
            </div>
          </div>

          {/* Category Filter Pills */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
            {POS_CATEGORIES.map((cat) => (
              <Button
                key={cat}
                type="button"
                size="sm"
                variant={selectedCategory === cat ? "default" : "secondary"}
                onClick={() => setSelectedCategory(cat)}
                className="h-8 px-3.5 rounded-full text-xs font-semibold whitespace-nowrap cursor-pointer"
              >
                {cat}
              </Button>
            ))}
          </div>
        </Card>

        {/* Menu Grid */}
        {filteredMenu.length === 0 ? (
          <Card className="p-12 rounded-3xl border text-center text-sm text-muted-foreground">
            No menu items match your search or category filter.
          </Card>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-3">
            {filteredMenu.map((item) => (
              <button
                key={item.id}
                type="button"
                disabled={!item.in_stock}
                onClick={() => addToCart(item)}
                className={`text-left p-4 rounded-3xl border transition-all flex flex-col justify-between min-h-[124px] ${
                  item.in_stock
                    ? "bg-card border-border hover:border-primary/60 hover:shadow-md active:scale-[0.98] cursor-pointer"
                    : "bg-muted/40 border-border opacity-60 cursor-not-allowed"
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-1.5 mb-2">
                    <Badge
                      variant="secondary"
                      className="rounded-full text-[10px] font-bold uppercase tracking-wider"
                    >
                      {item.category}
                    </Badge>
                    {item.in_stock ? (
                      <span
                        className="size-2 rounded-full bg-emerald-500 shrink-0"
                        title="In Stock"
                      />
                    ) : (
                      <span className="text-[10px] font-bold text-destructive">
                        Out
                      </span>
                    )}
                  </div>
                  <h4 className="font-bold text-foreground text-sm leading-snug line-clamp-2">
                    {item.name}
                  </h4>
                </div>

                <div className="mt-3 flex items-center justify-between">
                  <span className="font-extrabold font-mono text-primary text-sm">
                    {formatPosPrice(item.price_pkr, currency)}
                  </span>
                  {item.in_stock && (
                    <span className="size-7 rounded-full bg-primary/10 text-primary flex items-center justify-center">
                      <Plus className="size-3.5" />
                    </span>
                  )}
                </div>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* RIGHT PANE: CURRENT ORDER CART (4 cols) */}
      <Card className="lg:col-span-4 rounded-3xl border shadow-sm overflow-hidden flex flex-col p-0 lg:sticky lg:top-20 max-h-[calc(100vh-6.5rem)]">
        {/* Cart Header */}
        <div className="px-4 py-3.5 border-b bg-muted/30 flex items-center justify-between shrink-0">
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-bold text-foreground text-sm">Current Order</h3>
              <Badge className="rounded-full text-[11px] bg-primary/15 text-primary">
                {activeBadgeLabel}
              </Badge>
            </div>
            <p className="text-xs text-muted-foreground mt-0.5">
              {totalItemCount} item{totalItemCount === 1 ? "" : "s"}
            </p>
          </div>
          <Button
            type="button"
            size="sm"
            variant="ghost"
            onClick={clearCart}
            disabled={cart.length === 0}
            className="h-8 px-3 rounded-full text-xs font-semibold text-destructive hover:text-destructive hover:bg-destructive/10 cursor-pointer"
          >
            <Trash2 className="size-3.5 mr-1" />
            Clear
          </Button>
        </div>

        {/* Cart Items */}
        <div className="flex-1 overflow-y-auto p-3 space-y-2.5 min-h-[180px]">
          {cart.length === 0 ? (
            <div className="h-44 flex flex-col items-center justify-center text-muted-foreground text-center">
              <ShoppingBasket className="size-8 mb-2 opacity-40" />
              <p className="text-xs font-medium">
                Tap menu items to start an order
              </p>
            </div>
          ) : (
            cart.map((item, idx) => (
              <div
                key={`${item.menu_item_id}-${idx}`}
                className="p-3 rounded-2xl bg-muted/30 border border-border/70 space-y-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-foreground truncate">
                      {item.item_name}
                    </p>
                    <p className="text-[11px] text-muted-foreground font-mono">
                      {formatPosPrice(item.unit_price, currency)} each
                    </p>
                  </div>
                  <span className="text-xs font-extrabold font-mono text-foreground shrink-0">
                    {formatPosPrice(item.unit_price * item.quantity, currency)}
                  </span>
                </div>

                {item.kitchen_note && (
                  <p className="text-[11px] text-amber-700 dark:text-amber-300 bg-amber-500/10 px-2.5 py-1 rounded-xl border border-amber-500/20 flex items-center gap-1">
                    <StickyNote className="size-3 shrink-0" />
                    <span>{item.kitchen_note}</span>
                  </p>
                )}

                <div className="flex items-center justify-between pt-0.5">
                  <div className="flex items-center gap-1.5">
                    <Button
                      type="button"
                      size="icon-xs"
                      variant="outline"
                      onClick={() => updateCartQty(idx, -1)}
                      className="size-6 rounded-full cursor-pointer"
                    >
                      <Minus className="size-3" />
                    </Button>
                    <span className="w-6 text-center text-xs font-bold text-foreground">
                      {item.quantity}
                    </span>
                    <Button
                      type="button"
                      size="icon-xs"
                      variant="outline"
                      onClick={() => updateCartQty(idx, 1)}
                      className="size-6 rounded-full cursor-pointer"
                    >
                      <Plus className="size-3" />
                    </Button>
                  </div>

                  <div className="flex items-center gap-1">
                    <Button
                      type="button"
                      size="sm"
                      variant={item.kitchen_note ? "secondary" : "outline"}
                      onClick={() => setNoteModalIdx(idx)}
                      className="h-7 px-2.5 rounded-full text-[11px] gap-1 cursor-pointer"
                    >
                      <StickyNote className="size-3" />
                      Note
                    </Button>
                    <Button
                      type="button"
                      size="icon-xs"
                      variant="ghost"
                      onClick={() => removeCartItem(idx)}
                      className="size-7 rounded-full text-muted-foreground hover:text-destructive cursor-pointer"
                    >
                      <X className="size-3.5" />
                    </Button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Billing Summary & Actions */}
        <div className="p-4 bg-muted/30 border-t space-y-3 shrink-0">
          {/* Tax & Discount Controls */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <label className="flex items-center gap-1.5 cursor-pointer text-muted-foreground font-medium">
              <Checkbox
                checked={taxEnabled}
                onCheckedChange={(checked) => setTaxEnabled(Boolean(checked))}
              />
              <span>Tax</span>
              <Input
                type="number"
                min={0}
                max={50}
                value={taxRate}
                onChange={(e) => setTaxRate(Math.max(0, Number(e.target.value) || 0))}
                className="w-14 h-7 px-2 rounded-full text-center font-mono font-semibold text-xs bg-background"
              />
              <span>%</span>
            </label>

            <div className="flex items-center gap-1.5 text-muted-foreground font-medium">
              <span>Disc:</span>
              <Input
                type="number"
                min={0}
                value={discountVal}
                onChange={(e) =>
                  setDiscountVal(Math.max(0, Number(e.target.value) || 0))
                }
                className="w-16 h-7 px-2 rounded-full text-center font-mono font-semibold text-xs bg-background"
              />
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() =>
                  setDiscountType((t) => (t === "percent" ? "flat" : "percent"))
                }
                className="h-7 px-2.5 rounded-full text-xs font-bold cursor-pointer"
                title="Toggle % or Flat discount"
              >
                {discountType === "percent" ? "%" : currency}
              </Button>
            </div>
          </div>

          {/* Totals */}
          <div className="space-y-1 text-xs text-muted-foreground border-t pt-2.5">
            <div className="flex justify-between">
              <span>Subtotal</span>
              <span className="font-mono font-semibold text-foreground">
                {formatPosPrice(subtotal, currency)}
              </span>
            </div>
            <div className="flex justify-between">
              <span>Tax ({effectiveTaxRate}%)</span>
              <span className="font-mono font-semibold text-foreground">
                {formatPosPrice(taxAmount, currency)}
              </span>
            </div>
            {discountAmount > 0 && (
              <div className="flex justify-between text-emerald-600 dark:text-emerald-400">
                <span>Discount</span>
                <span className="font-mono font-semibold">
                  -{formatPosPrice(discountAmount, currency)}
                </span>
              </div>
            )}
            <div className="flex justify-between text-base font-extrabold text-foreground pt-1.5 border-t">
              <span>Grand Total</span>
              <span className="font-mono text-primary">
                {formatPosPrice(grandTotal, currency)}
              </span>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="grid grid-cols-2 gap-2 pt-1">
            <Button
              type="button"
              variant="secondary"
              disabled={isSubmitting || cart.length === 0}
              onClick={handleSendKds}
              className="rounded-full text-xs font-bold gap-1.5 cursor-pointer"
            >
              <Flame className="size-3.5 text-amber-500" />
              Send to Kitchen
            </Button>
            <Button
              type="button"
              variant="outline"
              disabled={isSubmitting || cart.length === 0}
              onClick={handleHold}
              className="rounded-full text-xs font-bold gap-1.5 border-amber-500/40 text-amber-600 dark:text-amber-400 hover:bg-amber-500/10 cursor-pointer"
            >
              <Pause className="size-3.5" />
              Hold Order
            </Button>
          </div>

          <Button
            type="button"
            disabled={isSubmitting || cart.length === 0}
            onClick={() => {
              if (cart.length === 0) {
                onShowToast("Add items before checking out", "error")
                return
              }
              setIsCheckoutOpen(true)
            }}
            className="w-full h-10 rounded-full text-sm font-extrabold gap-2 cursor-pointer shadow-sm"
          >
            <CreditCard className="size-4" />
            Checkout &amp; Pay
          </Button>
        </div>
      </Card>

      {/* Modals */}
      <KitchenNoteModal
        isOpen={noteModalIdx !== null}
        itemName={noteModalIdx !== null ? cart[noteModalIdx]?.item_name || "" : ""}
        initialNote={
          noteModalIdx !== null ? cart[noteModalIdx]?.kitchen_note || "" : ""
        }
        onClose={() => setNoteModalIdx(null)}
        onSave={(note) => {
          if (noteModalIdx !== null) {
            saveKitchenNote(noteModalIdx, note)
          }
        }}
      />

      <CheckoutModal
        isOpen={isCheckoutOpen}
        currency={currency}
        orderType={orderType}
        tableNumber={selectedTable?.table_number}
        selectedRoomId={selectedRoomId}
        guestName={guestName}
        grandTotalPkr={grandTotal}
        occupiedRooms={occupiedRooms}
        isSubmitting={isSubmitting}
        onClose={() => setIsCheckoutOpen(false)}
        onConfirm={handleCheckoutConfirm}
      />
    </div>
  )
}
