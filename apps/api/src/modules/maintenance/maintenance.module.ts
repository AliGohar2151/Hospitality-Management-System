import { Module } from "@nestjs/common"
import { DatabaseModule, DATABASE_CONNECTION } from "../database/database.module"
import { MaintenanceService } from "@workspace/backend"
import { DatabaseSync } from "node:sqlite"
import { MaintenanceController, MAINTENANCE_SERVICE } from "./maintenance.controller"

@Module({
  imports: [DatabaseModule],
  controllers: [MaintenanceController],
  providers: [
    {
      provide: MAINTENANCE_SERVICE,
      useFactory: (db: DatabaseSync): MaintenanceService => new MaintenanceService(db),
      inject: [DATABASE_CONNECTION],
    },
  ],
  exports: [MAINTENANCE_SERVICE],
})
export class MaintenanceModule {}
