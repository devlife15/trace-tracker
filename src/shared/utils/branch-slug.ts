import type { Label, Task } from '../types'

/**
 * Generates `<type>/<identifier>-<kebab-case-title>` (max 50 chars).
 * Prefix defaults to `fix/` if labeled `Bug`, `refactor/` if `Refactor`, else `feat/`.
 */
export function generateBranchSlug(task: Pick<Task, 'identifier' | 'title'>, labels: Label[]): string {
  const normalizedNames = new Set(labels.map((l) => l.name.trim().toLowerCase()))
  let prefix = 'feat'
  if (normalizedNames.has('bug')) {
    prefix = 'fix'
  } else if (normalizedNames.has('refactor')) {
    prefix = 'refactor'
  }

  const kebabTitle = task.title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')

  const idPart = task.identifier ? `${task.identifier.toLowerCase()}-` : ''
  const raw = `${prefix}/${idPart}${kebabTitle || 'task'}`
  if (raw.length <= 50) return raw

  return raw.slice(0, 50).replace(/-+$/g, '')
}
