import { asc } from 'drizzle-orm'
import { ipcMain } from 'electron'
import { getDb } from '../db'
import * as schema from '../db/schema'
import { IPC } from '@shared/ipc'
import type { BootstrapData } from '@shared/types'
import {
  getTaskLabelMap,
  mapLabel,
  mapMilestone,
  mapProject,
  mapSection,
  mapSubtask,
  mapTask
} from './helpers'
import { registerLabelHandlers } from './labels'
import { registerMilestoneHandlers } from './milestones'
import { registerProjectHandlers } from './projects'
import { registerSectionHandlers } from './sections'
import { registerSubtaskHandlers } from './subtasks'
import { registerSystemHandlers } from './system'
import { registerTaskHandlers } from './tasks'

export function registerAllIpcHandlers(hideQuickCapture: () => void): void {
  ipcMain.handle(IPC.BOOTSTRAP, (): BootstrapData => {
    const db = getDb()
    const labelMap = getTaskLabelMap()

    return {
      projects: db
        .select()
        .from(schema.projects)
        .orderBy(asc(schema.projects.createdAt))
        .all()
        .map(mapProject),
      milestones: db
        .select()
        .from(schema.milestones)
        .orderBy(asc(schema.milestones.position))
        .all()
        .map(mapMilestone),
      sections: db
        .select()
        .from(schema.sections)
        .orderBy(asc(schema.sections.position))
        .all()
        .map(mapSection),
      tasks: db
        .select()
        .from(schema.tasks)
        .orderBy(asc(schema.tasks.position), asc(schema.tasks.createdAt))
        .all()
        .map((row) => mapTask(row, labelMap.get(row.id) ?? [])),
      subtasks: db
        .select()
        .from(schema.subtasks)
        .orderBy(asc(schema.subtasks.position))
        .all()
        .map(mapSubtask),
      labels: db
        .select()
        .from(schema.labels)
        .orderBy(asc(schema.labels.name))
        .all()
        .map(mapLabel)
    }
  })

  registerProjectHandlers()
  registerTaskHandlers()
  registerSubtaskHandlers()
  registerMilestoneHandlers()
  registerSectionHandlers()
  registerLabelHandlers()
  registerSystemHandlers(hideQuickCapture)
}
