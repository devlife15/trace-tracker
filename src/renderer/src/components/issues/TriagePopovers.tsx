import { useMemo, useState } from 'react'
import { Calendar as CalendarIcon, Check, FolderInput, Plus, Tag, Target, X } from 'lucide-react'
import {
  PROJECT_COLORS,
  TASK_PRIORITY_LIST,
  TASK_STATUS_LIST,
  type Task,
  type TaskPriority,
  type TaskStatus
} from '@shared/types'
import { cn } from '@/lib/utils'
import { useAppStore, type TriagePopoverType } from '@/store/useAppStore'
import { PriorityIcon } from '@/components/shared/PriorityIcon'
import { StatusIcon } from '@/components/shared/StatusIcon'
import { dateToIsoYmd, isoYmdToDate } from '@/components/shared/formatters'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { DateSelector, type DateSelectorValue } from '@/components/reui/date-selector'

interface StatusPickerPopoverProps {
  task: Task
  open?: boolean
  onOpenChange?: (open: boolean) => void
  children: React.ReactNode
}

export function StatusPickerPopover({
  task,
  open,
  onOpenChange,
  children
}: StatusPickerPopoverProps): React.ReactElement {
  const updateTask = useAppStore((s) => s.updateTask)

  const handleSelect = (status: TaskStatus): void => {
    void updateTask({ id: task.id, status }, { undoLabel: `Status → ${status}` })
    onOpenChange?.(false)
  }

  return (
    <Popover open={open} onOpenChange={onOpenChange}>
      <PopoverTrigger asChild>{children}</PopoverTrigger>
      <PopoverContent
        align="start"
        sideOffset={4}
        onClick={(e) => e.stopPropagation()}
        className="w-[180px] border border-hairline bg-surface p-1 text-ink shadow-none"
      >
        <div className="px-2 py-1 text-[11px] font-medium text-ink-muted">Status</div>
        {TASK_STATUS_LIST.map((item) => {
          const active = task.status === item.value
          return (
            <button
              key={item.value}
              type="button"
              onClick={() => handleSelect(item.value)}
              className={cn(
                'flex h-7 w-full items-center justify-between rounded px-2 text-[12.5px] transition-colors duration-100 hover:bg-active',
                active && 'bg-hover text-ink'
              )}
            >
              <span className="flex items-center gap-2">
                <StatusIcon status={item.value} />
                <span>{item.label}</span>
              </span>
              {active && <Check className="size-3.5 text-[#5E6AD2]" strokeWidth={1.75} />}
            </button>
          )
        })}
      </PopoverContent>
    </Popover>
  )
}

interface PriorityPickerPopoverProps {
  task: Task
  open?: boolean
  onOpenChange?: (open: boolean) => void
  children: React.ReactNode
}

export function PriorityPickerPopover({
  task,
  open,
  onOpenChange,
  children
}: PriorityPickerPopoverProps): React.ReactElement {
  const updateTask = useAppStore((s) => s.updateTask)

  const handleSelect = (priority: TaskPriority): void => {
    void updateTask({ id: task.id, priority }, { undoLabel: 'Changed priority' })
    onOpenChange?.(false)
  }

  return (
    <Popover open={open} onOpenChange={onOpenChange}>
      <PopoverTrigger asChild>{children}</PopoverTrigger>
      <PopoverContent
        align="start"
        sideOffset={4}
        onClick={(e) => e.stopPropagation()}
        className="w-[180px] border border-hairline bg-surface p-1 text-ink shadow-none"
      >
        <div className="px-2 py-1 text-[11px] font-medium text-ink-muted">Priority</div>
        {TASK_PRIORITY_LIST.map((item) => {
          const active = task.priority === item.value
          return (
            <button
              key={item.value}
              type="button"
              onClick={() => handleSelect(item.value)}
              className={cn(
                'flex h-7 w-full items-center justify-between rounded px-2 text-[12.5px] transition-colors duration-100 hover:bg-active',
                active && 'bg-hover'
              )}
            >
              <span className="flex items-center gap-2">
                <PriorityIcon priority={item.value} />
                <span>{item.label}</span>
              </span>
              <span className="flex items-center gap-1.5">
                {active && <Check className="size-3 text-[#5E6AD2]" strokeWidth={1.75} />}
                <kbd className="font-mono-tabular text-[10px] text-ink-muted">{item.shortcut}</kbd>
              </span>
            </button>
          )
        })}
      </PopoverContent>
    </Popover>
  )
}

