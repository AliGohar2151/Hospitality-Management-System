import { Module } from "@nestjs/common"
import { DatabaseModule, DATABASE_CONNECTION } from "../database/database.module"
import { AccountsService } from "@workspace/backend"
import { DatabaseSync } from "node:sqlite"
import { AccountsController, ACCOUNTS_SERVICE } from "./accounts.controller"

@Module({
  imports: [DatabaseModule],
  controllers: [AccountsController],
  providers: [
    {
      provide: ACCOUNTS_SERVICE,
      useFactory: (db: DatabaseSync): AccountsService => new AccountsService(db),
      inject: [DATABASE_CONNECTION],
    },
  ],
  exports: [ACCOUNTS_SERVICE],
})
export class AccountsModule {}
