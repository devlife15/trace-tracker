import { randomUUID } from 'crypto'
import { asc, eq, sql } from 'drizzle-orm'
import { ipcMain } from 'electron'
import { getDb, getSqlite } from '../db'
import * as schema from '../db/schema'
import { IPC } from '@shared/ipc'
import type { CreateSubtaskInput, Subtask, UpdateSubtaskInput } from '@shared/types'
import { POSITION_STEP } from '@shared/utils/position'
import { mapSubtask, notifyDataChanged, touchProject } from './helpers'

function touchTaskProject(taskId: string): void {
  const db = getDb()
  const task = db.select().from(schema.tasks).where(eq(schema.tasks.id, taskId)).get()
  if (task) {
    db.update(schema.tasks)
      .set({ updatedAt: Date.now() })
      .where(eq(schema.tasks.id, taskId))
      .run()
    touchProject(task.projectId)
  }
}

export function registerSubtaskHandlers(): void {
  ipcMain.handle(IPC.SUBTASKS_LIST, (_event, taskId?: string): Subtask[] => {
    const db = getDb()
    const rows = taskId
      ? db
          .select()
          .from(schema.subtasks)
          .where(eq(schema.subtasks.taskId, taskId))
          .orderBy(asc(schema.subtasks.position))
          .all()
      : db.select().from(schema.subtasks).orderBy(asc(schema.subtasks.position)).all()
    return rows.map(mapSubtask)
  })

  ipcMain.handle(IPC.SUBTASKS_CREATE, (event, input: CreateSubtaskInput): Subtask => {
    const db = getDb()
    const id = randomUUID()
    const maxRow = db
      .select({ maxPos: sql<number | null>`max(${schema.subtasks.position})` })
      .from(schema.subtasks)
      .where(eq(schema.subtasks.taskId, input.taskId))
      .get()
    const position = input.position ?? (maxRow?.maxPos ?? 0) + POSITION_STEP

    db.insert(schema.subtasks)
      .values({
        id,
        taskId: input.taskId,
        title: input.title.trim(),
        completed: 0,
        position
      })
      .run()

    touchTaskProject(input.taskId)
    const created = db.select().from(schema.subtasks).where(eq(schema.subtasks.id, id)).get()!
    notifyDataChanged(event.sender.id)
    return mapSubtask(created)
  })

  ipcMain.handle(IPC.SUBTASKS_UPDATE, (event, input: UpdateSubtaskInput): Subtask => {
    const db = getDb()
    const existing = db
      .select()
      .from(schema.subtasks)
      .where(eq(schema.subtasks.id, input.id))
      .get()
    if (!existing) throw new Error('Subtask not found.')

    const updates: Partial<typeof schema.subtasks.$inferInsert> = {}
    if (input.title !== undefined) updates.title = input.title.trim()
    if (input.completed !== undefined) updates.completed = input.completed ? 1 : 0
    if (input.position !== undefined) updates.position = input.position

    db.update(schema.subtasks).set(updates).where(eq(schema.subtasks.id, input.id)).run()
    touchTaskProject(existing.taskId)
    const updated = db
      .select()
      .from(schema.subtasks)
      .where(eq(schema.subtasks.id, input.id))
      .get()!
    notifyDataChanged(event.sender.id)
    return mapSubtask(updated)
  })

  ipcMain.handle(
    IPC.SUBTASKS_REORDER,
    (event, taskId: string, orderedIds: string[]): Subtask[] => {
      const db = getDb()
      const sqlite = getSqlite()
      sqlite.transaction(() => {
        orderedIds.forEach((id, index) => {
          db.update(schema.subtasks)
            .set({ position: (index + 1) * POSITION_STEP })
            .where(eq(schema.subtasks.id, id))
            .run()
        })
      })()
      touchTaskProject(taskId)
      const rows = db
        .select()
        .from(schema.subtasks)
        .where(eq(schema.subtasks.taskId, taskId))
        .orderBy(asc(schema.subtasks.position))
        .all()
      notifyDataChanged(event.sender.id)
      return rows.map(mapSubtask)
    }
  )

  ipcMain.handle(IPC.SUBTASKS_DELETE, (event, id: string): { id: string } => {
    const db = getDb()
    const existing = db.select().from(schema.subtasks).where(eq(schema.subtasks.id, id)).get()
    db.delete(schema.subtasks).where(eq(schema.subtasks.id, id)).run()
    if (existing) touchTaskProject(existing.taskId)
    notifyDataChanged(event.sender.id)
    return { id }
  })
}
