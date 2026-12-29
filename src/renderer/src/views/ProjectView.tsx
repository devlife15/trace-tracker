import { useEffect, useMemo, useRef, useState } from 'react'
import {
  Box,
  Check,
  ChevronDown,
  ChevronRight,
  Code2,
  Columns3,
  ExternalLink,
  Filter,
  FolderOpen,
  Layers,
  List,
  MoreHorizontal,
  PanelRight,
  Plus,
  Search,
  Target,
  Terminal,
  X
} from 'lucide-react'
import { toast } from 'sonner'
import {
  PROJECT_STATUS_LIST,
  TASK_PRIORITY_LIST,
  TASK_STATUS_LIST,
  type GroupByMode,
  type ProjectStatus,
  type Task
} from '@shared/types'
import { cn } from '@/lib/utils'
import { useAppStore } from '@/store/useAppStore'
import { IssueRow } from '@/components/issues/IssueRow'
import { StatusIcon } from '@/components/shared/StatusIcon'
import { PriorityIcon } from '@/components/shared/PriorityIcon'
import {
  Filters,
  createFilterQuery,
  flattenFilterRules,
  type FilterField,
  type FilterQuery
} from '@/components/reui/filters/filters'
import { ProjectKanbanBoard } from '@/components/board/ProjectKanbanBoard'
import { ProjectInspector } from '@/components/projects/ProjectInspector'

function matchesFilterQuery(task: Task, query: FilterQuery): boolean {
  const rules = flattenFilterRules(query)
  if (rules.length === 0) return true

  return rules.every((rule) => {
    const fieldId = rule.path[0]
    const op = rule.operator
    const val = rule.value

    const toArr = (v: unknown): string[] =>
      Array.isArray(v) ? v.map(String) : v !== undefined && v !== null ? [String(v)] : []

    let matched = true
    if (fieldId === 'status') {
      const targets = toArr(val)
      if (targets.length === 0) return true
      matched = targets.includes(task.status)
      if (op === 'is_not' || op === 'is_none_of') matched = !matched
    } else if (fieldId === 'priority') {
      const targets = toArr(val)
      if (targets.length === 0) return true
      matched = targets.includes(String(task.priority))
      if (op === 'is_not' || op === 'is_none_of') matched = !matched
    } else if (fieldId === 'label') {
      const targets = toArr(val)
      if (op === 'empty') {
        matched = task.labelIds.length === 0
      } else if (op === 'not_empty') {
        matched = task.labelIds.length > 0
      } else if (targets.length === 0) {
        return true
      } else if (op === 'is_all_of') {
        matched = targets.every((id) => task.labelIds.includes(id))
      } else if (op === 'is_none_of' || op === 'is_not') {
        matched = !targets.some((id) => task.labelIds.includes(id))
      } else {
        matched = targets.some((id) => task.labelIds.includes(id))
      }
    } else if (fieldId === 'milestone') {
      const targets = toArr(val)
      if (op === 'empty') {
        matched = task.milestoneId === null
      } else if (op === 'not_empty') {
        matched = task.milestoneId !== null
      } else if (targets.length === 0) {
        return true
      } else {
        matched = task.milestoneId !== null && targets.includes(task.milestoneId)
        if (op === 'is_not' || op === 'is_none_of') matched = !matched
      }
    }

    return rule.negated ? !matched : matched
  })
}

