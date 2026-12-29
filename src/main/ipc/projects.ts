import { randomUUID } from 'crypto'
import { asc, eq } from 'drizzle-orm'
import { ipcMain } from 'electron'
import { getDb } from '../db'
import * as schema from '../db/schema'
import { IPC } from '@shared/ipc'
import type { CreateProjectInput, Project, UpdateProjectInput } from '@shared/types'
import { mapProject, notifyDataChanged } from './helpers'

function sanitizeProjectKey(raw: string): string {
  return raw
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 5)
}

export function registerProjectHandlers(): void {
  ipcMain.handle(IPC.PROJECTS_LIST, (): Project[] => {
    const db = getDb()
    return db
      .select()
      .from(schema.projects)
      .orderBy(asc(schema.projects.createdAt))
      .all()
      .map(mapProject)
  })

  ipcMain.handle(IPC.PROJECTS_CREATE, (event, input: CreateProjectInput): Project => {
    const db = getDb()
    const now = Date.now()
    const key = sanitizeProjectKey(input.key)
    if (key.length < 2) {
      throw new Error('Project key must be 2–5 alphanumeric characters.')
    }
    const id = randomUUID()
    db.insert(schema.projects)
      .values({
        id,
        name: input.name.trim(),
        key,
        status: input.status ?? 'active',
        color: input.color ?? '#5E6AD2',
        localPath: input.localPath?.trim() || null,
        repoUrl: input.repoUrl?.trim() || null,
        scratchpadMd: '',
        issueCounter: 0,
        lastTouchedAt: now,
        createdAt: now
      })
      .run()

    const created = db.select().from(schema.projects).where(eq(schema.projects.id, id)).get()!
    notifyDataChanged(event.sender.id)
    return mapProject(created)
  })

  ipcMain.handle(IPC.PROJECTS_UPDATE, (event, input: UpdateProjectInput): Project => {
    const db = getDb()
    const updates: Partial<typeof schema.projects.$inferInsert> = {
      lastTouchedAt: Date.now()
    }
    if (input.name !== undefined) updates.name = input.name.trim()
    if (input.key !== undefined) {
      const key = sanitizeProjectKey(input.key)
      if (key.length < 2) throw new Error('Project key must be 2–5 alphanumeric characters.')
      updates.key = key
    }
    if (input.status !== undefined) updates.status = input.status
    if (input.color !== undefined) updates.color = input.color
    if (input.localPath !== undefined) updates.localPath = input.localPath?.trim() || null
    if (input.repoUrl !== undefined) updates.repoUrl = input.repoUrl?.trim() || null
    if (input.scratchpadMd !== undefined) updates.scratchpadMd = input.scratchpadMd

    db.update(schema.projects).set(updates).where(eq(schema.projects.id, input.id)).run()
    const updated = db
      .select()
      .from(schema.projects)
      .where(eq(schema.projects.id, input.id))
      .get()!
    notifyDataChanged(event.sender.id)
    return mapProject(updated)
  })

  ipcMain.handle(
    IPC.PROJECTS_UPDATE_SCRATCHPAD,
    (event, id: string, scratchpadMd: string): Project => {
      const db = getDb()
      db.update(schema.projects)
        .set({ scratchpadMd, lastTouchedAt: Date.now() })
        .where(eq(schema.projects.id, id))
        .run()
      const updated = db.select().from(schema.projects).where(eq(schema.projects.id, id)).get()!
      notifyDataChanged(event.sender.id)
      return mapProject(updated)
    }
  )

  ipcMain.handle(IPC.PROJECTS_DELETE, (event, id: string): { id: string } => {
    const db = getDb()
    db.delete(schema.projects).where(eq(schema.projects.id, id)).run()
    notifyDataChanged(event.sender.id)
    return { id }
  })
}
