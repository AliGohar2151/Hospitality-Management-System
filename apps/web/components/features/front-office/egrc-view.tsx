"use client"

import * as React from "react"
import {
  Card,
  CardContent,
  CardHeader,
} from "@workspace/ui/components/card"
import { Button } from "@workspace/ui/components/button"
import { Input } from "@workspace/ui/components/input"
import { Badge } from "@workspace/ui/components/badge"
import { Tabs, TabsList, TabsTrigger } from "@workspace/ui/components/tabs"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuGroup,
} from "@workspace/ui/components/dropdown-menu"
import {
  DataTable,
  createSelectColumn,
  DataTableColumnHeader,
  DataTableRowActions,
  type DataTableBulkAction,
  type DataTableFacetedFilterConfig,
} from "@/components/shared/data-table"
import type { ColumnDef } from "@tanstack/react-table"
import { formatPKR } from "@/lib/utils/currency"
import type { Reservation, Room } from "@workspace/types"
import { EgrcCardModal, type EgrcCardData } from "./egrc-card-modal"
import {
  FileCheck,
  Search,
  UserCheck,
  Building,
  Key,
  Printer,
  MoreHorizontal,
  CheckCircle2,
  Clock,
  UserPlus,
  Eye,
  FileSpreadsheet,
  Receipt,
  Download,
  Edit,
} from "lucide-react"

interface EgrcViewProps {
  reservations: Reservation[]
  rooms: Room[]
  onStartCheckIn: (reservation: Reservation) => void
  onWalkInCheckIn: () => void
  onOpenEditReservation: (res: Reservation) => void
  onNavigateToCashiering?: (roomId?: string) => void
}

