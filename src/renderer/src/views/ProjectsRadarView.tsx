import { useEffect, useMemo, useRef, useState } from 'react'
import {
  createColumnHelper,
  useTable,
  type ColumnDef,
  type SortingState
} from '@tanstack/react-table'
import {
  Box,
  CheckCircle2,
  Circle,
  CircleDashed,
  Code2,
  FolderKanban,
  PauseCircle,
  Pencil,
  Plus,
  Search,
  Terminal,
  X
} from 'lucide-react'
import { toast } from 'sonner'
import type { Project, ProjectStatus } from '@shared/types'
import { cn } from '@/lib/utils'
import { useAppStore } from '@/store/useAppStore'
import { formatRelativeTime } from '@/components/shared/formatters'
import {
  DataGrid,
  DataGridContainer,
  dataGridFeatures,
  type DataGridFeatures
} from '@/components/reui/data-grid/data-grid'
import { DataGridColumnHeader } from '@/components/reui/data-grid/data-grid-column-header'
import { DataGridTable } from '@/components/reui/data-grid/data-grid-table'

interface ProjectRadarRow {
  project: Project
  name: string
  status: ProjectStatus
  milestoneName: string
  milestoneDone: number
  milestoneTotal: number
  milestoneProgress: number
  openTasks: number
  totalTasks: number
  completionPct: number
  lastTouchedAt: number
}

type StatusTab = 'all' | ProjectStatus

const STATUS_TABS: { id: StatusTab; label: string }[] = [
  { id: 'all', label: 'All projects' },
  { id: 'active', label: 'Active' },
  { id: 'paused', label: 'Paused' },
  { id: 'idea', label: 'Ideas' },
  { id: 'shipped', label: 'Shipped' }
]

function ProjectStatusBadge({ status }: { status: ProjectStatus }): React.ReactElement {
  switch (status) {
    case 'active':
      return (
        <span className="inline-flex items-center gap-2 text-[13px] text-ink">
          <Circle className="size-3.5 text-[#F5A623]" strokeWidth={2} />
          <span>Active</span>
        </span>
      )
    case 'paused':
      return (
        <span className="inline-flex items-center gap-2 text-[13px] text-ink-secondary">
          <PauseCircle className="size-3.5 text-ink-muted" strokeWidth={1.75} />
          <span>Paused</span>
        </span>
      )
    case 'idea':
      return (
        <span className="inline-flex items-center gap-2 text-[13px] text-ink-secondary">
          <CircleDashed className="size-3.5 text-ink-muted" strokeWidth={1.75} />
          <span>Idea</span>
        </span>
      )
    case 'shipped':
      return (
        <span className="inline-flex items-center gap-2 text-[13px] text-ink-secondary">
          <CheckCircle2 className="size-3.5 text-[#5E6AD2]" strokeWidth={1.75} />
          <span>Shipped</span>
        </span>
      )
  }
}

const columnHelper = createColumnHelper<DataGridFeatures, ProjectRadarRow>()

