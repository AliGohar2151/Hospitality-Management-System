import { Module } from "@nestjs/common"
import { DatabaseModule, DATABASE_CONNECTION } from "../database/database.module"
import { PosService } from "@workspace/backend"
import { DatabaseSync } from "node:sqlite"
import { PosController, POS_SERVICE } from "./pos.controller"

@Module({
  imports: [DatabaseModule],
  controllers: [PosController],
  providers: [
    {
      provide: POS_SERVICE,
      useFactory: (db: DatabaseSync): PosService => new PosService(db),
      inject: [DATABASE_CONNECTION],
    },
  ],
  exports: [POS_SERVICE],
})
export class PosModule {}
