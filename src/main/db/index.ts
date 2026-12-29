import Database from 'better-sqlite3'
import { drizzle, type BetterSQLite3Database } from 'drizzle-orm/better-sqlite3'
import { migrate } from 'drizzle-orm/better-sqlite3/migrator'
import { app } from 'electron'
import { existsSync, mkdirSync } from 'fs'
import { join } from 'path'
import * as schema from './schema'
import { seedDefaultData } from './seed'

let sqliteInstance: Database.Database | null = null
let dbInstance: BetterSQLite3Database<typeof schema> | null = null
let dbFilePath = ''

function resolveMigrationsFolder(): string {
  const candidates = [
    join(app.getAppPath(), 'drizzle'),
    join(process.resourcesPath, 'drizzle'),
    join(__dirname, '../../drizzle'),
    join(process.cwd(), 'drizzle')
  ]
  for (const candidate of candidates) {
    if (existsSync(candidate)) {
      return candidate
    }
  }
  return candidates[0]
}

export function initDatabase(): BetterSQLite3Database<typeof schema> {
  if (dbInstance) return dbInstance

  const userDataDir = app.getPath('userData')
  mkdirSync(userDataDir, { recursive: true })
  mkdirSync(join(userDataDir, 'attachments'), { recursive: true })

  dbFilePath = join(userDataDir, 'app.db')
  sqliteInstance = new Database(dbFilePath)
  sqliteInstance.pragma('journal_mode = WAL')
  sqliteInstance.pragma('foreign_keys = ON')
  sqliteInstance.pragma('synchronous = NORMAL')

  dbInstance = drizzle(sqliteInstance, { schema })

  const migrationsFolder = resolveMigrationsFolder()
  if (existsSync(migrationsFolder)) {
    migrate(dbInstance, { migrationsFolder })
  }

  seedDefaultData(dbInstance)
  return dbInstance
}

export function getDb(): BetterSQLite3Database<typeof schema> {
  if (!dbInstance) {
    return initDatabase()
  }
  return dbInstance
}

export function getSqlite(): Database.Database {
  if (!sqliteInstance) {
    initDatabase()
  }
  return sqliteInstance!
}

export function getDbPath(): string {
  if (!dbFilePath) {
    initDatabase()
  }
  return dbFilePath
}

export function closeDatabase(): void {
  if (sqliteInstance) {
    sqliteInstance.close()
    sqliteInstance = null
    dbInstance = null
  }
}
