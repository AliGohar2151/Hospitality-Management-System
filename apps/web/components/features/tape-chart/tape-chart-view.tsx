"use client"

import * as React from "react"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@workspace/ui/components/card"
import { Badge } from "@workspace/ui/components/badge"
import { Button } from "@workspace/ui/components/button"
import { Input } from "@workspace/ui/components/input"
import { Tabs, TabsList, TabsTrigger } from "@workspace/ui/components/tabs"
import type { Room, PmsStatus, RoomType, ReservationStatus } from "@workspace/types"
import { formatPKR } from "@/lib/utils/currency"
import { AppSelect, type SelectOption } from "@/components/shared/app-select"
import {
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  RotateCcw,
  LayoutGrid,
  CalendarRange,
  BedDouble,
  Search,
  Filter,
  CheckCircle2,
  Clock,
  Layers,
  User,
  Info,
  Calendar,
  GripVertical,
  Plus,
  Sparkles,
} from "lucide-react"

export interface TapeChartBooking {
  id: string
  bookingReference: string
  roomId: string
  guestId: string
  guestName: string
  contactNumber?: string
  email?: string
  checkInDate: string
  checkOutDate: string
  totalNights: number
  status: ReservationStatus
  roomType: RoomType
  rate: number
  mealPlan: string
}

export interface TapeChartData {
  startDate: string
  endDate: string
  dates: string[]
  rooms: Room[]
  bookings: TapeChartBooking[]
}

