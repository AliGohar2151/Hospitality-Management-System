import { DatabaseSync } from "node:sqlite"
import fs from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

let dbInstance: DatabaseSync | null = null

export function getDatabasePath(): string {
  if (process.env.HOTEL_DB_PATH) {
    return process.env.HOTEL_DB_PATH
  }
  // Point consistently to monorepo root .data
  const rootDataDir = path.resolve(__dirname, "../../..", ".data")
  if (!fs.existsSync(rootDataDir)) {
    fs.mkdirSync(rootDataDir, { recursive: true })
  }
  return path.join(rootDataDir, "hotel_front_office.db")
}

export function getDb(customPath?: string): DatabaseSync {
  if (customPath) {
    const db = new DatabaseSync(customPath)
    configureDb(db)
    initializeDatabase(db)
    return db
  }

  if (!dbInstance) {
    const dbPath = getDatabasePath()
    dbInstance = new DatabaseSync(dbPath)
    configureDb(dbInstance)
    initializeDatabase(dbInstance)
  }

  return dbInstance
}

function configureDb(db: DatabaseSync) {
  db.exec("PRAGMA foreign_keys = ON;")
  db.exec("PRAGMA journal_mode = WAL;")
  db.exec("PRAGMA synchronous = NORMAL;")
}

export function initializeDatabase(db: DatabaseSync) {
  const schemaPath = path.join(__dirname, "schema.sql")
  const schemaSql = fs.readFileSync(schemaPath, "utf-8")
  db.exec(schemaSql)
}

export function closeDb() {
  if (dbInstance) {
    dbInstance.close()
    dbInstance = null
  }
}