interface LabelsPickerPopoverProps {
  task: Task
  open?: boolean
  onOpenChange?: (open: boolean) => void
  children: React.ReactNode
}

export function LabelsPickerPopover({
  task,
  open,
  onOpenChange,
  children
}: LabelsPickerPopoverProps): React.ReactElement {
  const labels = useAppStore((s) => s.labels)
  const setTaskLabels = useAppStore((s) => s.setTaskLabels)
  const createLabel = useAppStore((s) => s.createLabel)
  const [newName, setNewName] = useState('')

  const toggleLabel = (labelId: string): void => {
    const exists = task.labelIds.includes(labelId)
    const next = exists
      ? task.labelIds.filter((id) => id !== labelId)
      : [...task.labelIds, labelId]
    void setTaskLabels(task.id, next)
  }

  const handleCreateLabel = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault()
    const trimmed = newName.trim()
    if (!trimmed) return
    const color = PROJECT_COLORS[labels.length % PROJECT_COLORS.length]
    const created = await createLabel({ name: trimmed, color })
    if (created) {
      setNewName('')
      void setTaskLabels(task.id, [...task.labelIds, created.id])
    }
  }

  return (
    <Popover open={open} onOpenChange={onOpenChange}>
      <PopoverTrigger asChild>{children}</PopoverTrigger>
      <PopoverContent
        align="start"
        sideOffset={4}
        onClick={(e) => e.stopPropagation()}
        className="w-[210px] border border-hairline bg-surface p-1 text-ink shadow-none"
      >
        <div className="px-2 py-1 text-[11px] font-medium text-ink-muted">Labels</div>
        <div className="max-h-48 overflow-y-auto">
          {labels.map((label) => {
            const checked = task.labelIds.includes(label.id)
            return (
              <button
                key={label.id}
                type="button"
                onClick={() => toggleLabel(label.id)}
                className={cn(
                  'flex h-7 w-full items-center justify-between rounded px-2 text-[12.5px] transition-colors duration-100 hover:bg-active',
                  checked && 'bg-hover'
                )}
              >
                <span className="flex items-center gap-2 truncate">
                  <span
                    className="size-1.5 shrink-0 rounded-full"
                    style={{ backgroundColor: label.color }}
                  />
                  <span className="truncate">{label.name}</span>
                </span>
                {checked && <Check className="size-3.5 text-[#5E6AD2]" strokeWidth={1.75} />}
              </button>
            )
          })}
        </div>
        <form
          onSubmit={(e) => void handleCreateLabel(e)}
          className="mt-1 flex items-center gap-1 border-t border-hairline pt-1"
        >
          <input
            type="text"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="New label..."
            className="h-6 flex-1 rounded bg-hover px-2 text-[12px] text-ink placeholder:text-ink-muted focus:outline-none focus:ring-1 focus:ring-[#5E6AD2]"
          />
          <button
            type="submit"
            className="flex size-6 items-center justify-center rounded bg-active text-ink-secondary hover:text-ink"
          >
            <Plus className="size-3.5" strokeWidth={1.5} />
          </button>
        </form>
      </PopoverContent>
    </Popover>
  )
}

interface MilestonePickerPopoverProps {
  task: Task
  open?: boolean
  onOpenChange?: (open: boolean) => void
  children: React.ReactNode
}

