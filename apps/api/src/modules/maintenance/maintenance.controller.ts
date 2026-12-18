import {
  Controller,
  Get,
  Post,
  Patch,
  Param,
  Query,
  Body,
  Inject,
  BadRequestException,
  NotFoundException,
} from "@nestjs/common"
import { ApiTags, ApiOperation } from "@nestjs/swagger"
import { MaintenanceService } from "@workspace/backend"

export const MAINTENANCE_SERVICE = "MAINTENANCE_SERVICE"

@ApiTags("Maintenance & Engineering")
@Controller("api/maint")
export class MaintenanceController {
  constructor(
    @Inject(MAINTENANCE_SERVICE) private readonly maint: MaintenanceService
  ) {}

  private handleError(err: any): never {
    const msg = err?.message || "Maintenance operation failed"
    if (msg.toLowerCase().includes("not found")) {
      throw new NotFoundException(msg)
    }
    throw new BadRequestException(msg)
  }

  @Get("summary")
  @ApiOperation({ summary: "Get Maintenance & Engineering live KPI summary" })
  getSummary() {
    return this.maint.getSummary()
  }

  // Work Orders
  @Get("work-orders")
  @ApiOperation({ summary: "List maintenance work orders" })
  listWorkOrders(@Query("status") status?: string) {
    return this.maint.listWorkOrders(status)
  }

  @Post("work-orders")
  @ApiOperation({ summary: "Create maintenance work order (with optional OOO block)" })
  createWorkOrder(@Body() body: any) {
    try {
      return this.maint.createWorkOrder(body)
    } catch (err) {
      this.handleError(err)
    }
  }

  @Patch("work-orders/:id/dispatch")
  @ApiOperation({ summary: "Dispatch technician to a maintenance work order" })
  dispatchWorkOrder(
    @Param("id") id: string,
    @Body() body: { assigned_technician: string }
  ) {
    try {
      return this.maint.dispatchWorkOrder(id, body.assigned_technician)
    } catch (err) {
      this.handleError(err)
    }
  }

  @Patch("work-orders/:id/complete")
  @ApiOperation({ summary: "Complete work order and optionally release OOO room to VD" })
  completeWorkOrder(@Param("id") id: string, @Body() body: any) {
    try {
      return this.maint.completeWorkOrder(id, body)
    } catch (err) {
      this.handleError(err)
    }
  }

  @Patch("work-orders/:id/cancel")
  @ApiOperation({ summary: "Cancel a maintenance work order" })
  cancelWorkOrder(
    @Param("id") id: string,
    @Body() body?: { reason?: string }
  ) {
    try {
      return this.maint.cancelWorkOrder(id, body?.reason)
    } catch (err) {
      this.handleError(err)
    }
  }

  // Equipment & Asset Registry
  @Get("assets")
  @ApiOperation({ summary: "List engineering equipment & assets" })
  listAssets() {
    return this.maint.listAssets()
  }

  @Post("assets")
  @ApiOperation({ summary: "Register new engineering equipment asset" })
  createAsset(@Body() body: any) {
    try {
      return this.maint.createAsset(body)
    } catch (err) {
      this.handleError(err)
    }
  }

  @Patch("assets/:id/condition")
  @ApiOperation({ summary: "Update equipment condition and service notes" })
  updateAssetCondition(@Param("id") id: string, @Body() body: any) {
    try {
      return this.maint.updateAssetCondition(id, body)
    } catch (err) {
      this.handleError(err)
    }
  }

  // Preventive Maintenance Schedules
  @Get("pm-schedules")
  @ApiOperation({ summary: "List preventive maintenance schedules" })
  listPmSchedules() {
    return this.maint.listPmSchedules()
  }

  @Post("pm-schedules")
  @ApiOperation({ summary: "Create preventive maintenance schedule" })
  createPmSchedule(@Body() body: any) {
    try {
      return this.maint.createPmSchedule(body)
    } catch (err) {
      this.handleError(err)
    }
  }

  @Patch("pm-schedules/:id/complete")
  @ApiOperation({ summary: "Complete preventive maintenance run and advance next due date" })
  completePmSchedule(
    @Param("id") id: string,
    @Body() body: { completed_by: string; remarks?: string }
  ) {
    try {
      return this.maint.completePmSchedule(id, body)
    } catch (err) {
      this.handleError(err)
    }
  }

  // HVAC, Energy & Utility Logs
  @Get("utility-logs")
  @ApiOperation({ summary: "List daily HVAC, generator, electricity & water logs" })
  listUtilityLogs() {
    return this.maint.listUtilityLogs()
  }

  @Post("utility-logs")
  @ApiOperation({ summary: "Record daily HVAC & energy utility log" })
  createUtilityLog(@Body() body: any) {
    try {
      return this.maint.createUtilityLog(body)
    } catch (err) {
      this.handleError(err)
    }
  }

  // Spare Parts Inventory
  @Get("spare-parts")
  @ApiOperation({ summary: "List engineering spare parts inventory" })
  listSpareParts() {
    return this.maint.listSpareParts()
  }

  @Post("spare-parts")
  @ApiOperation({ summary: "Add spare part SKU to engineering store" })
  createSparePart(@Body() body: any) {
    try {
      return this.maint.createSparePart(body)
    } catch (err) {
      this.handleError(err)
    }
  }

  @Patch("spare-parts/:id/adjust")
  @ApiOperation({ summary: "Restock or issue spare parts stock" })
  adjustSparePartStock(
    @Param("id") id: string,
    @Body() body: { delta: number }
  ) {
    try {
      return this.maint.adjustSparePartStock(id, body.delta)
    } catch (err) {
      this.handleError(err)
    }
  }
}
