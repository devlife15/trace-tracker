import { randomUUID } from 'crypto'
import { asc, eq, isNull, sql } from 'drizzle-orm'
import { ipcMain } from 'electron'
import { getDb, getSqlite } from '../db'
import * as schema from '../db/schema'
import { IPC } from '@shared/ipc'
import type {
  CreateTaskInput,
  MoveTaskInput,
  ReorderTaskInput,
  RestoreTaskInput,
  Subtask,
  Task,
  UpdateTaskInput
} from '@shared/types'
import { POSITION_STEP } from '@shared/utils/position'
import { getTaskLabelMap, mapSubtask, mapTask, notifyDataChanged, touchProject } from './helpers'

function allocateNextIdentifier(projectId: string): string {
  const db = getDb()
  const project = db
    .select()
    .from(schema.projects)
    .where(eq(schema.projects.id, projectId))
    .get()
  if (!project) {
    throw new Error('Target project does not exist.')
  }
  const nextCounter = project.issueCounter + 1
  db.update(schema.projects)
    .set({ issueCounter: nextCounter, lastTouchedAt: Date.now() })
    .where(eq(schema.projects.id, projectId))
    .run()
  return `${project.key}-${nextCounter}`
}

function getNextTaskPosition(projectId: string | null): number {
  const db = getDb()
  const rows = projectId
    ? db
        .select({ maxPos: sql<number | null>`max(${schema.tasks.position})` })
        .from(schema.tasks)
        .where(eq(schema.tasks.projectId, projectId))
        .get()
    : db
        .select({ maxPos: sql<number | null>`max(${schema.tasks.position})` })
        .from(schema.tasks)
        .where(isNull(schema.tasks.projectId))
        .get()
  return (rows?.maxPos ?? 0) + POSITION_STEP
}

