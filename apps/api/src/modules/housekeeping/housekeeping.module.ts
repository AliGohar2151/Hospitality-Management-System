import { Module } from "@nestjs/common"
import { DatabaseModule, DATABASE_CONNECTION } from "../database/database.module"
import { HousekeepingService } from "@workspace/backend"
import { DatabaseSync } from "node:sqlite"
import { HousekeepingController, HOUSEKEEPING_SERVICE } from "./housekeeping.controller"

@Module({
  imports: [DatabaseModule],
  controllers: [HousekeepingController],
  providers: [
    {
      provide: HOUSEKEEPING_SERVICE,
      useFactory: (db: DatabaseSync): HousekeepingService => new HousekeepingService(db),
      inject: [DATABASE_CONNECTION],
    },
  ],
  exports: [HOUSEKEEPING_SERVICE],
})
export class HousekeepingModule {}
