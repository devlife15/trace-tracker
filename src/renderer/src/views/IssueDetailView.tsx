import { useEffect, useMemo, useState } from 'react'
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Box,
  Calendar,
  ChevronRight,
  Copy,
  Flame,
  GitBranch,
  Inbox,
  Layers,
  Tag,
  Target,
  Trash2
} from 'lucide-react'
import { toast } from 'sonner'
import { generateBranchSlug } from '@shared/utils/branch-slug'
import { cn } from '@/lib/utils'
import { useAppStore } from '@/store/useAppStore'
import { StatusIcon, getStatusLabel } from '@/components/shared/StatusIcon'
import { PriorityIcon, getPriorityLabel } from '@/components/shared/PriorityIcon'
import { formatDueDate, formatRelativeTime } from '@/components/shared/formatters'
import {
  DueDatePickerPopover,
  LabelsPickerPopover,
  MilestonePickerPopover,
  MoveProjectSectionPopover,
  PriorityPickerPopover,
  StatusPickerPopover
} from '@/components/issues/TriagePopovers'
import { TiptapEditor } from '@/components/drawer/TiptapEditor'
import { SubtaskList } from '@/components/drawer/SubtaskList'

export function IssueDetailView(): React.ReactElement | null {
  const drawerTaskId = useAppStore((s) => s.drawerTaskId)
  const visibleTaskIds = useAppStore((s) => s.visibleTaskIds)
  const closeDrawer = useAppStore((s) => s.closeDrawer)
  const openDrawer = useAppStore((s) => s.openDrawer)
  const setView = useAppStore((s) => s.setView)
  const openProject = useAppStore((s) => s.openProject)

  const tasks = useAppStore((s) => s.tasks)
  const projects = useAppStore((s) => s.projects)
  const sections = useAppStore((s) => s.sections)
  const milestones = useAppStore((s) => s.milestones)
  const labels = useAppStore((s) => s.labels)
  const updateTask = useAppStore((s) => s.updateTask)
  const deleteTask = useAppStore((s) => s.deleteTask)

  const task = useMemo(
    () => (drawerTaskId ? tasks.find((t) => t.id === drawerTaskId) ?? null : null),
    [tasks, drawerTaskId]
  )

  const [titleDraft, setTitleDraft] = useState('')
  const [statusOpen, setStatusOpen] = useState(false)
  const [priorityOpen, setPriorityOpen] = useState(false)
  const [labelsOpen, setLabelsOpen] = useState(false)
  const [milestoneOpen, setMilestoneOpen] = useState(false)
  const [moveOpen, setMoveOpen] = useState(false)
  const [dueOpen, setDueOpen] = useState(false)

  useEffect(() => {
    setTitleDraft(task?.title ?? '')
  }, [task?.id, task?.title])

  const project = useMemo(
    () => (task?.projectId ? projects.find((p) => p.id === task.projectId) ?? null : null),
    [projects, task?.projectId]
  )

  const section = useMemo(
    () => (task?.sectionId ? sections.find((s) => s.id === task.sectionId) ?? null : null),
    [sections, task?.sectionId]
  )

  const milestone = useMemo(
    () => (task?.milestoneId ? milestones.find((m) => m.id === task.milestoneId) ?? null : null),
    [milestones, task?.milestoneId]
  )

  const taskLabels = useMemo(
    () => (task ? labels.filter((l) => task.labelIds.includes(l.id)) : []),
    [labels, task]
  )

  const branchSlug = useMemo(
    () => (task ? generateBranchSlug(task, taskLabels) : ''),
    [task, taskLabels]
  )

  const dueInfo = useMemo(() => formatDueDate(task?.dueDate ?? null), [task?.dueDate])

  const navIndex = useMemo(
    () => (task ? visibleTaskIds.indexOf(task.id) : -1),
    [visibleTaskIds, task]
  )
  const hasPrev = navIndex > 0
  const hasNext = navIndex >= 0 && navIndex < visibleTaskIds.length - 1

  if (!task) return null

  const commitTitle = (): void => {
    const trimmed = titleDraft.trim()
    if (trimmed && trimmed !== task.title) {
      void updateTask({ id: task.id, title: trimmed }, { recordUndo: false })
    } else {
      setTitleDraft(task.title)
    }
  }

  const handleCopyBranch = async (): Promise<void> => {
    if (!branchSlug) return
    await window.api.system.copyText(branchSlug)
    toast.success(`Copied branch: ${branchSlug}`)
  }

  const handleCopyId = async (): Promise<void> => {
    const text = task.identifier ?? task.title
    await window.api.system.copyText(text)
    toast.success(`Copied ${text}`)
  }

  return (
    <div className="flex h-full flex-col bg-canvas">
      {/* 48px Top Breadcrumb Bar */}
      <div className="flex h-12 shrink-0 items-center justify-between border-b border-hairline px-6">
        <div className="flex min-w-0 items-center gap-2 text-[13px]">
          <button
            type="button"
            onClick={closeDrawer}
            title="Back (Esc)"
            className="flex size-7 shrink-0 items-center justify-center rounded-md text-ink-secondary transition-colors hover:bg-hover hover:text-ink"
          >
            <ArrowLeft className="size-3.5" strokeWidth={1.6} />
          </button>

          {project ? (
            <>
              <button
                type="button"
                onClick={() => setView('radar')}
                className="shrink-0 text-ink-secondary transition-colors hover:text-ink"
              >
                Projects
              </button>
              <ChevronRight className="size-3.5 shrink-0 text-ink-muted" strokeWidth={1.5} />
              <button
                type="button"
                onClick={() => openProject(project.id, 'issues')}
                className="flex shrink-0 items-center gap-1.5 text-ink-secondary transition-colors hover:text-ink"
              >
                <span
                  className="flex size-4 items-center justify-center rounded"
                  style={{ backgroundColor: `${project.color}1C`, color: project.color }}
                >
                  <Box className="size-3" strokeWidth={1.8} />
                </span>
                <span>{project.name}</span>
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => setView('inbox')}
              className="flex shrink-0 items-center gap-1.5 text-ink-secondary transition-colors hover:text-ink"
            >
              <Inbox className="size-3.5" strokeWidth={1.5} />
              <span>Inbox</span>
            </button>
          )}

          <ChevronRight className="size-3.5 shrink-0 text-ink-muted" strokeWidth={1.5} />

          <span className="shrink-0 font-mono-tabular text-[12.5px] text-ink-secondary">
            {task.identifier ?? 'INBOX'}
          </span>
          <span className="truncate font-medium text-ink">{task.title}</span>
        </div>

        {/* Right: Prev / Next + Delete */}
        <div className="flex shrink-0 items-center gap-2">
          {navIndex >= 0 && visibleTaskIds.length > 1 && (
            <div className="flex items-center gap-1">
              <span className="mr-1 font-mono-tabular text-[12px] text-ink-muted">
                {navIndex + 1} / {visibleTaskIds.length}
              </span>
              <button
                type="button"
                disabled={!hasNext}
                onClick={() => hasNext && openDrawer(visibleTaskIds[navIndex + 1])}
                title="Next issue"
                className="flex size-7 items-center justify-center rounded-md text-ink-secondary transition-colors hover:bg-hover hover:text-ink disabled:opacity-30"
              >
                <ArrowDown className="size-3.5" strokeWidth={1.5} />
              </button>
              <button
                type="button"
                disabled={!hasPrev}
                onClick={() => hasPrev && openDrawer(visibleTaskIds[navIndex - 1])}
                title="Previous issue"
                className="flex size-7 items-center justify-center rounded-md text-ink-secondary transition-colors hover:bg-hover hover:text-ink disabled:opacity-30"
              >
                <ArrowUp className="size-3.5" strokeWidth={1.5} />
              </button>
              <span className="mx-1 h-4 w-px bg-hairline" />
            </div>
          )}

          <button
            type="button"
            onClick={() => void deleteTask(task.id)}
            title="Delete issue (Backspace)"
            className="flex size-7 items-center justify-center rounded-md text-ink-secondary transition-colors hover:bg-[#E5484D]/12 hover:text-[#E5484D]"
          >
            <Trash2 className="size-3.5" strokeWidth={1.5} />
          </button>
        </div>
      </div>

      {/* Main Calm Centered Two-Column Content */}
      <div className="flex-1 overflow-y-auto">
        {/* Top-right floating quick action pills */}
        <div className="flex items-center justify-end gap-1.5 px-6 pt-3">
          <button
            type="button"
            onClick={() => void handleCopyId()}
            title={`Copy Issue ID (Shift+C): ${task.identifier ?? 'INBOX'}`}
            className="flex size-7 items-center justify-center rounded-full border border-hairline bg-canvas text-ink-secondary transition-colors hover:bg-hover hover:text-ink"
          >
            <Copy className="size-3.5" strokeWidth={1.5} />
          </button>
          <button
            type="button"
            onClick={() => void handleCopyBranch()}
            title={`Copy Git branch slug (B): ${branchSlug}`}
            className="flex size-7 items-center justify-center rounded-full border border-hairline bg-canvas text-ink-secondary transition-colors hover:bg-hover hover:text-ink"
          >
            <GitBranch className="size-3.5" strokeWidth={1.5} />
          </button>
          <button
            type="button"
            onClick={() =>
              void updateTask(
                { id: task.id, isUpNext: !task.isUpNext },
                { undoLabel: task.isUpNext ? 'Removed from Up Next' : 'Added to Up Next' }
              )
            }
            title={task.isUpNext ? 'Remove from Up Next' : 'Add to Up Next'}
            className={cn(
              'flex size-7 items-center justify-center rounded-full border transition-colors',
              task.isUpNext
                ? 'border-[#F5A623]/40 bg-[#F5A623]/12 text-[#F5A623]'
                : 'border-hairline bg-canvas text-ink-secondary hover:bg-hover hover:text-ink'
            )}
          >
            <Flame className="size-3.5" strokeWidth={1.5} />
          </button>
        </div>

        <div className="mx-auto flex w-full max-w-[1040px] items-start gap-16 px-10 pt-4 pb-12">
          {/* Left Calm Writing Column */}
          <div className="min-w-0 flex-1 space-y-6">
            {/* Editable 22px Title */}
            <input
              type="text"
              value={titleDraft}
              onChange={(e) => setTitleDraft(e.target.value)}
              onBlur={commitTitle}
              onKeyDown={(e) => {
                if (e.key === 'Enter') e.currentTarget.blur()
              }}
              placeholder="Issue title"
              className="w-full bg-transparent text-[22px] font-semibold tracking-[-0.02em] text-ink placeholder:text-ink-muted focus:outline-none"
            />

            {/* Borderless Tiptap Rich-Text Markdown Editor */}
            <TiptapEditor
              taskId={task.id}
              value={task.descriptionMd}
              borderless
              placeholder="Add description... (Markdown shortcuts & Ctrl+V screenshot paste)"
              onChange={(md) =>
                void updateTask({ id: task.id, descriptionMd: md }, { recordUndo: false })
              }
            />

            {/* Sub-tasks Section */}
            <div className="mt-4 border-t border-hairline pt-7">
              <SubtaskList taskId={task.id} />
            </div>
          </div>

          {/* Right Clean Properties Column (paired closely beside content) */}
          <aside className="flex w-[240px] shrink-0 flex-col gap-6 pt-1">
            {/* Properties */}
            <div className="space-y-1">
              <div className="mb-2 px-2 text-[12px] font-medium text-ink-muted">Properties</div>

              <StatusPickerPopover task={task} open={statusOpen} onOpenChange={setStatusOpen}>
                <button
                  type="button"
                  className="flex h-8 w-full items-center gap-2.5 rounded-md px-2 text-left text-[13px] text-ink transition-colors hover:bg-hover"
                >
                  <StatusIcon status={task.status} />
                  <span>{getStatusLabel(task.status)}</span>
                </button>
              </StatusPickerPopover>

              <PriorityPickerPopover
                task={task}
                open={priorityOpen}
                onOpenChange={setPriorityOpen}
              >
                <button
                  type="button"
                  className="flex h-8 w-full items-center gap-2.5 rounded-md px-2 text-left text-[13px] text-ink transition-colors hover:bg-hover"
                >
                  <PriorityIcon priority={task.priority} />
                  <span className={task.priority === 0 ? 'text-ink-secondary' : 'text-ink'}>
                    {task.priority === 0 ? 'Set priority' : getPriorityLabel(task.priority)}
                  </span>
                </button>
              </PriorityPickerPopover>

              <DueDatePickerPopover task={task} open={dueOpen} onOpenChange={setDueOpen}>
                <button
                  type="button"
                  className="flex h-8 w-full items-center gap-2.5 rounded-md px-2 text-left text-[13px] transition-colors hover:bg-hover"
                >
                  <Calendar className="size-3.5 text-ink-muted" strokeWidth={1.5} />
                  <span
                    className={cn(
                      dueInfo?.isOverdue && task.status !== 'done'
                        ? 'text-[#E5484D]'
                        : dueInfo
                          ? 'font-mono-tabular text-ink'
                          : 'text-ink-secondary'
                    )}
                  >
                    {dueInfo?.label ?? 'Set due date'}
                  </span>
                </button>
              </DueDatePickerPopover>

              <button
                type="button"
                onClick={() =>
                  void updateTask(
                    { id: task.id, isUpNext: !task.isUpNext },
                    { undoLabel: task.isUpNext ? 'Removed from Up Next' : 'Added to Up Next' }
                  )
                }
                className="flex h-8 w-full items-center gap-2.5 rounded-md px-2 text-left text-[13px] transition-colors hover:bg-hover"
              >
                <Flame
                  className={cn('size-3.5', task.isUpNext ? 'text-[#F5A623]' : 'text-ink-muted')}
                  strokeWidth={1.5}
                />
                <span className={task.isUpNext ? 'text-ink' : 'text-ink-secondary'}>
                  {task.isUpNext ? 'In Up Next queue' : 'Add to Up Next'}
                </span>
              </button>
            </div>

            {/* Labels */}
            <div className="space-y-1.5">
              <div className="px-2 text-[12px] font-medium text-ink-muted">Labels</div>
              <LabelsPickerPopover task={task} open={labelsOpen} onOpenChange={setLabelsOpen}>
                <button
                  type="button"
                  className="flex min-h-8 w-full flex-wrap items-center gap-1.5 rounded-md px-2 py-1 text-left text-[13px] text-ink-secondary transition-colors hover:bg-hover hover:text-ink"
                >
                  {taskLabels.length === 0 ? (
                    <span className="flex items-center gap-2.5">
                      <Tag className="size-3.5 text-ink-muted" strokeWidth={1.5} />
                      <span>Add label</span>
                    </span>
                  ) : (
                    taskLabels.map((l) => (
                      <span
                        key={l.id}
                        className="inline-flex h-6 items-center gap-1.5 rounded-full border border-hairline bg-canvas px-2.5 text-[11.5px] text-ink"
                      >
                        <span
                          className="size-1.5 rounded-full"
                          style={{ backgroundColor: l.color }}
                        />
                        {l.name}
                      </span>
                    ))
                  )}
                </button>
              </LabelsPickerPopover>
            </div>

            {/* Project, Section & Milestone */}
            <div className="space-y-1">
              <div className="mb-2 px-2 text-[12px] font-medium text-ink-muted">Project</div>

              <MoveProjectSectionPopover task={task} open={moveOpen} onOpenChange={setMoveOpen}>
                <button
                  type="button"
                  className="flex h-8 w-full items-center gap-2.5 rounded-md px-2 text-left text-[13px] text-ink transition-colors hover:bg-hover"
                >
                  {project ? (
                    <>
                      <span
                        className="flex size-4 shrink-0 items-center justify-center rounded"
                        style={{ backgroundColor: `${project.color}1C`, color: project.color }}
                      >
                        <Box className="size-3" strokeWidth={1.8} />
                      </span>
                      <span className="truncate">{project.name}</span>
                    </>
                  ) : (
                    <>
                      <Inbox className="size-3.5 text-ink-muted" strokeWidth={1.5} />
                      <span className="text-ink-secondary">Inbox (Move to project)</span>
                    </>
                  )}
                </button>
              </MoveProjectSectionPopover>

              {section && (
                <MoveProjectSectionPopover task={task}>
                  <button
                    type="button"
                    className="flex h-8 w-full items-center gap-2.5 rounded-md px-2 text-left text-[13px] text-ink-secondary transition-colors hover:bg-hover hover:text-ink"
                  >
                    <Layers className="size-3.5 text-ink-muted" strokeWidth={1.5} />
                    <span className="truncate">{section.name}</span>
                  </button>
                </MoveProjectSectionPopover>
              )}

              <MilestonePickerPopover
                task={task}
                open={milestoneOpen}
                onOpenChange={setMilestoneOpen}
              >
                <button
                  type="button"
                  className="flex h-8 w-full items-center gap-2.5 rounded-md px-2 text-left text-[13px] transition-colors hover:bg-hover"
                >
                  <Target className="size-3.5 text-ink-muted" strokeWidth={1.5} />
                  <span className={milestone ? 'truncate text-ink' : 'text-ink-secondary'}>
                    {milestone?.name ?? 'Add milestone'}
                  </span>
                </button>
              </MilestonePickerPopover>
            </div>

            {/* Git Branch Slug */}
            <div className="space-y-2 border-t border-hairline pt-4">
              <div className="px-2 text-[11.5px] font-medium text-ink-muted">Git branch</div>
              <button
                type="button"
                onClick={() => void handleCopyBranch()}
                title="Click to copy branch slug (B)"
                className="flex w-full items-center gap-2 rounded-md border border-hairline bg-subtle px-2.5 py-1.5 text-left font-mono-tabular text-[11.5px] text-ink-secondary transition-colors hover:border-hairline-strong hover:text-ink"
              >
                <GitBranch className="size-3.5 shrink-0 text-[#5E6AD2]" strokeWidth={1.5} />
                <span className="truncate">{branchSlug}</span>
              </button>
              <div className="px-2 text-[11px] text-ink-muted">
                Updated {formatRelativeTime(task.updatedAt)}
              </div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  )
}
