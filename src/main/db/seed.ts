import { randomUUID } from 'crypto'
import type { BetterSQLite3Database } from 'drizzle-orm/better-sqlite3'
import * as schema from './schema'

const DEFAULT_LABELS = [
  { name: 'Bug', color: '#E5484D' },
  { name: 'Feature', color: '#5E6AD2' },
  { name: 'Refactor', color: '#F5A623' },
  { name: 'Infra', color: '#8A8F98' },
  { name: 'Docs', color: '#14B8A6' }
]

export function seedDefaultData(db: BetterSQLite3Database<typeof schema>): void {
  const existingLabels = db.select().from(schema.labels).all()
  if (existingLabels.length === 0) {
    db.insert(schema.labels)
      .values(
        DEFAULT_LABELS.map((label) => ({
          id: randomUUID(),
          name: label.name,
          color: label.color
        }))
      )
      .onConflictDoNothing()
      .run()
  }
}
