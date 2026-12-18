export function formatPKR(amount: number | string | undefined | null): string {
  if (amount === undefined || amount === null || isNaN(Number(amount))) return "PKR 0"
  return `PKR ${Number(amount).toLocaleString("en-PK")}`
}
