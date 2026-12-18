"use client"

import * as React from "react"
import { AppSidebar } from "@/components/layout/app-sidebar"
import { SidebarProvider, SidebarInset } from "@workspace/ui/components/sidebar"
import { AppHeader } from "@/components/layout/app-header"
import { KpiDashboard } from "@/components/features/front-office/kpi-dashboard"
import { TapeChartView } from "@/components/features/tape-chart/tape-chart-view"
import { ReservationsView } from "@/components/features/front-office/reservations-view"
import { ReservationFormPage } from "@/components/features/reservations/reservation-form-page"
import { CheckInModal } from "@/components/features/front-office/check-in-modal"
import { EgrcView } from "@/components/features/front-office/egrc-view"
import { EgrcCardModal, type EgrcCardData } from "@/components/features/front-office/egrc-card-modal"
import { CashieringView } from "@/components/features/cashiering/cashiering-view"
import { BellDeskView } from "@/components/features/bell-desk/bell-desk-view"
import { KeyControlView } from "@/components/features/key-control/key-control-view"
import { InterdepartmentalView } from "@/components/features/front-office/interdepartmental-view"
import { NightAuditView } from "@/components/features/front-office/night-audit-view"
import { PosRegisterView } from "@/components/features/pos/pos-register-view"
import { PosFloorPlanView } from "@/components/features/pos/pos-floor-plan-view"
import { PosKdsView } from "@/components/features/pos/pos-kds-view"
import { PosHistoryView } from "@/components/features/pos/pos-history-view"
import { PosMenuManagerView } from "@/components/features/pos/pos-menu-manager-view"
import { PosSalesView } from "@/components/features/pos/pos-sales-view"
import { ThermalReceiptModal } from "@/components/features/pos/pos-modals"
import type { PosCurrency } from "@/components/features/pos/pos-utils"
import { HkRoomsView } from "@/components/features/housekeeping/hk-rooms-view"
import { HkInspectionsView } from "@/components/features/housekeeping/hk-inspections-view"
import { HkGuestServicesView } from "@/components/features/housekeeping/hk-guest-services-view"
import { HkLostFoundView } from "@/components/features/housekeeping/hk-lost-found-view"
import { HkLinenView } from "@/components/features/housekeeping/hk-linen-view"
import { MgmtKpiView } from "@/components/features/management/mgmt-kpi-view"
import { MgmtFinancialView } from "@/components/features/management/mgmt-financial-view"
import { MgmtSopView } from "@/components/features/management/mgmt-sop-view"
import { MgmtStaffView } from "@/components/features/management/mgmt-staff-view"
import { MaintOrdersView } from "@/components/features/maintenance/maint-orders-view"
import { MaintPreventiveView } from "@/components/features/maintenance/maint-preventive-view"
import { MaintHvacView } from "@/components/features/maintenance/maint-hvac-view"
import { AccCityLedgerView } from "@/components/features/accounts/acc-cityledger-view"
import { AccNightAuditView } from "@/components/features/accounts/acc-nightaudit-view"
import { AccTaxView } from "@/components/features/accounts/acc-tax-view"
import { formatPKR } from "@/lib/utils/currency"
import { api } from "@/lib/api/client"
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@workspace/ui/components/card"
import { Badge } from "@workspace/ui/components/badge"
import { Button } from "@workspace/ui/components/button"
import type {
  ExecutiveKpiSummary,
  Room,
  Reservation,
  GuestFolio,
  KeyLogEntry,
  LeftLuggageTag,
  WakeUpCall,
  PosMenuItem,
  PosTable,
  PosOrder,
  PosKdsTicket,
  PosKdsStatus,
  PosDailySalesSummary,
  HkRoomAssignment,
  HkRoomInspection,
  HkLaundryOrder,
  HkMinibarSlip,
  HkLostAndFoundItem,
  HkLinenExchange,
  HkLaundryDispatch,
  HkMasterLinenItem,
  HkLinenCondemnation,
  HkStaffUniformLog,
  MgmtExecutiveSummary,
  MgmtDailyExecutiveReport,
  MgmtPnlReview,
  MgmtCapexProposal,
  MgmtExecutiveDirective,
  MgmtQualityAudit,
  MgmtGuestFeedback,
  MgmtEmployee,
  MgmtDutyRosterEntry,
  MgmtLeaveRequest,
  MgmtStaffAppraisal,
  MaintenanceWorkOrder,
  MaintAsset,
  MaintPmSchedule,
  MaintUtilityLog,
  MaintSparePart,
  MaintDashboardSummary,
  AccBtcInvoice,
  AccPaymentVoucher,
  AccCashierRemittance,
  AccPettyCashVoucher,
  AccTaxFiling,
  AccTrialBalanceRow,
  AccFinanceSummary,
  AllowanceRebateVoucher,
} from "@workspace/types"
import {
  CheckCircle2,
  AlertCircle,
  X,
  Hotel,
  Sparkles,
  Utensils,
  Wrench,
  DollarSign,
  FileSpreadsheet,
  ArrowRight,
} from "lucide-react"