interface TapeChartViewProps {
  rooms: Room[]
  tapeChartData: TapeChartData | null
  currentStartDate: string
  onChangeStartDate: (newDate: string) => void
  onSelectRoomForReservation?: (roomId: string, date: string) => void
  onSelectReservation?: (resId: string) => void
  onMoveBooking?: (data: {
    bookingId: string
    newRoomId: string
    newCheckIn: string
    newCheckOut: string
    guestName?: string
  }) => Promise<void>
  onShowToast?: (text: string, type?: "success" | "error") => void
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

export function TapeChartView({
  rooms,
  tapeChartData,
  currentStartDate,
  onChangeStartDate,
  onSelectRoomForReservation,
  onSelectReservation,
  onMoveBooking,
  onShowToast,
}: TapeChartViewProps) {
  const floorOptions: SelectOption[] = [
    { value: "ALL", label: "All Floors" },
    { value: "1", label: "Floor 1 (Garden)" },
    { value: "2", label: "Floor 2 (Executive)" },
    { value: "3", label: "Floor 3 (Penthouse)" },
  ]

  const roomTypeFilterOptions: SelectOption[] = [
    { value: "ALL", label: "All Room Types" },
    { value: "STANDARD_SINGLE", label: "Standard Single" },
    { value: "TWIN", label: "Twin Room" },
    { value: "DELUXE_DOUBLE", label: "Deluxe Double" },
    { value: "EXECUTIVE_SUITE", label: "Executive Suite" },
  ]

  const [viewMode, setViewMode] = React.useState<"tape" | "rack">("tape")
  const [floorFilter, setFloorFilter] = React.useState<string>("ALL")
  const [typeFilter, setTypeFilter] = React.useState<string>("ALL")
  const [searchTerm, setSearchTerm] = React.useState<string>("")
  const [hoveredBooking, setHoveredBooking] = React.useState<TapeChartBooking | null>(null)

  // Synchronized local bookings for instantaneous optimistic UI drag & drop
  const [localBookings, setLocalBookings] = React.useState<TapeChartBooking[]>([])

  React.useEffect(() => {
    if (tapeChartData?.bookings) {
      setLocalBookings(tapeChartData.bookings)
    }
  }, [tapeChartData?.bookings])

  // Drag and drop state
  const [draggedBooking, setDraggedBooking] = React.useState<TapeChartBooking | null>(null)
  const [dragOverCell, setDragOverCell] = React.useState<{
    roomId: string
    dateStr: string
    isValid: boolean
  } | null>(null)

  // Generate 14 dates if tapeChartData hasn't loaded yet
  const dates = React.useMemo(() => {
    if (tapeChartData?.dates && tapeChartData.dates.length > 0) {
      return tapeChartData.dates
    }
    const list: string[] = []
    const start = new Date(currentStartDate || new Date().toISOString().slice(0, 10))
    for (let i = 0; i < 14; i++) {
      const d = new Date(start)
      d.setDate(d.getDate() + i)
      list.push(d.toISOString().slice(0, 10))
    }
    return list
  }, [tapeChartData, currentStartDate])

  const shiftDate = (days: number) => {
    const d = new Date(currentStartDate || new Date().toISOString().slice(0, 10))
    d.setDate(d.getDate() + days)
    onChangeStartDate(d.toISOString().slice(0, 10))
  }

  const resetToToday = () => {
    onChangeStartDate(new Date().toISOString().slice(0, 10))
  }

  // Filtered rooms
  const filteredRooms = React.useMemo(() => {
    const sourceRooms = (tapeChartData?.rooms && tapeChartData.rooms.length > 0)
      ? tapeChartData.rooms
      : rooms

    return sourceRooms.filter((r) => {
      const matchFloor = floorFilter === "ALL" || r.floor === Number(floorFilter)
      const matchType = typeFilter === "ALL" || r.room_type === typeFilter
      const matchSearch =
        !searchTerm ||
        r.room_number.includes(searchTerm) ||
        r.room_type.toLowerCase().includes(searchTerm.toLowerCase()) ||
        localBookings.some(
          (b) =>
            b.roomId === r.id &&
            b.guestName.toLowerCase().includes(searchTerm.toLowerCase())
        )
      return matchFloor && matchType && matchSearch
    })
  }, [tapeChartData, rooms, floorFilter, typeFilter, searchTerm, localBookings])

  // Group rooms by floor for rack view
  const roomsByFloor = React.useMemo(() => {
    const map = new Map<number, Room[]>()
    filteredRooms.forEach((r) => {
      const list = map.get(r.floor) || []
      list.push(r)
      map.set(r.floor, list)
    })
    return Array.from(map.entries()).sort(([a], [b]) => a - b)
  }, [filteredRooms])

  // Availability / Collision checker
  const isSlotAvailable = React.useCallback(
    (
      roomId: string,
      checkIn: string,
      checkOut: string,
      excludeBookingId?: string
    ): boolean => {
      return !localBookings.some((b) => {
        if (b.roomId !== roomId) return false
        if (excludeBookingId && b.id === excludeBookingId) return false
        // Overlap test: [checkIn, checkOut) vs [b.checkInDate, b.checkOutDate)
        return b.checkInDate < checkOut && b.checkOutDate > checkIn
      })
    },
    [localBookings]
  )

  // Drag and drop handlers
  const handleDragStart = (e: React.DragEvent, booking: TapeChartBooking) => {
    setDraggedBooking(booking)
    e.dataTransfer.setData("application/json", JSON.stringify(booking))
    e.dataTransfer.effectAllowed = "move"
  }

  const handleDragEnd = () => {
    setDraggedBooking(null)
    setDragOverCell(null)
  }

  const handleDragOver = (e: React.DragEvent, roomId: string, dateStr: string) => {
    e.preventDefault()
    if (!draggedBooking) return

    const targetRoom = filteredRooms.find((r) => r.id === roomId)
    if (!targetRoom || targetRoom.pms_status === "OOO") {
      e.dataTransfer.dropEffect = "none"
      if (!dragOverCell || dragOverCell.roomId !== roomId || dragOverCell.dateStr !== dateStr) {
        setDragOverCell({ roomId, dateStr, isValid: false })
      }
      return
    }

    const targetCheckOut = addDays(dateStr, draggedBooking.totalNights)
    const available = isSlotAvailable(roomId, dateStr, targetCheckOut, draggedBooking.id)

    e.dataTransfer.dropEffect = available ? "move" : "none"
    if (
      !dragOverCell ||
      dragOverCell.roomId !== roomId ||
      dragOverCell.dateStr !== dateStr ||
      dragOverCell.isValid !== available
    ) {
      setDragOverCell({ roomId, dateStr, isValid: available })
    }
  }

  const handleDragLeave = () => {
    setDragOverCell(null)
  }

  const handleDrop = async (e: React.DragEvent, roomId: string, dateStr: string) => {
    e.preventDefault()
    if (!draggedBooking) return

    const targetRoom = filteredRooms.find((r) => r.id === roomId)
    if (!targetRoom || targetRoom.pms_status === "OOO") {
      if (onShowToast) onShowToast(`Room ${targetRoom?.room_number || roomId} is Out of Order.`, "error")
      handleDragEnd()
      return
    }

    const targetCheckOut = addDays(dateStr, draggedBooking.totalNights)
    const available = isSlotAvailable(roomId, dateStr, targetCheckOut, draggedBooking.id)

    if (!available) {
      if (onShowToast) {
        onShowToast(
          `Cannot move: Room ${targetRoom.room_number} is already occupied between ${dateStr} and ${targetCheckOut}.`,
          "error"
        )
      }
      handleDragEnd()
      return
    }

    // Dropped on the same room and same date
    if (draggedBooking.roomId === roomId && draggedBooking.checkInDate === dateStr) {
      handleDragEnd()
      return
    }

    const previousBookings = [...localBookings]
    const updatedBooking: TapeChartBooking = {
      ...draggedBooking,
      roomId,
      checkInDate: dateStr,
      checkOutDate: targetCheckOut,
      roomType: targetRoom.room_type,
      rate: targetRoom.base_rate,
    }

    // Instant optimistic update
    setLocalBookings((prev) =>
      prev.map((b) => (b.id === draggedBooking.id ? updatedBooking : b))
    )

    if (onShowToast) {
      onShowToast(
        `Moved ${draggedBooking.guestName} to Room ${targetRoom.room_number} (${dateStr} to ${targetCheckOut})`,
        "success"
      )
    }

    const bookingId = draggedBooking.id
    handleDragEnd()

    // Persist to backend
    if (onMoveBooking) {
      try {
        await onMoveBooking({
          bookingId,
          newRoomId: roomId,
          newCheckIn: dateStr,
          newCheckOut: targetCheckOut,
          guestName: draggedBooking.guestName,
        })
      } catch (err: any) {
        // Rollback on server failure
        setLocalBookings(previousBookings)
        if (onShowToast) {
          onShowToast(err.message || "Failed to update reservation on server", "error")
        }
      }
    }
  }

  const getPmsStatusBadge = (status: PmsStatus) => {
    switch (status) {
      case "VC":
        return (
          <Badge className="bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30 text-[10px]">
            VC &bull; Vacant Clean
          </Badge>
        )
      case "VD":
        return (
          <Badge className="bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30 text-[10px]">
            VD &bull; Vacant Dirty
          </Badge>
        )
      case "OC":
        return (
          <Badge className="bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/30 text-[10px]">
            OC &bull; Occupied Clean
          </Badge>
        )
      case "OD":
        return (
          <Badge className="bg-purple-500/15 text-purple-700 dark:text-purple-300 border-purple-500/30 text-[10px]">
            OD &bull; Occupied Dirty
          </Badge>
        )
      case "OOO":
        return (
          <Badge variant="destructive" className="text-[10px]">
            OOO &bull; Out of Order
          </Badge>
        )
      default:
        return <Badge variant="outline">{status}</Badge>
    }
  }

  const formatRoomType = (type: RoomType) => {
    switch (type) {
      case "STANDARD_SINGLE":
        return "Standard Single"
      case "DELUXE_DOUBLE":
        return "Deluxe Double"
      case "EXECUTIVE_SUITE":
        return "Executive Suite"
      case "TWIN":
        return "Twin Room"
      default:
        return type
    }
  }

  return (
    <div className="space-y-6">
      {/* Top Controls: Segmented View Switcher, Synchronized Date Jumpers, and Filters */}
      <div className="flex flex-col gap-3.5 p-4 rounded-2xl border bg-card/60 backdrop-blur-sm shadow-xs">
        <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-3">
          {/* View Toggles using shadcn Tabs */}
          <Tabs
            value={viewMode}
            onValueChange={(val) => {
              if (val === "tape" || val === "rack") {
                setViewMode(val)
              }
            }}
            className="w-auto shrink-0"
          >
            <TabsList className="h-9 p-1 bg-muted/80 border border-border/40 rounded-full">
              <TabsTrigger
                value="tape"
                className="text-xs font-semibold gap-1.5 px-3 rounded-full cursor-pointer"
              >
                <CalendarRange className="size-3.5" />
                14-Day Tape Chart
              </TabsTrigger>
              <TabsTrigger
                value="rack"
                className="text-xs font-semibold gap-1.5 px-3 rounded-full cursor-pointer"
              >
                <LayoutGrid className="size-3.5" />
                Room Rack (Floor Plan)
              </TabsTrigger>
            </TabsList>
          </Tabs>

          {/* Timeline Date Navigation */}
          {viewMode === "tape" && (
            <div className="flex flex-wrap items-center gap-2">
              {/* Date Jumpers Group */}
              <div className="flex items-center h-9 border border-input rounded-xl bg-background p-0.5 shadow-2xs">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => shiftDate(-14)}
                  className="h-7.5 px-2 text-xs rounded-lg text-muted-foreground hover:text-foreground cursor-pointer"
                  title="Previous 14 Days"
                >
                  <ChevronsLeft className="size-3.5 mr-0.5" />
                  -14d
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => shiftDate(-7)}
                  className="h-7.5 px-2 text-xs rounded-lg text-muted-foreground hover:text-foreground cursor-pointer"
                  title="Previous 7 Days"
                >
                  <ChevronLeft className="size-3.5 mr-0.5" />
                  -7d
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={resetToToday}
                  className="h-7.5 px-2.5 text-xs font-semibold rounded-lg gap-1 shadow-2xs cursor-pointer"
                >
                  <RotateCcw className="size-3" />
                  Today
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => shiftDate(7)}
                  className="h-7.5 px-2 text-xs rounded-lg text-muted-foreground hover:text-foreground cursor-pointer"
                  title="Next 7 Days"
                >
                  +7d
                  <ChevronRight className="size-3.5 ml-0.5" />
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => shiftDate(14)}
                  className="h-7.5 px-2 text-xs rounded-lg text-muted-foreground hover:text-foreground cursor-pointer"
                  title="Next 14 Days"
                >
                  +14d
                  <ChevronsRight className="size-3.5 ml-0.5" />
                </Button>
              </div>