export function MilestonePickerPopover({
  task,
  open,
  onOpenChange,
  children
}: MilestonePickerPopoverProps): React.ReactElement {
  const milestones = useAppStore((s) => s.milestones)
  const updateTask = useAppStore((s) => s.updateTask)

  const projectMilestones = useMemo(
    () => (task.projectId ? milestones.filter((m) => m.projectId === task.projectId) : []),
    [milestones, task.projectId]
  )

  const handleSelect = (milestoneId: string | null): void => {
    void updateTask({ id: task.id, milestoneId }, { undoLabel: 'Changed milestone' })
    onOpenChange?.(false)
  }

  return (
    <Popover open={open} onOpenChange={onOpenChange}>
      <PopoverTrigger asChild>{children}</PopoverTrigger>
      <PopoverContent
        align="start"
        sideOffset={4}
        onClick={(e) => e.stopPropagation()}
        className="w-[200px] border border-hairline bg-surface p-1 text-ink shadow-none"
      >
        <div className="px-2 py-1 text-[11px] font-medium text-ink-muted">Milestone</div>
        <button
          type="button"
          onClick={() => handleSelect(null)}
          className={cn(
            'flex h-7 w-full items-center justify-between rounded px-2 text-[12.5px] text-ink-secondary transition-colors duration-100 hover:bg-active hover:text-ink',
            task.milestoneId === null && 'bg-hover text-ink'
          )}
        >
          <span>No milestone</span>
          {task.milestoneId === null && <Check className="size-3.5 text-[#5E6AD2]" />}
        </button>
        {projectMilestones.length === 0 ? (
          <div className="px-2 py-2 text-[11.5px] text-ink-muted">
            {task.projectId ? 'No milestones in this project' : 'Move issue to a project first'}
          </div>
        ) : (
          projectMilestones.map((m) => {
            const active = task.milestoneId === m.id
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => handleSelect(m.id)}
                className={cn(
                  'flex h-7 w-full items-center justify-between rounded px-2 text-[12.5px] transition-colors duration-100 hover:bg-active',
                  active && 'bg-hover'
                )}
              >
                <span className="flex items-center gap-2 truncate">
                  <Target className="size-3 shrink-0 text-ink-secondary" strokeWidth={1.5} />
                  <span className="truncate">{m.name}</span>
                </span>
                {active && <Check className="size-3.5 text-[#5E6AD2]" />}
              </button>
            )
          })
        )}
      </PopoverContent>
    </Popover>
  )
}

interface MoveProjectSectionPopoverProps {
  task: Task
  open?: boolean
  onOpenChange?: (open: boolean) => void
  children: React.ReactNode
}