export default function FrontOfficeDashboardPage() {
  const [currentDepartment, setCurrentDepartment] = React.useState<string>("fo")
  const [activeView, setActiveView] = React.useState<string>("overview")
  const [isSidebarCollapsed, setIsSidebarCollapsed] = React.useState(false)
  const [isApiConnected, setIsApiConnected] = React.useState(false)
  const [isRefreshing, setIsRefreshing] = React.useState(false)
  const [toastMessage, setToastMessage] = React.useState<{ text: string; type: "success" | "error" } | null>(null)
  const [egrcSlipData, setEgrcSlipData] = React.useState<EgrcCardData | null>(null)

  // Core Data States
  const [kpis, setKpis] = React.useState<ExecutiveKpiSummary | null>(null)
  const [rooms, setRooms] = React.useState<Room[]>([])
  const [reservations, setReservations] = React.useState<Reservation[]>([])
  const [tapeChartData, setTapeChartData] = React.useState<any>(null)
  const [tapeStartDate, setTapeStartDate] = React.useState<string>(
    new Date().toISOString().slice(0, 10)
  )
  const [currentFolio, setCurrentFolio] = React.useState<GuestFolio | null>(null)
  const [keys, setKeys] = React.useState<KeyLogEntry[]>([])
  const [luggageList, setLuggageList] = React.useState<LeftLuggageTag[]>([])
  const [wakeUpList, setWakeUpList] = React.useState<WakeUpCall[]>([])
  const [discrepancies, setDiscrepancies] = React.useState<any[]>([])
  const [maintenanceOrders, setMaintenanceOrders] = React.useState<any[]>([])
  const [logbookEntries, setLogbookEntries] = React.useState<any[]>([])
  const [nightAuditRuns, setNightAuditRuns] = React.useState<any[]>([])

  // Food & Beverage POS States
  const [posCurrency, setPosCurrency] = React.useState<PosCurrency>("PKR")
  const [posMenu, setPosMenu] = React.useState<PosMenuItem[]>([])
  const [posTables, setPosTables] = React.useState<PosTable[]>([])
  const [posOrders, setPosOrders] = React.useState<PosOrder[]>([])
  const [posKdsTickets, setPosKdsTickets] = React.useState<PosKdsTicket[]>([])
  const [posSales, setPosSales] = React.useState<PosDailySalesSummary | null>(null)
  const [posSelectedTableId, setPosSelectedTableId] = React.useState<string>("table-1")
  const [posResumedOrder, setPosResumedOrder] = React.useState<PosOrder | null>(null)
  const [posReceiptOrder, setPosReceiptOrder] = React.useState<PosOrder | null>(null)

  // Housekeeping & Linen States
  const [hkAssignments, setHkAssignments] = React.useState<HkRoomAssignment[]>([])
  const [hkInspections, setHkInspections] = React.useState<HkRoomInspection[]>([])
  const [hkLaundryOrders, setHkLaundryOrders] = React.useState<HkLaundryOrder[]>([])
  const [hkMinibarSlips, setHkMinibarSlips] = React.useState<HkMinibarSlip[]>([])
  const [hkLostFound, setHkLostFound] = React.useState<HkLostAndFoundItem[]>([])
  const [hkLinenExchanges, setHkLinenExchanges] = React.useState<HkLinenExchange[]>([])
  const [hkDispatches, setHkDispatches] = React.useState<HkLaundryDispatch[]>([])
  const [hkMasterLinen, setHkMasterLinen] = React.useState<HkMasterLinenItem[]>([])
  const [hkCondemnations, setHkCondemnations] = React.useState<HkLinenCondemnation[]>([])
  const [hkUniforms, setHkUniforms] = React.useState<HkStaffUniformLog[]>([])

  // General Management, QMS & HR States
  const [mgmtSummary, setMgmtSummary] = React.useState<MgmtExecutiveSummary | null>(null)
  const [mgmtDailyReports, setMgmtDailyReports] = React.useState<MgmtDailyExecutiveReport[]>([])
  const [mgmtPnlReviews, setMgmtPnlReviews] = React.useState<MgmtPnlReview[]>([])
  const [mgmtCapex, setMgmtCapex] = React.useState<MgmtCapexProposal[]>([])
  const [mgmtDirectives, setMgmtDirectives] = React.useState<MgmtExecutiveDirective[]>([])
  const [mgmtAudits, setMgmtAudits] = React.useState<MgmtQualityAudit[]>([])
  const [mgmtFeedback, setMgmtFeedback] = React.useState<MgmtGuestFeedback[]>([])
  const [mgmtEmployees, setMgmtEmployees] = React.useState<MgmtEmployee[]>([])
  const [mgmtRoster, setMgmtRoster] = React.useState<MgmtDutyRosterEntry[]>([])
  const [mgmtLeaves, setMgmtLeaves] = React.useState<MgmtLeaveRequest[]>([])
  const [mgmtAppraisals, setMgmtAppraisals] = React.useState<MgmtStaffAppraisal[]>([])

  // Maintenance & Engineering States
  const [maintSummary, setMaintSummary] = React.useState<MaintDashboardSummary | null>(null)
  const [maintWorkOrders, setMaintWorkOrders] = React.useState<MaintenanceWorkOrder[]>([])
  const [maintAssets, setMaintAssets] = React.useState<MaintAsset[]>([])
  const [maintPmSchedules, setMaintPmSchedules] = React.useState<MaintPmSchedule[]>([])
  const [maintUtilityLogs, setMaintUtilityLogs] = React.useState<MaintUtilityLog[]>([])
  const [maintSpareParts, setMaintSpareParts] = React.useState<MaintSparePart[]>([])

  // Accounts & Finance States
  const [accSummary, setAccSummary] = React.useState<AccFinanceSummary | null>(null)
  const [accTrialBalance, setAccTrialBalance] = React.useState<AccTrialBalanceRow[]>([])
  const [accBtcInvoices, setAccBtcInvoices] = React.useState<AccBtcInvoice[]>([])
  const [accPaymentVouchers, setAccPaymentVouchers] = React.useState<AccPaymentVoucher[]>([])
  const [accRemittances, setAccRemittances] = React.useState<AccCashierRemittance[]>([])
  const [accPettyCash, setAccPettyCash] = React.useState<AccPettyCashVoucher[]>([])
  const [accRebates, setAccRebates] = React.useState<AllowanceRebateVoucher[]>([])
  const [accTaxFilings, setAccTaxFilings] = React.useState<AccTaxFiling[]>([])

  // Modal & Dedicated Page States
  const [isNewResModalOpen, setIsNewResModalOpen] = React.useState(false)
  const [checkInRes, setCheckInRes] = React.useState<Reservation | null>(null)

  // Dedicated Reservation Page State
  const [reservationPageMode, setReservationPageMode] = React.useState<"create" | "edit">("create")
  const [activeReservationId, setActiveReservationId] = React.useState<string | null>(null)
  const [initialReservationConfig, setInitialReservationConfig] = React.useState<{
    roomId?: string
    checkInDate?: string
    checkOutDate?: string
    nights?: number
  } | null>(null)
  const [reservationReturnView, setReservationReturnView] = React.useState<string>("tape-chart")

  const handleOpenCreateReservation = (roomId?: string, dateStr?: string) => {
    setReservationPageMode("create")
    setActiveReservationId(null)
    setInitialReservationConfig(
      roomId || dateStr ? { roomId, checkInDate: dateStr, nights: 1 } : null
    )
    setReservationReturnView(activeView === "reservation-page" ? "tape-chart" : activeView)
    setActiveView("reservation-page")
  }

  const handleOpenEditReservation = (resId: string) => {
    setReservationPageMode("edit")
    setActiveReservationId(resId)
    setReservationReturnView(activeView === "reservation-page" ? "tape-chart" : activeView)
    setActiveView("reservation-page")
  }

  const showToast = (text: string, type: "success" | "error" = "success") => {
    setToastMessage({ text, type })
    setTimeout(() => {
      setToastMessage((prev) => (prev?.text === text ? null : prev))
    }, 4500)
  }

  // Load All Front Office Data
  const loadDashboardData = React.useCallback(async () => {
    setIsRefreshing(true)
    try {
      const results = await Promise.allSettled([
        api.kpis.get(),
        api.rooms.list(),
        api.reservations.list(),
        api.keys.list(),
        api.luggage.list(),
        api.wakeUp.list(),
        api.interdepartmental.discrepancies(),
        api.interdepartmental.maintenance(),
        api.interdepartmental.logbook(),
        api.nightAudit.history(),
      ])

      const [
        kpisRes,
        roomsRes,
        resRes,
        keysRes,
        luggageRes,
        wakeRes,
        discRes,
        maintRes,
        logRes,
        auditRes,
      ] = results

      if (kpisRes.status === "fulfilled") setKpis(kpisRes.value)
      if (roomsRes.status === "fulfilled") setRooms(roomsRes.value)
      if (resRes.status === "fulfilled") setReservations(resRes.value)
      if (keysRes.status === "fulfilled") setKeys(keysRes.value)
      if (luggageRes.status === "fulfilled") setLuggageList(luggageRes.value)
      if (wakeRes.status === "fulfilled") setWakeUpList(wakeRes.value)
      if (discRes.status === "fulfilled") setDiscrepancies(discRes.value)
      if (maintRes.status === "fulfilled") setMaintenanceOrders(maintRes.value)
      if (logRes.status === "fulfilled") setLogbookEntries(logRes.value)
      if (auditRes.status === "fulfilled") setNightAuditRuns(auditRes.value)

      const anySucceeded = results.some((r) => r.status === "fulfilled")
      setIsApiConnected(anySucceeded)
      if (!anySucceeded) {
        showToast("Cannot connect to Front Office API on http://localhost:4000", "error")
      }
    } catch (err: any) {
      console.warn("Failed to load Front Office data:", err?.message || err)
      setIsApiConnected(false)
      showToast("Cannot connect to Front Office API on http://localhost:4000", "error")
    } finally {
      setIsRefreshing(false)
    }
  }, [])

  // Load Tape Chart
  const loadTapeChart = React.useCallback(async (startDate: string) => {
    try {
      const data = await api.rooms.tapeChart(startDate, 14)
      setTapeChartData(data)
      setIsApiConnected(true)
    } catch (err: any) {
      console.warn("Unable to load tape chart:", err?.message || err)
      setIsApiConnected(false)
    }
  }, [])

  // Load Folio for Room
  const loadFolioByRoom = React.useCallback(async (roomId: string) => {
    try {
      const folio = await api.folios.byRoom(roomId)
      setCurrentFolio(folio)
    } catch (err) {
      setCurrentFolio(null)
    }
  }, [])

  // Load POS Data
  const loadPosData = React.useCallback(async () => {
    try {
      const [menuRes, tablesRes, ordersRes, kdsRes, salesRes] = await Promise.allSettled([
        api.pos.menu.list(),
        api.pos.tables.list(),
        api.pos.orders.list("ALL"),
        api.pos.kds.list(),
        api.pos.sales.summary("all"),
      ])
      if (menuRes.status === "fulfilled") setPosMenu(menuRes.value)
      if (tablesRes.status === "fulfilled") {
        setPosTables(tablesRes.value)
        setPosSelectedTableId((prev) =>
          tablesRes.value.some((t) => t.id === prev)
            ? prev
            : tablesRes.value[0]?.id || "table-1"
        )
      }
      if (ordersRes.status === "fulfilled") setPosOrders(ordersRes.value)
      if (kdsRes.status === "fulfilled") setPosKdsTickets(kdsRes.value)
      if (salesRes.status === "fulfilled") setPosSales(salesRes.value)
    } catch (err: any) {
      console.warn("Unable to load POS data:", err?.message || err)
    }
  }, [])

  // Load Housekeeping Data
  const loadHkData = React.useCallback(async () => {
    try {
      const [
        assignRes,
        inspRes,
        lndRes,
        mbRes,
        lfRes,
        exchRes,
        dispRes,
        invRes,
        cndRes,
        uniRes,
      ] = await Promise.allSettled([
        api.hk.assignments.list(),
        api.hk.inspections.list(),
        api.hk.laundry.list(),
        api.hk.minibar.list(),
        api.hk.lostFound.list(),
        api.hk.linen.exchanges(),
        api.hk.linen.dispatches(),
        api.hk.linen.inventory(),
        api.hk.linen.condemnations(),
        api.hk.linen.uniforms(),
      ])
      if (assignRes.status === "fulfilled") setHkAssignments(assignRes.value)
      if (inspRes.status === "fulfilled") setHkInspections(inspRes.value)
      if (lndRes.status === "fulfilled") setHkLaundryOrders(lndRes.value)
      if (mbRes.status === "fulfilled") setHkMinibarSlips(mbRes.value)
      if (lfRes.status === "fulfilled") setHkLostFound(lfRes.value)
      if (exchRes.status === "fulfilled") setHkLinenExchanges(exchRes.value)
      if (dispRes.status === "fulfilled") setHkDispatches(dispRes.value)
      if (invRes.status === "fulfilled") setHkMasterLinen(invRes.value)
      if (cndRes.status === "fulfilled") setHkCondemnations(cndRes.value)
      if (uniRes.status === "fulfilled") setHkUniforms(uniRes.value)
    } catch (err: any) {
      console.warn("Unable to load Housekeeping data:", err?.message || err)
    }
  }, [])

  // Load General Management & HR Data
  const loadMgmtData = React.useCallback(async () => {
    try {
      const [
        sumRes,
        drRes,
        pnlRes,
        capexRes,
        dirRes,
        audRes,
        fbRes,
        empRes,
        rosRes,
        lvRes,
        appRes,
      ] = await Promise.allSettled([
        api.mgmt.summary(),
        api.mgmt.dailyReports.list(),
        api.mgmt.pnl.list(),
        api.mgmt.capex.list(),
        api.mgmt.directives.list(),
        api.mgmt.audits.list(),
        api.mgmt.feedback.list(),
        api.mgmt.employees.list(),
        api.mgmt.roster.list(),
        api.mgmt.leaves.list(),
        api.mgmt.appraisals.list(),
      ])
      if (sumRes.status === "fulfilled") setMgmtSummary(sumRes.value)
      if (drRes.status === "fulfilled") setMgmtDailyReports(drRes.value)
      if (pnlRes.status === "fulfilled") setMgmtPnlReviews(pnlRes.value)
      if (capexRes.status === "fulfilled") setMgmtCapex(capexRes.value)
      if (dirRes.status === "fulfilled") setMgmtDirectives(dirRes.value)
      if (audRes.status === "fulfilled") setMgmtAudits(audRes.value)
      if (fbRes.status === "fulfilled") setMgmtFeedback(fbRes.value)
      if (empRes.status === "fulfilled") setMgmtEmployees(empRes.value)
      if (rosRes.status === "fulfilled") setMgmtRoster(rosRes.value)
      if (lvRes.status === "fulfilled") setMgmtLeaves(lvRes.value)
      if (appRes.status === "fulfilled") setMgmtAppraisals(appRes.value)
    } catch (err: any) {
      console.warn("Unable to load Management data:", err?.message || err)
    }
  }, [])

  // Load Maintenance & Engineering Data
  const loadMaintData = React.useCallback(async () => {
    try {
      const [sumRes, woRes, astRes, pmRes, utilRes, partsRes] = await Promise.allSettled([
        api.maint.summary(),
        api.maint.workOrders.list(),
        api.maint.assets.list(),
        api.maint.pmSchedules.list(),
        api.maint.utilityLogs.list(),
        api.maint.spareParts.list(),
      ])
      if (sumRes.status === "fulfilled") setMaintSummary(sumRes.value)
      if (woRes.status === "fulfilled") setMaintWorkOrders(woRes.value)
      if (astRes.status === "fulfilled") setMaintAssets(astRes.value)
      if (pmRes.status === "fulfilled") setMaintPmSchedules(pmRes.value)
      if (utilRes.status === "fulfilled") setMaintUtilityLogs(utilRes.value)
      if (partsRes.status === "fulfilled") setMaintSpareParts(partsRes.value)
    } catch (err: any) {
      console.warn("Unable to load Maintenance data:", err?.message || err)
    }
  }, [])

  // Load Accounts & Finance Data
  const loadAccData = React.useCallback(async () => {
    try {
      const [sumRes, tbRes, btcRes, pvRes, remRes, pcvRes, rebRes, taxRes] =
        await Promise.allSettled([
          api.acc.summary(),
          api.acc.trialBalance(),
          api.acc.btcInvoices.list(),
          api.acc.paymentVouchers.list(),
          api.acc.remittances.list(),
          api.acc.pettyCash.list(),
          api.acc.rebates.list(),
          api.acc.taxFilings.list(),
        ])
      if (sumRes.status === "fulfilled") setAccSummary(sumRes.value)
      if (tbRes.status === "fulfilled") setAccTrialBalance(tbRes.value)
      if (btcRes.status === "fulfilled") setAccBtcInvoices(btcRes.value)
      if (pvRes.status === "fulfilled") setAccPaymentVouchers(pvRes.value)
      if (remRes.status === "fulfilled") setAccRemittances(remRes.value)
      if (pcvRes.status === "fulfilled") setAccPettyCash(pcvRes.value)
      if (rebRes.status === "fulfilled") setAccRebates(rebRes.value)
      if (taxRes.status === "fulfilled") setAccTaxFilings(taxRes.value)
    } catch (err: any) {
      console.warn("Unable to load Accounts data:", err?.message || err)
    }
  }, [])

  React.useEffect(() => {
    loadDashboardData()
    loadPosData()
    loadHkData()
    loadMgmtData()
    loadMaintData()
    loadAccData()
  }, [loadDashboardData, loadPosData, loadHkData, loadMgmtData, loadMaintData, loadAccData])

  React.useEffect(() => {
    loadTapeChart(tapeStartDate)
  }, [tapeStartDate, loadTapeChart])

  // Vacant Clean rooms available for assignment
  const vacantCleanRooms = React.useMemo(() => {
    return rooms.filter((r) => r.pms_status === "VC")
  }, [rooms])

  // Handlers
  const handleCreateReservation = async (payload: any) => {
    try {
      const created = await api.reservations.create(payload)
      showToast(`Reservation ${created.booking_reference} confirmed successfully!`)
      loadDashboardData()
      loadTapeChart(tapeStartDate)
    } catch (err: any) {
      showToast(err.message || "Failed to create reservation", "error")
      throw err
    }
  }

  const handleAmendReservation = async (id: string, payload: any) => {
    try {
      await api.reservations.amend(id, payload)
      showToast("Reservation schedule amended successfully.")
      loadDashboardData()
      loadTapeChart(tapeStartDate)
    } catch (err: any) {
      showToast(err.message || "Failed to amend reservation", "error")
      throw err
    }
  }

  const handleCancelReservation = async (id: string, payload: any) => {
    try {
      await api.reservations.cancel(id, payload)
      showToast("Reservation cancelled and cancellation slip issued.")
      loadDashboardData()
      loadTapeChart(tapeStartDate)
    } catch (err: any) {
      showToast(err.message || "Failed to cancel reservation", "error")
      throw err
    }
  }

  const handleExecuteCheckIn = async (payload: any) => {
    try {
      const result = await api.checkIn.execute(payload)
      showToast(
        `e-GRC check-in complete! Assigned Room and created Folio #${result.folio?.folio_number || ""}.`
      )
      loadDashboardData()
      loadTapeChart(tapeStartDate)
      return result
    } catch (err: any) {
      showToast(err.message || "Check-in failed", "error")
      throw err
    }
  }

  const handlePostCharge = async (folioId: string, payload: any) => {
    try {
      await api.folios.charge(folioId, payload)
      showToast(`Posted ${formatPKR(payload.amount)} charge to folio.`)
      if (currentFolio?.room_id) loadFolioByRoom(currentFolio.room_id)
      loadDashboardData()
    } catch (err: any) {
      showToast(err.message || "Failed to post charge", "error")
      throw err
    }
  }

  const handlePostPayment = async (folioId: string, payload: any) => {
    try {
      await api.folios.payment(folioId, payload)
      showToast(`Payment of ${formatPKR(payload.amount)} recorded!`)
      if (currentFolio?.room_id) loadFolioByRoom(currentFolio.room_id)
      loadDashboardData()
    } catch (err: any) {
      showToast(err.message || "Failed to record payment", "error")
      throw err
    }
  }

  const handleSettleFolio = async (folioId: string, payload: any) => {
    try {
      await api.folios.settle(folioId, payload)
      showToast("Folio settled in full and closed.")
      if (currentFolio?.room_id) loadFolioByRoom(currentFolio.room_id)
      loadDashboardData()
    } catch (err: any) {
      showToast(err.message || "Settlement failed", "error")
      throw err
    }
  }

  const handlePostPaidOut = async (payload: any) => {
    try {
      await api.vouchers.paidOut(payload)
      showToast(`Paid-Out voucher of ${formatPKR(payload.amount)} disbursed from cash drawer.`)
      if (currentFolio?.room_id) loadFolioByRoom(currentFolio.room_id)
      loadDashboardData()
    } catch (err: any) {
      showToast(err.message || "Failed to post paid-out", "error")
      throw err
    }
  }

  const handlePostAllowance = async (payload: any) => {
    try {
      await api.vouchers.allowance(payload)
      showToast(`Allowance rebate credit of ${formatPKR(payload.amount)} applied to guest account.`)
      if (currentFolio?.room_id) loadFolioByRoom(currentFolio.room_id)
      loadDashboardData()
    } catch (err: any) {
      showToast(err.message || "Failed to post allowance", "error")
      throw err
    }
  }

  const handleShiftReport = async (payload: any) => {
    try {
      await api.cashierShift.reconcile(payload)
      showToast("Cashier shift reconciliation submitted successfully.")
      loadDashboardData()
    } catch (err: any) {
      showToast(err.message || "Shift report failed", "error")
      throw err
    }
  }

  const handleDepositLuggage = async (payload: any) => {
    try {
      const tag = await api.luggage.deposit(payload)
      showToast(`Luggage claim tag ${tag.claim_check_number} issued!`)
      loadDashboardData()
    } catch (err: any) {
      showToast(err.message || "Failed to deposit luggage", "error")
      throw err
    }
  }

  const handleClaimLuggage = async (id: string, payload: any) => {
    try {
      await api.luggage.claim(id, payload)
      showToast("Luggage released to guest upon signature.")
      loadDashboardData()
    } catch (err: any) {
      showToast(err.message || "Failed to release luggage", "error")
      throw err
    }
  }

  const handleScheduleWakeUp = async (payload: any) => {
    try {
      await api.wakeUp.schedule(payload)
      showToast(`Wake-up call for ${payload.requested_time} scheduled.`)
      loadDashboardData()
    } catch (err: any) {
      showToast(err.message || "Failed to schedule wake-up", "error")
      throw err
    }
  }

  const handleUpdateWakeUp = async (id: string, status: any) => {
    try {
      await api.wakeUp.record(id, {
        status,
        execution_time: new Date().toISOString(),
        executed_by_staff: "PBX Operator",
      })
      showToast(`Wake-up call marked ${status}.`)
      loadDashboardData()
    } catch (err: any) {
      showToast(err.message || "Failed to update wake-up", "error")
      throw err
    }
  }

  const handleIssueKey = async (payload: any) => {
    try {
      await api.keys.issue(payload)
      showToast(`Key tag ${payload.key_id} issued to ${payload.issued_to_name}.`)
      loadDashboardData()
    } catch (err: any) {
      showToast(err.message || "Key issue failed", "error")
      throw err
    }
  }

  const handleReturnKey = async (id: string, payload: any) => {
    try {
      await api.keys.return(id, payload)
      showToast("Key checked in and returned to key cabinet.")
      loadDashboardData()
    } catch (err: any) {
      showToast(err.message || "Key return failed", "error")
      throw err
    }
  }

  const handleReportDiscrepancy = async (payload: any) => {
    try {
      await api.interdepartmental.createDiscrepancy(payload)
      showToast("Housekeeping discrepancy logged.")
      loadDashboardData()
    } catch (err: any) {
      showToast(err.message || "Failed to log discrepancy", "error")
      throw err
    }
  }

  const handleResolveDiscrepancy = async (id: string, notes: string) => {
    try {
      await api.interdepartmental.resolveDiscrepancy(id, {
        resolution_notes: notes,
        duty_manager_approval: "Duty Manager Sign-off",
      })
      showToast("Discrepancy resolved.")
      loadDashboardData()
    } catch (err: any) {
      showToast(err.message || "Failed to resolve discrepancy", "error")
      throw err
    }
  }

  const handleCreateMaintenance = async (payload: any) => {
    try {
      await api.interdepartmental.createMaintenance(payload)
      showToast("Maintenance work order dispatched.")
      loadDashboardData()
    } catch (err: any) {
      showToast(err.message || "Failed to log maintenance", "error")
      throw err
    }
  }

  const handleUpdateMaintenance = async (id: string, status: string) => {
    try {
      showToast(`Maintenance order status updated to ${status}.`)
      loadDashboardData()
    } catch (err: any) {
      showToast(err.message || "Failed to update order", "error")
    }
  }

  const handleAddLogbook = async (payload: any) => {
    try {
      await api.interdepartmental.createLogbook(payload)
      showToast("Shift logbook entry recorded.")
      loadDashboardData()
    } catch (err: any) {
      showToast(err.message || "Failed to record logbook", "error")
      throw err
    }
  }

  const handleRunNightAudit = async (payload: any) => {
    try {
      const result = await api.nightAudit.execute(payload)
      const run = result?.auditRun || result
      showToast(
        `Night Audit executed for ${run?.audit_date || payload.business_date}! Posted ${formatPKR(run?.total_room_revenue || 0)} across ${run?.occupied_rooms ?? 0} occupied room(s).`
      )
      loadDashboardData()
      loadTapeChart(tapeStartDate)
    } catch (err: any) {
      showToast(err.message || "Night Audit run failed", "error")
      throw err
    }
  }

  // View title mapping
  const viewTitles: Record<string, string> = {
    overview: "Executive Front Desk Overview",
    "tape-chart": "Tape Chart & Room Rack",
    reservations: "Room Reservation Ledger",
    "reservation-page":
      reservationPageMode === "edit"
        ? "Reservation Details"
        : "Room Reservation Form",
    "check-in": "Guest Registration Card",
    cashiering: "Guest Folio Statement & Billing",
    belldesk: "Baggage Claim & Bell Desk",
    keys: "Key Control Register",
    interdept: "Interdepartmental Operations",
    "night-audit": "Night Audit Procedure",
    "hk-rooms": "Room Cleaning Schedule",
    "hk-inspections": "Supervisor Audits",
    "hk-guest-services": "Guest Laundry & Minibar",
    "hk-lost-found": "Lost & Found Register",
    "hk-linen": "Linen & Uniform Control",
    "fb-pos": "POS Register",
    "fb-tables": "Dining Floor Plan",
    "fb-kds": "Kitchen Display System (KDS)",
    "fb-history": "Order History & Receipts",
    "fb-menu": "Menu Manager",
    "fb-sales": "Daily Sales Summary",
    "maint-orders": "Active Work Orders",
    "maint-preventive": "Preventive Maintenance",
    "maint-hvac": "HVAC & Energy Logs",
    "acc-cityledger": "City Ledger & AR",
    "acc-nightaudit": "Night Audit Journal",
    "acc-tax": "Sales Tax & Reconciliation",
    "mgmt-kpi": "Executive KPIs & Daily Report",
    "mgmt-financial": "Financial P&L & Board",
    "mgmt-sop": "QMS Audits & CAPA",
    "mgmt-staff": "HR, Rosters & Appraisals",
    "dept-placeholder": "Department Workspace",
  }

  return (
    <SidebarProvider>
      {/* 1. Official shadcn Sidebar with Team/Department Switcher */}
      <AppSidebar
        selectedDepartmentId={currentDepartment}
        onSelectDepartment={(deptId) => {
          setCurrentDepartment(deptId)
          if (deptId !== "fo") {
            showToast(`Switched to ${deptId.toUpperCase()} department.`)
          }
        }}
        activeView={activeView}
        onSelectView={(viewId) => {
          setActiveView(viewId)
        }}
        reservationsCount={reservations.length}
        posOccupiedTablesCount={posTables.filter((t) => t.status !== "AVAILABLE").length}
        posTotalTablesCount={posTables.length || 12}
        posActiveKdsCount={posKdsTickets.filter((t) => t.status !== "COMPLETED").length}
        hkDirtyRoomsCount={rooms.filter((r) => r.pms_status === "VD" || r.pms_status === "OD").length}
        hkUnclaimedLostFoundCount={hkLostFound.filter((i) => i.status === "UNCLAIMED").length}
        mgmtPendingLeavesCount={mgmtLeaves.filter((l) => l.status === "PENDING").length}
        maintOpenOrdersCount={(maintSummary?.open_work_orders ?? 0) + (maintSummary?.in_progress_work_orders ?? 0)}
        accOpenArCount={accSummary?.open_ar_count ?? 0}
      />

      {/* 2. Main Content Column inside SidebarInset */}
      <SidebarInset className="min-w-0 flex-1 flex flex-col bg-background">
        {/* Consistent Top Header with Department Breadcrumbs & Controls */}
        <AppHeader
          selectedDepartmentId={currentDepartment}
          activeViewTitle={viewTitles[activeView] || "Overview"}
          businessDate={kpis?.businessDate || "2026-11-08"}
          isApiConnected={isApiConnected}
          onRefresh={() => {
            loadDashboardData()
            loadPosData()
            loadHkData()
            loadMgmtData()
            loadMaintData()
            loadAccData()
          }}
          isRefreshing={isRefreshing}
        />

        {/* Floating Status Toast Notification */}
        {toastMessage && (
          <div className="fixed bottom-5 right-5 z-50 animate-in fade-in slide-in-from-bottom-4 duration-200">
            <div
              className={`flex items-center gap-2.5 px-4 py-3 rounded-2xl shadow-xl text-xs font-medium border ${
                toastMessage.type === "success"
                  ? "bg-emerald-950 text-emerald-100 border-emerald-800"
                  : "bg-destructive text-destructive-foreground border-destructive/50"
              }`}
            >
              {toastMessage.type === "success" ? (
                <CheckCircle2 className="size-4 text-emerald-400" />
              ) : (
                <AlertCircle className="size-4" />
              )}
              <span>{toastMessage.text}</span>
              <button
                onClick={() => setToastMessage(null)}
                className="ml-2 opacity-70 hover:opacity-100 text-foreground cursor-pointer"
              >
                <X className="size-3.5" />
              </button>
            </div>
          </div>
        )}

        {/* Main Work Area */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto space-y-6">
          {/* Non-Front-Office Department Landing Placeholder (excluding implemented departments) */}
          {currentDepartment !== "fo" && currentDepartment !== "fb" && currentDepartment !== "hk" && currentDepartment !== "management" && currentDepartment !== "maintenance" && currentDepartment !== "accounts" && (
            <Card className="border-primary/20 bg-gradient-to-r from-primary/5 via-background to-secondary/5 p-6 text-center space-y-3">
              <div className="size-12 rounded-2xl bg-primary/10 flex items-center justify-center text-primary mx-auto">
                {currentDepartment === "hk" && <Sparkles className="size-6 text-emerald-500" />}
                {currentDepartment === "fb" && <Utensils className="size-6 text-amber-500" />}
                {currentDepartment === "maintenance" && <Wrench className="size-6 text-blue-500" />}
                {currentDepartment === "accounts" && <DollarSign className="size-6 text-purple-500" />}
                {currentDepartment === "management" && <FileSpreadsheet className="size-6 text-indigo-500" />}
              </div>
              <CardTitle className="text-lg font-heading capitalize">
                {currentDepartment.toUpperCase()} Department Module
              </CardTitle>
              <CardDescription className="text-xs max-w-md mx-auto">
                Connected to Front Office PMS. Operational data and departmental slips are synchronized in real-time.
              </CardDescription>
              <div className="pt-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setCurrentDepartment("fo")
                    setActiveView("overview")
                  }}
                  className="gap-2 text-xs cursor-pointer"
                >
                  <ArrowRight className="size-3.5" />
                  Return to Front Office PMS
                </Button>
              </div>
            </Card>
          )}

          {/* VIEW: DEDICATED RESERVATION PAGE (CREATE & EDIT MODES) */}
          {activeView === "reservation-page" && (
            <ReservationFormPage
              mode={reservationPageMode}
              reservation={reservations.find((r) => r.id === activeReservationId) || null}
              initialRoomId={initialReservationConfig?.roomId}
              initialCheckInDate={initialReservationConfig?.checkInDate}
              initialCheckOutDate={initialReservationConfig?.checkOutDate}
              initialNights={initialReservationConfig?.nights}
              rooms={rooms}
              returnViewLabel={viewTitles[reservationReturnView] || "Previous View"}
              onBack={() => setActiveView(reservationReturnView)}
              onSave={async (payload) => {
                if (reservationPageMode === "create") {
                  await handleCreateReservation(payload)
                  setActiveView(reservationReturnView)
                } else if (activeReservationId) {
                  await handleAmendReservation(activeReservationId, payload)
                  setActiveView(reservationReturnView)
                }
              }}
              onCancelReservation={async (id, reason) => {
                await handleCancelReservation(id, reason)
                setActiveView(reservationReturnView)
              }}
              onStartCheckIn={(res) => {
                setCheckInRes(res)
              }}
              onInspectEgrc={(res) => {
                const rm = rooms.find((r) => r.id === res.assigned_room_id)
                setEgrcSlipData({
                  bookingReference: res.booking_reference,
                  guestName: res.guest?.full_name || "In-House Guest",
                  passportOrCnic: res.guest?.passport_or_cnic,
                  phone: (res.guest as any)?.phone || res.guest?.contact_number,
                  email: res.guest?.email,
                  nationality: res.guest?.nationality,
                  roomNumber: rm?.room_number || "TBD",
                  roomType: rm?.room_type || res.room_type_requested,
                  floor: rm?.floor,
                  ratePerNight: rm?.base_rate || 20000,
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
                })
              }}
            />
          )}

          {/* VIEW: EXECUTIVE OVERVIEW */}
          {activeView === "overview" && (
            <div className="space-y-6">
              <KpiDashboard
                kpis={kpis}
                onOpenNewReservation={() => handleOpenCreateReservation()}
                onOpenCheckIn={() => {
                  const confirmedRes = reservations.find((r) => r.status === "CONFIRMED")
                  if (confirmedRes) {
                    setCheckInRes(confirmedRes)
                  } else {
                    handleOpenCreateReservation()
                  }
                }}
                onOpenNightAudit={() => setActiveView("night-audit")}
                onSelectTab={setActiveView}
              />

              <TapeChartView
                rooms={rooms}
                tapeChartData={tapeChartData}
                currentStartDate={tapeStartDate}
                onChangeStartDate={setTapeStartDate}
                onSelectReservation={(resId) => handleOpenEditReservation(resId)}
                onSelectRoomForReservation={(roomId, dateStr) =>
                  handleOpenCreateReservation(roomId, dateStr)
                }
                onMoveBooking={async ({ bookingId, newRoomId, newCheckIn, newCheckOut }) => {
                  await handleAmendReservation(bookingId, {
                    new_assigned_room_id: newRoomId,
                    new_arrival_date: newCheckIn,
                    new_departure_date: newCheckOut,
                    reason: "Tape Chart drag-and-drop reschedule",
                    processed_by_agent: "Front Desk Duty Agent",
                    supervisor_approval_name: "Duty Manager",
                    guest_signature_present: true,
                  })
                }}
                onShowToast={showToast}
              />
            </div>
          )}

          {/* VIEW: TAPE CHART & ROOM RACK */}
          {activeView === "tape-chart" && (
            <TapeChartView
              rooms={rooms}
              tapeChartData={tapeChartData}
              currentStartDate={tapeStartDate}
              onChangeStartDate={setTapeStartDate}
              onSelectReservation={(resId) => handleOpenEditReservation(resId)}
              onSelectRoomForReservation={(roomId, dateStr) =>
                handleOpenCreateReservation(roomId, dateStr)
              }
              onMoveBooking={async ({ bookingId, newRoomId, newCheckIn, newCheckOut }) => {
                await handleAmendReservation(bookingId, {
                  new_assigned_room_id: newRoomId,
                  new_arrival_date: newCheckIn,
                  new_departure_date: newCheckOut,
                  reason: "Tape Chart drag-and-drop reschedule",
                  processed_by_agent: "Front Desk Duty Agent",
                  supervisor_approval_name: "Duty Manager",
                  guest_signature_present: true,
                })
              }}
              onShowToast={showToast}
            />
          )}

          {/* VIEW: e-GRC REGISTRATION & ARRIVALS (FORM 2) */}
          {activeView === "check-in" && (
            <EgrcView
              reservations={reservations}
              rooms={rooms}
              onStartCheckIn={(res) => setCheckInRes(res)}
              onWalkInCheckIn={() => handleOpenCreateReservation()}
              onOpenEditReservation={(res) => handleOpenEditReservation(res.id)}
              onNavigateToCashiering={(roomId) => {
                setActiveView("cashiering")
                if (roomId) loadFolioByRoom(roomId)
              }}
            />
          )}

          {/* VIEW: RESERVATIONS LEDGER */}
          {activeView === "reservations" && (
            <ReservationsView
              reservations={reservations}
              isNewModalOpen={isNewResModalOpen}
              onCloseNewModal={() => setIsNewResModalOpen(false)}
              onOpenNewModal={() => handleOpenCreateReservation()}
              onOpenEditReservation={(res) => handleOpenEditReservation(res.id)}
              onCreateReservation={handleCreateReservation}
              onAmendReservation={handleAmendReservation}
              onCancelReservation={handleCancelReservation}
              onStartCheckIn={(res) => setCheckInRes(res)}
            />
          )}

          {/* VIEW: CASHIERING & FOLIOS */}
          {activeView === "cashiering" && (
            <CashieringView
              rooms={rooms}
              currentFolio={currentFolio}
              onLoadFolioByRoom={loadFolioByRoom}
              onPostCharge={handlePostCharge}
              onPostPayment={handlePostPayment}
              onSettleFolio={handleSettleFolio}
              onPostPaidOut={handlePostPaidOut}
              onPostAllowance={handlePostAllowance}
              onSubmitShiftReport={handleShiftReport}
            />
          )}

          {/* VIEW: BELL DESK & LUGGAGE */}
          {activeView === "belldesk" && (
            <BellDeskView
              luggageList={luggageList}
              wakeUpList={wakeUpList}
              rooms={rooms}
              onDepositLuggage={handleDepositLuggage}
              onClaimLuggage={handleClaimLuggage}
              onScheduleWakeUp={handleScheduleWakeUp}
              onUpdateWakeUpStatus={handleUpdateWakeUp}
            />
          )}

          {/* VIEW: KEY CONTROL REGISTER */}
          {activeView === "keys" && (
            <KeyControlView
              keys={keys}
              rooms={rooms}
              onIssueKey={handleIssueKey}
              onReturnKey={handleReturnKey}
            />
          )}

          {/* VIEW: INTERDEPARTMENTAL OPERATIONS */}
          {activeView === "interdept" && (
            <InterdepartmentalView
              discrepancies={discrepancies}
              maintenanceOrders={maintenanceOrders}
              logbookEntries={logbookEntries}
              rooms={rooms}
              onReportDiscrepancy={handleReportDiscrepancy}
              onResolveDiscrepancy={handleResolveDiscrepancy}
              onCreateMaintenance={handleCreateMaintenance}
              onUpdateMaintenanceStatus={handleUpdateMaintenance}
              onAddLogbookEntry={handleAddLogbook}
            />
          )}

          {/* VIEW: NIGHT AUDIT RUN */}
          {activeView === "night-audit" && (
            <NightAuditView
              nightAuditRuns={nightAuditRuns}
              businessDate={kpis?.businessDate}
              onRunNightAudit={handleRunNightAudit}
            />
          )}

          {/* ========================================== */}
          {/* FOOD & BEVERAGE POS VIEWS                  */}
          {/* ========================================== */}
          {activeView === "fb-pos" && (
            <PosRegisterView
              menuItems={posMenu}
              tables={posTables}
              rooms={rooms}
              currency={posCurrency}
              onChangeCurrency={(c) => {
                setPosCurrency(c)
                showToast(`Currency switched to ${c}`)
              }}
              selectedTableId={posSelectedTableId}
              onSelectTableId={setPosSelectedTableId}
              resumedOrder={posResumedOrder}
              onClearResumedOrder={() => setPosResumedOrder(null)}
              onSyncTableOrder={async (tableId, payload) => {
                await api.pos.tables.saveOrder(tableId, payload)
                await loadPosData()
              }}
              onSendToKitchen={async (payload) => {
                try {
                  const ticket = await api.pos.kds.send(payload)
                  await loadPosData()
                  showToast(`Sent to Kitchen (${ticket.ticket_number})`)
                } catch (err: any) {
                  showToast(err.message || "Failed to send to kitchen", "error")
                  throw err
                }
              }}
              onHoldOrder={async (payload) => {
                try {
                  const held = await api.pos.orders.hold(payload)
                  await loadPosData()
                  showToast(`Order ${held.order_number} placed on Hold`)
                } catch (err: any) {
                  showToast(err.message || "Failed to hold order", "error")
                  throw err
                }
              }}
              onCheckoutOrder={async (payload) => {
                try {
                  const completed = await api.pos.orders.checkout(payload)
                  await loadPosData()
                  if (payload.payment_method === "ROOM_CHARGE") {
                    await loadDashboardData()
                  }
                  showToast(
                    `Payment confirmed for ${completed.order_number}${
                      payload.payment_method === "ROOM_CHARGE" ? " & posted to Room Folio" : ""
                    }`
                  )
                  setPosReceiptOrder(completed)
                } catch (err: any) {
                  showToast(err.message || "Checkout failed", "error")
                  throw err
                }
              }}
              onShowToast={showToast}
            />
          )}

          {activeView === "fb-tables" && (
            <PosFloorPlanView
              tables={posTables}
              currency={posCurrency}
              onSelectTable={(table) => {
                setPosSelectedTableId(table.id)
                setActiveView("fb-pos")
              }}
            />
          )}

          {activeView === "fb-kds" && (
            <PosKdsView
              tickets={posKdsTickets}
              onAdvanceStatus={async (ticketId: string, nextStatus: PosKdsStatus) => {
                try {
                  await api.pos.kds.updateStatus(ticketId, nextStatus)
                  await loadPosData()
                  showToast(`Kitchen ticket updated to ${nextStatus}`)
                } catch (err: any) {
                  showToast(err.message || "Failed to update KDS ticket", "error")
                }
              }}
            />
          )}

          {activeView === "fb-history" && (
            <PosHistoryView
              orders={posOrders}
              currency={posCurrency}
              onResumeHeldOrder={async (orderId) => {
                try {
                  const resumed = await api.pos.orders.resume(orderId)
                  setPosResumedOrder(resumed)
                  if (resumed.table_id) {
                    setPosSelectedTableId(resumed.table_id)
                  }
                  await loadPosData()
                  setActiveView("fb-pos")
                  showToast(`Resumed order ${resumed.order_number}`)
                } catch (err: any) {
                  showToast(err.message || "Failed to resume order", "error")
                }
              }}
              onViewReceipt={(order) => setPosReceiptOrder(order)}
            />
          )}

          {activeView === "fb-menu" && (
            <PosMenuManagerView
              menuItems={posMenu}
              onCreateItem={async (payload) => {
                try {
                  const created = await api.pos.menu.create(payload)
                  await loadPosData()
                  showToast(`Added "${created.name}" to menu`)
                } catch (err: any) {
                  showToast(err.message || "Failed to add menu item", "error")
                  throw err
                }
              }}
              onUpdateItem={async (id, payload) => {
                try {
                  await api.pos.menu.update(id, payload)
                  await loadPosData()
                  showToast("Menu item updated")
                } catch (err: any) {
                  showToast(err.message || "Failed to update menu item", "error")
                  throw err
                }
              }}
              onDeleteItem={async (id) => {
                try {
                  await api.pos.menu.delete(id)
                  await loadPosData()
                  showToast("Menu item deleted")
                } catch (err: any) {
                  showToast(err.message || "Failed to delete menu item", "error")
                }
              }}
            />
          )}

          {activeView === "fb-sales" && (
            <PosSalesView
              sales={posSales}
              currency={posCurrency}
              onChangeCurrency={(c) => {
                setPosCurrency(c)
                showToast(`Currency switched to ${c}`)
              }}
            />
          )}

          {/* ========================================== */}
          {/* HOUSEKEEPING & LINEN VIEWS                 */}
          {/* ========================================== */}
          {activeView === "hk-rooms" && (
            <HkRoomsView
              rooms={rooms}
              assignments={hkAssignments}
              onCreateAssignment={async (payload) => {
                try {
                  await api.hk.assignments.create(payload)
                  await loadHkData()
                  showToast("Room cleaning assignment created")
                } catch (err: any) {
                  showToast(err.message || "Failed to assign room", "error")
                  throw err
                }
              }}
              onUpdateAssignment={async (id, payload) => {
                try {
                  await api.hk.assignments.update(id, payload)
                  await loadHkData()
                  await loadDashboardData()
                  showToast("Room cleaning status updated")
                } catch (err: any) {
                  showToast(err.message || "Failed to update assignment", "error")
                }
              }}
              onReportDefect={async (payload) => {
                try {
                  const res = await api.hk.defects.report(payload)
                  await loadDashboardData()
                  showToast(`Maintenance work order ${res.work_order_number} dispatched`)
                } catch (err: any) {
                  showToast(err.message || "Failed to dispatch defect", "error")
                  throw err
                }
              }}
            />
          )}

          {activeView === "hk-inspections" && (
            <HkInspectionsView
              rooms={rooms}
              inspections={hkInspections}
              onCreateInspection={async (payload) => {
                try {
                  await api.hk.inspections.create(payload)
                  await loadHkData()
                  await loadDashboardData()
                  showToast("Supervisor room audit saved & synced with Front Desk")
                } catch (err: any) {
                  showToast(err.message || "Failed to save inspection", "error")
                  throw err
                }
              }}
            />
          )}

          {activeView === "hk-guest-services" && (
            <HkGuestServicesView
              rooms={rooms}
              laundryOrders={hkLaundryOrders}
              minibarSlips={hkMinibarSlips}
              onCreateLaundryOrder={async (payload) => {
                try {
                  const ord = await api.hk.laundry.create(payload)
                  await loadHkData()
                  if (ord.posted_to_folio) await loadDashboardData()
                  showToast(
                    `Laundry slip ${ord.slip_number} created${
                      ord.posted_to_folio ? " & posted to folio" : ""
                    }`
                  )
                } catch (err: any) {
                  showToast(err.message || "Failed to create laundry slip", "error")
                  throw err
                }
              }}
              onUpdateLaundryStatus={async (id, status) => {
                try {
                  await api.hk.laundry.updateStatus(id, status)
                  await loadHkData()
                  showToast(`Laundry status updated to ${status.replace(/_/g, " ")}`)
                } catch (err: any) {
                  showToast(err.message || "Failed to update laundry status", "error")
                }
              }}
              onPostLaundryToFolio={async (id) => {
                try {
                  await api.hk.laundry.postToFolio(id)
                  await loadHkData()
                  await loadDashboardData()
                  showToast("Laundry charge posted to Guest Folio")
                } catch (err: any) {
                  showToast(err.message || "Failed to post to folio", "error")
                }
              }}
              onCreateMinibarSlip={async (payload) => {
                try {
                  const slip = await api.hk.minibar.create(payload)
                  await loadHkData()
                  if (slip.posted_to_folio) await loadDashboardData()
                  showToast(
                    `Minibar slip ${slip.slip_number} saved${
                      slip.posted_to_folio ? " & posted to folio" : ""
                    }`
                  )
                } catch (err: any) {
                  showToast(err.message || "Failed to log minibar", "error")
                  throw err
                }
              }}
            />
          )}

          {activeView === "hk-lost-found" && (
            <HkLostFoundView
              items={hkLostFound}
              onCreateItem={async (payload) => {
                try {
                  const created = await api.hk.lostFound.create(payload)
                  await loadHkData()
                  showToast(`Logged ${created.serial_number}`)
                } catch (err: any) {
                  showToast(err.message || "Failed to log item", "error")
                  throw err
                }
              }}
              onClaimItem={async (id, payload) => {
                try {
                  await api.hk.lostFound.claim(id, payload)
                  await loadHkData()
                  showToast("Lost & Found item verified and released")
                } catch (err: any) {
                  showToast(err.message || "Failed to release item", "error")
                  throw err
                }
              }}
              onDisposeItem={async (id) => {
                try {
                  await api.hk.lostFound.dispose(id)
                  await loadHkData()
                  showToast("Item marked disposed")
                } catch (err: any) {
                  showToast(err.message || "Failed to dispose item", "error")
                }
              }}
            />
          )}

          {activeView === "hk-linen" && (
            <HkLinenView
              exchanges={hkLinenExchanges}
              dispatches={hkDispatches}
              inventory={hkMasterLinen}
              condemnations={hkCondemnations}
              uniforms={hkUniforms}
              onCreateExchange={async (payload) => {
                try {
                  const res = await api.hk.linen.createExchange(payload)
                  await loadHkData()
                  showToast(`Exchange voucher ${res.voucher_number} recorded`)
                } catch (err: any) {
                  showToast(err.message || "Failed to save exchange", "error")
                  throw err
                }
              }}
              onCreateDispatch={async (payload) => {
                try {
                  const res = await api.hk.linen.createDispatch(payload)
                  await loadHkData()
                  showToast(`Dispatch challan ${res.challan_number} created`)
                } catch (err: any) {
                  showToast(err.message || "Failed to create challan", "error")
                  throw err
                }
              }}
              onReceiveDispatch={async (id) => {
                try {
                  await api.hk.linen.receiveDispatch(id)
                  await loadHkData()
                  showToast("Clean laundry batch marked received")
                } catch (err: any) {
                  showToast(err.message || "Failed to receive batch", "error")
                }
              }}
              onUpdateInventory={async (id, payload) => {
                try {
                  await api.hk.linen.updateInventory(id, payload)
                  await loadHkData()
                  showToast("Master Par stock updated")
                } catch (err: any) {
                  showToast(err.message || "Failed to update inventory", "error")
                }
              }}
              onCreateCondemnation={async (payload) => {
                try {
                  const res = await api.hk.linen.createCondemnation(payload)
                  await loadHkData()
                  showToast(`Condemnation ${res.ref_number} logged`)
                } catch (err: any) {
                  showToast(err.message || "Failed to log condemnation", "error")
                  throw err
                }
              }}
              onCreateUniform={async (payload) => {
                try {
                  await api.hk.linen.createUniform(payload)
                  await loadHkData()
                  showToast("Staff uniform issued")
                } catch (err: any) {
                  showToast(err.message || "Failed to issue uniform", "error")
                  throw err
                }
              }}
              onReturnUniform={async (id) => {
                try {
                  await api.hk.linen.returnUniform(id)
                  await loadHkData()
                  showToast("Staff uniform marked returned")
                } catch (err: any) {
                  showToast(err.message || "Failed to return uniform", "error")
                }
              }}
            />
          )}

          {/* ========================================== */}
          {/* GENERAL MANAGEMENT, QMS & HR VIEWS         */}
          {/* ========================================== */}
          {activeView === "mgmt-kpi" && (
            <MgmtKpiView
              summary={mgmtSummary}
              dailyReports={mgmtDailyReports}
              onCreateDailyReport={async (payload) => {
                try {
                  await api.mgmt.dailyReports.create(payload)
                  await loadMgmtData()
                  showToast("Daily executive report logged")
                } catch (err: any) {
                  showToast(err.message || "Failed to log report", "error")
                  throw err
                }
              }}
            />
          )}

          {activeView === "mgmt-financial" && (
            <MgmtFinancialView
              summary={mgmtSummary}
              pnlReviews={mgmtPnlReviews}
              capexProposals={mgmtCapex}
              directives={mgmtDirectives}
              onCreatePnlReview={async (payload) => {
                try {
                  await api.mgmt.pnl.create(payload)
                  await loadMgmtData()
                  showToast("Financial P&L snapshot saved")
                } catch (err: any) {
                  showToast(err.message || "Failed to save P&L", "error")
                  throw err
                }
              }}
              onCreateCapex={async (payload) => {
                try {
                  await api.mgmt.capex.create(payload)
                  await loadMgmtData()
                  showToast("CAPEX proposal submitted")
                } catch (err: any) {
                  showToast(err.message || "Failed to create CAPEX", "error")
                  throw err
                }
              }}
              onDecideCapex={async (id, decision) => {
                try {
                  await api.mgmt.capex.decide(id, decision)
                  await loadMgmtData()
                  showToast(`CAPEX proposal marked ${decision}`)
                } catch (err: any) {
                  showToast(err.message || "Failed to update CAPEX", "error")
                }
              }}
              onCreateDirective={async (payload) => {
                try {
                  await api.mgmt.directives.create(payload)
                  await loadMgmtData()
                  showToast("Executive directive issued")
                } catch (err: any) {
                  showToast(err.message || "Failed to issue directive", "error")
                  throw err
                }
              }}
              onUpdateDirectiveStatus={async (id, status) => {
                try {
                  await api.mgmt.directives.updateStatus(id, status)
                  await loadMgmtData()
                  showToast(`Directive updated to ${status.replace(/_/g, " ")}`)
                } catch (err: any) {
                  showToast(err.message || "Failed to update directive", "error")
                }
              }}
            />
          )}

          {activeView === "mgmt-sop" && (
            <MgmtSopView
              audits={mgmtAudits}
              feedbackList={mgmtFeedback}
              onCreateAudit={async (payload) => {
                try {
                  await api.mgmt.audits.create(payload)
                  await loadMgmtData()
                  showToast("6-Department Quality Audit recorded")
                } catch (err: any) {
                  showToast(err.message || "Failed to save audit", "error")
                  throw err
                }
              }}
              onCreateFeedback={async (payload) => {
                try {
                  await api.mgmt.feedback.create(payload)
                  await loadMgmtData()
                  showToast("Guest feedback logged")
                } catch (err: any) {
                  showToast(err.message || "Failed to log feedback", "error")
                  throw err
                }
              }}
              onResolveFeedback={async (id, capaAction) => {
                try {
                  await api.mgmt.feedback.resolve(id, capaAction)
                  await loadMgmtData()
                  showToast("CAPA action recorded & complaint resolved")
                } catch (err: any) {
                  showToast(err.message || "Failed to resolve CAPA", "error")
                  throw err
                }
              }}
            />
          )}

          {activeView === "mgmt-staff" && (
            <MgmtStaffView
              employees={mgmtEmployees}
              roster={mgmtRoster}
              leaveRequests={mgmtLeaves}
              appraisals={mgmtAppraisals}
              onCreateEmployee={async (payload) => {
                try {
                  await api.mgmt.employees.create(payload)
                  await loadMgmtData()
                  showToast("Staff member onboarded & added to duty roster")
                } catch (err: any) {
                  showToast(err.message || "Failed to onboard staff", "error")
                  throw err
                }
              }}
              onUpdateVetting={async (id, payload) => {
                try {
                  await api.mgmt.employees.updateVetting(id, payload)
                  await loadMgmtData()
                  showToast("Security vetting updated")
                } catch (err: any) {
                  showToast(err.message || "Failed to update vetting", "error")
                }
              }}
              onUpsertRoster={async (payload) => {
                try {
                  await api.mgmt.roster.upsert(payload)
                  await loadMgmtData()
                } catch (err: any) {
                  showToast(err.message || "Failed to update shift", "error")
                }
              }}
              onCreateLeave={async (payload) => {
                try {
                  await api.mgmt.leaves.create(payload)
                  await loadMgmtData()
                  showToast("Leave request submitted")
                } catch (err: any) {
                  showToast(err.message || "Failed to submit leave", "error")
                  throw err
                }
              }}
              onUpdateLeaveStatus={async (id, status) => {
                try {
                  await api.mgmt.leaves.updateStatus(id, status)
                  await loadMgmtData()
                  showToast(`Leave request ${status.toLowerCase()}`)
                } catch (err: any) {
                  showToast(err.message || "Failed to update leave", "error")
                }
              }}
              onCreateAppraisal={async (payload) => {
                try {
                  await api.mgmt.appraisals.create(payload)
                  await loadMgmtData()
                  showToast("Performance appraisal recorded")
                } catch (err: any) {
                  showToast(err.message || "Failed to save appraisal", "error")
                  throw err
                }
              }}
            />
          )}

          {/* MAINTENANCE & ENGINEERING DEPARTMENT VIEWS */}
          {activeView === "maint-orders" && (
            <MaintOrdersView
              summary={maintSummary}
              workOrders={maintWorkOrders}
              rooms={rooms}
              assets={maintAssets}
              onCreateWorkOrder={async (payload) => {
                try {
                  const res = await api.maint.workOrders.create(payload)
                  await Promise.all([loadMaintData(), loadDashboardData(), loadTapeChart(tapeStartDate)])
                  showToast(`Work order ${res.work_order_number} created`)
                } catch (err: any) {
                  showToast(err.message || "Failed to create work order", "error")
                  throw err
                }
              }}
              onDispatchWorkOrder={async (id, technician) => {
                try {
                  await api.maint.workOrders.dispatch(id, technician)
                  await loadMaintData()
                  showToast(`Technician ${technician} dispatched`)
                } catch (err: any) {
                  showToast(err.message || "Failed to dispatch technician", "error")
                  throw err
                }
              }}
              onCompleteWorkOrder={async (id, payload) => {
                try {
                  await api.maint.workOrders.complete(id, payload)
                  await Promise.all([loadMaintData(), loadDashboardData(), loadTapeChart(tapeStartDate)])
                  showToast("Work order completed & signed off")
                } catch (err: any) {
                  showToast(err.message || "Failed to complete work order", "error")
                  throw err
                }
              }}
              onCancelWorkOrder={async (id, reason) => {
                try {
                  await api.maint.workOrders.cancel(id, reason)
                  await loadMaintData()
                  showToast("Work order cancelled")
                } catch (err: any) {
                  showToast(err.message || "Failed to cancel work order", "error")
                }
              }}
            />
          )}

          {activeView === "maint-preventive" && (
            <MaintPreventiveView
              summary={maintSummary}
              pmSchedules={maintPmSchedules}
              assets={maintAssets}
              onCreatePm={async (payload) => {
                try {
                  const res = await api.maint.pmSchedules.create(payload)
                  await loadMaintData()
                  showToast(`PM schedule ${res.schedule_code} created`)
                } catch (err: any) {
                  showToast(err.message || "Failed to create PM schedule", "error")
                  throw err
                }
              }}
              onCompletePm={async (id, payload) => {
                try {
                  const res = await api.maint.pmSchedules.complete(id, payload)
                  await loadMaintData()
                  showToast(`PM completed • next due ${res.next_due_date}`)
                } catch (err: any) {
                  showToast(err.message || "Failed to complete PM", "error")
                  throw err
                }
              }}
              onCreateAsset={async (payload) => {
                try {
                  const res = await api.maint.assets.create(payload)
                  await loadMaintData()
                  showToast(`Asset ${res.asset_code} registered`)
                } catch (err: any) {
                  showToast(err.message || "Failed to register asset", "error")
                  throw err
                }
              }}
              onUpdateAssetCondition={async (id, payload) => {
                try {
                  await api.maint.assets.updateCondition(id, payload)
                  await loadMaintData()
                  showToast("Equipment condition updated")
                } catch (err: any) {
                  showToast(err.message || "Failed to update equipment condition", "error")
                  throw err
                }
              }}
              onRaiseWorkOrderFromAsset={async (asset) => {
                try {
                  const res = await api.maint.workOrders.create({
                    requested_by_agent: "Preventive Maintenance Check",
                    asset_id: asset.id,
                    location: `${asset.name} (${asset.location})`,
                    priority_level: "URGENT",
                    category:
                      asset.category === "HVAC" ||
                      asset.category === "ELECTRICAL" ||
                      asset.category === "PLUMBING"
                        ? asset.category
                        : "OTHER",
                    issue_description: `Corrective repair requested for ${asset.asset_code} (${asset.name})`,
                  })
                  await loadMaintData()
                  showToast(`Raised work order ${res.work_order_number}`)
                } catch (err: any) {
                  showToast(err.message || "Failed to raise work order", "error")
                }
              }}
            />
          )}

          {activeView === "maint-hvac" && (
            <MaintHvacView
              summary={maintSummary}
              utilityLogs={maintUtilityLogs}
              spareParts={maintSpareParts}
              onCreateUtilityLog={async (payload) => {
                try {
                  await api.maint.utilityLogs.create(payload)
                  await loadMaintData()
                  showToast("Utility reading logged")
                } catch (err: any) {
                  showToast(err.message || "Failed to log utility reading", "error")
                  throw err
                }
              }}
              onCreateSparePart={async (payload) => {
                try {
                  const res = await api.maint.spareParts.create(payload)
                  await loadMaintData()
                  showToast(`Spare part ${res.sku} added`)
                } catch (err: any) {
                  showToast(err.message || "Failed to add spare part", "error")
                  throw err
                }
              }}
              onAdjustSparePart={async (id, delta) => {
                try {
                  await api.maint.spareParts.adjust(id, delta)
                  await loadMaintData()
                  showToast("Spare part stock updated")
                } catch (err: any) {
                  showToast(err.message || "Failed to adjust stock", "error")
                  throw err
                }
              }}
            />
          )}

          {/* ACCOUNTS & FINANCE DEPARTMENT VIEWS */}
          {activeView === "acc-cityledger" && (
            <AccCityLedgerView
              summary={accSummary}
              btcInvoices={accBtcInvoices}
              paymentVouchers={accPaymentVouchers}
              onCreateBtcInvoice={async (payload) => {
                try {
                  const res = await api.acc.btcInvoices.create(payload)
                  await loadAccData()
                  showToast(`BTC Invoice ${res.invoice_number} issued`)
                } catch (err: any) {
                  showToast(err.message || "Failed to issue BTC invoice", "error")
                  throw err
                }
              }}
              onRecordBtcPayment={async (id, payload) => {
                try {
                  await api.acc.btcInvoices.recordPayment(id, payload)
                  await loadAccData()
                  showToast("City Ledger payment posted")
                } catch (err: any) {
                  showToast(err.message || "Failed to post collection", "error")
                  throw err
                }
              }}
              onCreatePaymentVoucher={async (payload) => {
                try {
                  const res = await api.acc.paymentVouchers.create(payload)
                  await loadAccData()
                  showToast(`Payment voucher ${res.voucher_number} submitted`)
                } catch (err: any) {
                  showToast(err.message || "Failed to create voucher", "error")
                  throw err
                }
              }}
              onUpdateVoucherStatus={async (id, payload) => {
                try {
                  await api.acc.paymentVouchers.updateStatus(id, payload)
                  await loadAccData()
                  showToast(`Voucher marked ${payload.status.toLowerCase()}`)
                } catch (err: any) {
                  showToast(err.message || "Failed to update voucher", "error")
                  throw err
                }
              }}
            />
          )}

          {activeView === "acc-nightaudit" && (
            <AccNightAuditView
              summary={accSummary}
              nightAuditRuns={nightAuditRuns}
              remittances={accRemittances}
              pettyCash={accPettyCash}
              rebates={accRebates}
              onCreateRemittance={async (payload) => {
                try {
                  await api.acc.remittances.create(payload)
                  await loadAccData()
                  showToast("Cashier shift remittance recorded")
                } catch (err: any) {
                  showToast(err.message || "Failed to submit remittance", "error")
                  throw err
                }
              }}
              onVerifyRemittance={async (id) => {
                try {
                  await api.acc.remittances.verify(id, "Chief Accountant")
                  await loadAccData()
                  showToast("Cash drop verified in Main Safe")
                } catch (err: any) {
                  showToast(err.message || "Failed to verify remittance", "error")
                }
              }}
              onCreatePettyCash={async (payload) => {
                try {
                  const res = await api.acc.pettyCash.create(payload)
                  await loadAccData()
                  showToast(`Petty cash voucher ${res.pcv_number} submitted`)
                } catch (err: any) {
                  showToast(err.message || "Failed to create PCV", "error")
                  throw err
                }
              }}
              onUpdatePettyCashStatus={async (id, status) => {
                try {
                  await api.acc.pettyCash.updateStatus(id, { status })
                  await loadAccData()
                  showToast(`Petty cash voucher ${status.toLowerCase()}`)
                } catch (err: any) {
                  showToast(err.message || "Failed to update PCV", "error")
                }
              }}
            />
          )}

          {activeView === "acc-tax" && (
            <AccTaxView
              summary={accSummary}
              taxFilings={accTaxFilings}
              trialBalance={accTrialBalance}
              onCreateTaxFiling={async (payload) => {
                try {
                  await api.acc.taxFilings.create(payload)
                  await loadAccData()
                  showToast("Tax filing period recorded")
                } catch (err: any) {
                  showToast(err.message || "Failed to create tax filing", "error")
                  throw err
                }
              }}
              onUpdateTaxStatus={async (id, payload) => {
                try {
                  await api.acc.taxFilings.updateStatus(id, payload)
                  await loadAccData()
                  showToast(`Tax return marked ${payload.status.toLowerCase()}`)
                } catch (err: any) {
                  showToast(err.message || "Failed to update tax status", "error")
                  throw err
                }
              }}
            />
          )}
        </main>
      </SidebarInset>

      {/* Global e-GRC Check-In Modal */}
      <CheckInModal
        isOpen={!!checkInRes}
        onClose={() => setCheckInRes(null)}
        reservation={checkInRes}
        rooms={rooms}
        availableRooms={vacantCleanRooms}
        onExecuteCheckIn={handleExecuteCheckIn}
        onSuccess={(cardData) => {
          setEgrcSlipData(cardData)
        }}
      />

      {/* Global Printable e-GRC Card Modal */}
      <EgrcCardModal
        isOpen={!!egrcSlipData}
        onClose={() => setEgrcSlipData(null)}
        data={egrcSlipData}
      />

      {/* Global POS Thermal Receipt & KOT Modal */}
      <ThermalReceiptModal
        order={posReceiptOrder}
        currency={posCurrency}
        onClose={() => setPosReceiptOrder(null)}
      />
    </SidebarProvider>
  )
}
