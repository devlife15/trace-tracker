import { randomUUID } from 'crypto'
import { asc, eq, sql } from 'drizzle-orm'
import { ipcMain } from 'electron'
import { getDb, getSqlite } from '../db'
import * as schema from '../db/schema'
import { IPC } from '@shared/ipc'
import type { CreateSectionInput, Section, UpdateSectionInput } from '@shared/types'
import { POSITION_STEP } from '@shared/utils/position'
import { mapSection, notifyDataChanged, touchProject } from './helpers'

export function registerSectionHandlers(): void {
  ipcMain.handle(IPC.SECTIONS_LIST, (_event, projectId?: string): Section[] => {
    const db = getDb()
    const rows = projectId
      ? db
          .select()
          .from(schema.sections)
          .where(eq(schema.sections.projectId, projectId))
          .orderBy(asc(schema.sections.position))
          .all()
      : db.select().from(schema.sections).orderBy(asc(schema.sections.position)).all()
    return rows.map(mapSection)
  })

  ipcMain.handle(IPC.SECTIONS_CREATE, (event, input: CreateSectionInput): Section => {
    const db = getDb()
    const id = randomUUID()
    const maxRow = db
      .select({ maxPos: sql<number | null>`max(${schema.sections.position})` })
      .from(schema.sections)
      .where(eq(schema.sections.projectId, input.projectId))
      .get()
    const position = input.position ?? (maxRow?.maxPos ?? 0) + POSITION_STEP

    db.insert(schema.sections)
      .values({
        id,
        projectId: input.projectId,
        name: input.name.trim(),
        position
      })
      .run()

    touchProject(input.projectId)
    const created = db.select().from(schema.sections).where(eq(schema.sections.id, id)).get()!
    notifyDataChanged(event.sender.id)
    return mapSection(created)
  })

  ipcMain.handle(IPC.SECTIONS_UPDATE, (event, input: UpdateSectionInput): Section => {
    const db = getDb()
    const existing = db
      .select()
      .from(schema.sections)
      .where(eq(schema.sections.id, input.id))
      .get()
    if (!existing) throw new Error('Section not found.')

    const updates: Partial<typeof schema.sections.$inferInsert> = {}
    if (input.name !== undefined) updates.name = input.name.trim()
    if (input.position !== undefined) updates.position = input.position

    db.update(schema.sections).set(updates).where(eq(schema.sections.id, input.id)).run()
    touchProject(existing.projectId)
    const updated = db
      .select()
      .from(schema.sections)
      .where(eq(schema.sections.id, input.id))
      .get()!
    notifyDataChanged(event.sender.id)
    return mapSection(updated)
  })

  ipcMain.handle(
    IPC.SECTIONS_REORDER,
    (event, projectId: string, orderedIds: string[]): Section[] => {
      const db = getDb()
      const sqlite = getSqlite()
      sqlite.transaction(() => {
        orderedIds.forEach((id, index) => {
          db.update(schema.sections)
            .set({ position: (index + 1) * POSITION_STEP })
            .where(eq(schema.sections.id, id))
            .run()
        })
      })()
      touchProject(projectId)
      const rows = db
        .select()
        .from(schema.sections)
        .where(eq(schema.sections.projectId, projectId))
        .orderBy(asc(schema.sections.position))
        .all()
      notifyDataChanged(event.sender.id)
      return rows.map(mapSection)
    }
  )

  ipcMain.handle(IPC.SECTIONS_DELETE, (event, id: string): { id: string } => {
    const db = getDb()
    const existing = db.select().from(schema.sections).where(eq(schema.sections.id, id)).get()
    db.delete(schema.sections).where(eq(schema.sections.id, id)).run()
    if (existing) touchProject(existing.projectId)
    notifyDataChanged(event.sender.id)
    return { id }
  })
}
