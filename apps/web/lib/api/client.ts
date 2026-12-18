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
  HkLaundryStatus,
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
  MgmtCapexDecision,
  MgmtExecutiveDirective,
  MgmtDirectiveStatus,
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
  AccPaymentVoucherStatus,
  AccCashierRemittance,
  AccPettyCashVoucher,
  AccTaxFiling,
  AccTrialBalanceRow,
  AccFinanceSummary,
  AllowanceRebateVoucher,
} from "@workspace/types"

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || ""

async function fetchJson<T>(endpoint: string, options?: RequestInit): Promise<T> {
  const url = `${API_BASE_URL}${endpoint.startsWith("/") ? endpoint : `/${endpoint}`}`
  let res: Response
  try {
    res = await fetch(url, {
      headers: { "Content-Type": "application/json", ...options?.headers },
      ...options,
    })
  } catch {
    throw new Error(
      API_BASE_URL
        ? `Unable to reach API at ${API_BASE_URL}`
        : "Unable to reach Hospitality Management API"
    )
  }
  if (!res.ok) {
    const errorBody = await res.json().catch(() => ({ error: res.statusText }))
    throw new Error(errorBody.error || errorBody.message || `HTTP error ${res.status}`)
  }
  return res.json()
}

export const api = {
  kpis: {
    get: (date?: string) =>
      fetchJson<ExecutiveKpiSummary>(`/api/fo/kpis${date ? `?date=${date}` : ""}`),
  },
  rooms: {
    list: () => fetchJson<Room[]>("/api/fo/rooms"),
    rack: () => fetchJson<any[]>("/api/fo/rooms/rack"),
    tapeChart: (startDate: string, days: number = 14) =>
      fetchJson<any>(`/api/fo/tape-chart?startDate=${startDate}&days=${days}`),
  },
  reservations: {
    list: (params?: Record<string, string>) => {
      const q = params ? `?${new URLSearchParams(params)}` : ""
      return fetchJson<Reservation[]>(`/api/fo/reservations${q}`)
    },
    get: (id: string) => fetchJson<Reservation>(`/api/fo/reservations/${id}`),
    create: (data: any) =>
      fetchJson<Reservation>("/api/fo/reservations", {
        method: "POST",
        body: JSON.stringify(data),
      }),
    amend: (id: string, data: any) =>
      fetchJson<any>(`/api/fo/reservations/${id}/amend`, {
        method: "POST",
        body: JSON.stringify(data),
      }),
    cancel: (id: string, data: any) =>
      fetchJson<any>(`/api/fo/reservations/${id}/cancel`, {
        method: "POST",
        body: JSON.stringify(data),
      }),
  },
  registrations: {
    list: () => fetchJson<any[]>("/api/fo/registrations"),
    get: (id: string) => fetchJson<any>(`/api/fo/registrations/${id}`),
    byReservation: (resId: string) => fetchJson<any>(`/api/fo/registrations/reservation/${resId}`),
  },
  checkIn: {
    execute: (data: any) =>
      fetchJson<any>("/api/fo/check-in", {
        method: "POST",
        body: JSON.stringify(data),
      }),
  },
  checkOut: {
    execute: (data: any) =>
      fetchJson<any>("/api/fo/check-out", {
        method: "POST",
        body: JSON.stringify(data),
      }),
  },
  keys: {
    list: () => fetchJson<KeyLogEntry[]>("/api/fo/keys"),
    issue: (data: any) =>
      fetchJson<KeyLogEntry>("/api/fo/keys", {
        method: "POST",
        body: JSON.stringify(data),
      }),
    return: (id: string, data: any) =>
      fetchJson<KeyLogEntry>(`/api/fo/keys/${id}/return`, {
        method: "POST",
        body: JSON.stringify(data),
      }),
  },
  luggage: {
    list: () => fetchJson<LeftLuggageTag[]>("/api/fo/luggage"),
    deposit: (data: any) =>
      fetchJson<LeftLuggageTag>("/api/fo/luggage", {
        method: "POST",
        body: JSON.stringify(data),
      }),
    claim: (id: string, data: any) =>
      fetchJson<LeftLuggageTag>(`/api/fo/luggage/${id}/claim`, {
        method: "POST",
        body: JSON.stringify(data),
      }),
  },
  wakeUp: {
    list: () => fetchJson<WakeUpCall[]>("/api/fo/wake-up"),
    schedule: (data: any) =>
      fetchJson<WakeUpCall>("/api/fo/wake-up", {
        method: "POST",
        body: JSON.stringify(data),
      }),
    record: (id: string, data: any) =>
      fetchJson<WakeUpCall>(`/api/fo/wake-up/${id}`, {
        method: "PATCH",
        body: JSON.stringify(data),
      }),
  },
  folios: {
    list: () => fetchJson<GuestFolio[]>("/api/fo/folios"),
    byRoom: (roomId: string) => fetchJson<GuestFolio>(`/api/fo/folios/by-room/${roomId}`),
    get: (id: string) => fetchJson<GuestFolio>(`/api/fo/folios/${id}`),
    charge: (id: string, data: any) =>
      fetchJson<any>(`/api/fo/folios/${id}/charge`, {
        method: "POST",
        body: JSON.stringify(data),
      }),
    payment: (id: string, data: any) =>
      fetchJson<any>(`/api/fo/folios/${id}/payment`, {
        method: "POST",
        body: JSON.stringify(data),
      }),
    settle: (id: string, data: any) =>
      fetchJson<GuestFolio>(`/api/fo/folios/${id}/settle`, {
        method: "POST",
        body: JSON.stringify(data),
      }),
  },
  vouchers: {
    paidOut: (data: any) =>
      fetchJson<any>("/api/fo/vouchers/paid-out", {
        method: "POST",
        body: JSON.stringify(data),
      }),
    allowance: (data: any) =>
      fetchJson<any>("/api/fo/vouchers/allowance", {
        method: "POST",
        body: JSON.stringify(data),
      }),
  },
  cashierShift: {
    reconcile: (data: any) =>
      fetchJson<any>("/api/fo/cashier-shift", {
        method: "POST",
        body: JSON.stringify(data),
      }),
  },
  interdepartmental: {
    discrepancies: () => fetchJson<any[]>("/api/fo/discrepancies"),
    createDiscrepancy: (data: any) =>
      fetchJson<any>("/api/fo/discrepancies", {
        method: "POST",
        body: JSON.stringify(data),
      }),
    resolveDiscrepancy: (id: string, data: any) =>
      fetchJson<any>(`/api/fo/discrepancies/${id}/resolve`, {
        method: "POST",
        body: JSON.stringify(data),
      }),
    maintenance: () => fetchJson<any[]>("/api/fo/maintenance"),
    createMaintenance: (data: any) =>
      fetchJson<any>("/api/fo/maintenance", {
        method: "POST",
        body: JSON.stringify(data),
      }),
    logbook: (date?: string) =>
      fetchJson<any[]>(`/api/fo/logbook${date ? `?date=${date}` : ""}`),
    createLogbook: (data: any) =>
      fetchJson<any>("/api/fo/logbook", {
        method: "POST",
        body: JSON.stringify(data),
      }),
  },
  nightAudit: {
    history: () => fetchJson<any[]>("/api/fo/night-audit"),
    execute: (data: any) =>
      fetchJson<any>("/api/fo/night-audit", {
        method: "POST",
        body: JSON.stringify(data),
      }),
  },
  pos: {
    menu: {
      list: () => fetchJson<PosMenuItem[]>("/api/pos/menu"),
      create: (data: any) =>
        fetchJson<PosMenuItem>("/api/pos/menu", {
          method: "POST",
          body: JSON.stringify(data),
        }),
      update: (id: string, data: any) =>
        fetchJson<PosMenuItem>(`/api/pos/menu/${id}`, {
          method: "PATCH",
          body: JSON.stringify(data),
        }),
      delete: (id: string) =>
        fetchJson<{ deleted: boolean }>(`/api/pos/menu/${id}`, {
          method: "DELETE",
        }),
    },
    tables: {
      list: () => fetchJson<PosTable[]>("/api/pos/tables"),
      saveOrder: (tableId: string, data: any) =>
        fetchJson<PosTable>(`/api/pos/tables/${tableId}/order`, {
          method: "PUT",
          body: JSON.stringify(data),
        }),
      clearOrder: (tableId: string) =>
        fetchJson<PosTable>(`/api/pos/tables/${tableId}/order`, {
          method: "DELETE",
        }),
    },
    orders: {
      list: (status?: string) =>
        fetchJson<PosOrder[]>(`/api/pos/orders${status ? `?status=${status}` : ""}`),
      hold: (data: any) =>
        fetchJson<PosOrder>("/api/pos/orders/hold", {
          method: "POST",
          body: JSON.stringify(data),
        }),
      resume: (id: string) =>
        fetchJson<PosOrder>(`/api/pos/orders/${id}/resume`, {
          method: "POST",
        }),
      checkout: (data: any) =>
        fetchJson<PosOrder>("/api/pos/orders/checkout", {
          method: "POST",
          body: JSON.stringify(data),
        }),
    },
    kds: {
      list: (includeCompleted?: boolean) =>
        fetchJson<PosKdsTicket[]>(`/api/pos/kds${includeCompleted ? "?includeCompleted=true" : ""}`),
      send: (data: any) =>
        fetchJson<PosKdsTicket>("/api/pos/kds", {
          method: "POST",
          body: JSON.stringify(data),
        }),
      updateStatus: (id: string, status: PosKdsStatus) =>
        fetchJson<PosKdsTicket>(`/api/pos/kds/${id}/status`, {
          method: "PATCH",
          body: JSON.stringify({ status }),
        }),
    },
    sales: {
      summary: (date?: string) =>
        fetchJson<PosDailySalesSummary>(`/api/pos/sales${date ? `?date=${date}` : ""}`),
    },
  },
  hk: {
    assignments: {
      list: (date?: string) =>
        fetchJson<HkRoomAssignment[]>(`/api/hk/assignments${date ? `?date=${date}` : ""}`),
      create: (data: any) =>
        fetchJson<HkRoomAssignment>("/api/hk/assignments", {
          method: "POST",
          body: JSON.stringify(data),
        }),
      update: (id: string, data: any) =>
        fetchJson<HkRoomAssignment>(`/api/hk/assignments/${id}`, {
          method: "PATCH",
          body: JSON.stringify(data),
        }),
    },
    inspections: {
      list: () => fetchJson<HkRoomInspection[]>("/api/hk/inspections"),
      create: (data: any) =>
        fetchJson<HkRoomInspection>("/api/hk/inspections", {
          method: "POST",
          body: JSON.stringify(data),
        }),
    },
    defects: {
      report: (data: any) =>
        fetchJson<{ id: string; work_order_number: string }>("/api/hk/defects", {
          method: "POST",
          body: JSON.stringify(data),
        }),
    },
    laundry: {
      list: () => fetchJson<HkLaundryOrder[]>("/api/hk/laundry"),
      create: (data: any) =>
        fetchJson<HkLaundryOrder>("/api/hk/laundry", {
          method: "POST",
          body: JSON.stringify(data),
        }),
      updateStatus: (id: string, status: HkLaundryStatus) =>
        fetchJson<HkLaundryOrder>(`/api/hk/laundry/${id}/status`, {
          method: "PATCH",
          body: JSON.stringify({ status }),
        }),
      postToFolio: (id: string) =>
        fetchJson<HkLaundryOrder>(`/api/hk/laundry/${id}/post-folio`, {
          method: "POST",
        }),
    },
    minibar: {
      list: () => fetchJson<HkMinibarSlip[]>("/api/hk/minibar"),
      create: (data: any) =>
        fetchJson<HkMinibarSlip>("/api/hk/minibar", {
          method: "POST",
          body: JSON.stringify(data),
        }),
    },
    lostFound: {
      list: () => fetchJson<HkLostAndFoundItem[]>("/api/hk/lost-found"),
      create: (data: any) =>
        fetchJson<HkLostAndFoundItem>("/api/hk/lost-found", {
          method: "POST",
          body: JSON.stringify(data),
        }),
      claim: (id: string, data: any) =>
        fetchJson<HkLostAndFoundItem>(`/api/hk/lost-found/${id}/claim`, {
          method: "PATCH",
          body: JSON.stringify(data),
        }),
      dispose: (id: string, supervisor_sign?: string) =>
        fetchJson<HkLostAndFoundItem>(`/api/hk/lost-found/${id}/dispose`, {
          method: "PATCH",
          body: JSON.stringify({ supervisor_sign }),
        }),
    },
    linen: {
      exchanges: () => fetchJson<HkLinenExchange[]>("/api/hk/linen/exchanges"),
      createExchange: (data: any) =>
        fetchJson<HkLinenExchange>("/api/hk/linen/exchanges", {
          method: "POST",
          body: JSON.stringify(data),
        }),
      dispatches: () => fetchJson<HkLaundryDispatch[]>("/api/hk/linen/dispatches"),
      createDispatch: (data: any) =>
        fetchJson<HkLaundryDispatch>("/api/hk/linen/dispatches", {
          method: "POST",
          body: JSON.stringify(data),
        }),
      receiveDispatch: (id: string, data?: any) =>
        fetchJson<HkLaundryDispatch>(`/api/hk/linen/dispatches/${id}/receive`, {
          method: "PATCH",
          body: JSON.stringify(data || {}),
        }),
      inventory: () => fetchJson<HkMasterLinenItem[]>("/api/hk/linen/inventory"),
      updateInventory: (id: string, data: any) =>
        fetchJson<HkMasterLinenItem>(`/api/hk/linen/inventory/${id}`, {
          method: "PATCH",
          body: JSON.stringify(data),
        }),
      condemnations: () => fetchJson<HkLinenCondemnation[]>("/api/hk/linen/condemnations"),
      createCondemnation: (data: any) =>
        fetchJson<HkLinenCondemnation>("/api/hk/linen/condemnations", {
          method: "POST",
          body: JSON.stringify(data),
        }),
      uniforms: () => fetchJson<HkStaffUniformLog[]>("/api/hk/linen/uniforms"),
      createUniform: (data: any) =>
        fetchJson<HkStaffUniformLog>("/api/hk/linen/uniforms", {
          method: "POST",
          body: JSON.stringify(data),
        }),
      returnUniform: (id: string) =>
        fetchJson<HkStaffUniformLog>(`/api/hk/linen/uniforms/${id}/return`, {
          method: "PATCH",
        }),
    },
  },
  mgmt: {
    summary: () => fetchJson<MgmtExecutiveSummary>("/api/mgmt/summary"),
    dailyReports: {
      list: () => fetchJson<MgmtDailyExecutiveReport[]>("/api/mgmt/daily-reports"),
      create: (data: any) =>
        fetchJson<MgmtDailyExecutiveReport>("/api/mgmt/daily-reports", {
          method: "POST",
          body: JSON.stringify(data),
        }),
    },
    pnl: {
      list: () => fetchJson<MgmtPnlReview[]>("/api/mgmt/pnl"),
      create: (data: any) =>
        fetchJson<MgmtPnlReview>("/api/mgmt/pnl", {
          method: "POST",
          body: JSON.stringify(data),
        }),
    },
    capex: {
      list: () => fetchJson<MgmtCapexProposal[]>("/api/mgmt/capex"),
      create: (data: any) =>
        fetchJson<MgmtCapexProposal>("/api/mgmt/capex", {
          method: "POST",
          body: JSON.stringify(data),
        }),
      decide: (id: string, decision: MgmtCapexDecision, decided_by?: string) =>
        fetchJson<MgmtCapexProposal>(`/api/mgmt/capex/${id}/decision`, {
          method: "PATCH",
          body: JSON.stringify({ decision, decided_by }),
        }),
    },
    directives: {
      list: () => fetchJson<MgmtExecutiveDirective[]>("/api/mgmt/directives"),
      create: (data: any) =>
        fetchJson<MgmtExecutiveDirective>("/api/mgmt/directives", {
          method: "POST",
          body: JSON.stringify(data),
        }),
      updateStatus: (id: string, status: MgmtDirectiveStatus) =>
        fetchJson<MgmtExecutiveDirective>(`/api/mgmt/directives/${id}/status`, {
          method: "PATCH",
          body: JSON.stringify({ status }),
        }),
    },
    audits: {
      list: () => fetchJson<MgmtQualityAudit[]>("/api/mgmt/audits"),
      create: (data: any) =>
        fetchJson<MgmtQualityAudit>("/api/mgmt/audits", {
          method: "POST",
          body: JSON.stringify(data),
        }),
    },
    feedback: {
      list: () => fetchJson<MgmtGuestFeedback[]>("/api/mgmt/feedback"),
      create: (data: any) =>
        fetchJson<MgmtGuestFeedback>("/api/mgmt/feedback", {
          method: "POST",
          body: JSON.stringify(data),
        }),
      resolve: (id: string, capa_action: string) =>
        fetchJson<MgmtGuestFeedback>(`/api/mgmt/feedback/${id}/resolve`, {
          method: "PATCH",
          body: JSON.stringify({ capa_action }),
        }),
    },
    employees: {
      list: () => fetchJson<MgmtEmployee[]>("/api/mgmt/employees"),
      create: (data: any) =>
        fetchJson<MgmtEmployee>("/api/mgmt/employees", {
          method: "POST",
          body: JSON.stringify(data),
        }),
      updateVetting: (id: string, data: any) =>
        fetchJson<MgmtEmployee>(`/api/mgmt/employees/${id}/vetting`, {
          method: "PATCH",
          body: JSON.stringify(data),
        }),
    },
    roster: {
      list: () => fetchJson<MgmtDutyRosterEntry[]>("/api/mgmt/roster"),
      upsert: (data: any) =>
        fetchJson<MgmtDutyRosterEntry>("/api/mgmt/roster", {
          method: "PUT",
          body: JSON.stringify(data),
        }),
    },
    leaves: {
      list: () => fetchJson<MgmtLeaveRequest[]>("/api/mgmt/leaves"),
      create: (data: any) =>
        fetchJson<MgmtLeaveRequest>("/api/mgmt/leaves", {
          method: "POST",
          body: JSON.stringify(data),
        }),
      updateStatus: (
        id: string,
        status: "APPROVED" | "REJECTED",
        sanctioned_by?: string
      ) =>
        fetchJson<MgmtLeaveRequest>(`/api/mgmt/leaves/${id}/status`, {
          method: "PATCH",
          body: JSON.stringify({ status, sanctioned_by }),
        }),
    },
    appraisals: {
      list: () => fetchJson<MgmtStaffAppraisal[]>("/api/mgmt/appraisals"),
      create: (data: any) =>
        fetchJson<MgmtStaffAppraisal>("/api/mgmt/appraisals", {
          method: "POST",
          body: JSON.stringify(data),
        }),
    },
  },
  maint: {
    summary: () => fetchJson<MaintDashboardSummary>("/api/maint/summary"),
    workOrders: {
      list: (status?: string) =>
        fetchJson<MaintenanceWorkOrder[]>(
          `/api/maint/work-orders${status ? `?status=${encodeURIComponent(status)}` : ""}`
        ),
      create: (data: any) =>
        fetchJson<MaintenanceWorkOrder>("/api/maint/work-orders", {
          method: "POST",
          body: JSON.stringify(data),
        }),
      dispatch: (id: string, assigned_technician: string) =>
        fetchJson<MaintenanceWorkOrder>(`/api/maint/work-orders/${id}/dispatch`, {
          method: "PATCH",
          body: JSON.stringify({ assigned_technician }),
        }),
      complete: (id: string, data: any) =>
        fetchJson<MaintenanceWorkOrder>(`/api/maint/work-orders/${id}/complete`, {
          method: "PATCH",
          body: JSON.stringify(data),
        }),
      cancel: (id: string, reason?: string) =>
        fetchJson<MaintenanceWorkOrder>(`/api/maint/work-orders/${id}/cancel`, {
          method: "PATCH",
          body: JSON.stringify({ reason }),
        }),
    },
    assets: {
      list: () => fetchJson<MaintAsset[]>("/api/maint/assets"),
      create: (data: any) =>
        fetchJson<MaintAsset>("/api/maint/assets", {
          method: "POST",
          body: JSON.stringify(data),
        }),
      updateCondition: (id: string, data: any) =>
        fetchJson<MaintAsset>(`/api/maint/assets/${id}/condition`, {
          method: "PATCH",
          body: JSON.stringify(data),
        }),
    },
    pmSchedules: {
      list: () => fetchJson<MaintPmSchedule[]>("/api/maint/pm-schedules"),
      create: (data: any) =>
        fetchJson<MaintPmSchedule>("/api/maint/pm-schedules", {
          method: "POST",
          body: JSON.stringify(data),
        }),
      complete: (id: string, data: { completed_by: string; remarks?: string }) =>
        fetchJson<MaintPmSchedule>(`/api/maint/pm-schedules/${id}/complete`, {
          method: "PATCH",
          body: JSON.stringify(data),
        }),
    },
    utilityLogs: {
      list: () => fetchJson<MaintUtilityLog[]>("/api/maint/utility-logs"),
      create: (data: any) =>
        fetchJson<MaintUtilityLog>("/api/maint/utility-logs", {
          method: "POST",
          body: JSON.stringify(data),
        }),
    },
    spareParts: {
      list: () => fetchJson<MaintSparePart[]>("/api/maint/spare-parts"),
      create: (data: any) =>
        fetchJson<MaintSparePart>("/api/maint/spare-parts", {
          method: "POST",
          body: JSON.stringify(data),
        }),
      adjust: (id: string, delta: number) =>
        fetchJson<MaintSparePart>(`/api/maint/spare-parts/${id}/adjust`, {
          method: "PATCH",
          body: JSON.stringify({ delta }),
        }),
    },
  },
  acc: {
    summary: () => fetchJson<AccFinanceSummary>("/api/acc/summary"),
    trialBalance: () => fetchJson<AccTrialBalanceRow[]>("/api/acc/trial-balance"),
    btcInvoices: {
      list: () => fetchJson<AccBtcInvoice[]>("/api/acc/btc-invoices"),
      create: (data: any) =>
        fetchJson<AccBtcInvoice>("/api/acc/btc-invoices", {
          method: "POST",
          body: JSON.stringify(data),
        }),
      recordPayment: (
        id: string,
        data: { amount_pkr: number; payment_reference: string }
      ) =>
        fetchJson<AccBtcInvoice>(`/api/acc/btc-invoices/${id}/payment`, {
          method: "PATCH",
          body: JSON.stringify(data),
        }),
    },
    paymentVouchers: {
      list: () => fetchJson<AccPaymentVoucher[]>("/api/acc/payment-vouchers"),
      create: (data: any) =>
        fetchJson<AccPaymentVoucher>("/api/acc/payment-vouchers", {
          method: "POST",
          body: JSON.stringify(data),
        }),
      updateStatus: (
        id: string,
        data: {
          status: AccPaymentVoucherStatus
          audited_by?: string
          approved_by?: string
          cheque_ibft_ref?: string
        }
      ) =>
        fetchJson<AccPaymentVoucher>(`/api/acc/payment-vouchers/${id}/status`, {
          method: "PATCH",
          body: JSON.stringify(data),
        }),
    },
    remittances: {
      list: () => fetchJson<AccCashierRemittance[]>("/api/acc/remittances"),
      create: (data: any) =>
        fetchJson<AccCashierRemittance>("/api/acc/remittances", {
          method: "POST",
          body: JSON.stringify(data),
        }),
      verify: (id: string, verified_by?: string) =>
        fetchJson<AccCashierRemittance>(`/api/acc/remittances/${id}/verify`, {
          method: "PATCH",
          body: JSON.stringify({ verified_by }),
        }),
    },
    pettyCash: {
      list: () => fetchJson<AccPettyCashVoucher[]>("/api/acc/petty-cash"),
      create: (data: any) =>
        fetchJson<AccPettyCashVoucher>("/api/acc/petty-cash", {
          method: "POST",
          body: JSON.stringify(data),
        }),
      updateStatus: (
        id: string,
        data: { status: "APPROVED" | "DISBURSED"; approved_by?: string }
      ) =>
        fetchJson<AccPettyCashVoucher>(`/api/acc/petty-cash/${id}/status`, {
          method: "PATCH",
          body: JSON.stringify(data),
        }),
    },
    rebates: {
      list: () => fetchJson<AllowanceRebateVoucher[]>("/api/acc/rebates"),
    },
    taxFilings: {
      list: () => fetchJson<AccTaxFiling[]>("/api/acc/tax-filings"),
      create: (data: any) =>
        fetchJson<AccTaxFiling>("/api/acc/tax-filings", {
          method: "POST",
          body: JSON.stringify(data),
        }),
      updateStatus: (
        id: string,
        data: {
          status: "PENDING" | "FILED" | "PAID"
          cpr_challan_ref?: string
          filed_date?: string
        }
      ) =>
        fetchJson<AccTaxFiling>(`/api/acc/tax-filings/${id}/status`, {
          method: "PATCH",
          body: JSON.stringify(data),
        }),
    },
  },
}
