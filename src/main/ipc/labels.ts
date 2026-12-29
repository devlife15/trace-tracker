import { randomUUID } from 'crypto'
import { asc, eq } from 'drizzle-orm'
import { ipcMain } from 'electron'
import { getDb, getSqlite } from '../db'
import * as schema from '../db/schema'
import { IPC } from '@shared/ipc'
import type { CreateLabelInput, Label, UpdateLabelInput } from '@shared/types'
import { mapLabel, notifyDataChanged, touchProject } from './helpers'

export function registerLabelHandlers(): void {
  ipcMain.handle(IPC.LABELS_LIST, (): Label[] => {
    const db = getDb()
    return db
      .select()
      .from(schema.labels)
      .orderBy(asc(schema.labels.name))
      .all()
      .map(mapLabel)
  })

  ipcMain.handle(IPC.LABELS_CREATE, (event, input: CreateLabelInput): Label => {
    const db = getDb()
    const id = randomUUID()
    db.insert(schema.labels)
      .values({
        id,
        name: input.name.trim(),
        color: input.color || '#8A8F98'
      })
      .run()
    const created = db.select().from(schema.labels).where(eq(schema.labels.id, id)).get()!
    notifyDataChanged(event.sender.id)
    return mapLabel(created)
  })

  ipcMain.handle(IPC.LABELS_UPDATE, (event, input: UpdateLabelInput): Label => {
    const db = getDb()
    const updates: Partial<typeof schema.labels.$inferInsert> = {}
    if (input.name !== undefined) updates.name = input.name.trim()
    if (input.color !== undefined) updates.color = input.color
    db.update(schema.labels).set(updates).where(eq(schema.labels.id, input.id)).run()
    const updated = db.select().from(schema.labels).where(eq(schema.labels.id, input.id)).get()!
    notifyDataChanged(event.sender.id)
    return mapLabel(updated)
  })

  ipcMain.handle(IPC.LABELS_DELETE, (event, id: string): { id: string } => {
    const db = getDb()
    db.delete(schema.labels).where(eq(schema.labels.id, id)).run()
    notifyDataChanged(event.sender.id)
    return { id }
  })

  ipcMain.handle(
    IPC.LABELS_SET_TASK_LABELS,
    (event, taskId: string, labelIds: string[]): string[] => {
      const db = getDb()
      const sqlite = getSqlite()
      const task = db.select().from(schema.tasks).where(eq(schema.tasks.id, taskId)).get()
      if (!task) throw new Error('Task not found.')

      const uniqueIds = Array.from(new Set(labelIds))
      sqlite.transaction(() => {
        db.delete(schema.taskLabels).where(eq(schema.taskLabels.taskId, taskId)).run()
        if (uniqueIds.length > 0) {
          db.insert(schema.taskLabels)
            .values(uniqueIds.map((labelId) => ({ taskId, labelId })))
            .onConflictDoNothing()
            .run()
        }
        db.update(schema.tasks)
          .set({ updatedAt: Date.now() })
          .where(eq(schema.tasks.id, taskId))
          .run()
      })()

      touchProject(task.projectId)
      notifyDataChanged(event.sender.id)
      return uniqueIds
    }
  )
}