export function registerTaskHandlers(): void {
  ipcMain.handle(IPC.TASKS_LIST, (): Task[] => {
    const db = getDb()
    const labelMap = getTaskLabelMap()
    return db
      .select()
      .from(schema.tasks)
      .orderBy(asc(schema.tasks.position), asc(schema.tasks.createdAt))
      .all()
      .map((row) => mapTask(row, labelMap.get(row.id) ?? []))
  })

  ipcMain.handle(IPC.TASKS_CREATE, (event, input: CreateTaskInput): Task => {
    const db = getDb()
    const sqlite = getSqlite()

    const created = sqlite.transaction(() => {
      const now = Date.now()
      const id = randomUUID()
      const projectId = input.projectId ?? null
      const identifier = projectId ? allocateNextIdentifier(projectId) : null
      const position = input.position ?? getNextTaskPosition(projectId)

      db.insert(schema.tasks)
        .values({
          id,
          identifier,
          projectId,
          sectionId: projectId ? (input.sectionId ?? null) : null,
          milestoneId: projectId ? (input.milestoneId ?? null) : null,
          title: input.title.trim(),
          descriptionMd: input.descriptionMd ?? '',
          status: input.status ?? 'todo',
          priority: input.priority ?? 0,
          isUpNext: input.isUpNext ? 1 : 0,
          dueDate: input.dueDate ?? null,
          position,
          createdAt: now,
          updatedAt: now
        })
        .run()

      const labelIds = input.labelIds ?? []
      if (labelIds.length > 0) {
        db.insert(schema.taskLabels)
          .values(labelIds.map((labelId) => ({ taskId: id, labelId })))
          .onConflictDoNothing()
          .run()
      }

      const row = db.select().from(schema.tasks).where(eq(schema.tasks.id, id)).get()!
      return mapTask(row, labelIds)
    })()

    notifyDataChanged(event.sender.id)
    return created
  })

  ipcMain.handle(IPC.TASKS_UPDATE, (event, input: UpdateTaskInput): Task => {
    const db = getDb()
    const existing = db.select().from(schema.tasks).where(eq(schema.tasks.id, input.id)).get()
    if (!existing) throw new Error('Task not found.')

    const updates: Partial<typeof schema.tasks.$inferInsert> = {
      updatedAt: Date.now()
    }
    if (input.title !== undefined) updates.title = input.title.trim()
    if (input.descriptionMd !== undefined) updates.descriptionMd = input.descriptionMd
    if (input.status !== undefined) updates.status = input.status
    if (input.priority !== undefined) updates.priority = input.priority
    if (input.isUpNext !== undefined) updates.isUpNext = input.isUpNext ? 1 : 0
    if (input.dueDate !== undefined) updates.dueDate = input.dueDate
    if (input.sectionId !== undefined) updates.sectionId = input.sectionId
    if (input.milestoneId !== undefined) updates.milestoneId = input.milestoneId
    if (input.position !== undefined) updates.position = input.position

    db.update(schema.tasks).set(updates).where(eq(schema.tasks.id, input.id)).run()
    touchProject(existing.projectId)

    const updated = db.select().from(schema.tasks).where(eq(schema.tasks.id, input.id)).get()!
    const labels = db
      .select()
      .from(schema.taskLabels)
      .where(eq(schema.taskLabels.taskId, input.id))
      .all()
      .map((l) => l.labelId)

    notifyDataChanged(event.sender.id)
    return mapTask(updated, labels)
  })

  ipcMain.handle(IPC.TASKS_MOVE, (event, input: MoveTaskInput): Task => {
    const db = getDb()
    const sqlite = getSqlite()

    const moved = sqlite.transaction(() => {
      const existing = db.select().from(schema.tasks).where(eq(schema.tasks.id, input.id)).get()
      if (!existing) throw new Error('Task not found.')

      const projectChanged = existing.projectId !== input.projectId
      let identifier = existing.identifier
      let sectionId = input.sectionId !== undefined ? input.sectionId : existing.sectionId
      let milestoneId = input.milestoneId !== undefined ? input.milestoneId : existing.milestoneId

      if (projectChanged) {
        if (input.projectId) {
          identifier = allocateNextIdentifier(input.projectId)
          if (input.sectionId === undefined) sectionId = null
          if (input.milestoneId === undefined) milestoneId = null
        } else {
          identifier = null
          sectionId = null
          milestoneId = null
        }
      }

      const position = input.position ?? existing.position

      db.update(schema.tasks)
        .set({
          projectId: input.projectId,
          identifier,
          sectionId,
          milestoneId,
          position,
          updatedAt: Date.now()
        })
        .where(eq(schema.tasks.id, input.id))
        .run()

      touchProject(existing.projectId)
      touchProject(input.projectId)

      const updated = db.select().from(schema.tasks).where(eq(schema.tasks.id, input.id)).get()!
      const labels = db
        .select()
        .from(schema.taskLabels)
        .where(eq(schema.taskLabels.taskId, input.id))
        .all()
        .map((l) => l.labelId)
      return mapTask(updated, labels)
    })()

    notifyDataChanged(event.sender.id)
    return moved
  })

  ipcMain.handle(IPC.TASKS_REORDER, (event, input: ReorderTaskInput): Task => {
    const db = getDb()
    const existing = db.select().from(schema.tasks).where(eq(schema.tasks.id, input.id)).get()
    if (!existing) throw new Error('Task not found.')

    const updates: Partial<typeof schema.tasks.$inferInsert> = {
      position: input.position,
      updatedAt: Date.now()
    }
    if (input.status !== undefined) updates.status = input.status
    if (input.sectionId !== undefined) updates.sectionId = input.sectionId
    if (input.milestoneId !== undefined) updates.milestoneId = input.milestoneId

    db.update(schema.tasks).set(updates).where(eq(schema.tasks.id, input.id)).run()
    touchProject(existing.projectId)

    const updated = db.select().from(schema.tasks).where(eq(schema.tasks.id, input.id)).get()!
    const labels = db
      .select()
      .from(schema.taskLabels)
      .where(eq(schema.taskLabels.taskId, input.id))
      .all()
      .map((l) => l.labelId)

    notifyDataChanged(event.sender.id)
    return mapTask(updated, labels)
  })

  ipcMain.handle(IPC.TASKS_DELETE, (event, id: string): { id: string } => {
    const db = getDb()
    const existing = db.select().from(schema.tasks).where(eq(schema.tasks.id, id)).get()
    db.delete(schema.tasks).where(eq(schema.tasks.id, id)).run()
    if (existing) touchProject(existing.projectId)
    notifyDataChanged(event.sender.id)
    return { id }
  })

  ipcMain.handle(
    IPC.TASKS_RESTORE,
    (event, input: RestoreTaskInput): { task: Task; subtasks: Subtask[] } => {
      const db = getDb()
      const sqlite = getSqlite()

      const restored = sqlite.transaction(() => {
        const t = input.task
        db.insert(schema.tasks)
          .values({
            id: t.id,
            identifier: t.identifier,
            projectId: t.projectId,
            sectionId: t.sectionId,
            milestoneId: t.milestoneId,
            title: t.title,
            descriptionMd: t.descriptionMd,
            status: t.status,
            priority: t.priority,
            isUpNext: t.isUpNext ? 1 : 0,
            dueDate: t.dueDate,
            position: t.position,
            createdAt: t.createdAt,
            updatedAt: Date.now()
          })
          .onConflictDoNothing()
          .run()

        if (t.labelIds.length > 0) {
          db.insert(schema.taskLabels)
            .values(t.labelIds.map((labelId) => ({ taskId: t.id, labelId })))
            .onConflictDoNothing()
            .run()
        }

        if (input.subtasks.length > 0) {
          db.insert(schema.subtasks)
            .values(
              input.subtasks.map((s) => ({
                id: s.id,
                taskId: s.taskId,
                title: s.title,
                completed: s.completed ? 1 : 0,
                position: s.position
              }))
            )
            .onConflictDoNothing()
            .run()
        }

        touchProject(t.projectId)

        const taskRow = db.select().from(schema.tasks).where(eq(schema.tasks.id, t.id)).get()!
        const subtaskRows = db
          .select()
          .from(schema.subtasks)
          .where(eq(schema.subtasks.taskId, t.id))
          .orderBy(asc(schema.subtasks.position))
          .all()
        return {
          task: mapTask(taskRow, t.labelIds),
          subtasks: subtaskRows.map(mapSubtask)
        }
      })()

      notifyDataChanged(event.sender.id)
      return restored
    }
  )
}
