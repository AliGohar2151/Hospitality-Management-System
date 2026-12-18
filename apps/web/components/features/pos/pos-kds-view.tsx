"use client"

import * as React from "react"
import { Card } from "@workspace/ui/components/card"
import { Badge } from "@workspace/ui/components/badge"
import { Button } from "@workspace/ui/components/button"
import type { PosKdsStatus, PosKdsTicket } from "@workspace/types"
import { ORDER_TYPE_LABELS } from "./pos-utils"
import { CheckCheck, AlertCircle } from "lucide-react"

interface PosKdsViewProps {
  tickets: PosKdsTicket[]
  onAdvanceStatus: (ticketId: string, nextStatus: PosKdsStatus) => Promise<void>
}

export function PosKdsView({ tickets, onAdvanceStatus }: PosKdsViewProps) {
  const activeTickets = tickets.filter((t) => t.status !== "COMPLETED")
  const pendingCount = activeTickets.filter((t) => t.status === "PENDING").length
  const preparingCount = activeTickets.filter((t) => t.status === "PREPARING").length
  const readyCount = activeTickets.filter((t) => t.status === "READY").length

  const statusMeta: Record<
    Exclude<PosKdsStatus, "COMPLETED">,
    {
      headerBg: string
      actionLabel: string
      nextStatus: PosKdsStatus
      buttonClass: string
    }
  > = {
    PENDING: {
      headerBg: "bg-amber-500 text-white",
      actionLabel: "Start Preparing",
      nextStatus: "PREPARING",
      buttonClass: "bg-blue-600 hover:bg-blue-700 text-white",
    },
    PREPARING: {
      headerBg: "bg-blue-600 text-white",
      actionLabel: "Mark Ready",
      nextStatus: "READY",
      buttonClass: "bg-emerald-600 hover:bg-emerald-700 text-white",
    },
    READY: {
      headerBg: "bg-emerald-600 text-white",
      actionLabel: "Complete & Clear",
      nextStatus: "COMPLETED",
      buttonClass: "bg-primary hover:bg-primary/90 text-primary-foreground",
    },
  }

  return (
    <div className="space-y-5">
      {/* Header Bar */}
      <Card className="p-4 rounded-3xl border shadow-xs flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-bold text-foreground">
            Kitchen Display System (KOT)
          </h3>
          <p className="text-xs text-muted-foreground">
            Live kitchen tickets ordered by arrival time.
          </p>
        </div>

        <div className="flex flex-wrap gap-2 text-xs font-semibold">
          <Badge className="rounded-full px-3 py-1 bg-amber-500/15 text-amber-700 dark:text-amber-300">
            {pendingCount} Pending
          </Badge>
          <Badge className="rounded-full px-3 py-1 bg-blue-500/15 text-blue-700 dark:text-blue-300">
            {preparingCount} Preparing
          </Badge>
          <Badge className="rounded-full px-3 py-1 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300">
            {readyCount} Ready
          </Badge>
        </div>
      </Card>

      {/* Ticket Grid */}
      {activeTickets.length === 0 ? (
        <Card className="rounded-3xl border p-12 text-center space-y-2">
          <CheckCheck className="size-8 mx-auto text-emerald-500" />
          <p className="text-sm font-semibold text-foreground">
            All caught up! No active kitchen tickets.
          </p>
          <p className="text-xs text-muted-foreground">
            Send an order to the kitchen from the POS Register to see it appear here.
          </p>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {activeTickets.map((ticket) => {
            const meta =
              statusMeta[ticket.status as Exclude<PosKdsStatus, "COMPLETED">] ||
              statusMeta.PENDING
            const timeStr = new Date(ticket.created_at).toLocaleTimeString([], {
              hour: "2-digit",
              minute: "2-digit",
            })

            return (
              <Card
                key={ticket.id}
                className="rounded-3xl border overflow-hidden shadow-xs flex flex-col p-0"
              >
                <div
                  className={`px-4 py-3 flex items-center justify-between ${meta.headerBg}`}
                >
                  <div>
                    <span className="font-extrabold text-sm">
                      {ticket.order_number} &bull; {ORDER_TYPE_LABELS[ticket.order_type]}
                      {ticket.table_number ? ` (T${ticket.table_number})` : ""}
                      {ticket.room_number ? ` (Rm ${ticket.room_number})` : ""}
                    </span>
                    <p className="text-[11px] opacity-90">{ticket.guest_name}</p>
                  </div>
                  <span className="text-xs font-bold bg-black/20 px-2.5 py-1 rounded-full font-mono">
                    {timeStr}
                  </span>
                </div>

                <div className="p-4 flex-1 space-y-2.5">
                  {ticket.items.map((item, idx) => (
                    <div
                      key={idx}
                      className="flex items-start gap-2.5 text-sm border-b border-border/50 pb-2 last:border-0 last:pb-0"
                    >
                      <span className="size-6 rounded-full bg-muted text-foreground font-extrabold text-xs flex items-center justify-center shrink-0">
                        {item.quantity}
                      </span>
                      <div className="min-w-0">
                        <p className="font-bold text-foreground leading-tight">
                          {item.item_name}
                        </p>
                        {item.kitchen_note && (
                          <p className="text-xs text-amber-600 dark:text-amber-400 font-semibold mt-0.5 flex items-center gap-1">
                            <AlertCircle className="size-3 shrink-0" />
                            <span>{item.kitchen_note}</span>
                          </p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>

                <div className="p-3 bg-muted/40 border-t flex items-center justify-between">
                  <span className="text-xs font-bold uppercase text-muted-foreground">
                    {ticket.status}
                  </span>
                  <Button
                    size="sm"
                    onClick={() => onAdvanceStatus(ticket.id, meta.nextStatus)}
                    className={`rounded-full px-4 text-xs font-bold cursor-pointer ${meta.buttonClass}`}
                  >
                    {meta.actionLabel}
                  </Button>
                </div>
              </Card>
            )
          })}
        </div>
      )}
    </div>
  )
}
