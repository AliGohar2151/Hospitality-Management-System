"use client"

import * as React from "react"
import { Card, CardTitle, CardDescription } from "@workspace/ui/components/card"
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
import {
  DataTable,
  createSelectColumn,
  DataTableColumnHeader,
} from "@/components/shared/data-table"
import { AppSelect } from "@/components/shared/app-select"
import type { ColumnDef } from "@tanstack/react-table"
import type {
  HkLostAndFoundItem,
  HkLostFoundCategory,
  HkLostFoundStatus,
} from "@workspace/types"
import { PackageSearch, Plus, CheckCircle2, Trash2 } from "lucide-react"

interface HkLostFoundViewProps {
  items: HkLostAndFoundItem[]
  onCreateItem: (payload: any) => Promise<void>
  onClaimItem: (id: string, payload: any) => Promise<void>
  onDisposeItem: (id: string) => Promise<void>
}

const CATEGORY_LABELS: Record<HkLostFoundCategory, string> = {
  VALUABLES_ELECTRONICS: "Electronics / Valuables",
  DOCUMENTS_ID: "Documents / IDs",
  CLOTHING_PERSONAL: "Apparel / Personal",
  JEWELRY: "Jewelry",
  OTHER: "Other",
}

export function HkLostFoundView({
  items,
  onCreateItem,
  onClaimItem,
  onDisposeItem,
}: HkLostFoundViewProps) {
  const [isAddOpen, setIsAddOpen] = React.useState(false)
  const [claimItem, setClaimItem] = React.useState<HkLostAndFoundItem | null>(null)
  const [isSubmitting, setIsSubmitting] = React.useState(false)

  // Log Item Form
  const [locationFound, setLocationFound] = React.useState("")
  const [foundBy, setFoundBy] = React.useState("Maria Santos")
  const [lockerNo, setLockerNo] = React.useState("Locker B-01")
  const [category, setCategory] =
    React.useState<HkLostFoundCategory>("VALUABLES_ELECTRONICS")
  const [description, setDescription] = React.useState("")
  const [lastOccupant, setLastOccupant] = React.useState("")
  const [lastContact, setLastContact] = React.useState("")

  // Claim Form
  const [claimedByName, setClaimedByName] = React.useState("")
  const [claimedByCnic, setClaimedByCnic] = React.useState("")
  const [supervisorSign, setSupervisorSign] = React.useState("Supervisor Amina")

  const unclaimedCount = items.filter((i) => i.status === "UNCLAIMED").length
  const claimedCount = items.filter((i) => i.status === "CLAIMED").length

  const handleAddSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!locationFound.trim() || !description.trim()) return
    setIsSubmitting(true)
    try {
      await onCreateItem({
        location_found: locationFound.trim(),
        found_by_staff: foundBy.trim() || "Housekeeping Staff",
        storage_locker: lockerNo.trim() || "Locker A-01",
        category,
        description: description.trim(),
        last_occupant_name: lastOccupant.trim() || undefined,
        last_occupant_contact: lastContact.trim() || undefined,
      })
      setLocationFound("")
      setDescription("")
      setLastOccupant("")
      setLastContact("")
      setIsAddOpen(false)
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleClaimSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!claimItem || !claimedByName.trim() || !claimedByCnic.trim()) return
    setIsSubmitting(true)
    try {
      await onClaimItem(claimItem.id, {
        claimed_by_name: claimedByName.trim(),
        claimed_by_cnic: claimedByCnic.trim(),
        supervisor_sign: supervisorSign.trim() || "HK Supervisor",
      })
      setClaimedByName("")
      setClaimedByCnic("")
      setClaimItem(null)
    } finally {
      setIsSubmitting(false)
    }
  }

  const columns = React.useMemo<ColumnDef<HkLostAndFoundItem>[]>(
    () => [
      createSelectColumn<HkLostAndFoundItem>(),
      {
        accessorKey: "serial_number",
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Serial #" />
        ),
        cell: ({ row }) => (
          <span className="font-mono font-bold text-foreground">
            {row.getValue("serial_number")}
          </span>
        ),
        enableSorting: true,
      },
      {
        accessorKey: "description",
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Article & Location" />
        ),
        cell: ({ row }) => {
          const item = row.original
          return (
            <div>
              <p className="font-bold text-foreground">{item.description}</p>
              <p className="text-[11px] text-muted-foreground">
                Found in {item.location_found} &bull; Locker: {item.storage_locker}
              </p>
            </div>
          )
        },
        enableSorting: true,
      },
      {
        accessorKey: "category",
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Category" />
        ),
        cell: ({ row }) => (
          <Badge variant="outline" className="rounded-full text-[11px]">
            {CATEGORY_LABELS[row.getValue("category") as HkLostFoundCategory]}
          </Badge>
        ),
        filterFn: (row, id, value: string[]) => value.includes(row.getValue(id)),
      },
      {
        accessorKey: "found_by_staff",
        header: "Found By",
        cell: ({ row }) => {
          const item = row.original
          return (
            <div className="text-xs">
              <span className="font-medium text-foreground">{item.found_by_staff}</span>
              <p className="text-[11px] text-muted-foreground font-mono">
                {item.date_found} {item.time_found}
              </p>
            </div>
          )
        },
      },
      {
        accessorKey: "status",
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Status" />
        ),
        cell: ({ row }) => {
          const st = row.getValue("status") as HkLostFoundStatus
          const cls =
            st === "CLAIMED"
              ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
              : st === "UNCLAIMED"
                ? "bg-amber-500/15 text-amber-700 dark:text-amber-300"
                : "bg-muted text-muted-foreground"
          return <Badge className={`rounded-full text-[11px] ${cls}`}>{st}</Badge>
        },
        filterFn: (row, id, value: string[]) => value.includes(row.getValue(id)),
      },
      {
        id: "actions",
        header: () => <span className="sr-only">Actions</span>,
        cell: ({ row }) => {
          const item = row.original
          if (item.status !== "UNCLAIMED") {
            return (
              <span className="text-[11px] text-muted-foreground">
                {item.claimed_by_name ? `Released to ${item.claimed_by_name}` : "Closed"}
              </span>
            )
          }
          return (
            <div className="flex items-center justify-end gap-1.5">
              <Button
                size="sm"
                onClick={() => {
                  setClaimedByName(item.last_occupant_name || "")
                  setClaimItem(item)
                }}
                className="h-7 px-3 rounded-full text-xs gap-1 bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer"
              >
                <CheckCircle2 className="size-3" />
                Claim &amp; Release
              </Button>
              <Button
                size="icon-xs"
                variant="ghost"
                onClick={() => onDisposeItem(item.id)}
                className="size-7 rounded-full text-muted-foreground hover:text-destructive cursor-pointer"
                title="Mark Disposed / Donated"
              >
                <Trash2 className="size-3.5" />
              </Button>
            </div>
          )
        },
        enableSorting: false,
        enableHiding: false,
      },
    ],
    [onDisposeItem]
  )

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold font-heading text-foreground flex items-center gap-2">
            <PackageSearch className="size-5 text-primary" />
            Lost &amp; Found Property Register
          </h2>
          <p className="text-xs text-muted-foreground">
            Secures, categorizes, and verifies release of guest items left behind in rooms or public areas.
          </p>
        </div>

        <Button
          type="button"
          onClick={() => setIsAddOpen(true)}
          className="rounded-full text-xs font-bold gap-1.5 cursor-pointer"
        >
          <Plus className="size-4" />
          Log Found Item
        </Button>
      </div>

      {/* KPI Badges Row */}
      <div className="grid grid-cols-3 gap-3">
        <Card className="p-4 rounded-3xl border shadow-xs space-y-1">
          <span className="text-[11px] font-semibold uppercase text-muted-foreground">
            Unclaimed in Vault
          </span>
          <p className="text-2xl font-extrabold text-amber-600 dark:text-amber-400 font-heading">
            {unclaimedCount}
          </p>
        </Card>
        <Card className="p-4 rounded-3xl border shadow-xs space-y-1">
          <span className="text-[11px] font-semibold uppercase text-muted-foreground">
            Claimed by Guests
          </span>
          <p className="text-2xl font-extrabold text-emerald-600 dark:text-emerald-400 font-heading">
            {claimedCount}
          </p>
        </Card>
        <Card className="p-4 rounded-3xl border shadow-xs space-y-1">
          <span className="text-[11px] font-semibold uppercase text-muted-foreground">
            Total Logged
          </span>
          <p className="text-2xl font-extrabold text-foreground font-heading">
            {items.length}
          </p>
        </Card>
      </div>

      <Card className="p-4 rounded-3xl border shadow-xs space-y-4">
        <div>
          <CardTitle className="text-base font-semibold">Property Custody Ledger</CardTitle>
          <CardDescription className="text-xs">
            Tracks locker placement, guest contact trace, and ID-verified release sign-offs.
          </CardDescription>
        </div>

        <DataTable
          columns={columns}
          data={items}
          searchPlaceholder="Search by description, location, serial #..."
          facetedFilters={[
            {
              columnId: "status",
              title: "Status",
              options: [
                { label: "Unclaimed", value: "UNCLAIMED" },
                { label: "Claimed", value: "CLAIMED" },
                { label: "Disposed", value: "DISPOSED" },
              ],
            },
            {
              columnId: "category",
              title: "Category",
              options: Object.entries(CATEGORY_LABELS).map(([val, label]) => ({
                label,
                value: val,
              })),
            },
          ]}
          emptyMessage="No Lost & Found items logged."
          pageSize={10}
        />
      </Card>

      {/* Log Found Item Modal */}
      <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
        <DialogContent className="max-w-lg rounded-3xl">
          <DialogHeader>
            <DialogTitle>Log Lost &amp; Found Property</DialogTitle>
            <DialogDescription className="text-xs">
              Record item details, storage locker, and suspected last occupant.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleAddSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">Location / Room Found *</Label>
                <Input
                  required
                  value={locationFound}
                  onChange={(e) => setLocationFound(e.target.value)}
                  placeholder="e.g. Room 201 / Lobby Lounge"
                  className="h-9 rounded-full text-xs"
                />
              </div>

              <AppSelect
                label="Category"
                value={category}
                onValueChange={(v) => setCategory(v as HkLostFoundCategory)}
                options={Object.entries(CATEGORY_LABELS).map(([value, label]) => ({
                  value,
                  label,
                }))}
                triggerClassName="rounded-full h-9 text-xs"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">Found By (Staff Name)</Label>
                <Input
                  value={foundBy}
                  onChange={(e) => setFoundBy(e.target.value)}
                  className="h-9 rounded-full text-xs"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">Storage Locker / Bin #</Label>
                <Input
                  value={lockerNo}
                  onChange={(e) => setLockerNo(e.target.value)}
                  className="h-9 rounded-full text-xs font-mono"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">
                Detailed Article Description *
              </Label>
              <Textarea
                required
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Brand, color, serial no., condition..."
                className="rounded-2xl text-xs"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">Last Occupant Name</Label>
                <Input
                  value={lastOccupant}
                  onChange={(e) => setLastOccupant(e.target.value)}
                  className="h-9 rounded-full text-xs"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">Occupant Contact</Label>
                <Input
                  value={lastContact}
                  onChange={(e) => setLastContact(e.target.value)}
                  className="h-9 rounded-full text-xs"
                />
              </div>
            </div>

            <DialogFooter className="gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsAddOpen(false)}
                className="rounded-full cursor-pointer"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={isSubmitting}
                className="rounded-full cursor-pointer"
              >
                {isSubmitting ? "Saving..." : "Log Property"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Claim & Release Modal */}
      <Dialog open={!!claimItem} onOpenChange={(o) => !o && setClaimItem(null)}>
        <DialogContent className="max-w-md rounded-3xl">
          <DialogHeader>
            <DialogTitle>Claim &amp; Property Release</DialogTitle>
            <DialogDescription className="text-xs">
              {claimItem?.serial_number} &bull; {claimItem?.description}
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleClaimSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Claimant Full Name *</Label>
              <Input
                required
                value={claimedByName}
                onChange={(e) => setClaimedByName(e.target.value)}
                className="h-9 rounded-full text-xs"
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">
                CNIC / Passport Verification No. *
              </Label>
              <Input
                required
                value={claimedByCnic}
                onChange={(e) => setClaimedByCnic(e.target.value)}
                placeholder="e.g. 42101-1234567-1"
                className="h-9 rounded-full text-xs font-mono"
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Releasing Supervisor</Label>
              <Input
                value={supervisorSign}
                onChange={(e) => setSupervisorSign(e.target.value)}
                className="h-9 rounded-full text-xs"
              />
            </div>

            <DialogFooter className="gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setClaimItem(null)}
                className="rounded-full cursor-pointer"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={isSubmitting}
                className="rounded-full bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer"
              >
                {isSubmitting ? "Releasing..." : "Verify & Release Item"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
