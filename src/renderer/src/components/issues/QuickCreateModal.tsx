import { useEffect, useMemo, useRef, useState } from 'react'
import {
  Box,
  Check,
  ChevronRight,
  Flame,
  Inbox,
  Layers,
  Maximize2,
  Minimize2,
  Tag,
  Target,
  X
} from 'lucide-react'
import {
  TASK_PRIORITY_LIST,
  TASK_STATUS_LIST,
  type TaskPriority,
  type TaskStatus
} from '@shared/types'
import { cn } from '@/lib/utils'
import { useAppStore } from '@/store/useAppStore'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { StatusIcon, getStatusLabel } from '@/components/shared/StatusIcon'
import { PriorityIcon, getPriorityLabel } from '@/components/shared/PriorityIcon'

export function QuickCreateModal(): React.ReactElement {
  const open = useAppStore((s) => s.quickCreateOpen)
  const defaultProjectId = useAppStore((s) => s.quickCreateProjectId)
  const closeQuickCreate = useAppStore((s) => s.closeQuickCreate)
  const projects = useAppStore((s) => s.projects)
  const sections = useAppStore((s) => s.sections)
  const milestones = useAppStore((s) => s.milestones)
  const labels = useAppStore((s) => s.labels)
  const createTask = useAppStore((s) => s.createTask)

  const [title, setTitle] = useState('')
  const [descriptionMd, setDescriptionMd] = useState('')
  const [projectId, setProjectId] = useState<string | null>(defaultProjectId)
  const [status, setStatus] = useState<TaskStatus>('todo')
  const [priority, setPriority] = useState<TaskPriority>(0)
  const [sectionId, setSectionId] = useState<string | null>(null)
  const [milestoneId, setMilestoneId] = useState<string | null>(null)
  const [labelIds, setLabelIds] = useState<string[]>([])
  const [isUpNext, setIsUpNext] = useState(false)
  const [createMore, setCreateMore] = useState(false)
  const [expanded, setExpanded] = useState(false)

  const [statusOpen, setStatusOpen] = useState(false)
  const [priorityOpen, setPriorityOpen] = useState(false)
  const [projectOpen, setProjectOpen] = useState(false)
  const [labelsOpen, setLabelsOpen] = useState(false)
  const [milestoneOpen, setMilestoneOpen] = useState(false)
  const [sectionOpen, setSectionOpen] = useState(false)

  const titleRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (open) {
      setProjectId(defaultProjectId)
      setSectionId(null)
      setMilestoneId(null)
      setStatus('todo')
      setPriority(0)
      setLabelIds([])
      setIsUpNext(false)
      setExpanded(false)
      setTitle('')
      setDescriptionMd('')
      requestAnimationFrame(() => titleRef.current?.focus())
    }
  }, [open, defaultProjectId])

  const selectedProject = useMemo(
    () => (projectId ? projects.find((p) => p.id === projectId) ?? null : null),
    [projects, projectId]
  )

  const projectSections = useMemo(
    () => (projectId ? sections.filter((s) => s.projectId === projectId) : []),
    [sections, projectId]
  )

  const projectMilestones = useMemo(
    () => (projectId ? milestones.filter((m) => m.projectId === projectId) : []),
    [milestones, projectId]
  )

  const selectedSection = useMemo(
    () => (sectionId ? projectSections.find((s) => s.id === sectionId) ?? null : null),
    [projectSections, sectionId]
  )

  const selectedMilestone = useMemo(
    () => (milestoneId ? projectMilestones.find((m) => m.id === milestoneId) ?? null : null),
    [projectMilestones, milestoneId]
  )

  const selectedLabels = useMemo(
    () => labels.filter((l) => labelIds.includes(l.id)),
    [labels, labelIds]
  )

  const handleSubmit = async (e?: React.FormEvent): Promise<void> => {
    e?.preventDefault()
    if (!title.trim()) return

    const created = await createTask({
      title: title.trim(),
      descriptionMd,
      projectId,
      sectionId: projectId ? sectionId : null,
      milestoneId: projectId ? milestoneId : null,
      status,
      priority,
      isUpNext,
      labelIds
    })

    if (created) {
      if (createMore) {
        setTitle('')
        setDescriptionMd('')
        titleRef.current?.focus()
      } else {
        closeQuickCreate()
      }
    }
  }

  const toggleLabel = (id: string): void => {
    setLabelIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]))
  }

  const pillCls =
    'inline-flex h-7 items-center gap-1.5 rounded-full border border-hairline bg-canvas px-2.5 text-[12px] text-ink-secondary transition-colors duration-100 hover:border-hairline-strong hover:bg-hover hover:text-ink'

  return (
    <Dialog open={open} onOpenChange={(o) => !o && closeQuickCreate()}>
      <DialogContent
        showCloseButton={false}
        className={cn(
          'gap-0 overflow-hidden rounded-xl border border-hairline bg-surface p-0 text-ink shadow-xl transition-[max-width] duration-150',
          expanded ? 'max-w-[780px] sm:max-w-[780px]' : 'max-w-[660px] sm:max-w-[660px]'
        )}
      >
        <DialogHeader className="sr-only">
          <DialogTitle>New Issue</DialogTitle>
        </DialogHeader>

        <form
          onSubmit={(e) => void handleSubmit(e)}
          onKeyDown={(e) => {
            if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
              e.preventDefault()
              void handleSubmit()
            }
          }}
        >
          {/* Airy Header Bar (no harsh divider) */}
          <div className="flex items-center justify-between px-5 pt-4 pb-2">
            <div className="flex items-center gap-1.5 text-[12.5px]">
              <Popover open={projectOpen} onOpenChange={setProjectOpen}>
                <PopoverTrigger asChild>
                  <button
                    type="button"
                    className="inline-flex h-6 items-center gap-1.5 rounded-md border border-hairline bg-subtle px-2 font-medium text-ink transition-colors hover:border-hairline-strong hover:bg-hover"
                  >
                    {selectedProject ? (
                      <>
                        <span
                          className="flex size-3.5 items-center justify-center rounded"
                          style={{
                            backgroundColor: `${selectedProject.color}22`,
                            color: selectedProject.color
                          }}
                        >
                          <Box className="size-2.5" strokeWidth={2} />
                        </span>
                        <span className="font-mono-tabular text-[11.5px]">
                          {selectedProject.key}
                        </span>
                      </>
                    ) : (
                      <>
                        <Inbox className="size-3 text-ink-muted" strokeWidth={1.6} />
                        <span className="text-[11.5px]">Inbox</span>
                      </>
                    )}
                  </button>
                </PopoverTrigger>
                <PopoverContent
                  align="start"
                  sideOffset={6}
                  className="w-[220px] border border-hairline-strong bg-surface p-1 text-ink shadow-lg"
                >
                  <button
                    type="button"
                    onClick={() => {
                      setProjectId(null)
                      setSectionId(null)
                      setMilestoneId(null)
                      setProjectOpen(false)
                    }}
                    className={cn(
                      'flex h-7 w-full items-center justify-between rounded px-2 text-[12.5px] transition-colors hover:bg-hover',
                      projectId === null && 'bg-hover font-medium'
                    )}
                  >
                    <span className="flex items-center gap-2">
                      <Inbox className="size-3.5 text-ink-muted" strokeWidth={1.5} />
                      <span>Inbox</span>
                    </span>
                    {projectId === null && <Check className="size-3.5 text-[#5E6AD2]" />}
                  </button>
                  {projects.map((p) => {
                    const active = projectId === p.id
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => {
                          setProjectId(p.id)
                          setSectionId(null)
                          setMilestoneId(null)
                          setProjectOpen(false)
                        }}
                        className={cn(
                          'flex h-7 w-full items-center justify-between rounded px-2 text-[12.5px] transition-colors hover:bg-hover',
                          active && 'bg-hover font-medium'
                        )}
                      >
                        <span className="flex min-w-0 items-center gap-2">
                          <span
                            className="size-2 shrink-0 rounded-full"
                            style={{ backgroundColor: p.color }}
                          />
                          <span className="truncate">{p.name}</span>
                        </span>
                        {active && <Check className="size-3.5 shrink-0 text-[#5E6AD2]" />}
                      </button>
                    )
                  })}
                </PopoverContent>
              </Popover>

              <ChevronRight className="size-3.5 text-ink-muted" strokeWidth={1.5} />
              <span className="text-ink-secondary">New issue</span>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setExpanded((v) => !v)}
                title={expanded ? 'Collapse modal' : 'Expand modal'}
                className="flex size-7 items-center justify-center rounded-md text-ink-muted transition-colors hover:bg-hover hover:text-ink"
              >
                {expanded ? (
                  <Minimize2 className="size-3.5" strokeWidth={1.5} />
                ) : (
                  <Maximize2 className="size-3.5" strokeWidth={1.5} />
                )}
              </button>
              <button
                type="button"
                onClick={closeQuickCreate}
                title="Close (Esc)"
                className="flex size-7 items-center justify-center rounded-md text-ink-muted transition-colors hover:bg-hover hover:text-ink"
              >
                <X className="size-4" strokeWidth={1.5} />
              </button>
            </div>
          </div>

          {/* Spacious Title & Description */}
          <div className="space-y-2 px-5 pt-2 pb-5">
            <input
              ref={titleRef}
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Issue title"
              className="w-full bg-transparent text-[18px] font-medium tracking-[-0.015em] text-ink placeholder:text-ink-muted/70 focus:outline-none"
            />
            <textarea
              value={descriptionMd}
              onChange={(e) => setDescriptionMd(e.target.value)}
              placeholder="Add description..."
              rows={expanded ? 7 : 3}
              className="w-full resize-none bg-transparent text-[14px] leading-relaxed text-ink placeholder:text-ink-muted/70 focus:outline-none"
            />
          </div>

          {/* Premium Pill Property Strip */}
          <div className="flex flex-wrap items-center gap-1.5 px-5 pb-4">
            {/* Status Pill */}
            <Popover open={statusOpen} onOpenChange={setStatusOpen}>
              <PopoverTrigger asChild>
                <button type="button" className={cn(pillCls, 'text-ink')}>
                  <StatusIcon status={status} />
                  <span>{getStatusLabel(status)}</span>
                </button>
              </PopoverTrigger>
              <PopoverContent
                align="start"
                sideOffset={6}
                className="w-[180px] border border-hairline-strong bg-surface p-1 text-ink shadow-lg"
              >
                {TASK_STATUS_LIST.map((item) => (
                  <button
                    key={item.value}
                    type="button"
                    onClick={() => {
                      setStatus(item.value)
                      setStatusOpen(false)
                    }}
                    className={cn(
                      'flex h-7 w-full items-center justify-between rounded px-2 text-[12.5px] transition-colors hover:bg-hover',
                      status === item.value && 'bg-hover font-medium'
                    )}
                  >
                    <span className="flex items-center gap-2">
                      <StatusIcon status={item.value} />
                      <span>{item.label}</span>
                    </span>
                    {status === item.value && <Check className="size-3.5 text-[#5E6AD2]" />}
                  </button>
                ))}
              </PopoverContent>
            </Popover>

            {/* Priority Pill */}
            <Popover open={priorityOpen} onOpenChange={setPriorityOpen}>
              <PopoverTrigger asChild>
                <button
                  type="button"
                  className={cn(pillCls, priority > 0 && 'text-ink')}
                >
                  <PriorityIcon priority={priority} />
                  <span>{priority === 0 ? 'Priority' : getPriorityLabel(priority)}</span>
                </button>
              </PopoverTrigger>
              <PopoverContent
                align="start"
                sideOffset={6}
                className="w-[180px] border border-hairline-strong bg-surface p-1 text-ink shadow-lg"
              >
                {TASK_PRIORITY_LIST.map((item) => (
                  <button
                    key={item.value}
                    type="button"
                    onClick={() => {
                      setPriority(item.value)
                      setPriorityOpen(false)
                    }}
                    className={cn(
                      'flex h-7 w-full items-center justify-between rounded px-2 text-[12.5px] transition-colors hover:bg-hover',
                      priority === item.value && 'bg-hover font-medium'
                    )}
                  >
                    <span className="flex items-center gap-2">
                      <PriorityIcon priority={item.value} />
                      <span>{item.label}</span>
                    </span>
                    {priority === item.value && <Check className="size-3.5 text-[#5E6AD2]" />}
                  </button>
                ))}
              </PopoverContent>
            </Popover>

            {/* Project Pill */}
            <button
              type="button"
              onClick={() => setProjectOpen(true)}
              className={cn(pillCls, selectedProject && 'text-ink')}
            >
              {selectedProject ? (
                <>
                  <span
                    className="size-2 rounded-full"
                    style={{ backgroundColor: selectedProject.color }}
                  />
                  <span>{selectedProject.name}</span>
                </>
              ) : (
                <>
                  <Inbox className="size-3 text-ink-muted" strokeWidth={1.5} />
                  <span>Inbox</span>
                </>
              )}
            </button>

            {/* Labels Pill */}
            <Popover open={labelsOpen} onOpenChange={setLabelsOpen}>
              <PopoverTrigger asChild>
                <button
                  type="button"
                  className={cn(pillCls, selectedLabels.length > 0 && 'text-ink')}
                >
                  {selectedLabels.length === 0 ? (
                    <>
                      <Tag className="size-3 text-ink-muted" strokeWidth={1.5} />
                      <span>Labels</span>
                    </>
                  ) : (
                    <>
                      <span className="flex items-center -space-x-0.5">
                        {selectedLabels.slice(0, 3).map((l) => (
                          <span
                            key={l.id}
                            className="size-2 rounded-full ring-1 ring-canvas"
                            style={{ backgroundColor: l.color }}
                          />
                        ))}
                      </span>
                      <span>
                        {selectedLabels.length === 1
                          ? selectedLabels[0].name
                          : `${selectedLabels.length} labels`}
                      </span>
                    </>
                  )}
                </button>
              </PopoverTrigger>
              <PopoverContent
                align="start"
                sideOffset={6}
                className="w-[200px] border border-hairline-strong bg-surface p-1 text-ink shadow-lg"
              >
                {labels.map((label) => {
                  const checked = labelIds.includes(label.id)
                  return (
                    <button
                      key={label.id}
                      type="button"
                      onClick={() => toggleLabel(label.id)}
                      className={cn(
                        'flex h-7 w-full items-center justify-between rounded px-2 text-[12.5px] transition-colors hover:bg-hover',
                        checked && 'bg-hover font-medium'
                      )}
                    >
                      <span className="flex items-center gap-2 truncate">
                        <span
                          className="size-2 rounded-full"
                          style={{ backgroundColor: label.color }}
                        />
                        <span className="truncate">{label.name}</span>
                      </span>
                      {checked && <Check className="size-3.5 text-[#5E6AD2]" />}
                    </button>
                  )
                })}
              </PopoverContent>
            </Popover>

            {/* Section Pill (only if project has sections) */}
            {projectSections.length > 0 && (
              <Popover open={sectionOpen} onOpenChange={setSectionOpen}>
                <PopoverTrigger asChild>
                  <button
                    type="button"
                    className={cn(pillCls, selectedSection && 'text-ink')}
                  >
                    <Layers className="size-3 text-ink-muted" strokeWidth={1.5} />
                    <span>{selectedSection?.name ?? 'Section'}</span>
                  </button>
                </PopoverTrigger>
                <PopoverContent
                  align="start"
                  sideOffset={6}
                  className="w-[190px] border border-hairline-strong bg-surface p-1 text-ink shadow-lg"
                >
                  <button
                    type="button"
                    onClick={() => {
                      setSectionId(null)
                      setSectionOpen(false)
                    }}
                    className={cn(
                      'flex h-7 w-full items-center justify-between rounded px-2 text-[12.5px] text-ink-secondary hover:bg-hover',
                      sectionId === null && 'bg-hover text-ink'
                    )}
                  >
                    <span>No section</span>
                    {sectionId === null && <Check className="size-3.5 text-[#5E6AD2]" />}
                  </button>
                  {projectSections.map((sec) => (
                    <button
                      key={sec.id}
                      type="button"
                      onClick={() => {
                        setSectionId(sec.id)
                        setSectionOpen(false)
                      }}
                      className={cn(
                        'flex h-7 w-full items-center justify-between rounded px-2 text-[12.5px] hover:bg-hover',
                        sectionId === sec.id && 'bg-hover font-medium'
                      )}
                    >
                      <span className="truncate">{sec.name}</span>
                      {sectionId === sec.id && <Check className="size-3.5 text-[#5E6AD2]" />}
                    </button>
                  ))}
                </PopoverContent>
              </Popover>
            )}

            {/* Milestone Pill (only if project has milestones) */}
            {projectMilestones.length > 0 && (
              <Popover open={milestoneOpen} onOpenChange={setMilestoneOpen}>
                <PopoverTrigger asChild>
                  <button
                    type="button"
                    className={cn(pillCls, selectedMilestone && 'text-ink')}
                  >
                    <Target className="size-3 text-ink-muted" strokeWidth={1.5} />
                    <span>{selectedMilestone?.name ?? 'Milestone'}</span>
                  </button>
                </PopoverTrigger>
                <PopoverContent
                  align="start"
                  sideOffset={6}
                  className="w-[200px] border border-hairline-strong bg-surface p-1 text-ink shadow-lg"
                >
                  <button
                    type="button"
                    onClick={() => {
                      setMilestoneId(null)
                      setMilestoneOpen(false)
                    }}
                    className={cn(
                      'flex h-7 w-full items-center justify-between rounded px-2 text-[12.5px] text-ink-secondary hover:bg-hover',
                      milestoneId === null && 'bg-hover text-ink'
                    )}
                  >
                    <span>No milestone</span>
                    {milestoneId === null && <Check className="size-3.5 text-[#5E6AD2]" />}
                  </button>
                  {projectMilestones.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => {
                        setMilestoneId(m.id)
                        setMilestoneOpen(false)
                      }}
                      className={cn(
                        'flex h-7 w-full items-center justify-between rounded px-2 text-[12.5px] hover:bg-hover',
                        milestoneId === m.id && 'bg-hover font-medium'
                      )}
                    >
                      <span className="truncate">{m.name}</span>
                      {milestoneId === m.id && <Check className="size-3.5 text-[#5E6AD2]" />}
                    </button>
                  ))}
                </PopoverContent>
              </Popover>
            )}

            {/* Up Next Toggle Pill */}
            <button
              type="button"
              onClick={() => setIsUpNext((v) => !v)}
              className={cn(
                pillCls,
                isUpNext && 'border-[#F5A623]/40 bg-[#F5A623]/12 text-[#F5A623] hover:text-[#F5A623]'
              )}
            >
              <Flame className="size-3" strokeWidth={1.6} />
              <span>Up Next</span>
            </button>
          </div>

          {/* Clean Footer with Toggle Switch + Create Issue */}
          <div className="flex items-center justify-between border-t border-hairline px-5 py-3">
            <span className="font-mono-tabular text-[11px] text-ink-muted">Ctrl+Enter to save</span>

            <div className="flex items-center gap-3.5">
              <button
                type="button"
                role="switch"
                aria-checked={createMore}
                onClick={() => setCreateMore((v) => !v)}
                className="flex items-center gap-2 text-[12.5px] text-ink-secondary transition-colors hover:text-ink"
              >
                <span
                  className={cn(
                    'relative inline-flex h-4 w-7 shrink-0 items-center rounded-full transition-colors duration-150',
                    createMore ? 'bg-[#5E6AD2]' : 'bg-active'
                  )}
                >
                  <span
                    className={cn(
                      'inline-block size-3 rounded-full bg-white shadow-xs transition-transform duration-150',
                      createMore ? 'translate-x-3.5' : 'translate-x-0.5'
                    )}
                  />
                </span>
                <span>Create more</span>
              </button>

              <button
                type="submit"
                disabled={!title.trim()}
                className="h-8 rounded-md bg-[#5E6AD2] px-3.5 text-[12.5px] font-medium text-white shadow-xs transition-opacity duration-100 hover:bg-[#5E6AD2]/90 disabled:opacity-40"
              >
                Create issue
              </button>
            </div>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
