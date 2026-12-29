import { useEffect, useMemo, useRef, useState } from 'react'
import { CornerDownLeft, Inbox } from 'lucide-react'
import type { Project } from '@shared/types'
import { parseQuickCaptureInput } from '@shared/utils/quick-capture'
import { useThemeStore } from '@/store/useThemeStore'
import { TraceLogo } from '@/components/shared/TraceLogo'
import { PriorityIcon, getPriorityLabel } from '@/components/shared/PriorityIcon'

export function QuickCaptureApp(): React.ReactElement {
  const [projects, setProjects] = useState<Project[]>([])
  const [raw, setRaw] = useState('')
  const [saving, setSaving] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)
  const syncFromStorage = useThemeStore((s) => s.syncFromStorage)

  const loadProjects = (): void => {
    void window.api.projects.list().then(setProjects)
  }

  useEffect(() => {
    loadProjects()
    syncFromStorage()
    const off = window.api.system.onDataChanged(loadProjects)
    const onFocus = (): void => {
      loadProjects()
      syncFromStorage()
      setRaw('')
      requestAnimationFrame(() => inputRef.current?.focus())
    }
    const onStorage = (e: StorageEvent): void => {
      if (e.key === 'trace-theme') syncFromStorage()
    }
    window.addEventListener('focus', onFocus)
    window.addEventListener('storage', onStorage)
    requestAnimationFrame(() => inputRef.current?.focus())
    return () => {
      off()
      window.removeEventListener('focus', onFocus)
      window.removeEventListener('storage', onStorage)
    }
  }, [syncFromStorage])

  const parsed = useMemo(() => parseQuickCaptureInput(raw, projects), [raw, projects])

  const handleClose = (): void => {
    setRaw('')
    void window.api.system.quickCaptureHide()
  }

  const handleSubmit = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault()
    if (!parsed.title || saving) return
    setSaving(true)
    try {
      await window.api.tasks.create({
        title: parsed.title,
        projectId: parsed.project?.id ?? null,
        priority: parsed.priority
      })
      setRaw('')
      await window.api.system.quickCaptureHide()
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="flex h-screen w-screen items-start justify-center bg-transparent p-2.5">
      <form
        onSubmit={(e) => void handleSubmit(e)}
        onKeyDown={(e) => {
          if (e.key === 'Escape') {
            e.preventDefault()
            handleClose()
          }
        }}
        className="w-[520px] overflow-hidden rounded-lg border border-hairline-strong bg-surface text-ink"
      >
        <div className="flex items-center gap-2.5 px-3.5 py-3">
          <TraceLogo className="h-3.5 w-auto shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={raw}
            onChange={(e) => setRaw(e.target.value)}
            placeholder="Quick capture... (use @KEY for project, !1–!4 for priority)"
            className="flex-1 bg-transparent text-[14px] text-ink placeholder:text-ink-muted focus:outline-none"
          />
        </div>

        <div className="flex items-center justify-between border-t border-hairline bg-canvas px-3.5 py-2 text-[11.5px] text-ink-secondary">
          <div className="flex items-center gap-2">
            {parsed.project ? (
              <span className="inline-flex items-center gap-1.5 rounded border border-hairline bg-hover px-2 py-0.5 font-mono-tabular text-[11px] text-ink">
                <span
                  className="size-1.5 rounded-full"
                  style={{ backgroundColor: parsed.project.color }}
                />
                {parsed.project.key}
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 rounded border border-hairline bg-subtle px-2 py-0.5 text-[11px] text-ink-secondary">
                <Inbox className="size-3" />
                Inbox
              </span>
            )}

            {parsed.priority > 0 && (
              <span className="inline-flex items-center gap-1 rounded border border-hairline bg-hover px-2 py-0.5 text-[11px] text-ink">
                <PriorityIcon priority={parsed.priority} className="size-3" />
                {getPriorityLabel(parsed.priority)}
              </span>
            )}
          </div>

          <div className="flex items-center gap-3 text-[11px] text-ink-muted">
            <span className="flex items-center gap-1">
              <CornerDownLeft className="size-3" /> Save
            </span>
            <span>Esc Dismiss</span>
          </div>
        </div>
      </form>
    </div>
  )
}
