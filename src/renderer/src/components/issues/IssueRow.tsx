import { memo, useMemo, useState } from 'react'
import { Calendar, CheckCircle2, Flame, Target } from 'lucide-react'
import type { Task } from '@shared/types'
import { cn } from '@/lib/utils'
import { useAppStore } from '@/store/useAppStore'
import { PriorityIcon } from '@/components/shared/PriorityIcon'
import { StatusIcon } from '@/components/shared/StatusIcon'
import { formatDueDate } from '@/components/shared/formatters'
import { PriorityPickerPopover, StatusPickerPopover } from './TriagePopovers'

interface IssueRowProps {
  task: Task
  showProjectDot?: boolean
}

function formatShortCreated(ts: number): string {
  const d = new Date(ts)
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
  return `${months[d.getMonth()]} ${d.getDate()}`
}

export const IssueRow = memo(function IssueRow({
  task,
  showProjectDot = false
}: IssueRowProps): React.ReactElement {
  const activeTaskId = useAppStore((s) => s.activeTaskId)
  const setActiveTaskId = useAppStore((s) => s.setActiveTaskId)
  const openDrawer = useAppStore((s) => s.openDrawer)
  const labels = useAppStore((s) => s.labels)
  const milestones = useAppStore((s) => s.milestones)
  const projects = useAppStore((s) => s.projects)
  const subtasks = useAppStore((s) => s.subtasks)

  const [statusOpen, setStatusOpen] = useState(false)
  const [priorityOpen, setPriorityOpen] = useState(false)

  const isActive = activeTaskId === task.id

  const taskLabels = useMemo(
    () => labels.filter((l) => task.labelIds.includes(l.id)),
    [labels, task.labelIds]
  )

  const milestone = useMemo(
    () => (task.milestoneId ? milestones.find((m) => m.id === task.milestoneId) : undefined),
    [milestones, task.milestoneId]
  )

  const project = useMemo(
    () =>
      showProjectDot && task.projectId
        ? projects.find((p) => p.id === task.projectId)
        : undefined,
    [projects, showProjectDot, task.projectId]
  )

  const subtaskStats = useMemo(() => {
    let total = 0
    let done = 0
    for (const st of subtasks) {
      if (st.taskId === task.id) {
        total++
        if (st.completed) done++
      }
    }
    return { total, done }
  }, [subtasks, task.id])

  const dueInfo = useMemo(() => formatDueDate(task.dueDate), [task.dueDate])
  const createdLabel = useMemo(() => formatShortCreated(task.createdAt), [task.createdAt])

  return (
    <div
      role="row"
      data-task-id={task.id}
      onMouseEnter={() => setActiveTaskId(task.id)}
      onClick={() => openDrawer(task.id)}
      className={cn(
        'group flex h-[44px] cursor-pointer items-center gap-2.5 rounded-md px-5 transition-colors duration-75',
        isActive ? 'bg-hover' : 'hover:bg-hover'
      )}
    >
      {/* Priority Trigger */}
      <PriorityPickerPopover task={task} open={priorityOpen} onOpenChange={setPriorityOpen}>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation()
            setPriorityOpen(true)
          }}
          title="Priority (P)"
          className="flex size-5 shrink-0 items-center justify-center rounded transition-colors hover:bg-active"
        >
          <PriorityIcon priority={task.priority} />
        </button>
      </PriorityPickerPopover>

      {/* Identifier (compact, no oversized blank gap) */}
      <span className="shrink-0 font-mono-tabular text-[12px] text-ink-muted">
        {task.identifier ?? 'INBOX'}
      </span>

      {/* Status Trigger */}
      <StatusPickerPopover task={task} open={statusOpen} onOpenChange={setStatusOpen}>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation()
            setStatusOpen(true)
          }}
          title="Status (S)"
          className="flex size-5 shrink-0 items-center justify-center rounded transition-colors hover:bg-active"
        >
          <StatusIcon status={task.status} />
        </button>
      </StatusPickerPopover>

      {/* Optional Project Dot */}
      {project && (
        <span
          title={project.name}
          className="size-2 shrink-0 rounded-full"
          style={{ backgroundColor: project.color }}
        />
      )}

      {/* Issue Title */}
      <span
        className={cn(
          'min-w-0 flex-1 truncate pl-0.5 text-[13.5px] font-medium text-ink',
          (task.status === 'done' || task.status === 'canceled') &&
            'font-normal text-ink-secondary line-through'
        )}
      >
        {task.title}
      </span>

      {/* Right-aligned Calm Metadata */}
      <div className="flex shrink-0 items-center gap-3">
        {task.isUpNext && task.status !== 'done' && task.status !== 'canceled' && (
          <span title="Up Next" className="flex items-center text-[#F5A623]">
            <Flame className="size-3.5" strokeWidth={1.6} />
          </span>
        )}

        {taskLabels.length > 0 && (
          <div className="hidden items-center gap-1.5 sm:flex">
            {taskLabels.slice(0, 3).map((label) => (
              <span
                key={label.id}
                className="inline-flex h-6 items-center gap-1.5 rounded-full border border-hairline bg-canvas px-2.5 text-[11.5px] text-ink-secondary"
              >
                <span
                  className="size-1.5 rounded-full"
                  style={{ backgroundColor: label.color }}
                />
                {label.name}
              </span>
            ))}
          </div>
        )}

        {milestone && (
          <span className="hidden max-w-[140px] items-center gap-1.5 truncate rounded-full border border-hairline bg-canvas px-2.5 py-0.5 text-[11.5px] text-ink-secondary md:inline-flex">
            <Target className="size-3 shrink-0 text-ink-muted" strokeWidth={1.5} />
            <span className="truncate">{milestone.name}</span>
          </span>
        )}

        {subtaskStats.total > 0 && (
          <span className="inline-flex h-6 items-center gap-1.5 rounded-full border border-hairline bg-canvas px-2.5 font-mono-tabular text-[11.5px] text-ink-secondary">
            <CheckCircle2 className="size-3 text-ink-muted" strokeWidth={1.5} />
            {subtaskStats.done}/{subtaskStats.total}
          </span>
        )}

        {dueInfo ? (
          <span
            className={cn(
              'flex items-center gap-1.5 font-mono-tabular text-[12px]',
              dueInfo.isOverdue && task.status !== 'done'
                ? 'text-[#E5484D]'
                : dueInfo.isToday
                  ? 'text-[#F5A623]'
                  : 'text-ink-muted'
            )}
          >
            <Calendar className="size-3" strokeWidth={1.5} />
            {dueInfo.label}
          </span>
        ) : (
          <span className="font-mono-tabular text-[12px] text-ink-muted">{createdLabel}</span>
        )}
      </div>
    </div>
  )
})