export function MoveProjectSectionPopover({
  task,
  open,
  onOpenChange,
  children
}: MoveProjectSectionPopoverProps): React.ReactElement {
  const projects = useAppStore((s) => s.projects)
  const sections = useAppStore((s) => s.sections)
  const moveTask = useAppStore((s) => s.moveTask)

  const handleMove = (projectId: string | null, sectionId: string | null = null): void => {
    void moveTask({ id: task.id, projectId, sectionId })
    onOpenChange?.(false)
  }

  return (
    <Popover open={open} onOpenChange={onOpenChange}>
      <PopoverTrigger asChild>{children}</PopoverTrigger>
      <PopoverContent
        align="start"
        sideOffset={4}
        onClick={(e) => e.stopPropagation()}
        className="w-[230px] border border-hairline bg-surface p-1 text-ink shadow-none"
      >
        <div className="px-2 py-1 text-[11px] font-medium text-ink-muted">
          Move to Project / Section
        </div>
        <div className="max-h-72 overflow-y-auto">
          <button
            type="button"
            onClick={() => handleMove(null, null)}
            className={cn(
              'flex h-7 w-full items-center justify-between rounded px-2 text-[12.5px] transition-colors duration-100 hover:bg-active',
              task.projectId === null && 'bg-hover'
            )}
          >
            <span className="text-ink-secondary">Inbox (No project)</span>
            {task.projectId === null && <Check className="size-3.5 text-[#5E6AD2]" />}
          </button>

          {projects.map((project) => {
            const projSections = sections.filter((sec) => sec.projectId === project.id)
            const isProjectActive = task.projectId === project.id && task.sectionId === null
            return (
              <div key={project.id} className="mt-1 border-t border-hairline pt-1">
                <button
                  type="button"
                  onClick={() => handleMove(project.id, null)}
                  className={cn(
                    'flex h-7 w-full items-center justify-between rounded px-2 text-[12.5px] transition-colors duration-100 hover:bg-active',
                    isProjectActive && 'bg-hover'
                  )}
                >
                  <span className="flex items-center gap-2 truncate">
                    <span
                      className="size-1.5 shrink-0 rounded-full"
                      style={{ backgroundColor: project.color }}
                    />
                    <span className="truncate font-medium">{project.name}</span>
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="font-mono-tabular text-[10.5px] text-ink-muted">
                      {project.key}
                    </span>
                    {isProjectActive && <Check className="size-3 text-[#5E6AD2]" />}
                  </span>
                </button>
                {projSections.map((sec) => {
                  const isSecActive = task.projectId === project.id && task.sectionId === sec.id
                  return (
                    <button
                      key={sec.id}
                      type="button"
                      onClick={() => handleMove(project.id, sec.id)}
                      className={cn(
                        'flex h-6 w-full items-center justify-between rounded pl-6 pr-2 text-[12px] text-ink-secondary transition-colors duration-100 hover:bg-active hover:text-ink',
                        isSecActive && 'bg-hover text-ink'
                      )}
                    >
                      <span className="truncate">{sec.name}</span>
                      {isSecActive && <Check className="size-3 text-[#5E6AD2]" />}
                    </button>
                  )
                })}
              </div>
            )
          })}
        </div>
      </PopoverContent>
    </Popover>
  )
}

interface DueDatePickerPopoverProps {
  task: Task
  open?: boolean
  onOpenChange?: (open: boolean) => void
  children: React.ReactNode
}

export function DueDatePickerPopover({
  task,
  open,
  onOpenChange,
  children
}: DueDatePickerPopoverProps): React.ReactElement {
  const updateTask = useAppStore((s) => s.updateTask)

  const currentDate = useMemo(() => isoYmdToDate(task.dueDate), [task.dueDate])
  const selectorValue = useMemo<DateSelectorValue | undefined>(() => {
    if (!currentDate) return undefined
    return {
      period: 'day',
      operator: 'is',
      startDate: currentDate
    }
  }, [currentDate])

  const handleDateChange = (val: DateSelectorValue): void => {
    const nextIso = val.startDate ? dateToIsoYmd(val.startDate) : null
    if (nextIso !== task.dueDate) {
      void updateTask({ id: task.id, dueDate: nextIso }, { undoLabel: 'Changed due date' })
      if (nextIso) onOpenChange?.(false)
    }
  }

  const quickSet = (daysFromToday: number | null): void => {
    if (daysFromToday === null) {
      void updateTask({ id: task.id, dueDate: null }, { undoLabel: 'Cleared due date' })
    } else {
      const d = new Date()
      d.setDate(d.getDate() + daysFromToday)
      void updateTask({ id: task.id, dueDate: dateToIsoYmd(d) }, { undoLabel: 'Changed due date' })
    }
    onOpenChange?.(false)
  }

  return (
    <Popover open={open} onOpenChange={onOpenChange}>
      <PopoverTrigger asChild>{children}</PopoverTrigger>
      <PopoverContent
        align="end"
        sideOffset={4}
        onClick={(e) => e.stopPropagation()}
        className="w-auto border border-hairline bg-surface p-3 text-ink shadow-none"
      >
        <div className="mb-2 flex items-center justify-between gap-1.5 border-b border-hairline pb-2">
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => quickSet(0)}
              className="rounded border border-hairline bg-subtle px-2 py-0.5 text-[11.5px] text-ink-secondary hover:bg-active hover:text-ink"
            >
              Today
            </button>
            <button
              type="button"
              onClick={() => quickSet(1)}
              className="rounded border border-hairline bg-subtle px-2 py-0.5 text-[11.5px] text-ink-secondary hover:bg-active hover:text-ink"
            >
              Tomorrow
            </button>
            <button
              type="button"
              onClick={() => quickSet(7)}
              className="rounded border border-hairline bg-subtle px-2 py-0.5 text-[11.5px] text-ink-secondary hover:bg-active hover:text-ink"
            >
              +1 week
            </button>
          </div>
          {task.dueDate && (
            <button
              type="button"
              onClick={() => quickSet(null)}
              className="flex items-center gap-1 rounded px-1.5 py-0.5 text-[11.5px] text-ink-secondary hover:bg-active hover:text-[#E5484D]"
            >
              <X className="size-3" />
              Clear
            </button>
          )}
        </div>
        <DateSelector
          value={selectorValue}
          onChange={handleDateChange}
          presetMode="is"
          allowRange={false}
          periodTypes={['day']}
          showInput={false}
          showTwoMonths={false}
          className="sm:w-[270px] space-y-2 [&_[data-slot=tabs]]:hidden"
        />
      </PopoverContent>
    </Popover>
  )
}

