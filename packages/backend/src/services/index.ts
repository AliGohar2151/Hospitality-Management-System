import { DatabaseSync } from "node:sqlite"
import { RoomService } from "./rooms.service"
import { ReservationService } from "./reservations.service"
import { RegistrationService } from "./registration.service"
import { CheckOutService } from "./checkout.service"
import { CashieringService } from "./cashiering.service"
import { KeyControlService } from "./key-control.service"
import { LeftLuggageService } from "./luggage.service"
import { WakeUpCallService } from "./wake-up.service"
import { InterdepartmentalService } from "./interdepartmental.service"
import { NightAuditService } from "./night-audit.service"
import { KpiService } from "./kpi.service"
import { PosService } from "./pos.service"
import { HousekeepingService } from "./housekeeping.service"
import { ManagementService } from "./management.service"
import { MaintenanceService } from "./maintenance.service"
import { AccountsService } from "./accounts.service"

export * from "./rooms.service"
export * from "./reservations.service"
export * from "./registration.service"
export * from "./checkout.service"
export * from "./cashiering.service"
export * from "./key-control.service"
export * from "./luggage.service"
export * from "./wake-up.service"
export * from "./interdepartmental.service"
export * from "./night-audit.service"
export * from "./kpi.service"
export * from "./pos.service"
export * from "./housekeeping.service"
export * from "./management.service"
export * from "./maintenance.service"
export * from "./accounts.service"

export class FrontOfficeBackend {
  public rooms: RoomService
  public reservations: ReservationService
  public registration: RegistrationService
  public checkout: CheckOutService
  public cashiering: CashieringService
  public keyControl: KeyControlService
  public luggage: LeftLuggageService
  public wakeUp: WakeUpCallService
  public interdepartmental: InterdepartmentalService
  public nightAudit: NightAuditService
  public kpi: KpiService
  public pos: PosService
  public housekeeping: HousekeepingService
  public management: ManagementService
  public maintenance: MaintenanceService
  public accounts: AccountsService

  constructor(public db: DatabaseSync) {
    this.rooms = new RoomService(db)
    this.reservations = new ReservationService(db)
    this.registration = new RegistrationService(db)
    this.checkout = new CheckOutService(db)
    this.cashiering = new CashieringService(db)
    this.keyControl = new KeyControlService(db)
    this.luggage = new LeftLuggageService(db)
    this.wakeUp = new WakeUpCallService(db)
    this.interdepartmental = new InterdepartmentalService(db)
    this.nightAudit = new NightAuditService(db)
    this.kpi = new KpiService(db)
    this.pos = new PosService(db)
    this.housekeeping = new HousekeepingService(db)
    this.management = new ManagementService(db)
    this.maintenance = new MaintenanceService(db)
    this.accounts = new AccountsService(db)
  }
}
