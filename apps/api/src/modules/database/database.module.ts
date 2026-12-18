import { Module, Global } from "@nestjs/common"
import { getDb, closeDb } from "@workspace/database"
import { DatabaseSync } from "node:sqlite"

export const DATABASE_CONNECTION = "DATABASE_CONNECTION"

@Global()
@Module({
  providers: [
    {
      provide: DATABASE_CONNECTION,
      useFactory: (): DatabaseSync => getDb(),
    },
  ],
  exports: [DATABASE_CONNECTION],
})
export class DatabaseModule {}