/**
 * Centered floating modal/popover host for keyboard-triggered triage shortcuts
 * (S, P, L, M, Shift+M, D) when acting on activeTaskId from anywhere.
 */
export function GlobalTriageOverlay(): React.ReactElement | null {
  const activeTriagePopover = useAppStore((s) => s.activeTriagePopover)
  const closeTriagePopover = useAppStore((s) => s.closeTriagePopover)
  const tasks = useAppStore((s) => s.tasks)

  if (!activeTriagePopover) return null
  const task = tasks.find((t) => t.id === activeTriagePopover.taskId)
  if (!task) return null

  const type: TriagePopoverType = activeTriagePopover.type

  const triggerStub = (
    <button
      type="button"
      className="fixed left-1/2 top-[24%] z-50 flex -translate-x-1/2 items-center gap-2 rounded-md border border-hairline-strong bg-surface px-3 py-1.5 text-[12px] text-ink-secondary shadow-sm"
    >
      {type === 'labels' && <Tag className="size-3.5" />}
      {type === 'milestone' && <Target className="size-3.5" />}
      {type === 'move' && <FolderInput className="size-3.5" />}
      {type === 'due_date' && <CalendarIcon className="size-3.5" />}
      <span className="font-mono-tabular text-ink">{task.identifier ?? 'Inbox'}</span>
      <span className="max-w-[200px] truncate">{task.title}</span>
    </button>
  )

  const handleOpenChange = (open: boolean): void => {
    if (!open) closeTriagePopover()
  }

  return (
    <>
      {type === 'status' && (
        <StatusPickerPopover task={task} open onOpenChange={handleOpenChange}>
          {triggerStub}
        </StatusPickerPopover>
      )}
      {type === 'priority' && (
        <PriorityPickerPopover task={task} open onOpenChange={handleOpenChange}>
          {triggerStub}
        </PriorityPickerPopover>
      )}
      {type === 'labels' && (
        <LabelsPickerPopover task={task} open onOpenChange={handleOpenChange}>
          {triggerStub}
        </LabelsPickerPopover>
      )}
      {type === 'milestone' && (
        <MilestonePickerPopover task={task} open onOpenChange={handleOpenChange}>
          {triggerStub}
        </MilestonePickerPopover>
      )}
      {type === 'move' && (
        <MoveProjectSectionPopover task={task} open onOpenChange={handleOpenChange}>
          {triggerStub}
        </MoveProjectSectionPopover>
      )}
      {type === 'due_date' && (
        <DueDatePickerPopover task={task} open onOpenChange={handleOpenChange}>
          {triggerStub}
        </DueDatePickerPopover>
      )}
    </>
  )
}
