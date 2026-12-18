import { Module } from "@nestjs/common"
import { DatabaseModule, DATABASE_CONNECTION } from "../database/database.module"
import { FrontOfficeBackend } from "@workspace/backend"
import { DatabaseSync } from "node:sqlite"

import { KpisController } from "./controllers/kpis.controller"
import { RoomsController } from "./controllers/rooms.controller"
import { ReservationsController } from "./controllers/reservations.controller"
import { RegistrationController } from "./controllers/registration.controller"
import { KeyControlController } from "./controllers/key-control.controller"
import { LuggageController } from "./controllers/luggage.controller"
import { WakeUpController } from "./controllers/wake-up.controller"
import { CashieringController } from "./controllers/cashiering.controller"
import { InterdepartmentalController } from "./controllers/interdepartmental.controller"
import { NightAuditController } from "./controllers/night-audit.controller"

import { FRONT_OFFICE_BACKEND } from "./constants"
export { FRONT_OFFICE_BACKEND }

@Module({
  imports: [DatabaseModule],
  controllers: [
    KpisController,
    RoomsController,
    ReservationsController,
    RegistrationController,
    KeyControlController,
    LuggageController,
    WakeUpController,
    CashieringController,
    InterdepartmentalController,
    NightAuditController,
  ],
  providers: [
    {
      provide: FRONT_OFFICE_BACKEND,
      useFactory: (db: DatabaseSync): FrontOfficeBackend => new FrontOfficeBackend(db),
      inject: [DATABASE_CONNECTION],
    },
  ],
  exports: [FRONT_OFFICE_BACKEND],
})
export class FrontOfficeModule {}
