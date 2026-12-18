import { Module } from "@nestjs/common"
import { DatabaseModule } from "./modules/database/database.module"
import { FrontOfficeModule } from "./modules/front-office/front-office.module"
import { PosModule } from "./modules/pos/pos.module"
import { HousekeepingModule } from "./modules/housekeeping/housekeeping.module"
import { ManagementModule } from "./modules/management/management.module"
import { MaintenanceModule } from "./modules/maintenance/maintenance.module"
import { AccountsModule } from "./modules/accounts/accounts.module"

@Module({
  imports: [DatabaseModule, FrontOfficeModule, PosModule, HousekeepingModule, ManagementModule, MaintenanceModule, AccountsModule],
})
export class AppModule {}
