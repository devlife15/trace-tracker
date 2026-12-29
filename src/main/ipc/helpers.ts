import { BrowserWindow } from 'electron'
import { eq } from 'drizzle-orm'
import { getDb } from '../db'
import * as schema from '../db/schema'
import { IPC } from '@shared/ipc'
import type {
  Label,
  Milestone,
  Project,
  ProjectStatus,
  Section,
  Subtask,
  Task,
  TaskPriority,
  TaskStatus
} from '@shared/types'

export function mapProject(row: typeof schema.projects.$inferSelect): Project {
  return {
    id: row.id,
    name: row.name,
    key: row.key,
    status: row.status as ProjectStatus,
    color: row.color,
    localPath: row.localPath,
    repoUrl: row.repoUrl,
    scratchpadMd: row.scratchpadMd,
    issueCounter: row.issueCounter,
    lastTouchedAt: row.lastTouchedAt,
    createdAt: row.createdAt
  }
}

export function mapMilestone(row: typeof schema.milestones.$inferSelect): Milestone {
  return {
    id: row.id,
    projectId: row.projectId,
    name: row.name,
    targetDate: row.targetDate,
    position: row.position,
    completed: Boolean(row.completed)
  }
}

export function mapSection(row: typeof schema.sections.$inferSelect): Section {
  return {
    id: row.id,
    projectId: row.projectId,
    name: row.name,
    position: row.position
  }
}

export function mapSubtask(row: typeof schema.subtasks.$inferSelect): Subtask {
  return {
    id: row.id,
    taskId: row.taskId,
    title: row.title,
    completed: Boolean(row.completed),
    position: row.position
  }
}

export function mapLabel(row: typeof schema.labels.$inferSelect): Label {
  return {
    id: row.id,
    name: row.name,
    color: row.color
  }
}

export function mapTask(row: typeof schema.tasks.$inferSelect, labelIds: string[] = []): Task {
  return {
    id: row.id,
    identifier: row.identifier,
    projectId: row.projectId,
    sectionId: row.sectionId,
    milestoneId: row.milestoneId,
    title: row.title,
    descriptionMd: row.descriptionMd,
    status: row.status as TaskStatus,
    priority: row.priority as TaskPriority,
    isUpNext: Boolean(row.isUpNext),
    dueDate: row.dueDate,
    position: row.position,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    labelIds
  }
}

export function touchProject(projectId: string | null | undefined): void {
  if (!projectId) return
  const db = getDb()
  db.update(schema.projects)
    .set({ lastTouchedAt: Date.now() })
    .where(eq(schema.projects.id, projectId))
    .run()
}

export function notifyDataChanged(senderWebContentsId?: number): void {
  for (const win of BrowserWindow.getAllWindows()) {
    if (!win.isDestroyed() && win.webContents.id !== senderWebContentsId) {
      win.webContents.send(IPC.EVENT_DATA_CHANGED)
    }
  }
}

export function getTaskLabelMap(): Map<string, string[]> {
  const db = getDb()
  const rows = db.select().from(schema.taskLabels).all()
  const map = new Map<string, string[]>()
  for (const row of rows) {
    const arr = map.get(row.taskId)
    if (arr) {
      arr.push(row.labelId)
    } else {
      map.set(row.taskId, [row.labelId])
    }
  }
  return map
}