export function ProjectView(): React.ReactElement | null {
  const activeProjectId = useAppStore((s) => s.activeProjectId)
  const projectTab = useAppStore((s) => s.projectTab)
  const setProjectTab = useAppStore((s) => s.setProjectTab)
  const projectInspectorOpen = useAppStore((s) => s.projectInspectorOpen)
  const toggleProjectInspector = useAppStore((s) => s.toggleProjectInspector)

  const projects = useAppStore((s) => s.projects)
  const tasks = useAppStore((s) => s.tasks)
  const sections = useAppStore((s) => s.sections)
  const milestones = useAppStore((s) => s.milestones)
  const labels = useAppStore((s) => s.labels)

  const setView = useAppStore((s) => s.setView)
  const viewMode = useAppStore((s) => s.viewMode)
  const setViewMode = useAppStore((s) => s.setViewMode)
  const groupBy = useAppStore((s) => s.groupBy)
  const setGroupBy = useAppStore((s) => s.setGroupBy)
  const updateProject = useAppStore((s) => s.updateProject)
  const updateScratchpad = useAppStore((s) => s.updateScratchpad)
  const openQuickCreate = useAppStore((s) => s.openQuickCreate)
  const openProjectModal = useAppStore((s) => s.openProjectModal)
  const createMilestone = useAppStore((s) => s.createMilestone)
  const updateMilestone = useAppStore((s) => s.updateMilestone)
  const setVisibleTaskIds = useAppStore((s) => s.setVisibleTaskIds)
  const filterFocusTick = useAppStore((s) => s.filterFocusTick)

  const project = useMemo(
    () => projects.find((p) => p.id === activeProjectId) ?? null,
    [projects, activeProjectId]
  )

  const [nameDraft, setNameDraft] = useState('')
  const [scratchpadDraft, setScratchpadDraft] = useState('')
  const [search, setSearch] = useState('')
  const [filterBarOpen, setFilterBarOpen] = useState(false)
  const [filterQuery, setFilterQuery] = useState<FilterQuery>(() => createFilterQuery())
  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>({})
  const [addingOverviewMilestone, setAddingOverviewMilestone] = useState(false)
  const [overviewMilestoneName, setOverviewMilestoneName] = useState('')
  const searchInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    setNameDraft(project?.name ?? '')
    setScratchpadDraft(project?.scratchpadMd ?? '')
  }, [project?.id, project?.name, project?.scratchpadMd])

  useEffect(() => {
    if (filterFocusTick > 0) {
      if (projectTab !== 'issues') setProjectTab('issues')
      requestAnimationFrame(() => searchInputRef.current?.focus())
    }
  }, [filterFocusTick, projectTab, setProjectTab])

  const projectTasks = useMemo(
    () => (project ? tasks.filter((t) => t.projectId === project.id) : []),
    [tasks, project]
  )

  const projectSections = useMemo(
    () =>
      project
        ? sections
            .filter((s) => s.projectId === project.id)
            .sort((a, b) => a.position - b.position)
        : [],
    [sections, project]
  )

  const projectMilestones = useMemo(
    () =>
      project
        ? milestones
            .filter((m) => m.projectId === project.id)
            .sort((a, b) => a.position - b.position)
        : [],
    [milestones, project]
  )

  const activeFilterCount = useMemo(() => flattenFilterRules(filterQuery).length, [filterQuery])

  const filterFields = useMemo<FilterField[]>(
    () => [
      {
        id: 'status',
        label: 'Status',
        type: 'multiselect',
        options: TASK_STATUS_LIST.map((s) => ({
          value: s.value,
          label: s.label,
          icon: <StatusIcon status={s.value} />
        }))
      },
      {
        id: 'priority',
        label: 'Priority',
        type: 'multiselect',
        options: TASK_PRIORITY_LIST.map((p) => ({
          value: String(p.value),
          label: p.label,
          icon: <PriorityIcon priority={p.value} />
        }))
      },
      {
        id: 'label',
        label: 'Label',
        type: 'multiselect',
        options: labels.map((l) => ({
          value: l.id,
          label: l.name,
          icon: <span className="size-2 rounded-full" style={{ backgroundColor: l.color }} />
        }))
      },
      {
        id: 'milestone',
        label: 'Milestone',
        type: 'select',
        options: projectMilestones.map((m) => ({
          value: m.id,
          label: m.name,
          icon: <Target className="size-3 text-ink-secondary" />
        }))
      }
    ],
    [labels, projectMilestones]
  )

  const filteredTasks = useMemo(() => {
    const q = search.trim().toLowerCase()
    return projectTasks
      .filter((t) => {
        if (q) {
          const matchTitle = t.title.toLowerCase().includes(q)
          const matchId = t.identifier?.toLowerCase().includes(q) ?? false
          if (!matchTitle && !matchId) return false
        }
        return matchesFilterQuery(t, filterQuery)
      })
      .sort((a, b) => a.position - b.position)
  }, [projectTasks, search, filterQuery])

  const groups = useMemo(() => {
    if (groupBy === 'status') {
      const displayOrder: Task['status'][] = ['in_progress', 'todo', 'backlog', 'done', 'canceled']
      const statusMap = new Map(TASK_STATUS_LIST.map((s) => [s.value, s.label]))
      const all = displayOrder.map((status) => ({
        id: status,
        label: statusMap.get(status) ?? status,
        icon: <StatusIcon status={status} />,
        tasks: filteredTasks.filter((t) => t.status === status)
      }))
      const nonEmpty = all.filter((g) => g.tasks.length > 0)
      return nonEmpty.length > 0 ? nonEmpty : all.slice(0, 3)
    }
    if (groupBy === 'section') {
      const list = projectSections.map((sec) => ({
        id: sec.id,
        label: sec.name,
        icon: <Layers className="size-3.5 text-ink-secondary" strokeWidth={1.5} />,
        tasks: filteredTasks.filter((t) => t.sectionId === sec.id)
      }))
      const unsectioned = filteredTasks.filter((t) => t.sectionId === null)
      if (unsectioned.length > 0 || list.length === 0) {
        list.push({
          id: '__no_section__',
          label: 'No Section',
          icon: <Layers className="size-3.5 text-ink-muted" strokeWidth={1.5} />,
          tasks: unsectioned
        })
      }
      return list
    }
    const list = projectMilestones.map((m) => ({
      id: m.id,
      label: m.name,
      icon: <Target className="size-3.5 text-ink-secondary" strokeWidth={1.5} />,
      tasks: filteredTasks.filter((t) => t.milestoneId === m.id)
    }))
    const unmilestoned = filteredTasks.filter((t) => t.milestoneId === null)
    if (unmilestoned.length > 0 || list.length === 0) {
      list.push({
        id: '__no_milestone__',
        label: 'No Milestone',
        icon: <Target className="size-3.5 text-ink-muted" strokeWidth={1.5} />,
        tasks: unmilestoned
      })
    }
    return list
  }, [groupBy, filteredTasks, projectSections, projectMilestones])

  useEffect(() => {
    if (projectTab !== 'issues') {
      setVisibleTaskIds([])
      return
    }
    if (viewMode === 'list') {
      const ordered: string[] = []
      for (const g of groups) {
        if (!collapsedGroups[g.id]) {
          ordered.push(...g.tasks.map((t) => t.id))
        }
      }
      setVisibleTaskIds(ordered)
    } else {
      setVisibleTaskIds(filteredTasks.map((t) => t.id))
    }
  }, [projectTab, viewMode, groups, collapsedGroups, filteredTasks, setVisibleTaskIds])

  if (!project) return null

  const handleOpenVSCode = async (): Promise<void> => {
    if (!project.localPath) {
      toast.error('Set a local repo path in project settings first')
      openProjectModal(project.id)
      return
    }
    const res = await window.api.system.openInVSCode(project.localPath)
    if (!res.ok) toast.error(res.error ?? 'Failed to launch VS Code')
  }

  const handleOpenTerminal = async (): Promise<void> => {
    if (!project.localPath) {
      toast.error('Set a local repo path in project settings first')
      openProjectModal(project.id)
      return
    }
    const res = await window.api.system.openInTerminal(project.localPath)
    if (!res.ok) toast.error(res.error ?? 'Failed to launch Terminal')
  }

  const handleNameBlur = (): void => {
    const trimmed = nameDraft.trim()
    if (trimmed && trimmed !== project.name) {
      void updateProject({ id: project.id, name: trimmed })
    } else {
      setNameDraft(project.name)
    }
  }

  const handleScratchpadBlur = (): void => {
    if (scratchpadDraft !== project.scratchpadMd) {
      void updateScratchpad(project.id, scratchpadDraft)
    }
  }

  const handleAddOverviewMilestone = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault()
    const trimmed = overviewMilestoneName.trim()
    if (!trimmed) return
    await createMilestone({ projectId: project.id, name: trimmed })
    setOverviewMilestoneName('')
    setAddingOverviewMilestone(false)
  }

  return (
    <div className="flex h-full flex-col bg-canvas">
      {/* 48px Breadcrumb Header */}
      <div className="flex h-12 shrink-0 items-center justify-between border-b border-hairline px-6">
        <div className="flex min-w-0 items-center gap-2 text-[13.5px]">
          <button
            type="button"
            onClick={() => setView('radar')}
            className="text-ink-secondary transition-colors hover:text-ink"
          >
            Projects
          </button>
          <ChevronRight className="size-3.5 text-ink-muted" strokeWidth={1.5} />
          <span
            className="flex size-5 shrink-0 items-center justify-center rounded-md"
            style={{ backgroundColor: `${project.color}1C`, color: project.color }}
          >
            <Box className="size-3.5" strokeWidth={1.8} />
          </span>
          <h1 className="truncate font-medium text-ink">{project.name}</h1>
          <button
            type="button"
            onClick={() => openProjectModal(project.id)}
            title="Edit project settings"
            className="flex size-6 items-center justify-center rounded-md text-ink-muted transition-colors hover:bg-hover hover:text-ink"
          >
            <MoreHorizontal className="size-4" strokeWidth={1.5} />
          </button>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => void handleOpenVSCode()}
            title="Open in VS Code (Ctrl+O)"
            className="flex size-7 items-center justify-center rounded-md text-ink-secondary transition-colors hover:bg-hover hover:text-ink"
          >
            <Code2 className="size-4" strokeWidth={1.5} />
          </button>
          <button
            type="button"
            onClick={() => void handleOpenTerminal()}
            title="Open in Terminal"
            className="flex size-7 items-center justify-center rounded-md text-ink-secondary transition-colors hover:bg-hover hover:text-ink"
          >
            <Terminal className="size-4" strokeWidth={1.5} />
          </button>
          <span className="mx-1 h-4 w-px bg-hairline" />
          <button
            type="button"
            onClick={toggleProjectInspector}
            title={projectInspectorOpen ? 'Hide inspector panel' : 'Show inspector panel'}
            className={cn(
              'flex size-7 items-center justify-center rounded-md transition-colors',
              projectInspectorOpen
                ? 'bg-active text-ink'
                : 'text-ink-secondary hover:bg-hover hover:text-ink'
            )}
          >
            <PanelRight className="size-4" strokeWidth={1.5} />
          </button>
        </div>
      </div>

      {/* 44px Sub-header: Overview | Issues Tabs + Issues Controls */}
      <div className="flex h-11 shrink-0 items-center justify-between border-b border-hairline px-6">
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setProjectTab('overview')}
            className={cn(
              'h-7 rounded-md px-3 text-[12.5px] transition-colors duration-100',
              projectTab === 'overview'
                ? 'bg-active font-medium text-ink'
                : 'text-ink-secondary hover:bg-hover hover:text-ink'
            )}
          >
            Overview
          </button>
          <button
            type="button"
            onClick={() => setProjectTab('issues')}
            className={cn(
              'flex h-7 items-center gap-1.5 rounded-md px-3 text-[12.5px] transition-colors duration-100',
              projectTab === 'issues'
                ? 'bg-active font-medium text-ink'
                : 'text-ink-secondary hover:bg-hover hover:text-ink'
            )}
          >
            <span>Issues</span>
            <span className="font-mono-tabular text-[11px] text-ink-muted">
              {projectTasks.length}
            </span>
          </button>
        </div>

        {projectTab === 'issues' && (
          <div className="flex items-center gap-2">
            {/* Search */}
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
                placeholder="Search..."
                className="h-7 w-40 rounded-md border border-hairline bg-subtle pl-8 pr-6 text-[12px] text-ink placeholder:text-ink-muted focus:border-[#5E6AD2] focus:outline-none"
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

            {/* Filter toggle */}
            <button
              type="button"
              onClick={() => setFilterBarOpen((v) => !v)}
              title="Toggle filters"
              className={cn(
                'flex h-7 items-center gap-1.5 rounded-md border px-2 text-[12px] transition-colors',
                filterBarOpen || activeFilterCount > 0
                  ? 'border-[#5E6AD2]/40 bg-[#5E6AD2]/10 text-ink'
                  : 'border-hairline bg-subtle text-ink-secondary hover:bg-hover hover:text-ink'
              )}
            >
              <Filter className="size-3.5" strokeWidth={1.5} />
              <span>Filter</span>
              {activeFilterCount > 0 && (
                <span className="font-mono-tabular text-[11px] text-[#5E6AD2]">
                  {activeFilterCount}
                </span>
              )}
            </button>

            {/* Group By */}
            <select
              value={groupBy}
              onChange={(e) => setGroupBy(e.target.value as GroupByMode)}
              aria-label="Group by"
              className="h-7 rounded-md border border-hairline bg-subtle px-2 text-[12px] text-ink focus:border-[#5E6AD2] focus:outline-none"
            >
              <option value="status">Group: Status</option>
              <option value="section">Group: Section</option>
              <option value="milestone">Group: Milestone</option>
            </select>

            {/* List / Board */}
            <div className="flex items-center rounded-md border border-hairline bg-subtle p-0.5">
              <button
                type="button"
                onClick={() => setViewMode('list')}
                title="List view (V)"
                className={cn(
                  'flex h-6 items-center gap-1 rounded px-2 text-[11.5px] transition-colors',
                  viewMode === 'list'
                    ? 'bg-canvas font-medium text-ink shadow-2xs'
                    : 'text-ink-secondary hover:text-ink'
                )}
              >
                <List className="size-3.5" strokeWidth={1.5} />
              </button>
              <button
                type="button"
                onClick={() => setViewMode('board')}
                title="Board view (V)"
                className={cn(
                  'flex h-6 items-center gap-1 rounded px-2 text-[11.5px] transition-colors',
                  viewMode === 'board'
                    ? 'bg-canvas font-medium text-ink shadow-2xs'
                    : 'text-ink-secondary hover:text-ink'
                )}
              >
                <Columns3 className="size-3.5" strokeWidth={1.5} />
              </button>
            </div>

            <button
              type="button"
              onClick={() => openQuickCreate(project.id)}
              className="flex h-7 items-center gap-1 rounded-md px-2.5 text-[12.5px] font-medium text-ink-secondary transition-colors hover:bg-hover hover:text-ink"
            >
              <Plus className="size-3.5" strokeWidth={1.6} />
              New issue
            </button>
          </div>
        )}
      </div>

      {/* Main Split: Left Content + Right Collapsible Inspector */}
      <div className="flex min-h-0 flex-1 overflow-hidden">
        {/* Left Main Column */}
        <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
          {projectTab === 'overview' ? (
            /* OVERVIEW TAB (Spacious Centered Linear Layout) */
            <div className="flex-1 overflow-y-auto">
              <div className="mx-auto max-w-[700px] space-y-8 px-10 py-10">
                {/* Project Header */}
                <div className="space-y-4">
                  <div
                    className="flex size-10 items-center justify-center rounded-xl"
                    style={{ backgroundColor: `${project.color}1F`, color: project.color }}
                  >
                    <Box className="size-5" strokeWidth={1.75} />
                  </div>

                  <input
                    type="text"
                    value={nameDraft}
                    onChange={(e) => setNameDraft(e.target.value)}
                    onBlur={handleNameBlur}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') e.currentTarget.blur()
                    }}
                    className="w-full bg-transparent text-[24px] font-semibold tracking-[-0.02em] text-ink focus:outline-none"
                  />

                  {/* Inline Metadata Pills */}
                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      value={project.status}
                      onChange={(e) =>
                        void updateProject({
                          id: project.id,
                          status: e.target.value as ProjectStatus
                        })
                      }
                      className="h-7 rounded-full border border-hairline bg-canvas px-3 text-[12px] font-medium text-ink transition-colors hover:bg-hover focus:outline-none"
                    >
                      {PROJECT_STATUS_LIST.map((s) => (
                        <option key={s.value} value={s.value}>
                          {s.label}
                        </option>
                      ))}
                    </select>

                    <span className="inline-flex h-7 items-center rounded-full border border-hairline bg-canvas px-3 font-mono-tabular text-[11.5px] text-ink-secondary">
                      {project.key}
                    </span>

                    <button
                      type="button"
                      onClick={() => void handleOpenVSCode()}
                      className="inline-flex h-7 items-center gap-1.5 rounded-full border border-hairline bg-canvas px-3 text-[12px] text-ink-secondary transition-colors hover:bg-hover hover:text-ink"
                    >
                      <FolderOpen className="size-3.5 text-ink-muted" strokeWidth={1.5} />
                      <span className="max-w-[200px] truncate font-mono-tabular">
                        {project.localPath ?? 'Link local repo'}
                      </span>
                    </button>

                    {project.repoUrl && (
                      <button
                        type="button"
                        onClick={() => void window.api.system.openExternal(project.repoUrl!)}
                        className="inline-flex h-7 items-center gap-1.5 rounded-full border border-hairline bg-canvas px-3 text-[12px] text-ink-secondary transition-colors hover:bg-hover hover:text-ink"
                      >
                        <ExternalLink className="size-3 text-ink-muted" strokeWidth={1.5} />
                        <span>Repository</span>
                      </button>
                    )}
                  </div>
                </div>

                {/* Spacious "Where I Left Off" Card */}
                <div className="rounded-xl border border-hairline bg-panel p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] transition-colors focus-within:border-hairline-strong dark:shadow-none">
                  <div className="mb-2 flex items-center justify-between">
                    <span className="text-[12.5px] font-medium text-ink">Where I left off</span>
                    <span className="text-[11px] text-ink-muted">Auto-saves on blur</span>
                  </div>
                  <textarea
                    value={scratchpadDraft}
                    onChange={(e) => setScratchpadDraft(e.target.value)}
                    onBlur={handleScratchpadBlur}
                    rows={4}
                    placeholder="Capture your current branch context, next commit, open questions, or test commands so you can pick right back up..."
                    className="w-full resize-y bg-transparent text-[13.5px] leading-relaxed text-ink placeholder:text-ink-muted focus:outline-none"
                  />
                </div>

                {/* Milestones Section */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h2 className="text-[13.5px] font-medium text-ink">Milestones</h2>
                    <button
                      type="button"
                      onClick={() => setProjectTab('issues')}
                      className="text-[12px] text-ink-secondary transition-colors hover:text-ink"
                    >
                      View all {projectTasks.length} issues →
                    </button>
                  </div>

                  {projectMilestones.length > 0 && (
                    <div className="divide-y divide-hairline rounded-xl border border-hairline bg-panel shadow-[0_1px_2px_rgba(15,23,42,0.03)] dark:shadow-none">
                      {projectMilestones.map((m) => {
                        const mTasks = projectTasks.filter((t) => t.milestoneId === m.id)
                        const mDone = mTasks.filter((t) => t.status === 'done').length
                        const pct = mTasks.length > 0 ? Math.round((mDone / mTasks.length) * 100) : 0
                        return (
                          <div
                            key={m.id}
                            className="flex items-center justify-between gap-4 px-4 py-3"
                          >
                            <button
                              type="button"
                              onClick={() =>
                                void updateMilestone({ id: m.id, completed: !m.completed })
                              }
                              className="flex min-w-0 items-center gap-2.5 text-left"
                            >
                              <span
                                className={cn(
                                  'flex size-4 shrink-0 items-center justify-center rounded-full border transition-colors',
                                  m.completed
                                    ? 'border-[#5E6AD2] bg-[#5E6AD2] text-white'
                                    : 'border-hairline-strong'
                                )}
                              >
                                {m.completed && <Check className="size-2.5" strokeWidth={2.5} />}
                              </span>
                              <span
                                className={cn(
                                  'truncate text-[13.5px] font-medium',
                                  m.completed ? 'text-ink-muted line-through' : 'text-ink'
                                )}
                              >
                                {m.name}
                              </span>
                            </button>

                            <div className="flex shrink-0 items-center gap-3">
                              <div className="h-1.5 w-20 overflow-hidden rounded-full bg-active">
                                <div
                                  className="h-full rounded-full bg-[#5E6AD2]"
                                  style={{ width: `${pct}%` }}
                                />
                              </div>
                              <span className="w-10 text-right font-mono-tabular text-[12px] text-ink-secondary">
                                {mDone}/{mTasks.length}
                              </span>
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  )}

                  {addingOverviewMilestone ? (
                    <form
                      onSubmit={(e) => void handleAddOverviewMilestone(e)}
                      className="flex items-center gap-2"
                    >
                      <input
                        type="text"
                        autoFocus
                        value={overviewMilestoneName}
                        onChange={(e) => setOverviewMilestoneName(e.target.value)}
                        onKeyDown={(e) => e.key === 'Escape' && setAddingOverviewMilestone(false)}
                        placeholder="Milestone name (e.g. v1.0 Launch)"
                        className="h-8 flex-1 rounded-md border border-[#5E6AD2] bg-subtle px-3 text-[13px] text-ink placeholder:text-ink-muted focus:outline-none"
                      />
                      <button
                        type="submit"
                        className="h-8 rounded-md bg-[#5E6AD2] px-3 text-[12.5px] font-medium text-white"
                      >
                        Add milestone
                      </button>
                      <button
                        type="button"
                        onClick={() => setAddingOverviewMilestone(false)}
                        className="h-8 rounded-md px-2 text-[12.5px] text-ink-secondary hover:bg-hover"
                      >
                        Cancel
                      </button>
                    </form>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setAddingOverviewMilestone(true)}
                      className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-[13px] text-ink-secondary transition-colors hover:bg-hover hover:text-ink"
                    >
                      <Plus className="size-3.5" strokeWidth={1.6} />
                      Milestone
                    </button>
                  )}
                </div>
              </div>
            </div>
          ) : (
            /* ISSUES TAB (List + Board) */
            <>
              {(filterBarOpen || activeFilterCount > 0) && (
                <div className="flex shrink-0 items-center border-b border-hairline bg-subtle/40 px-6 py-2">
                  <Filters
                    fields={filterFields}
                    query={filterQuery}
                    onQueryChange={setFilterQuery}
                    size="sm"
                    showClear
                    className="gap-1.5"
                  />
                </div>
              )}

              {viewMode === 'board' ? (
                <ProjectKanbanBoard
                  project={project}
                  tasks={filteredTasks}
                  sections={projectSections}
                  milestones={projectMilestones}
                  groupBy={groupBy}
                />
              ) : (
                <div className="flex-1 overflow-y-auto px-3 py-3">
                  <div className="space-y-3">
                    {groups.map((group) => {
                      const isCollapsed = Boolean(collapsedGroups[group.id])
                      return (
                        <div key={group.id} className="space-y-1">
                          <div className="flex h-9 items-center justify-between rounded-md bg-subtle px-3.5">
                            <button
                              type="button"
                              onClick={() =>
                                setCollapsedGroups((prev) => ({
                                  ...prev,
                                  [group.id]: !prev[group.id]
                                }))
                              }
                              className="group/gh flex items-center gap-2 text-[13px] font-medium text-ink"
                            >
                              {isCollapsed ? (
                                <ChevronRight
                                  className="size-3.5 text-ink-muted"
                                  strokeWidth={1.5}
                                />
                              ) : (
                                <ChevronDown
                                  className="size-3.5 text-ink-muted opacity-60 transition-opacity group-hover/gh:opacity-100"
                                  strokeWidth={1.5}
                                />
                              )}
                              {group.icon}
                              <span>{group.label}</span>
                              <span className="font-mono-tabular text-[12px] font-normal text-ink-muted">
                                {group.tasks.length}
                              </span>
                            </button>

                            <button
                              type="button"
                              onClick={() => openQuickCreate(project.id)}
                              title={`Add issue to ${group.label}`}
                              className="flex size-6 items-center justify-center rounded-md text-ink-muted transition-colors hover:bg-hover hover:text-ink"
                            >
                              <Plus className="size-3.5" strokeWidth={1.5} />
                            </button>
                          </div>

                          {!isCollapsed && (
                            <div className="space-y-0.5 py-0.5">
                              {group.tasks.map((task) => (
                                <IssueRow key={task.id} task={task} />
                              ))}
                            </div>
                          )}
                        </div>
                      )
                    })}
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {/* Right Collapsible Inspector Panel */}
        {projectInspectorOpen && (
          <ProjectInspector
            project={project}
            tasks={projectTasks}
            milestones={projectMilestones}
            sections={projectSections}
          />
        )}
      </div>
    </div>
  )
}
