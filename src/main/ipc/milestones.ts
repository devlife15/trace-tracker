import { randomUUID } from 'crypto'
import { asc, eq, sql } from 'drizzle-orm'
import { ipcMain } from 'electron'
import { getDb } from '../db'
import * as schema from '../db/schema'
import { IPC } from '@shared/ipc'
import type { CreateMilestoneInput, Milestone, UpdateMilestoneInput } from '@shared/types'
import { POSITION_STEP } from '@shared/utils/position'
import { mapMilestone, notifyDataChanged, touchProject } from './helpers'

export function registerMilestoneHandlers(): void {
  ipcMain.handle(IPC.MILESTONES_LIST, (_event, projectId?: string): Milestone[] => {
    const db = getDb()
    const rows = projectId
      ? db
          .select()
          .from(schema.milestones)
          .where(eq(schema.milestones.projectId, projectId))
          .orderBy(asc(schema.milestones.position))
          .all()
      : db.select().from(schema.milestones).orderBy(asc(schema.milestones.position)).all()
    return rows.map(mapMilestone)
  })

  ipcMain.handle(IPC.MILESTONES_CREATE, (event, input: CreateMilestoneInput): Milestone => {
    const db = getDb()
    const id = randomUUID()
    const maxRow = db
      .select({ maxPos: sql<number | null>`max(${schema.milestones.position})` })
      .from(schema.milestones)
      .where(eq(schema.milestones.projectId, input.projectId))
      .get()
    const position = input.position ?? (maxRow?.maxPos ?? 0) + POSITION_STEP

    db.insert(schema.milestones)
      .values({
        id,
        projectId: input.projectId,
        name: input.name.trim(),
        targetDate: input.targetDate ?? null,
        position,
        completed: 0
      })
      .run()

    touchProject(input.projectId)
    const created = db.select().from(schema.milestones).where(eq(schema.milestones.id, id)).get()!
    notifyDataChanged(event.sender.id)
    return mapMilestone(created)
  })

  ipcMain.handle(IPC.MILESTONES_UPDATE, (event, input: UpdateMilestoneInput): Milestone => {
    const db = getDb()
    const existing = db
      .select()
      .from(schema.milestones)
      .where(eq(schema.milestones.id, input.id))
      .get()
    if (!existing) throw new Error('Milestone not found.')

    const updates: Partial<typeof schema.milestones.$inferInsert> = {}
    if (input.name !== undefined) updates.name = input.name.trim()
    if (input.targetDate !== undefined) updates.targetDate = input.targetDate
    if (input.completed !== undefined) updates.completed = input.completed ? 1 : 0
    if (input.position !== undefined) updates.position = input.position

    db.update(schema.milestones).set(updates).where(eq(schema.milestones.id, input.id)).run()
    touchProject(existing.projectId)
    const updated = db
      .select()
      .from(schema.milestones)
      .where(eq(schema.milestones.id, input.id))
      .get()!
    notifyDataChanged(event.sender.id)
    return mapMilestone(updated)
  })

  ipcMain.handle(IPC.MILESTONES_DELETE, (event, id: string): { id: string } => {
    const db = getDb()
    const existing = db.select().from(schema.milestones).where(eq(schema.milestones.id, id)).get()
    db.delete(schema.milestones).where(eq(schema.milestones.id, id)).run()
    if (existing) touchProject(existing.projectId)
    notifyDataChanged(event.sender.id)
    return { id }
  })
}