              {/* Direct Date Picker */}
              <div className="flex items-center h-9 border border-input rounded-xl bg-background px-3 text-xs gap-2 shadow-2xs">
                <Calendar className="size-3.5 text-muted-foreground shrink-0" />
                <span className="text-muted-foreground font-medium hidden sm:inline">From:</span>
                <input
                  type="date"
                  value={currentStartDate}
                  onChange={(e) => e.target.value && onChangeStartDate(e.target.value)}
                  className="bg-transparent font-semibold text-foreground text-xs outline-none cursor-pointer"
                />
              </div>
            </div>
          )}
        </div>

        {/* Filter & Search Bar with Aligned Legend */}
        <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3 pt-3 border-t text-xs">
          <div className="flex flex-wrap items-center gap-2.5">
            {/* Search */}
            <div className="relative w-48 sm:w-60 flex items-center">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-3.5 text-muted-foreground pointer-events-none" />
              <Input
                placeholder="Search guest or room..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="h-9 pl-9 text-xs bg-background rounded-xl border-input shadow-2xs flex items-center"
              />
            </div>

            {/* Floor filter */}
            <div className="w-36 flex items-center">
              <AppSelect
                value={floorFilter}
                onValueChange={setFloorFilter}
                options={floorOptions}
                size="sm"
                triggerClassName="h-9 text-xs bg-background rounded-xl border-input shadow-2xs"
              />
            </div>

            {/* Room Type filter */}
            <div className="w-44 flex items-center">
              <AppSelect
                value={typeFilter}
                onValueChange={setTypeFilter}
                options={roomTypeFilterOptions}
                size="sm"
                triggerClassName="h-9 text-xs bg-background rounded-xl border-input shadow-2xs"
              />
            </div>
          </div>

          {/* Status Color Legend using Consistent Badges */}
          <div className="flex flex-wrap items-center gap-2 self-start lg:self-center">
            <Badge
              variant="outline"
              className="h-8 gap-1.5 px-3 rounded-full border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 font-medium text-xs flex items-center justify-center shrink-0"
            >
              <span className="size-2 rounded-full bg-emerald-500 shrink-0" />
              <span>In-House</span>
            </Badge>
            <Badge
              variant="outline"
              className="h-8 gap-1.5 px-3 rounded-full border-sky-500/30 bg-sky-500/10 text-sky-700 dark:text-sky-400 font-medium text-xs flex items-center justify-center shrink-0"
            >
              <span className="size-2 rounded-full bg-sky-500 shrink-0" />
              <span>Confirmed</span>
            </Badge>
            <Badge
              variant="outline"
              className="h-8 gap-1.5 px-3 rounded-full border-border bg-muted/40 text-muted-foreground font-medium text-xs flex items-center justify-center shrink-0"
            >
              <span className="size-2 rounded-full bg-muted-foreground/40 shrink-0" />
              <span>Available (Click to Book)</span>
            </Badge>
            <Badge
              variant="outline"
              className="h-8 gap-1.5 px-3 rounded-full border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-400 font-medium text-xs flex items-center justify-center shrink-0"
            >
              <span className="size-2 rounded-full bg-rose-500 shrink-0" />
              <span>OOO Block</span>
            </Badge>
          </div>
        </div>
      </div>

      {/* VIEW 1: TAPE CHART GANTT MATRIX */}
      {viewMode === "tape" && (
        <Card className="overflow-hidden shadow-sm">
          <CardHeader className="py-3 px-4 bg-muted/20 border-b">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <CardTitle className="text-sm font-semibold flex items-center gap-2">
                  <CalendarRange className="size-4 text-primary" />
                  Front Office Tape Chart &bull; Interactive Timeline Gantt (PKR Currency)
                </CardTitle>
                <CardDescription className="text-xs">
                  Showing {filteredRooms.length} rooms from {dates[0]} to {dates[dates.length - 1]}. Drag booking blocks to change room or dates. Click any vacant box to open the full Reservation Page.
                </CardDescription>
              </div>
              <div className="flex items-center gap-2">
                <Badge variant="outline" className="font-mono text-xs">
                  {localBookings.length} Bookings
                </Badge>
              </div>
            </div>
          </CardHeader>

          <CardContent className="p-0 overflow-x-auto">
            <div className="min-w-[1520px]">
              <table className="w-full border-collapse text-xs select-none table-fixed">
                <colgroup>
                  <col style={{ width: "220px", minWidth: "220px" }} />
                  {dates.map((d) => (
                    <col key={d} style={{ width: "92px", minWidth: "92px" }} />
                  ))}
                </colgroup>
                {/* Table Header: Dates */}
                <thead>
                  <tr className="border-b bg-muted/40">
                    <th
                      style={{ width: "220px", minWidth: "220px", maxWidth: "220px" }}
                      className="sticky left-0 z-20 bg-muted px-3.5 py-2.5 text-left font-semibold text-foreground border-r shadow-xs"
                    >
                      Room & Category
                    </th>
                    {dates.map((dateStr) => {
                      const d = new Date(dateStr)
                      const dayName = d.toLocaleDateString("en-US", { weekday: "short" })
                      const dayNum = d.getDate()
                      const monthName = d.toLocaleDateString("en-US", { month: "short" })
                      const isToday = dateStr === new Date().toISOString().slice(0, 10)
                      const isWeekend = d.getDay() === 0 || d.getDay() === 6

                      return (
                        <th
                          key={dateStr}
                          style={{ width: "92px", minWidth: "92px", maxWidth: "92px" }}
                          className={`px-1 py-2 text-center font-medium border-r ${
                            isToday
                              ? "bg-primary/15 text-primary font-bold ring-1 ring-inset ring-primary/40"
                              : isWeekend
                              ? "bg-muted/60 text-foreground/80"
                              : "text-muted-foreground"
                          }`}
                        >
                          <div className="text-[10px] uppercase font-bold tracking-tight">
                            {dayName}
                          </div>
                          <div className="text-sm font-heading font-black leading-none mt-0.5">
                            {dayNum}
                          </div>
                          <div className="text-[9px] opacity-70 mt-0.5">
                            {monthName}
                          </div>
                        </th>
                      )
                    })}
                  </tr>
                </thead>

                {/* Table Body: Rooms & Booking Blocks */}
                <tbody>
                  {filteredRooms.map((room) => {
                    const cells: React.ReactNode[] = []
                    let dateIndex = 0

                    while (dateIndex < dates.length) {
                      const dateStr = dates[dateIndex]!

                      // Check for booking covering dateStr
                      const booking = localBookings.find(
                        (b) =>
                          b.roomId === room.id &&
                          b.checkInDate <= dateStr &&
                          dateStr < b.checkOutDate
                      )

                      if (booking) {
                        // Calculate continuous colSpan
                        let span = 1
                        while (
                          dateIndex + span < dates.length &&
                          dates[dateIndex + span]! < booking.checkOutDate
                        ) {
                          span++
                        }

                        const isCheckedIn = booking.status === "CHECKED_IN"
                        const cellKey = `booking-${room.id}-${booking.id}-${dateStr}`
                        const isBeingDragged = draggedBooking?.id === booking.id

                        cells.push(
                          <td
                            key={cellKey}
                            colSpan={span}
                            className="p-1 border-r border-b h-14 relative align-middle"
                          >
                            <div
                              draggable={booking.status === "CONFIRMED" || booking.status === "CHECKED_IN"}
                              onDragStart={(e) => handleDragStart(e, booking)}
                              onDragEnd={handleDragEnd}
                              onClick={() => {
                                if (onSelectReservation) {
                                  onSelectReservation(booking.id)
                                }
                              }}
                              onMouseEnter={() => setHoveredBooking(booking)}
                              onMouseLeave={() => setHoveredBooking(null)}
                              className={`w-full h-11 flex items-center justify-between px-3 transition-all duration-150 select-none shadow-xs rounded-xl cursor-grab active:cursor-grabbing ${
                                isBeingDragged
                                  ? "opacity-40 scale-[0.98] ring-2 ring-white border-2 border-dashed border-white/80"
                                  : "hover:scale-[1.01]"
                              } ${
                                isCheckedIn
                                  ? "bg-gradient-to-r from-emerald-600 via-emerald-600 to-emerald-700 text-white hover:brightness-110 shadow-emerald-950/20"
                                  : "bg-gradient-to-r from-sky-600 via-sky-600 to-sky-700 text-white hover:brightness-110 shadow-sky-950/20"
                              }`}
                              title={`${booking.guestName} (${booking.bookingReference})\n${booking.checkInDate} to ${booking.checkOutDate} (${booking.totalNights} Nights)\nRate: ${formatPKR(booking.rate)}/night\nStatus: ${booking.status}\n\n• Drag to reassign room or stay dates\n• Click to edit reservation details`}
                            >
                              <div className="flex items-center gap-2 min-w-0">
                                <div className="size-6 rounded-full bg-white/20 flex items-center justify-center shrink-0">
                                  <User className="size-3.5 text-white" />
                                </div>
                                <span className="font-bold text-xs truncate text-white leading-none">
                                  {booking.guestName}
                                </span>
                              </div>
                              <div className="flex items-center gap-1 shrink-0 text-white/70">
                                <GripVertical className="size-3.5 opacity-60 hover:opacity-100" />
                              </div>
                            </div>
                          </td>
                        )

                        dateIndex += span
                        continue
                      }

                      // Check for Out of Order (OOO)
                      const isOoo = room.pms_status === "OOO"
                      if (isOoo) {
                        cells.push(
                          <td
                            key={`ooo-${room.id}-${dateStr}`}
                            colSpan={1}
                            className="p-1 border-r border-b h-14 bg-rose-500/10 text-rose-700 dark:text-rose-400 text-center align-middle"
                          >
                            <span className="text-[10px] font-bold">OOO</span>
                          </td>
                        )
                        dateIndex += 1
                        continue
                      }

                      // Available Empty Slot (Click to Book & Drag Target)
                      const isToday = dateStr === new Date().toISOString().slice(0, 10)
                      const isDragOver =
                        dragOverCell?.roomId === room.id && dragOverCell?.dateStr === dateStr
                      const isDropValid = isDragOver && dragOverCell?.isValid
                      const isDropInvalid = isDragOver && !dragOverCell?.isValid

                      cells.push(
                        <td
                          key={`avail-${room.id}-${dateStr}`}
                          colSpan={1}
                          onDragOver={(e) => handleDragOver(e, room.id, dateStr)}
                          onDragLeave={handleDragLeave}
                          onDrop={(e) => handleDrop(e, room.id, dateStr)}
                          onClick={() => {
                            if (onSelectRoomForReservation) {
                              onSelectRoomForReservation(room.id, dateStr)
                            }
                          }}
                          className={`p-1 border-r border-b h-14 text-center align-middle group relative cursor-pointer transition-colors ${
                            isDropValid
                              ? "bg-emerald-500/25 ring-2 ring-inset ring-emerald-500"
                              : isDropInvalid
                              ? "bg-rose-500/25 ring-2 ring-inset ring-rose-500"
                              : isToday
                              ? "bg-primary/5 hover:bg-primary/10"
                              : "hover:bg-primary/5"
                          }`}
                        >
                          <div
                            className={`w-full h-full rounded-lg border border-dashed transition-all flex items-center justify-center ${
                              isDropValid
                                ? "border-emerald-500 text-emerald-700 dark:text-emerald-300 font-bold bg-emerald-500/10"
                                : isDropInvalid
                                ? "border-rose-500 text-rose-700 dark:text-rose-300 font-bold bg-rose-500/10"
                                : "border-transparent group-hover:border-primary/40 text-muted-foreground group-hover:text-primary"
                            }`}
                            title={
                              isDropValid
                                ? `Drop to move booking to Room ${room.room_number} on ${dateStr}`
                                : isDropInvalid
                                ? `Room is occupied on this date`
                                : `Click to book Room ${room.room_number} on ${dateStr}`
                            }
                          >
                            {isDropValid ? (
                              <span className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
                                Drop Here
                              </span>
                            ) : isDropInvalid ? (
                              <span className="text-[11px] font-bold text-rose-600 dark:text-rose-400">
                                Occupied
                              </span>
                            ) : (
                              <span className="opacity-0 group-hover:opacity-100 font-bold text-xs bg-primary/10 px-2 py-0.5 rounded-md transition-opacity">
                                + Book
                              </span>
                            )}
                          </div>
                        </td>
                      )

                      dateIndex += 1
                    }

                    return (
                      <tr key={room.id} className="border-b hover:bg-muted/10 transition-colors">
                        {/* Room Header Column (Sticky Left) */}
                        <td
                          style={{ width: "220px", minWidth: "220px", maxWidth: "220px" }}
                          className="sticky left-0 z-10 bg-background px-3.5 py-2 border-r shadow-xs"
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-heading font-black text-sm text-foreground whitespace-nowrap">
                              Room {room.room_number}
                            </span>
                            <span className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 font-mono whitespace-nowrap">
                              {formatPKR(room.base_rate)}
                            </span>
                          </div>
                          <div className="flex items-center justify-between text-[10px] text-muted-foreground mt-0.5">
                            <span className="truncate max-w-[120px] font-medium">{formatRoomType(room.room_type)}</span>
                            <span className="font-semibold text-foreground/70 shrink-0">Floor {room.floor}</span>
                          </div>
                        </td>

                        {/* Uncut Continuous Cells */}
                        {cells}
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}

      {/* VIEW 2: ROOM RACK (FLOOR PLAN VIEW) */}
      {viewMode === "rack" && (
        <div className="space-y-6">
          {roomsByFloor.map(([floor, floorRooms]) => (
            <Card key={floor} className="overflow-hidden shadow-sm">
              <CardHeader className="bg-muted/30 py-3 px-5 border-b">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Layers className="size-4 text-primary" />
                    <CardTitle className="text-base font-semibold">
                      Floor {floor} &bull; Wing {floor === 1 ? "Garden Level" : floor === 2 ? "Executive Level" : "Penthouse Level"}
                    </CardTitle>
                  </div>
                  <Badge variant="outline" className="text-xs">
                    {floorRooms.length} Rooms
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="p-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  {floorRooms.map((room) => {
                    const activeBooking = localBookings.find(
                      (b) =>
                        b.roomId === room.id &&
                        b.status === "CHECKED_IN"
                    )

                    return (
                      <div
                        key={room.id}
                        className="group flex flex-col justify-between rounded-2xl border p-4 hover:border-primary/50 hover:shadow-md transition-all duration-200 bg-card"
                      >
                        <div>
                          <div className="flex items-center justify-between mb-2">
                            <span className="text-2xl font-heading font-black tracking-tight text-foreground">
                              Room {room.room_number}
                            </span>
                            {getPmsStatusBadge(room.pms_status)}
                          </div>
                          <div className="text-xs text-muted-foreground font-medium mb-1">
                            {formatRoomType(room.room_type)}
                          </div>
                          <div className="text-base font-bold text-emerald-600 dark:text-emerald-400 font-mono">
                            {formatPKR(room.base_rate)}
                            <span className="text-xs text-muted-foreground font-normal"> / night</span>
                          </div>

                          {activeBooking && (
                            <div
                              onClick={() => {
                                if (onSelectReservation) {
                                  onSelectReservation(activeBooking.id)
                                }
                              }}
                              className="mt-3 p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-xs text-emerald-900 dark:text-emerald-200 cursor-pointer hover:bg-emerald-500/20 transition-colors"
                            >
                              <div className="font-bold flex items-center gap-1">
                                <User className="size-3" />
                                {activeBooking.guestName}
                              </div>
                              <div className="text-[10px] text-muted-foreground mt-0.5">
                                Ref: {activeBooking.bookingReference} &bull; Departs {activeBooking.checkOutDate}
                              </div>
                            </div>
                          )}

                          {room.features && room.features.length > 0 && (
                            <div className="flex flex-wrap gap-1 mt-3">
                              {room.features.slice(0, 3).map((feat, idx) => (
                                <span
                                  key={idx}
                                  className="inline-block text-[10px] px-2 py-0.5 rounded-md bg-muted text-muted-foreground"
                                >
                                  {feat}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>

                        <div className="mt-4 pt-3 border-t flex items-center justify-between">
                          <span className="text-[11px] text-muted-foreground">
                            Max: {room.max_occupancy_adults} Adults, {room.max_occupancy_children} Children
                          </span>
                          {room.pms_status === "VC" && (
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-7 text-xs font-semibold text-primary hover:bg-primary/10 cursor-pointer"
                              onClick={() => {
                                if (onSelectRoomForReservation) {
                                  onSelectRoomForReservation(room.id, currentStartDate)
                                }
                              }}
                            >
                              Book Room
                            </Button>
                          )}
                        </div>
                      </div>
                    )
                  })}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
