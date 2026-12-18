import { Module } from "@nestjs/common"
import { DatabaseModule, DATABASE_CONNECTION } from "../database/database.module"
import { ManagementService } from "@workspace/backend"
import { DatabaseSync } from "node:sqlite"
import { ManagementController, MANAGEMENT_SERVICE } from "./management.controller"

@Module({
  imports: [DatabaseModule],
  controllers: [ManagementController],
  providers: [
    {
      provide: MANAGEMENT_SERVICE,
      useFactory: (db: DatabaseSync): ManagementService => new ManagementService(db),
      inject: [DATABASE_CONNECTION],
    },
  ],
  exports: [MANAGEMENT_SERVICE],
})
export class ManagementModule {}
