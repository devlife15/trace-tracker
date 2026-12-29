import type { Project, TaskPriority } from '../types'

export interface ParsedQuickCapture {
  title: string
  project: Project | null
  priority: TaskPriority
}

/**
 * Parses inline `@KEY` project tags (e.g. `Fix token refresh @app`)
 * and `!1`–`!4` priority shorthands.
 */
export function parseQuickCaptureInput(raw: string, projects: Project[]): ParsedQuickCapture {
  let priority: TaskPriority = 0
  let matchedProject: Project | null = null

  const projectByKey = new Map<string, Project>()
  for (const p of projects) {
    projectByKey.set(p.key.toLowerCase(), p)
  }

  const tokens = raw.split(/\s+/)
  const kept: string[] = []

  for (const token of tokens) {
    if (!token) continue

    const prioMatch = /^!([1-4])$/.exec(token)
    if (prioMatch) {
      priority = Number(prioMatch[1]) as TaskPriority
      continue
    }

    const projMatch = /^@([a-zA-Z0-9_-]{1,10})$/.exec(token)
    if (projMatch) {
      const candidate = projectByKey.get(projMatch[1].toLowerCase())
      if (candidate) {
        matchedProject = candidate
        continue
      }
    }

    kept.push(token)
  }

  return {
    title: kept.join(' ').trim(),
    project: matchedProject,
    priority
  }
}