export function EgrcView({
  reservations,
  rooms,
  onStartCheckIn,
  onWalkInCheckIn,
  onOpenEditReservation,
  onNavigateToCashiering,
}: EgrcViewProps) {
  const [activeTab, setActiveTab] = React.useState<"arrivals" | "inhouse" | "all">("arrivals")
  const [searchQuery, setSearchQuery] = React.useState("")
  const [selectedRoomType, setSelectedRoomType] = React.useState<string>("ALL")
  const [selectedEgrcForView, setSelectedEgrcForView] = React.useState<EgrcCardData | null>(null)

  // Segregate reservations
  const expectedArrivals = React.useMemo(() => {
    return reservations.filter((r) => r.status === "CONFIRMED")
  }, [reservations])

  const inHouseGuests = React.useMemo(() => {
    return reservations.filter((r) => r.status === "CHECKED_IN")
  }, [reservations])

  // KPIs
  const vcRoomsCount = rooms.filter((r) => r.pms_status === "VC").length
  const totalHeldDeposits = expectedArrivals.reduce(
    (sum, r) => sum + (Number(r.deposit_amount) || 0),
    0
  )

  // Filtered lists based on search & room category
  const filterList = (list: Reservation[]) => {
    return list.filter((res) => {
      const q = searchQuery.toLowerCase().trim()
      const assignedRm = rooms.find((r) => r.id === res.assigned_room_id)
      const guestPhone = (res.guest as any)?.phone || res.guest?.contact_number || ""

      const matchesSearch =
        !q ||
        res.booking_reference.toLowerCase().includes(q) ||
        (res.guest?.full_name && res.guest.full_name.toLowerCase().includes(q)) ||
        (res.guest?.passport_or_cnic && res.guest.passport_or_cnic.toLowerCase().includes(q)) ||
        guestPhone.toLowerCase().includes(q) ||
        (assignedRm && assignedRm.room_number.toLowerCase().includes(q))

      const matchesType =
        selectedRoomType === "ALL" ||
        res.room_type_requested === selectedRoomType ||
        (assignedRm && assignedRm.room_type === selectedRoomType)

      return matchesSearch && matchesType
    })
  }

  const filteredArrivals = React.useMemo(
    () => filterList(expectedArrivals),
    [expectedArrivals, searchQuery, selectedRoomType, rooms]
  )
  const filteredInHouse = React.useMemo(
    () => filterList(inHouseGuests),
    [inHouseGuests, searchQuery, selectedRoomType, rooms]
  )
  const filteredAll = React.useMemo(
    () => filterList(reservations),
    [reservations, searchQuery, selectedRoomType, rooms]
  )

  const handleOpenEgrcPreview = (res: Reservation) => {
    const rm = rooms.find((r) => r.id === res.assigned_room_id)
    const cardData: EgrcCardData = {
      bookingReference: res.booking_reference,
      guestName: res.guest?.full_name || "In-House Guest",
      passportOrCnic: res.guest?.passport_or_cnic || undefined,
      phone: (res.guest as any)?.phone || res.guest?.contact_number || undefined,
      email: res.guest?.email || undefined,
      nationality: res.guest?.nationality || "Pakistani",
      rankOrDesignation: res.guest?.rank_or_designation,
      organizationOrCompany: res.guest?.company_name,
      purposeOfVisit: "OFFICIAL_DUTY",
      vehicleRegistrationNo: (res as any)?.vehicle_registration_no,
      roomNumber: rm?.room_number || "TBD",
      roomType: rm?.room_type || res.room_type_requested,
      floor: rm?.floor,
      ratePerNight: rm?.base_rate || res.agreed_room_rate || 20000,
      checkInDate: res.check_in_date,
      checkOutDate: res.check_out_date,
      totalNights: res.total_nights,
      arrivalDateTime: res.actual_check_in_at || new Date().toISOString(),
      billingArrangement: "DIRECT_GUEST",
      creditCardMasked: "**** **** **** 4242",
      preAuthAmount: 15000,
      advanceDeposit: Number(res.deposit_amount) || 0,
      keyCardCode: rm ? `KEY-${rm.room_number}` : undefined,
      digitalSignature: res.guest?.full_name || "ELECTRONICALLY_VERIFIED",
      agentId: "AGENT-FO-01",
      supervisor: "Duty Manager",
      acceptedTerms: true,
      nonSmokingAgreed: true,
      inRoomSafeAck: true,
    }
    setSelectedEgrcForView(cardData)
  }

  // Arrivals Columns
  const arrivalsColumns = React.useMemo<ColumnDef<Reservation>[]>(
    () => [
      createSelectColumn<Reservation>(),
      {
        id: "guest",
        accessorFn: (row) =>
          `${row.guest?.full_name || ""} ${row.guest?.rank_or_designation || ""} ${row.guest?.company_name || ""} ${row.guest?.passport_or_cnic || ""}`,
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Guest Information" />
        ),
        cell: ({ row }) => {
          const res = row.original
          const phone = (res.guest as any)?.phone || res.guest?.contact_number
          return (
            <div>
              <div className="font-semibold text-foreground text-sm flex items-center gap-1.5">
                {res.guest?.rank_or_designation && (
                  <Badge variant="outline" className="text-[10px] font-medium border-primary/30 text-primary">
                    {res.guest.rank_or_designation}
                  </Badge>
                )}
                <span>{res.guest?.full_name || "Guest Name Pending"}</span>
              </div>
              {res.guest?.company_name && (
                <div className="text-[11px] font-medium text-primary/80">
                  {res.guest.company_name}
                </div>
              )}
              <div className="text-[11px] text-muted-foreground flex items-center gap-1.5 mt-0.5">
                <span>CNIC:</span>
                <span className="font-mono font-medium text-foreground">
                  {res.guest?.passport_or_cnic || "Pending"}
                </span>
                <span>&bull;</span>
                <span>{phone || res.guest?.nationality || "Pakistani"}</span>
              </div>
            </div>
          )
        },
        enableSorting: true,
      },
      {
        accessorKey: "booking_reference",
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Booking Ref" />
        ),
        cell: ({ row }) => (
          <Badge variant="outline" className="font-mono text-xs font-semibold">
            {row.getValue("booking_reference")}
          </Badge>
        ),
        enableSorting: true,
      },
      {
        accessorKey: "room_type_requested",
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Room Allocation" />
        ),
        cell: ({ row }) => {
          const res = row.original
          const assignedRoom = rooms.find((r) => r.id === res.assigned_room_id)
          return assignedRoom ? (
            <div className="space-y-0.5">
              <Badge className="bg-emerald-600/10 text-emerald-600 border-emerald-500/30 text-[11px]">
                Room {assignedRoom.room_number} &bull; Floor {assignedRoom.floor}
              </Badge>
              <div className="text-[11px] text-muted-foreground capitalize">
                {res.room_type_requested.replace(/_/g, " ").toLowerCase()}
              </div>
            </div>
          ) : (
            <div className="space-y-0.5">
              <Badge variant="outline" className="text-amber-600 border-amber-500/30 text-[11px]">
                Auto-Assign at Desk
              </Badge>
              <div className="text-[11px] text-muted-foreground capitalize">
                {res.room_type_requested.replace(/_/g, " ").toLowerCase()}
              </div>
            </div>
          )
        },
        filterFn: (row, id, value: string[]) => value.includes(row.getValue(id)),
        enableSorting: true,
      },
      {
        accessorKey: "check_in_date",
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Stay Schedule" />
        ),
        cell: ({ row }) => {
          const res = row.original
          return (
            <div>
              <div className="font-medium text-foreground">
                {res.check_in_date} &rarr; {res.check_out_date}
              </div>
              <div className="text-[11px] text-muted-foreground">
                {res.total_nights} Nights &bull; {res.adults_count || 1} Adult{(res.adults_count || 1) > 1 ? "s" : ""}
              </div>
            </div>
          )
        },
        enableSorting: true,
      },
      {
        accessorKey: "deposit_amount",
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Deposit / Guarantee" />
        ),
        cell: ({ row }) => {
          const deposit = Number(row.original.deposit_amount) || 0
          return deposit > 0 ? (
            <Badge variant="secondary" className="font-mono text-xs text-emerald-600 bg-emerald-500/10">
              {formatPKR(deposit)} Paid
            </Badge>
          ) : (
            <span className="text-[11px] text-muted-foreground font-mono">
              Guarantee on File
            </span>
          )
        },
        enableSorting: true,
      },
      {
        id: "actions",
        header: () => <span className="sr-only">e-GRC Action</span>,
        cell: ({ row }) => {
          const res = row.original
          return (
            <div className="flex items-center justify-end gap-1.5" onClick={(e) => e.stopPropagation()}>
              <Button
                size="sm"
                onClick={() => onStartCheckIn(res)}
                className="gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white h-8 text-xs font-semibold cursor-pointer shadow-2xs"
              >
                <FileCheck className="size-3.5" />
                Complete e-GRC
              </Button>
              <DataTableRowActions
                row={res}
                actions={[
                  {
                    label: "Fast-Track Check-In",
                    icon: FileCheck,
                    onClick: (r) => onStartCheckIn(r),
                  },
                  {
                    label: "Edit Reservation",
                    icon: Edit,
                    onClick: (r) => onOpenEditReservation(r),
                  },
                ]}
              />
            </div>
          )
        },
        enableSorting: false,
        enableHiding: false,
      },
    ],
    [rooms, onStartCheckIn, onOpenEditReservation]
  )

  // In-House Columns
  const inHouseColumns = React.useMemo<ColumnDef<Reservation>[]>(
    () => [
      createSelectColumn<Reservation>(),
      {
        id: "guest",
        accessorFn: (row) =>
          `${row.guest?.full_name || ""} ${row.guest?.rank_or_designation || ""} ${row.guest?.company_name || ""} ${row.guest?.passport_or_cnic || ""}`,
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Registered Guest" />
        ),
        cell: ({ row }) => {
          const res = row.original
          return (
            <div>
              <div className="font-semibold text-foreground text-sm flex items-center gap-1.5">
                {res.guest?.rank_or_designation && (
                  <Badge variant="outline" className="text-[10px] font-medium border-primary/30 text-primary">
                    {res.guest.rank_or_designation}
                  </Badge>
                )}
                <span>{res.guest?.full_name || "In-House Guest"}</span>
              </div>
              <div className="text-[11px] text-muted-foreground flex items-center gap-1 mt-0.5">
                <span>CNIC:</span>
                <span className="font-mono font-medium text-foreground">
                  {res.guest?.passport_or_cnic || "Verified on File"}
                </span>
              </div>
            </div>
          )
        },
        enableSorting: true,
      },
      {
        id: "room_key",
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Room & Key" />
        ),
        cell: ({ row }) => {
          const res = row.original
          const assignedRoom = rooms.find((r) => r.id === res.assigned_room_id)
          const keyCard = assignedRoom ? `KEY-${assignedRoom.room_number}` : "ISSUED"
          return (
            <div>
              <div className="font-bold text-foreground text-sm flex items-center gap-1.5">
                <Building className="size-3.5 text-primary" />
                Room {assignedRoom?.room_number || "—"}
              </div>
              <div className="text-[11px] text-muted-foreground flex items-center gap-1 mt-0.5">
                <Key className="size-3 text-emerald-600" />
                <span className="font-mono">{keyCard}</span>
                <span>&bull;</span>
                <span>Floor {assignedRoom?.floor || 1}</span>
              </div>
            </div>
          )
        },
        enableSorting: true,
      },
      {
        accessorKey: "booking_reference",
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Registration Ref" />
        ),
        cell: ({ row }) => (
          <div>
            <Badge variant="outline" className="font-mono text-xs">
              {row.getValue("booking_reference")}
            </Badge>
            <div className="text-[10px] text-muted-foreground mt-0.5">
              e-GRC Active
            </div>
          </div>
        ),
        enableSorting: true,
      },
      {
        accessorKey: "check_in_date",
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Stay Duration" />
        ),
        cell: ({ row }) => {
          const res = row.original
          return (
            <div>
              <div className="font-medium text-foreground">
                {res.check_in_date} &rarr; {res.check_out_date}
              </div>
              <div className="text-[11px] text-muted-foreground">
                {res.total_nights} Nights &bull; Dep. 12:00 PM
              </div>
            </div>
          )
        },
        enableSorting: true,
      },
      {
        id: "compliance",
        header: () => <span>Status & Compliance</span>,
        cell: () => (
          <div className="flex items-center gap-1.5">
            <Badge className="bg-emerald-600 text-white font-medium text-[10px] px-2 py-0.5">
              Checked In
            </Badge>
            <Badge variant="secondary" className="text-[10px] text-emerald-600 bg-emerald-500/10">
              Safe & Non-Smoking Ack
            </Badge>
          </div>
        ),
      },
      {
        id: "actions",
        header: () => <span className="sr-only">Actions</span>,
        cell: ({ row }) => {
          const res = row.original
          const assignedRoom = rooms.find((r) => r.id === res.assigned_room_id)
          return (
            <div className="flex items-center justify-end gap-1.5" onClick={(e) => e.stopPropagation()}>
              <Button
                size="sm"
                variant="outline"
                onClick={() => handleOpenEgrcPreview(res)}
                className="gap-1.5 h-8 text-xs font-medium cursor-pointer"
              >
                <Printer className="size-3.5" />
                View / Print e-GRC
              </Button>
              <DataTableRowActions
                row={res}
                actions={[
                  {
                    label: "Inspect e-GRC Slip",
                    icon: Eye,
                    onClick: (r) => handleOpenEgrcPreview(r),
                  },
                  ...(onNavigateToCashiering
                    ? [
                        {
                          label: "Open Master Folio",
                          icon: Receipt,
                          onClick: () => onNavigateToCashiering(assignedRoom?.id),
                        },
                      ]
                    : []),
                  {
                    label: "Reservation Details",
                    icon: Edit,
                    onClick: (r) => onOpenEditReservation(r),
                  },
                ]}
              />
            </div>
          )
        },
        enableSorting: false,
        enableHiding: false,
      },
    ],
    [rooms, handleOpenEgrcPreview, onNavigateToCashiering, onOpenEditReservation]
  )

  // All Columns
  const allColumns = React.useMemo<ColumnDef<Reservation>[]>(
    () => [
      createSelectColumn<Reservation>(),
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
              <div className="font-semibold text-foreground text-sm flex items-center gap-1.5">
                {res.guest?.rank_or_designation && (
                  <Badge variant="outline" className="text-[10px] font-medium border-primary/30 text-primary">
                    {res.guest.rank_or_designation}
                  </Badge>
                )}
                <span>{res.guest?.full_name || "Guest Record"}</span>
              </div>
              {res.guest?.company_name && (
                <div className="text-[11px] text-muted-foreground">{res.guest.company_name}</div>
              )}
            </div>
          )
        },
        enableSorting: true,
      },
      {
        accessorKey: "booking_reference",
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Booking Ref" />
        ),
        cell: ({ row }) => (
          <Badge variant="outline" className="font-mono text-xs">
            {row.getValue("booking_reference")}
          </Badge>
        ),
        enableSorting: true,
      },
      {
        accessorKey: "room_type_requested",
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Room Category" />
        ),
        cell: ({ row }) => {
          const res = row.original
          const assignedRoom = rooms.find((r) => r.id === res.assigned_room_id)
          return assignedRoom ? (
            <span className="font-medium">Room {assignedRoom.room_number}</span>
          ) : (
            <span className="text-muted-foreground capitalize">
              {res.room_type_requested.replace(/_/g, " ").toLowerCase()}
            </span>
          )
        },
        filterFn: (row, id, value: string[]) => value.includes(row.getValue(id)),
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
              <div className="text-[11px] text-muted-foreground">
                {res.total_nights} Nights
              </div>
            </div>
          )
        },
        enableSorting: true,
      },
      {
        accessorKey: "status",
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="PMS Status" />
        ),
        cell: ({ row }) => {
          const status = row.original.status
          return (
            <Badge
              variant={
                status === "CHECKED_IN"
                  ? "default"
                  : status === "CONFIRMED"
                  ? "secondary"
                  : "outline"
              }
              className={`text-[10px] ${
                status === "CHECKED_IN" ? "bg-emerald-600 text-white" : ""
              }`}
            >
              {status}
            </Badge>
          )
        },
        filterFn: (row, id, value: string[]) => value.includes(row.getValue(id)),
        enableSorting: true,
      },
      {
        id: "actions",
        header: () => <span className="sr-only">Actions</span>,
        cell: ({ row }) => {
          const res = row.original
          return (
            <div className="flex items-center justify-end gap-1.5" onClick={(e) => e.stopPropagation()}>
              {res.status === "CONFIRMED" && (
                <Button
                  size="sm"
                  onClick={() => onStartCheckIn(res)}
                  className="gap-1 bg-emerald-600 hover:bg-emerald-700 text-white h-7 text-xs cursor-pointer"
                >
                  Check-In
                </Button>
              )}
              {res.status === "CHECKED_IN" && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => handleOpenEgrcPreview(res)}
                  className="h-7 text-xs cursor-pointer"
                >
                  e-GRC Slip
                </Button>
              )}
              <DataTableRowActions
                row={res}
                actions={[
                  {
                    label: "Reservation Details",
                    icon: Edit,
                    onClick: (r) => onOpenEditReservation(r),
                  },
                ]}
              />
            </div>
          )
        },
        enableSorting: false,
        enableHiding: false,
      },
    ],
    [rooms, onStartCheckIn, handleOpenEgrcPreview, onOpenEditReservation]
  )

  return (
    <div className="space-y-6">
      {/* Top Banner & Quick Walk-In Button */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold font-heading tracking-tight flex items-center gap-2">
            <FileCheck className="size-6 text-emerald-600" />
            AMSC Training Centre &bull; Guest Registration Terminal
          </h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            NASTP Kamra &bull; Front Office Operations &bull; Guest Registration Card, rank/unit verification, and room key license.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Button
            onClick={onWalkInCheckIn}
            className="gap-2 bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs h-9 text-xs font-semibold cursor-pointer"
          >
            <UserPlus className="size-4" />
            New Walk-In Registration
          </Button>
        </div>
      </div>

      {/* KPI Stats Ribbon */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <Card className="p-3.5 bg-card/60 backdrop-blur-xs border shadow-xs space-y-1">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-medium text-muted-foreground uppercase">Expected Arrivals</span>
            <Clock className="size-3.5 text-blue-500" />
          </div>
          <div className="text-2xl font-bold text-foreground font-heading">
            {expectedArrivals.length}
          </div>
          <p className="text-[10px] text-muted-foreground">Pending e-GRC check-in</p>
        </Card>

        <Card className="p-3.5 bg-card/60 backdrop-blur-xs border shadow-xs space-y-1">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-medium text-muted-foreground uppercase">In-House Guests</span>
            <UserCheck className="size-3.5 text-emerald-500" />
          </div>
          <div className="text-2xl font-bold text-emerald-600 font-heading">
            {inHouseGuests.length}
          </div>
          <p className="text-[10px] text-muted-foreground">Completed e-GRC cards</p>
        </Card>

        <Card className="p-3.5 bg-card/60 backdrop-blur-xs border shadow-xs space-y-1">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-medium text-muted-foreground uppercase">Vacant Clean (VC)</span>
            <Building className="size-3.5 text-amber-500" />
          </div>
          <div className="text-2xl font-bold text-foreground font-heading">
            {vcRoomsCount}
          </div>
          <p className="text-[10px] text-muted-foreground">Rooms ready for immediate key</p>
        </Card>

        <Card className="p-3.5 bg-card/60 backdrop-blur-xs border shadow-xs space-y-1">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-medium text-muted-foreground uppercase">Held Deposits</span>
            <Receipt className="size-3.5 text-purple-500" />
          </div>
          <div className="text-2xl font-bold text-foreground font-heading">
            {formatPKR(totalHeldDeposits)}
          </div>
          <p className="text-[10px] text-muted-foreground">Auto-credited at check-in</p>
        </Card>
      </div>

      {/* Main Terminal Card */}
      <Card className="p-4 rounded-3xl border shadow-xs bg-card space-y-4">
        {/* Unified Segmented Tabs */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 border-b pb-3">
          <Tabs
            value={activeTab}
            onValueChange={(val) => setActiveTab(val as any)}
            className="w-auto"
          >
            <TabsList className="h-9 p-1 bg-muted/80 border border-border/40 rounded-full">
              <TabsTrigger
                value="arrivals"
                className="text-xs font-semibold px-3 gap-1.5 cursor-pointer rounded-full"
              >
                <Clock className="size-3.5 text-blue-500" />
                Expected Arrivals
                <Badge variant="secondary" className="ml-1 text-[10px] px-1.5 py-0 h-4 rounded-full">
                  {expectedArrivals.length}
                </Badge>
              </TabsTrigger>
              <TabsTrigger
                value="inhouse"
                className="text-xs font-semibold px-3 gap-1.5 cursor-pointer rounded-full"
              >
                <CheckCircle2 className="size-3.5 text-emerald-500" />
                Registered In-House
                <Badge variant="secondary" className="ml-1 text-[10px] px-1.5 py-0 h-4 rounded-full">
                  {inHouseGuests.length}
                </Badge>
              </TabsTrigger>
              <TabsTrigger
                value="all"
                className="text-xs font-semibold px-3 gap-1.5 cursor-pointer rounded-full"
              >
                <FileSpreadsheet className="size-3.5" />
                All Registrations
                <Badge variant="secondary" className="ml-1 text-[10px] px-1.5 py-0 h-4 rounded-full">
                  {reservations.length}
                </Badge>
              </TabsTrigger>
            </TabsList>
          </Tabs>

          <div className="text-xs text-muted-foreground flex items-center gap-1.5">
            <span>Official e-GRC Terminal</span>
            <span>&bull;</span>
            <span className="font-semibold text-foreground">NASTP Kamra</span>
          </div>
        </div>

        {/* TAB 1: EXPECTED ARRIVALS (PENDING e-GRC) */}
        {activeTab === "arrivals" && (
          <DataTable
            columns={arrivalsColumns}
            data={expectedArrivals}
            searchPlaceholder="Search expected guest, CNIC, booking ref, unit..."
            facetedFilters={[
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
            ]}
            bulkActions={[
              {
                label: "Export Arrivals (CSV)",
                icon: Download,
                onClick: (selected) => {
                  const headers = ["Reference,Guest,Rank,Company,CNIC,Room Type,Arrival,Departure"]
                  const rows = selected.map(
                    (r) =>
                      `"${r.booking_reference}","${r.guest?.full_name || ""}","${r.guest?.rank_or_designation || ""}","${r.guest?.company_name || ""}","${r.guest?.passport_or_cnic || ""}","${r.room_type_requested}","${r.check_in_date}","${r.check_out_date}"`
                  )
                  const blob = new Blob([[headers, ...rows].join("\n")], {
                    type: "text/csv;charset=utf-8;",
                  })
                  const url = URL.createObjectURL(blob)
                  const link = document.createElement("a")
                  link.href = url
                  link.download = `expected-arrivals-${new Date().toISOString().slice(0, 10)}.csv`
                  link.click()
                },
              },
            ]}
            emptyMessage="No pending expected arrivals for today."
            pageSize={10}
          />
        )}

        {/* TAB 2: REGISTERED IN-HOUSE (COMPLETED e-GRC) */}
        {activeTab === "inhouse" && (
          <DataTable
            columns={inHouseColumns}
            data={inHouseGuests}
            searchPlaceholder="Search in-house guest, room, key card, CNIC..."
            bulkActions={[
              {
                label: "Export In-House Manifest (CSV)",
                icon: Download,
                onClick: (selected) => {
                  const headers = ["Reference,Guest,Room,Check In,Check Out,Nights"]
                  const rows = selected.map((r) => {
                    const assignedRoom = rooms.find((rm) => rm.id === r.assigned_room_id)
                    return `"${r.booking_reference}","${r.guest?.full_name || ""}","${assignedRoom?.room_number || ""}","${r.check_in_date}","${r.check_out_date}",${r.total_nights}`
                  })
                  const blob = new Blob([[headers, ...rows].join("\n")], {
                    type: "text/csv;charset=utf-8;",
                  })
                  const url = URL.createObjectURL(blob)
                  const link = document.createElement("a")
                  link.href = url
                  link.download = `inhouse-manifest-${new Date().toISOString().slice(0, 10)}.csv`
                  link.click()
                },
              },
            ]}
            emptyMessage="No currently checked-in guests."
            pageSize={10}
          />
        )}

        {/* TAB 3: ALL REGISTRATIONS */}
        {activeTab === "all" && (
          <DataTable
            columns={allColumns}
            data={reservations}
            searchPlaceholder="Search all registrations, guests, reference..."
            facetedFilters={[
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
            ]}
            bulkActions={[
              {
                label: "Export Register (CSV)",
                icon: Download,
                onClick: (selected) => {
                  const headers = ["Reference,Guest,Status,Check In,Check Out"]
                  const rows = selected.map(
                    (r) =>
                      `"${r.booking_reference}","${r.guest?.full_name || ""}","${r.status}","${r.check_in_date}","${r.check_out_date}"`
                  )
                  const blob = new Blob([[headers, ...rows].join("\n")], {
                    type: "text/csv;charset=utf-8;",
                  })
                  const url = URL.createObjectURL(blob)
                  const link = document.createElement("a")
                  link.href = url
                  link.download = `registrations-all-${new Date().toISOString().slice(0, 10)}.csv`
                  link.click()
                },
              },
            ]}
            emptyMessage="No registrations found."
            pageSize={10}
          />
        )}
      </Card>

      {/* Official Form 2 e-GRC Card Modal */}
      <EgrcCardModal
        isOpen={!!selectedEgrcForView}
        onClose={() => setSelectedEgrcForView(null)}
        data={selectedEgrcForView}
      />
    </div>
  )
}
