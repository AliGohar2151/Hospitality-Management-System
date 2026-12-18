import type { PosMenuCategory, PosOrderType, PosPaymentMethod } from "@workspace/types"

export type PosCurrency = "PKR" | "USD"

export const USD_EXCHANGE_RATE = 280

export const POS_CATEGORIES: Array<"All" | PosMenuCategory> = [
  "All",
  "Starters",
  "Mains",
  "Grill & BBQ",
  "Fast Food",
  "Beverages",
  "Desserts",
]

export const POS_MENU_CATEGORY_OPTIONS: PosMenuCategory[] = [
  "Starters",
  "Mains",
  "Grill & BBQ",
  "Fast Food",
  "Beverages",
  "Desserts",
]

export const ORDER_TYPE_LABELS: Record<PosOrderType, string> = {
  DINE_IN: "Dine-In",
  TAKEAWAY: "Takeaway",
  DELIVERY: "Delivery",
  ROOM_SERVICE: "Room Service",
}

export const PAYMENT_METHOD_LABELS: Record<PosPaymentMethod, string> = {
  CASH: "Cash",
  CARD: "Card",
  DIGITAL_WALLET: "Digital Wallet",
  ROOM_CHARGE: "Room Charge",
  UNPAID: "Unpaid",
}

export function formatPosPrice(pkrAmount: number, currency: PosCurrency): string {
  const val = Number(pkrAmount) || 0
  if (currency === "USD") {
    return `$${(val / USD_EXCHANGE_RATE).toFixed(2)}`
  }
  return `Rs. ${Math.round(val).toLocaleString()}`
}
