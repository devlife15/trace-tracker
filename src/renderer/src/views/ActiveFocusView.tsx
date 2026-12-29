import { useEffect, useMemo, useRef, useState } from 'react'
import { ChevronDown, ChevronRight, Flame, Plus, Search, X } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useAppStore } from '@/store/useAppStore'
import { IssueRow } from '@/components/issues/IssueRow'
import { StatusIcon } from '@/components/shared/StatusIcon'

export function ActiveFocusView(): React.ReactElement {
  const projects = useAppStore((s) => s.projects)
  const tasks = useAppStore((s) => s.tasks)
  const focusProjectFilter = useAppStore((s) => s.focusProjectFilter)
  const setFocusProjectFilter = useAppStore((s) => s.setFocusProjectFilter)
  const openQuickCreate = useAppStore((s) => s.openQuickCreate)
  const setVisibleTaskIds = useAppStore((s) => s.setVisibleTaskIds)
  const filterFocusTick = useAppStore((s) => s.filterFocusTick)

  const [search, setSearch] = useState('')
  const [inProgressOpen, setInProgressOpen] = useState(true)
  const [upNextOpen, setUpNextOpen] = useState(true)
  const searchInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (filterFocusTick > 0) {
      searchInputRef.current?.focus()
    }
  }, [filterFocusTick])

  const activeProjects = useMemo(
    () => projects.filter((p) => p.status === 'active'),
    [projects]
  )
  const activeProjectIds = useMemo(
    () => new Set(activeProjects.map((p) => p.id)),
    [activeProjects]
  )

  const filteredTasks = useMemo(() => {
    const q = search.trim().toLowerCase()
    return tasks.filter((t) => {
      if (t.projectId !== null && !activeProjectIds.has(t.projectId)) return false
      if (focusProjectFilter && t.projectId !== focusProjectFilter) return false
      if (q) {
        const matchTitle = t.title.toLowerCase().includes(q)
        const matchId = t.identifier?.toLowerCase().includes(q) ?? false
        if (!matchTitle && !matchId) return false
      }
      return true
    })
  }, [tasks, activeProjectIds, focusProjectFilter, search])

  const inProgressTasks = useMemo(
    () =>
      filteredTasks
        .filter((t) => t.status === 'in_progress')
        .sort((a, b) => (a.priority || 99) - (b.priority || 99) || a.position - b.position),
    [filteredTasks]
  )

  const upNextTasks = useMemo(
    () =>
      filteredTasks
        .filter(
          (t) =>
            t.isUpNext &&
            t.status !== 'in_progress' &&
            t.status !== 'done' &&
            t.status !== 'canceled'
        )
        .sort((a, b) => (a.priority || 99) - (b.priority || 99) || a.position - b.position),
    [filteredTasks]
  )

  useEffect(() => {
    const ordered: string[] = []
    if (inProgressOpen) ordered.push(...inProgressTasks.map((t) => t.id))
    if (upNextOpen) ordered.push(...upNextTasks.map((t) => t.id))
    setVisibleTaskIds(ordered)
  }, [inProgressOpen, upNextOpen, inProgressTasks, upNextTasks, setVisibleTaskIds])

  return (
    <div className="flex h-full flex-col bg-canvas">
      {/* 48px Airy Top Header */}
      <div className="flex h-12 shrink-0 items-center justify-between border-b border-hairline px-6">
        <div className="flex items-center gap-2.5">
          <h1 className="text-[14px] font-medium tracking-[-0.01em] text-ink">Active Focus</h1>
          <span className="font-mono-tabular text-[12px] text-ink-muted">
            {inProgressTasks.length + upNextTasks.length}
          </span>
        </div>

        <div className="flex items-center gap-2.5">
          <div className="relative flex items-center">
            <Search
              className="pointer-events-none absolute left-2.5 size-3.5 text-ink-muted"
              strokeWidth={1.5}
            />
            <input
              ref={searchInputRef}
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter issues..."
              className="h-7 w-48 rounded-md border border-hairline bg-subtle pl-8 pr-6 text-[12.5px] text-ink placeholder:text-ink-muted focus:border-[#5E6AD2] focus:outline-none"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                className="absolute right-2 text-ink-muted hover:text-ink"
              >
                <X className="size-3" />
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => openQuickCreate(focusProjectFilter)}
            className="flex h-7 items-center gap-1.5 rounded-md px-2.5 text-[12.5px] font-medium text-ink-secondary transition-colors duration-100 hover:bg-hover hover:text-ink"
          >
            <Plus className="size-3.5" strokeWidth={1.6} />
            New issue
          </button>
        </div>
      </div>

      {/* Sub-bar: Project Filter Pills */}
      <div className="flex h-11 shrink-0 items-center gap-1.5 overflow-x-auto border-b border-hairline px-6">
        <button
          type="button"
          onClick={() => setFocusProjectFilter(null)}
          className={cn(
            'flex h-7 shrink-0 items-center gap-1.5 rounded-md px-2.5 text-[12.5px] transition-colors duration-100',
            focusProjectFilter === null
              ? 'bg-active font-medium text-ink'
              : 'text-ink-secondary hover:bg-hover hover:text-ink'
          )}
        >
          All projects
        </button>

        {activeProjects.map((project) => {
          const active = focusProjectFilter === project.id
          return (
            <button
              key={project.id}
              type="button"
              onClick={() => setFocusProjectFilter(active ? null : project.id)}
              className={cn(
                'flex h-7 shrink-0 items-center gap-2 rounded-md px-2.5 text-[12.5px] transition-colors duration-100',
                active
                  ? 'bg-active font-medium text-ink'
                  : 'text-ink-secondary hover:bg-hover hover:text-ink'
              )}
            >
              <span
                className="size-2 rounded-full"
                style={{ backgroundColor: project.color }}
              />
              <span>{project.name}</span>
            </button>
          )
        })}
      </div>

      {/* Scrollable Sections */}
      <div className="flex-1 overflow-y-auto px-3 py-3">
        <div className="space-y-3">
          {/* In Progress */}
          <section className="space-y-1">
            <button
              type="button"
              onClick={() => setInProgressOpen((v) => !v)}
              className="flex h-9 w-full items-center gap-2 rounded-md bg-subtle px-3.5 text-left text-[13px] font-medium text-ink transition-colors hover:bg-hover"
            >
              {inProgressOpen ? (
                <ChevronDown className="size-3.5 text-ink-muted" strokeWidth={1.5} />
              ) : (
                <ChevronRight className="size-3.5 text-ink-muted" strokeWidth={1.5} />
              )}
              <StatusIcon status="in_progress" />
              <span>In Progress</span>
              <span className="font-mono-tabular text-[12px] font-normal text-ink-muted">
                {inProgressTasks.length}
              </span>
            </button>

            {inProgressOpen && (
              <div className="space-y-0.5 py-0.5">
                {inProgressTasks.length === 0 ? (
                  <div className="px-9 py-4 text-[13px] text-ink-muted">
                    No issues in progress yet. Hover any issue and press{' '}
                    <kbd className="rounded border border-hairline bg-subtle px-1.5 py-0.5 font-mono-tabular text-[11px] text-ink-secondary">
                      S
                    </kbd>{' '}
                    to mark it In Progress.
                  </div>
                ) : (
                  inProgressTasks.map((task) => (
                    <IssueRow key={task.id} task={task} showProjectDot />
                  ))
                )}
              </div>
            )}
          </section>

          {/* Up Next */}
          <section className="space-y-1">
            <button
              type="button"
              onClick={() => setUpNextOpen((v) => !v)}
              className="flex h-9 w-full items-center gap-2 rounded-md bg-subtle px-3.5 text-left text-[13px] font-medium text-ink transition-colors hover:bg-hover"
            >
              {upNextOpen ? (
                <ChevronDown className="size-3.5 text-ink-muted" strokeWidth={1.5} />
              ) : (
                <ChevronRight className="size-3.5 text-ink-muted" strokeWidth={1.5} />
              )}
              <Flame className="size-3.5 text-[#F5A623]" strokeWidth={1.6} />
              <span>Up Next</span>
              <span className="font-mono-tabular text-[12px] font-normal text-ink-muted">
                {upNextTasks.length}
              </span>
            </button>

            {upNextOpen && (
              <div className="space-y-0.5 py-0.5">
                {upNextTasks.length === 0 ? (
                  <div className="px-9 py-4 text-[13px] text-ink-muted">
                    Queue is clear. Toggle &ldquo;Up Next&rdquo; on any issue or press{' '}
                    <kbd className="rounded border border-hairline bg-subtle px-1.5 py-0.5 font-mono-tabular text-[11px] text-ink-secondary">
                      C
                    </kbd>{' '}
                    to create one.
                  </div>
                ) : (
                  upNextTasks.map((task) => (
                    <IssueRow key={task.id} task={task} showProjectDot />
                  ))
                )}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  )
}
