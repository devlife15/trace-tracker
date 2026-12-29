import { useEffect, useMemo, useRef, useState } from 'react'
import { Inbox, Plus, Search, X } from 'lucide-react'
import { useAppStore } from '@/store/useAppStore'
import { IssueRow } from '@/components/issues/IssueRow'

export function InboxView(): React.ReactElement {
  const tasks = useAppStore((s) => s.tasks)
  const createTask = useAppStore((s) => s.createTask)
  const setVisibleTaskIds = useAppStore((s) => s.setVisibleTaskIds)
  const filterFocusTick = useAppStore((s) => s.filterFocusTick)

  const [search, setSearch] = useState('')
  const [quickTitle, setQuickTitle] = useState('')
  const searchInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (filterFocusTick > 0) {
      searchInputRef.current?.focus()
    }
  }, [filterFocusTick])

  const inboxTasks = useMemo(() => {
    const q = search.trim().toLowerCase()
    return tasks
      .filter((t) => {
        if (t.projectId !== null) return false
        if (q && !t.title.toLowerCase().includes(q)) return false
        return true
      })
      .sort((a, b) => b.createdAt - a.createdAt)
  }, [tasks, search])

  useEffect(() => {
    setVisibleTaskIds(inboxTasks.map((t) => t.id))
  }, [inboxTasks, setVisibleTaskIds])

  const handleInlineAdd = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault()
    const trimmed = quickTitle.trim()
    if (!trimmed) return
    await createTask({ title: trimmed, projectId: null })
    setQuickTitle('')
  }

  return (
    <div className="flex h-full flex-col bg-canvas">
      {/* 48px Airy Header */}
      <div className="flex h-12 shrink-0 items-center justify-between border-b border-hairline px-6">
        <div className="flex items-center gap-2.5">
          <h1 className="text-[14px] font-medium tracking-[-0.01em] text-ink">Inbox</h1>
          <span className="font-mono-tabular text-[12px] text-ink-muted">
            {inboxTasks.length}
          </span>
          <span className="ml-3 hidden text-[12px] text-ink-muted md:inline">
            Shift+M move · P priority · S status
          </span>
        </div>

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
            placeholder="Filter inbox..."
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
      </div>

      {/* Inline Quick Capture Strip */}
      <form
        onSubmit={(e) => void handleInlineAdd(e)}
        className="flex h-11 shrink-0 items-center gap-3 border-b border-hairline bg-subtle/60 px-6"
      >
        <Plus className="size-4 text-ink-muted" strokeWidth={1.5} />
        <input
          type="text"
          value={quickTitle}
          onChange={(e) => setQuickTitle(e.target.value)}
          placeholder="Capture a quick thought into Inbox and press Enter..."
          className="h-full flex-1 bg-transparent text-[13.5px] text-ink placeholder:text-ink-muted focus:outline-none"
        />
        {quickTitle.trim() && (
          <button
            type="submit"
            className="rounded-md bg-[#5E6AD2] px-3 py-1 text-[12px] font-medium text-white hover:bg-[#5E6AD2]/90"
          >
            Add
          </button>
        )}
      </form>

      {/* Flat Task List */}
      <div className="flex-1 overflow-y-auto px-3 py-2">
        {inboxTasks.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center gap-2 text-center">
            <Inbox className="size-8 text-ink-muted/40" strokeWidth={1.25} />
            <p className="text-[13.5px] font-medium text-ink-secondary">Inbox zero</p>
            <p className="text-[12.5px] text-ink-muted">
              Press{' '}
              <kbd className="rounded border border-hairline bg-subtle px-1.5 py-0.5 font-mono-tabular text-[11px] text-ink-secondary">
                Ctrl+Shift+Space
              </kbd>{' '}
              from anywhere to capture a task.
            </p>
          </div>
        ) : (
          <div className="space-y-0.5">
            {inboxTasks.map((task) => (
              <IssueRow key={task.id} task={task} />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
