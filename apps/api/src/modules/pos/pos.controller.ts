import {
  Controller,
  Get,
  Post,
  Put,
  Patch,
  Delete,
  Param,
  Body,
  Query,
  Inject,
  BadRequestException,
  NotFoundException,
} from "@nestjs/common"
import { ApiTags, ApiOperation } from "@nestjs/swagger"
import { PosService } from "@workspace/backend"

export const POS_SERVICE = "POS_SERVICE"

@ApiTags("Food & Beverage - POS")
@Controller("api/pos")
export class PosController {
  constructor(@Inject(POS_SERVICE) private readonly pos: PosService) {}

  private handleError(err: any): never {
    const msg = err?.message || "POS operation failed"
    if (msg.toLowerCase().includes("not found")) {
      throw new NotFoundException(msg)
    }
    throw new BadRequestException(msg)
  }

  // --- MENU ---
  @Get("menu")
  @ApiOperation({ summary: "List all POS menu items" })
  listMenu() {
    return this.pos.listMenu()
  }

  @Post("menu")
  @ApiOperation({ summary: "Create a new POS menu item" })
  createMenuItem(@Body() body: any) {
    try {
      return this.pos.createMenuItem(body)
    } catch (err) {
      this.handleError(err)
    }
  }

  @Patch("menu/:id")
  @ApiOperation({ summary: "Update menu item price, stock, or details" })
  updateMenuItem(@Param("id") id: string, @Body() body: any) {
    try {
      return this.pos.updateMenuItem(id, body)
    } catch (err) {
      this.handleError(err)
    }
  }

  @Delete("menu/:id")
  @ApiOperation({ summary: "Delete a POS menu item" })
  deleteMenuItem(@Param("id") id: string) {
    try {
      return this.pos.deleteMenuItem(id)
    } catch (err) {
      this.handleError(err)
    }
  }

  // --- TABLES / FLOOR PLAN ---
  @Get("tables")
  @ApiOperation({ summary: "List all restaurant dining tables with live order state" })
  listTables() {
    return this.pos.listTables()
  }

  @Put("tables/:tableId/order")
  @ApiOperation({ summary: "Sync current cart items onto a dining table" })
  saveTableOrder(@Param("tableId") tableId: string, @Body() body: any) {
    try {
      return this.pos.saveTableOrder(tableId, body)
    } catch (err) {
      this.handleError(err)
    }
  }

  @Delete("tables/:tableId/order")
  @ApiOperation({ summary: "Clear open order from a dining table" })
  clearTableOrder(@Param("tableId") tableId: string) {
    try {
      return this.pos.clearTableOrder(tableId)
    } catch (err) {
      this.handleError(err)
    }
  }

  // --- ORDERS & CHECKOUT ---
  @Get("orders")
  @ApiOperation({ summary: "List completed and held POS orders" })
  listOrders(@Query("status") status?: string) {
    return this.pos.listOrders(status)
  }

  @Post("orders/hold")
  @ApiOperation({ summary: "Place current order on hold" })
  holdOrder(@Body() body: any) {
    try {
      return this.pos.holdOrder(body)
    } catch (err) {
      this.handleError(err)
    }
  }

  @Post("orders/:id/resume")
  @ApiOperation({ summary: "Resume a held order back to the POS register" })
  resumeOrder(@Param("id") id: string) {
    try {
      return this.pos.resumeOrder(id)
    } catch (err) {
      this.handleError(err)
    }
  }

  @Post("orders/checkout")
  @ApiOperation({ summary: "Complete payment for an order (Cash, Card, Wallet, or Room Charge)" })
  checkoutOrder(@Body() body: any) {
    try {
      return this.pos.checkoutOrder(body)
    } catch (err) {
      this.handleError(err)
    }
  }

  // --- KDS (KITCHEN DISPLAY) ---
  @Get("kds")
  @ApiOperation({ summary: "List Kitchen Display System tickets" })
  listKdsTickets(@Query("includeCompleted") includeCompleted?: string) {
    return this.pos.listKdsTickets(includeCompleted === "true")
  }

  @Post("kds")
  @ApiOperation({ summary: "Send order ticket (KOT) to the kitchen display" })
  sendToKitchen(@Body() body: any) {
    try {
      return this.pos.sendToKitchen(body)
    } catch (err) {
      this.handleError(err)
    }
  }

  @Patch("kds/:id/status")
  @ApiOperation({ summary: "Advance KDS ticket status" })
  updateKdsStatus(@Param("id") id: string, @Body() body: { status: any }) {
    try {
      return this.pos.updateKdsStatus(id, body.status)
    } catch (err) {
      this.handleError(err)
    }
  }

  // --- SALES ANALYTICS ---
  @Get("sales")
  @ApiOperation({ summary: "Get daily POS sales summary and top-selling items" })
  getDailySalesSummary(@Query("date") date?: string) {
    return this.pos.getDailySalesSummary(date)
  }
}
