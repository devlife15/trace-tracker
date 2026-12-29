import { useEffect, useMemo, useState } from 'react'
import { Calendar, CheckCircle2, Flame, Layers, Plus, Target } from 'lucide-react'
import {
  TASK_STATUS_LIST,
  type GroupByMode,
  type Milestone,
  type Project,
  type Section,
  type Task,
  type TaskStatus
} from '@shared/types'
import { getInsertPosition } from '@shared/utils/position'
import { cn } from '@/lib/utils'
import { useAppStore } from '@/store/useAppStore'
import { StatusIcon } from '@/components/shared/StatusIcon'
import { PriorityIcon } from '@/components/shared/PriorityIcon'
import { formatDueDate } from '@/components/shared/formatters'
import {
  Kanban,
  KanbanBoard,
  KanbanColumn,
  KanbanColumnContent,
  KanbanItem,
  KanbanItemHandle,
  KanbanOverlay,
  type KanbanCommitMeta
} from '@/components/reui/kanban'

interface ProjectKanbanBoardProps {
  project: Project
  tasks: Task[]
  sections: Section[]
  milestones: Milestone[]
  groupBy: GroupByMode
}

interface ColumnDef {
  id: string
  label: string
  icon: React.ReactNode
}

function KanbanTaskCard({
  task,
  isOverlay = false
}: {
  task: Task
  isOverlay?: boolean
}): React.ReactElement {
  const activeTaskId = useAppStore((s) => s.activeTaskId)
  const setActiveTaskId = useAppStore((s) => s.setActiveTaskId)
  const openDrawer = useAppStore((s) => s.openDrawer)
  const labels = useAppStore((s) => s.labels)
  const subtasks = useAppStore((s) => s.subtasks)

  const taskLabels = useMemo(
    () => labels.filter((l) => task.labelIds.includes(l.id)),
    [labels, task.labelIds]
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
  const isActive = !isOverlay && activeTaskId === task.id

  const cardBody = (
    <div
      onMouseEnter={() => !isOverlay && setActiveTaskId(task.id)}
      onClick={() => !isOverlay && openDrawer(task.id)}
      className={cn(
        'group cursor-pointer rounded-lg border bg-canvas p-3 transition-colors duration-75 dark:bg-surface',
        isOverlay
          ? 'border-hairline-strong shadow-lg'
          : isActive
            ? 'border-hairline-strong shadow-[0_1px_3px_rgba(15,23,42,0.06)] dark:shadow-none'
            : 'border-hairline shadow-[0_1px_2px_rgba(15,23,42,0.03)] hover:border-hairline-strong dark:shadow-none'
      )}
    >
      {/* Top Row: ID + Priority */}
      <div className="mb-2 flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <StatusIcon status={task.status} className="size-3.5" />
          <span className="font-mono-tabular text-[11.5px] text-ink-muted">
            {task.identifier ?? 'INBOX'}
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          {task.isUpNext && task.status !== 'done' && (
            <Flame className="size-3 text-[#F5A623]" strokeWidth={1.6} />
          )}
          <PriorityIcon priority={task.priority} className="size-3.5" />
        </div>
      </div>

      {/* Title */}
      <p
        className={cn(
          'line-clamp-2 text-[13.5px] font-medium leading-snug text-ink',
          (task.status === 'done' || task.status === 'canceled') &&
            'font-normal text-ink-secondary line-through'
        )}
      >
        {task.title}
      </p>

      {/* Footer Meta: Labels, Subtasks, Due Date */}
      {(taskLabels.length > 0 || subtaskStats.total > 0 || dueInfo) && (
        <div className="mt-3 flex flex-wrap items-center gap-1.5">
          {taskLabels.slice(0, 2).map((label) => (
            <span
              key={label.id}
              className="inline-flex h-5 items-center gap-1.5 rounded-full border border-hairline bg-subtle px-2 text-[11px] text-ink-secondary"
            >
              <span
                className="size-1.5 rounded-full"
                style={{ backgroundColor: label.color }}
              />
              {label.name}
            </span>
          ))}

          {subtaskStats.total > 0 && (
            <span className="inline-flex items-center gap-1 font-mono-tabular text-[11.5px] text-ink-secondary">
              <CheckCircle2 className="size-3 text-ink-muted" strokeWidth={1.5} />
              {subtaskStats.done}/{subtaskStats.total}
            </span>
          )}

          {dueInfo && (
            <span
              className={cn(
                'ml-auto inline-flex items-center gap-1 font-mono-tabular text-[11.5px]',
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
          )}
        </div>
      )}
    </div>
  )

  if (isOverlay) return cardBody

  return (
    <KanbanItemHandle cursor={false} asChild>
      {cardBody}
    </KanbanItemHandle>
  )
}

export function ProjectKanbanBoard({
  project,
  tasks,
  sections,
  milestones,
  groupBy
}: ProjectKanbanBoardProps): React.ReactElement {
  const reorderTask = useAppStore((s) => s.reorderTask)
  const openQuickCreate = useAppStore((s) => s.openQuickCreate)

  const columnDefs = useMemo<ColumnDef[]>(() => {
    if (groupBy === 'status') {
      return TASK_STATUS_LIST.map((s) => ({
        id: s.value,
        label: s.label,
        icon: <StatusIcon status={s.value} />
      }))
    }
    if (groupBy === 'section') {
      return [
        ...sections.map((sec) => ({
          id: sec.id,
          label: sec.name,
          icon: <Layers className="size-3.5 text-ink-secondary" strokeWidth={1.5} />
        })),
        {
          id: '__no_section__',
          label: 'No Section',
          icon: <Layers className="size-3.5 text-ink-muted" strokeWidth={1.5} />
        }
      ]
    }
    return [
      ...milestones.map((m) => ({
        id: m.id,
        label: m.name,
        icon: <Target className="size-3.5 text-ink-secondary" strokeWidth={1.5} />
      })),
      {
        id: '__no_milestone__',
        label: 'No Milestone',
        icon: <Target className="size-3.5 text-ink-muted" strokeWidth={1.5} />
      }
    ]
  }, [groupBy, sections, milestones])

  const derivedColumns = useMemo<Record<string, Task[]>>(() => {
    const map: Record<string, Task[]> = {}
    for (const col of columnDefs) {
      map[col.id] = []
    }
    const sorted = [...tasks].sort((a, b) => a.position - b.position)
    for (const task of sorted) {
      let bucket = ''
      if (groupBy === 'status') {
        bucket = task.status
      } else if (groupBy === 'section') {
        bucket = task.sectionId && map[task.sectionId] ? task.sectionId : '__no_section__'
      } else {
        bucket = task.milestoneId && map[task.milestoneId] ? task.milestoneId : '__no_milestone__'
      }
      if (map[bucket]) {
        map[bucket].push(task)
      }
    }
    return map
  }, [columnDefs, tasks, groupBy])

  const [columns, setColumns] = useState<Record<string, Task[]>>(derivedColumns)

  useEffect(() => {
    setColumns(derivedColumns)
  }, [derivedColumns])

  const taskById = useMemo(() => {
    const map = new Map<string, Task>()
    for (const t of tasks) map.set(t.id, t)
    return map
  }, [tasks])

  const handleCommit = (
    nextColumns: Record<string, Task[]>,
    meta: KanbanCommitMeta<Task>
  ): void => {
    if (meta.kind !== 'item') return
    const targetList = nextColumns[meta.overContainer] ?? []
    const movedTask = targetList[meta.overIndex]
    if (!movedTask) return

    const prevTask = targetList[meta.overIndex - 1]
    const nextTask = targetList[meta.overIndex + 1]
    const nextPosition = getInsertPosition(prevTask?.position, nextTask?.position)

    if (groupBy === 'status') {
      void reorderTask({
        id: movedTask.id,
        position: nextPosition,
        status: meta.overContainer as TaskStatus
      })
    } else if (groupBy === 'section') {
      void reorderTask({
        id: movedTask.id,
        position: nextPosition,
        sectionId: meta.overContainer === '__no_section__' ? null : meta.overContainer
      })
    } else {
      void reorderTask({
        id: movedTask.id,
        position: nextPosition,
        milestoneId: meta.overContainer === '__no_milestone__' ? null : meta.overContainer
      })
    }
  }

  return (
    <div className="flex-1 overflow-x-auto overflow-y-hidden bg-canvas p-4">
      <Kanban
        value={columns}
        onValueChange={setColumns}
        getItemValue={(t) => t.id}
        onValueCommit={handleCommit}
        restoreOnCancel
        className="h-full"
      >
        <KanbanBoard className="flex h-full items-start gap-3 sm:flex sm:grid-cols-none">
          {columnDefs.map((col) => {
            const colTasks = columns[col.id] ?? []
            return (
              <KanbanColumn
                key={col.id}
                value={col.id}
                className="flex max-h-full w-[280px] shrink-0 flex-col rounded-xl border border-hairline bg-panel"
              >
                {/* Column Header */}
                <div className="flex h-10 shrink-0 items-center justify-between px-3">
                  <div className="flex min-w-0 items-center gap-2">
                    {col.icon}
                    <span className="truncate text-[13px] font-medium text-ink">{col.label}</span>
                    <span className="font-mono-tabular text-[11.5px] text-ink-muted">
                      {colTasks.length}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => openQuickCreate(project.id)}
                    title={`New issue in ${col.label}`}
                    className="flex size-6 items-center justify-center rounded-md text-ink-muted transition-colors hover:bg-hover hover:text-ink"
                  >
                    <Plus className="size-3.5" strokeWidth={1.5} />
                  </button>
                </div>

                {/* Column Cards */}
                <KanbanColumnContent
                  value={col.id}
                  className="flex min-h-[120px] flex-1 flex-col gap-2 overflow-y-auto px-2.5 pb-2.5"
                >
                  {colTasks.map((task) => (
                    <KanbanItem
                      key={task.id}
                      value={task.id}
                      className="rounded-lg outline-none"
                    >
                      <KanbanTaskCard task={task} />
                    </KanbanItem>
                  ))}
                  {colTasks.length === 0 && (
                    <div className="flex h-20 items-center justify-center rounded-lg border border-dashed border-hairline text-[12px] text-ink-muted">
                      Drop issue here
                    </div>
                  )}
                </KanbanColumnContent>
              </KanbanColumn>
            )
          })}
        </KanbanBoard>

        <KanbanOverlay>
          {({ value }) => {
            const t = taskById.get(String(value))
            return t ? <KanbanTaskCard task={t} isOverlay /> : null
          }}
        </KanbanOverlay>
      </Kanban>
    </div>
  )
}