export function ProjectsRadarView(): React.ReactElement {
  const projects = useAppStore((s) => s.projects)
  const tasks = useAppStore((s) => s.tasks)
  const milestones = useAppStore((s) => s.milestones)
  const openProject = useAppStore((s) => s.openProject)
  const openProjectModal = useAppStore((s) => s.openProjectModal)
  const setVisibleTaskIds = useAppStore((s) => s.setVisibleTaskIds)
  const filterFocusTick = useAppStore((s) => s.filterFocusTick)

  const [statusTab, setStatusTab] = useState<StatusTab>('all')
  const [search, setSearch] = useState('')
  const [sorting, setSorting] = useState<SortingState>([{ id: 'lastTouchedAt', desc: true }])
  const searchInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    setVisibleTaskIds([])
  }, [setVisibleTaskIds])

  useEffect(() => {
    if (filterFocusTick > 0) searchInputRef.current?.focus()
  }, [filterFocusTick])

  const rows = useMemo<ProjectRadarRow[]>(() => {
    const q = search.trim().toLowerCase()
    return projects
      .filter((p) => {
        if (statusTab !== 'all' && p.status !== statusTab) return false
        if (q && !p.name.toLowerCase().includes(q) && !p.key.toLowerCase().includes(q)) {
          return false
        }
        return true
      })
      .map((project) => {
        const projTasks = tasks.filter((t) => t.projectId === project.id)
        const totalTasks = projTasks.filter((t) => t.status !== 'canceled').length
        const doneTasks = projTasks.filter((t) => t.status === 'done').length
        const openTasks = totalTasks - doneTasks
        const completionPct = totalTasks > 0 ? Math.round((doneTasks / totalTasks) * 100) : 0

        const projMilestones = milestones
          .filter((m) => m.projectId === project.id)
          .sort((a, b) => a.position - b.position)
        const activeMilestone =
          projMilestones.find((m) => !m.completed) ?? projMilestones[projMilestones.length - 1]

        let milestoneDone = 0
        let milestoneTotal = 0
        if (activeMilestone) {
          const mTasks = projTasks.filter((t) => t.milestoneId === activeMilestone.id)
          milestoneTotal = mTasks.length
          milestoneDone = mTasks.filter((t) => t.status === 'done').length
        }
        const milestoneProgress =
          milestoneTotal > 0 ? Math.round((milestoneDone / milestoneTotal) * 100) : 0

        return {
          project,
          name: project.name,
          status: project.status,
          milestoneName: activeMilestone?.name ?? '',
          milestoneDone,
          milestoneTotal,
          milestoneProgress,
          openTasks,
          totalTasks,
          completionPct,
          lastTouchedAt: project.lastTouchedAt
        }
      })
  }, [projects, tasks, milestones, search, statusTab])

  const handleOpenVSCode = async (project: Project): Promise<void> => {
    if (!project.localPath) {
      toast.error(`Set a local repo path for ${project.name} first`)
      openProjectModal(project.id)
      return
    }
    const res = await window.api.system.openInVSCode(project.localPath)
    if (!res.ok) toast.error(res.error ?? 'Failed to open VS Code')
  }

  const handleOpenTerminal = async (project: Project): Promise<void> => {
    if (!project.localPath) {
      toast.error(`Set a local repo path for ${project.name} first`)
      openProjectModal(project.id)
      return
    }
    const res = await window.api.system.openInTerminal(project.localPath)
    if (!res.ok) toast.error(res.error ?? 'Failed to open Terminal')
  }

  const columns = useMemo(
    () =>
      [
        columnHelper.accessor('name', {
          id: 'name',
          header: ({ column }) => (
            <DataGridColumnHeader
              column={column}
              title="Name"
              className="text-[12px] font-normal text-ink-muted"
            />
          ),
          size: 380,
          meta: {
            autoSize: true,
            headerClassName: 'pl-6',
            cellClassName: 'pl-6'
          },
          cell: ({ row }) => {
            const p = row.original.project
            return (
              <div className="flex items-center gap-3 py-1">
                <span
                  className="flex size-5 shrink-0 items-center justify-center rounded-md"
                  style={{ backgroundColor: `${p.color}1C`, color: p.color }}
                >
                  <Box className="size-3.5" strokeWidth={1.8} />
                </span>
                <span className="truncate text-[13.5px] font-medium text-ink">{p.name}</span>
              </div>
            )
          }
        }),
        columnHelper.accessor('status', {
          id: 'status',
          header: ({ column }) => (
            <DataGridColumnHeader
              column={column}
              title="Status"
              className="text-[12px] font-normal text-ink-muted"
            />
          ),
          size: 120,
          cell: ({ getValue }) => <ProjectStatusBadge status={getValue()} />
        }),
        columnHelper.accessor('milestoneProgress', {
          id: 'milestoneProgress',
          header: ({ column }) => (
            <DataGridColumnHeader
              column={column}
              title="Milestone"
              className="text-[12px] font-normal text-ink-muted"
            />
          ),
          size: 200,
          cell: ({ row }) => {
            const { milestoneName, milestoneDone, milestoneTotal } = row.original
            if (!milestoneName) {
              return <span className="text-[12.5px] text-ink-muted">—</span>
            }
            return (
              <div className="flex items-center gap-2 text-[12.5px]">
                <span className="max-w-[130px] truncate text-ink-secondary">{milestoneName}</span>
                <span className="font-mono-tabular text-[11.5px] text-ink-muted">
                  {milestoneDone}/{milestoneTotal}
                </span>
              </div>
            )
          }
        }),
        columnHelper.accessor('openTasks', {
          id: 'openTasks',
          header: ({ column }) => (
            <DataGridColumnHeader
              column={column}
              title="Issues"
              className="text-[12px] font-normal text-ink-muted"
            />
          ),
          size: 90,
          cell: ({ getValue }) => (
            <span className="font-mono-tabular text-[13px] text-ink">{getValue()}</span>
          )
        }),
        columnHelper.accessor('completionPct', {
          id: 'completionPct',
          header: ({ column }) => (
            <DataGridColumnHeader
              column={column}
              title="Progress"
              className="text-[12px] font-normal text-ink-muted"
            />
          ),
          size: 130,
          cell: ({ getValue }) => {
            const pct = getValue()
            return (
              <div className="flex items-center gap-2.5">
                <div className="h-1.5 w-14 overflow-hidden rounded-full bg-active">
                  <div
                    className="h-full rounded-full bg-[#5E6AD2] transition-all duration-150"
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <span className="w-8 font-mono-tabular text-[12px] text-ink-secondary">
                  {pct}%
                </span>
              </div>
            )
          }
        }),
        columnHelper.accessor('lastTouchedAt', {
          id: 'lastTouchedAt',
          header: ({ column }) => (
            <DataGridColumnHeader
              column={column}
              title="Last touched"
              className="text-[12px] font-normal text-ink-muted"
            />
          ),
          size: 130,
          cell: ({ getValue }) => (
            <span className="font-mono-tabular text-[12.5px] text-ink-secondary">
              {formatRelativeTime(getValue())}
            </span>
          )
        }),
        columnHelper.display({
          id: 'actions',
          header: () => <span className="sr-only">Actions</span>,
          size: 112,
          enableSorting: false,
          meta: {
            headerClassName: 'pr-6',
            cellClassName: 'pr-6'
          },
          cell: ({ row }) => {
            const project = row.original.project
            return (
              <div
                className="flex items-center justify-end gap-1 opacity-0 transition-opacity duration-100 group-hover:opacity-100"
                onClick={(e) => e.stopPropagation()}
              >
                <button
                  type="button"
                  onClick={() => void handleOpenVSCode(project)}
                  title={
                    project.localPath ? `Open in VS Code (${project.localPath})` : 'Set repo path'
                  }
                  className="flex size-7 items-center justify-center rounded-md text-ink-secondary transition-colors duration-100 hover:bg-active hover:text-ink"
                >
                  <Code2 className="size-3.5" strokeWidth={1.5} />
                </button>
                <button
                  type="button"
                  onClick={() => void handleOpenTerminal(project)}
                  title={
                    project.localPath ? `Open Terminal (${project.localPath})` : 'Set repo path'
                  }
                  className="flex size-7 items-center justify-center rounded-md text-ink-secondary transition-colors duration-100 hover:bg-active hover:text-ink"
                >
                  <Terminal className="size-3.5" strokeWidth={1.5} />
                </button>
                <button
                  type="button"
                  onClick={() => openProjectModal(project.id)}
                  title="Edit project"
                  className="flex size-7 items-center justify-center rounded-md text-ink-secondary transition-colors duration-100 hover:bg-active hover:text-ink"
                >
                  <Pencil className="size-3.5" strokeWidth={1.5} />
                </button>
              </div>
            )
          }
        })
      ] as ColumnDef<DataGridFeatures, ProjectRadarRow, unknown>[],
    [openProjectModal]
  )

  const table = useTable({
    features: dataGridFeatures,
    data: rows,
    columns,
    state: { sorting },
    onSortingChange: setSorting,
    getRowId: (row) => row.project.id
  })

  return (
    <div className="flex h-full flex-col bg-canvas">
      {/* 48px Top Header */}
      <div className="flex h-12 shrink-0 items-center justify-between border-b border-hairline px-6">
        <div className="flex items-center gap-2.5">
          <h1 className="text-[14px] font-medium tracking-[-0.01em] text-ink">Projects</h1>
        </div>

        <button
          type="button"
          onClick={() => openProjectModal(null)}
          className="flex h-7 items-center gap-1.5 rounded-md px-2.5 text-[12.5px] font-medium text-ink-secondary transition-colors duration-100 hover:bg-hover hover:text-ink"
        >
          <Plus className="size-3.5" strokeWidth={1.6} />
          New project
        </button>
      </div>

      {/* 44px Sub-header: Status Filter Pills + Search */}
      <div className="flex h-11 shrink-0 items-center justify-between border-b border-hairline px-6">
        <div className="flex items-center gap-1">
          {STATUS_TABS.map((tab) => {
            const active = statusTab === tab.id
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusTab(tab.id)}
                className={cn(
                  'h-7 rounded-md px-2.5 text-[12.5px] transition-colors duration-100',
                  active
                    ? 'bg-active font-medium text-ink'
                    : 'text-ink-secondary hover:bg-hover hover:text-ink'
                )}
              >
                {tab.label}
              </button>
            )
          })}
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
            placeholder="Filter projects..."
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

      {/* Borderless Full-Width Spacious Table */}
      <div className="flex-1 overflow-auto">
        {projects.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center gap-2.5 text-center">
            <FolderKanban className="size-9 text-ink-muted/40" strokeWidth={1.25} />
            <p className="text-[14px] font-medium text-ink">No projects yet</p>
            <p className="max-w-xs text-[13px] text-ink-secondary">
              Create a project for each repo or side-project to track milestones, custom sections,
              and where you left off.
            </p>
            <button
              type="button"
              onClick={() => openProjectModal(null)}
              className="mt-2 flex h-8 items-center gap-1.5 rounded-md bg-[#5E6AD2] px-3.5 text-[12.5px] font-medium text-white hover:bg-[#5E6AD2]/90"
            >
              <Plus className="size-3.5" />
              New project
            </button>
          </div>
        ) : (
          <DataGrid
            table={table}
            recordCount={rows.length}
            onRowClick={(row) => openProject(row.project.id)}
            emptyMessage="No projects match this filter."
            tableLayout={{
              dense: false,
              rowBorder: false,
              headerBorder: true,
              headerBackground: false,
              width: 'auto'
            }}
            tableClassNames={{
              base: 'w-full text-[13px]',
              header: 'bg-canvas',
              headerRow: 'h-10 border-b border-hairline',
              bodyRow:
                'group h-12 cursor-pointer transition-colors duration-75 hover:bg-hover'
            }}
          >
            <DataGridContainer>
              <DataGridTable />
            </DataGridContainer>
          </DataGrid>
        )}
      </div>
    </div>
  )
}
