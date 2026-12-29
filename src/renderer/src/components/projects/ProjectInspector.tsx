import { useState } from 'react'
import {
  Check,
  Code2,
  ExternalLink,
  FolderOpen,
  Layers,
  Plus,
  Target,
  Terminal,
  Trash2,
  X
} from 'lucide-react'
import { toast } from 'sonner'
import {
  PROJECT_STATUS_LIST,
  type Milestone,
  type Project,
  type ProjectStatus,
  type Section,
  type Task
} from '@shared/types'
import { cn } from '@/lib/utils'
import { useAppStore } from '@/store/useAppStore'
import { formatRelativeTime } from '@/components/shared/formatters'

interface ProjectInspectorProps {
  project: Project
  tasks: Task[]
  milestones: Milestone[]
  sections: Section[]
}

export function ProjectInspector({
  project,
  tasks,
  milestones,
  sections
}: ProjectInspectorProps): React.ReactElement {
  const updateProject = useAppStore((s) => s.updateProject)
  const createMilestone = useAppStore((s) => s.createMilestone)
  const updateMilestone = useAppStore((s) => s.updateMilestone)
  const deleteMilestone = useAppStore((s) => s.deleteMilestone)
  const createSection = useAppStore((s) => s.createSection)
  const deleteSection = useAppStore((s) => s.deleteSection)

  const [addingMilestone, setAddingMilestone] = useState(false)
  const [milestoneName, setMilestoneName] = useState('')
  const [addingSection, setAddingSection] = useState(false)
  const [sectionName, setSectionName] = useState('')

  const activeTasks = tasks.filter((t) => t.status !== 'canceled')
  const doneCount = activeTasks.filter((t) => t.status === 'done').length
  const inProgressCount = activeTasks.filter((t) => t.status === 'in_progress').length
  const openCount = activeTasks.length - doneCount
  const completionPct =
    activeTasks.length > 0 ? Math.round((doneCount / activeTasks.length) * 100) : 0

  const handlePickPath = async (): Promise<void> => {
    const picked = await window.api.system.pickDirectory()
    if (picked) {
      void updateProject({ id: project.id, localPath: picked })
    }
  }

  const handleOpenVSCode = async (): Promise<void> => {
    if (!project.localPath) {
      await handlePickPath()
      return
    }
    const res = await window.api.system.openInVSCode(project.localPath)
    if (!res.ok) toast.error(res.error ?? 'Failed to open VS Code')
  }

  const handleOpenTerminal = async (): Promise<void> => {
    if (!project.localPath) {
      await handlePickPath()
      return
    }
    const res = await window.api.system.openInTerminal(project.localPath)
    if (!res.ok) toast.error(res.error ?? 'Failed to open Terminal')
  }

  const handleAddMilestone = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault()
    const trimmed = milestoneName.trim()
    if (!trimmed) return
    await createMilestone({ projectId: project.id, name: trimmed })
    setMilestoneName('')
    setAddingMilestone(false)
  }

  const handleAddSection = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault()
    const trimmed = sectionName.trim()
    if (!trimmed) return
    await createSection({ projectId: project.id, name: trimmed })
    setSectionName('')
    setAddingSection(false)
  }

  return (
    <aside className="flex h-full w-[300px] shrink-0 flex-col gap-3 overflow-y-auto bg-canvas py-3 pl-2 pr-4">
      {/* Properties Card */}
      <div className="rounded-xl border border-hairline bg-panel p-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)] dark:shadow-none">
        <h2 className="mb-3 text-[12.5px] font-medium text-ink">Properties</h2>

        <div className="space-y-2.5 text-[12.5px]">
          <div className="grid grid-cols-[88px_1fr] items-center gap-2">
            <span className="text-ink-muted">Status</span>
            <select
              value={project.status}
              onChange={(e) =>
                void updateProject({ id: project.id, status: e.target.value as ProjectStatus })
              }
              className="h-7 rounded-md bg-transparent px-1.5 text-[12.5px] font-medium text-ink transition-colors hover:bg-hover focus:bg-hover focus:outline-none"
            >
              {PROJECT_STATUS_LIST.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-[88px_1fr] items-center gap-2">
            <span className="text-ink-muted">Key</span>
            <span className="px-1.5 font-mono-tabular text-[12px] text-ink">{project.key}</span>
          </div>

          <div className="grid grid-cols-[88px_1fr] items-center gap-2">
            <span className="text-ink-muted">Local repo</span>
            <button
              type="button"
              onClick={() => void handlePickPath()}
              title={project.localPath ?? 'Choose local repository folder'}
              className="flex items-center gap-1.5 truncate rounded-md px-1.5 py-1 text-left text-[12px] text-ink-secondary transition-colors hover:bg-hover hover:text-ink"
            >
              <FolderOpen className="size-3.5 shrink-0 text-ink-muted" strokeWidth={1.5} />
              <span className="truncate font-mono-tabular">
                {project.localPath
                  ? project.localPath.split(/[\\/]/).filter(Boolean).pop()
                  : 'Set folder...'}
              </span>
            </button>
          </div>

          {project.localPath && (
            <div className="grid grid-cols-[88px_1fr] items-center gap-2">
              <span className="text-ink-muted">Launch</span>
              <div className="flex items-center gap-1.5 px-1">
                <button
                  type="button"
                  onClick={() => void handleOpenVSCode()}
                  className="inline-flex h-6 items-center gap-1 rounded-md border border-hairline bg-subtle px-2 text-[11.5px] text-ink-secondary transition-colors hover:bg-hover hover:text-ink"
                >
                  <Code2 className="size-3" strokeWidth={1.5} />
                  VS Code
                </button>
                <button
                  type="button"
                  onClick={() => void handleOpenTerminal()}
                  className="inline-flex h-6 items-center gap-1 rounded-md border border-hairline bg-subtle px-2 text-[11.5px] text-ink-secondary transition-colors hover:bg-hover hover:text-ink"
                >
                  <Terminal className="size-3" strokeWidth={1.5} />
                  Shell
                </button>
              </div>
            </div>
          )}

          {project.repoUrl && (
            <div className="grid grid-cols-[88px_1fr] items-center gap-2">
              <span className="text-ink-muted">Remote</span>
              <button
                type="button"
                onClick={() => void window.api.system.openExternal(project.repoUrl!)}
                className="flex items-center gap-1.5 truncate rounded-md px-1.5 py-1 text-left text-[12px] text-ink-secondary transition-colors hover:bg-hover hover:text-ink"
              >
                <ExternalLink className="size-3 shrink-0 text-ink-muted" strokeWidth={1.5} />
                <span className="truncate">
                  {project.repoUrl.replace(/^https?:\/\/(www\.)?/, '')}
                </span>
              </button>
            </div>
          )}

          <div className="grid grid-cols-[88px_1fr] items-center gap-2">
            <span className="text-ink-muted">Updated</span>
            <span className="px-1.5 font-mono-tabular text-[12px] text-ink-secondary">
              {formatRelativeTime(project.lastTouchedAt)}
            </span>
          </div>
        </div>
      </div>

      {/* Milestones Card */}
      <div className="rounded-xl border border-hairline bg-panel p-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)] dark:shadow-none">
        <div className="mb-2.5 flex items-center justify-between">
          <h2 className="text-[12.5px] font-medium text-ink">Milestones</h2>
          <button
            type="button"
            onClick={() => {
              setAddingMilestone(true)
              setMilestoneName('')
            }}
            title="Add milestone"
            className="flex size-5 items-center justify-center rounded text-ink-muted transition-colors hover:bg-hover hover:text-ink"
          >
            <Plus className="size-3.5" strokeWidth={1.5} />
          </button>
        </div>

        {addingMilestone && (
          <form onSubmit={(e) => void handleAddMilestone(e)} className="mb-2.5 flex items-center gap-1">
            <input
              type="text"
              autoFocus
              value={milestoneName}
              onChange={(e) => setMilestoneName(e.target.value)}
              onKeyDown={(e) => e.key === 'Escape' && setAddingMilestone(false)}
              placeholder="e.g. v0.1 MVP"
              className="h-7 flex-1 rounded-md border border-[#5E6AD2] bg-subtle px-2 text-[12px] text-ink placeholder:text-ink-muted focus:outline-none"
            />
            <button
              type="submit"
              className="h-7 rounded-md bg-[#5E6AD2] px-2 text-[11.5px] font-medium text-white"
            >
              Add
            </button>
            <button
              type="button"
              onClick={() => setAddingMilestone(false)}
              className="flex size-7 items-center justify-center rounded text-ink-muted hover:text-ink"
            >
              <X className="size-3.5" />
            </button>
          </form>
        )}

        {milestones.length === 0 ? (
          <p className="text-[12px] leading-relaxed text-ink-muted">
            Add milestones to organize work within your project and break it into clear stages.
          </p>
        ) : (
          <div className="space-y-2">
            {milestones.map((m) => {
              const mTasks = tasks.filter((t) => t.milestoneId === m.id)
              const mDone = mTasks.filter((t) => t.status === 'done').length
              return (
                <div
                  key={m.id}
                  className="group flex items-center justify-between gap-2 rounded-md px-1.5 py-1 hover:bg-hover"
                >
                  <button
                    type="button"
                    onClick={() => void updateMilestone({ id: m.id, completed: !m.completed })}
                    className="flex min-w-0 flex-1 items-center gap-2 text-left"
                  >
                    <span
                      className={cn(
                        'flex size-3.5 shrink-0 items-center justify-center rounded-full border transition-colors',
                        m.completed
                          ? 'border-[#5E6AD2] bg-[#5E6AD2] text-white'
                          : 'border-hairline-strong'
                      )}
                    >
                      {m.completed && <Check className="size-2.5" strokeWidth={2.5} />}
                    </span>
                    <span
                      className={cn(
                        'truncate text-[12.5px]',
                        m.completed ? 'text-ink-muted line-through' : 'text-ink'
                      )}
                    >
                      {m.name}
                    </span>
                  </button>

                  <div className="flex items-center gap-1.5">
                    <span className="font-mono-tabular text-[11px] text-ink-muted">
                      {mDone}/{mTasks.length}
                    </span>
                    <button
                      type="button"
                      onClick={() => void deleteMilestone(m.id)}
                      title="Delete milestone"
                      className="hidden size-5 items-center justify-center rounded text-ink-muted hover:text-[#E5484D] group-hover:flex"
                    >
                      <Trash2 className="size-3" strokeWidth={1.5} />
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>

      {/* Sections Card */}
      <div className="rounded-xl border border-hairline bg-panel p-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)] dark:shadow-none">
        <div className="mb-2.5 flex items-center justify-between">
          <h2 className="text-[12.5px] font-medium text-ink">Sections</h2>
          <button
            type="button"
            onClick={() => {
              setAddingSection(true)
              setSectionName('')
            }}
            title="Add section"
            className="flex size-5 items-center justify-center rounded text-ink-muted transition-colors hover:bg-hover hover:text-ink"
          >
            <Plus className="size-3.5" strokeWidth={1.5} />
          </button>
        </div>

        {addingSection && (
          <form onSubmit={(e) => void handleAddSection(e)} className="mb-2.5 flex items-center gap-1">
            <input
              type="text"
              autoFocus
              value={sectionName}
              onChange={(e) => setSectionName(e.target.value)}
              onKeyDown={(e) => e.key === 'Escape' && setAddingSection(false)}
              placeholder="e.g. Frontend, Backend"
              className="h-7 flex-1 rounded-md border border-[#5E6AD2] bg-subtle px-2 text-[12px] text-ink placeholder:text-ink-muted focus:outline-none"
            />
            <button
              type="submit"
              className="h-7 rounded-md bg-[#5E6AD2] px-2 text-[11.5px] font-medium text-white"
            >
              Add
            </button>
            <button
              type="button"
              onClick={() => setAddingSection(false)}
              className="flex size-7 items-center justify-center rounded text-ink-muted hover:text-ink"
            >
              <X className="size-3.5" />
            </button>
          </form>
        )}

        {sections.length === 0 ? (
          <p className="text-[12px] leading-relaxed text-ink-muted">
            Group issues by area (Frontend, Backend, Infra, Bugs) for custom list and board columns.
          </p>
        ) : (
          <div className="space-y-1">
            {sections.map((sec) => {
              const count = tasks.filter((t) => t.sectionId === sec.id).length
              return (
                <div
                  key={sec.id}
                  className="group flex items-center justify-between gap-2 rounded-md px-1.5 py-1 hover:bg-hover"
                >
                  <span className="flex min-w-0 items-center gap-2 text-[12.5px] text-ink">
                    <Layers className="size-3.5 shrink-0 text-ink-muted" strokeWidth={1.5} />
                    <span className="truncate">{sec.name}</span>
                  </span>
                  <div className="flex items-center gap-1.5">
                    <span className="font-mono-tabular text-[11px] text-ink-muted">{count}</span>
                    <button
                      type="button"
                      onClick={() => void deleteSection(sec.id)}
                      title="Delete section"
                      className="hidden size-5 items-center justify-center rounded text-ink-muted hover:text-[#E5484D] group-hover:flex"
                    >
                      <Trash2 className="size-3" strokeWidth={1.5} />
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>

      {/* Progress Card */}
      <div className="rounded-xl border border-hairline bg-panel p-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)] dark:shadow-none">
        <div className="mb-2.5 flex items-center justify-between">
          <h2 className="text-[12.5px] font-medium text-ink">Progress</h2>
          <span className="font-mono-tabular text-[12px] text-ink-secondary">{completionPct}%</span>
        </div>
        <div className="mb-3 h-1.5 w-full overflow-hidden rounded-full bg-active">
          <div
            className="h-full rounded-full bg-[#5E6AD2] transition-all duration-150"
            style={{ width: `${completionPct}%` }}
          />
        </div>
        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="rounded-md bg-subtle py-1.5">
            <div className="font-mono-tabular text-[13px] font-medium text-ink">{openCount}</div>
            <div className="text-[10.5px] text-ink-muted">Open</div>
          </div>
          <div className="rounded-md bg-subtle py-1.5">
            <div className="font-mono-tabular text-[13px] font-medium text-[#F5A623]">
              {inProgressCount}
            </div>
            <div className="text-[10.5px] text-ink-muted">Active</div>
          </div>
          <div className="rounded-md bg-subtle py-1.5">
            <div className="font-mono-tabular text-[13px] font-medium text-[#5E6AD2]">
              {doneCount}
            </div>
            <div className="text-[10.5px] text-ink-muted">Done</div>
          </div>
        </div>
      </div>

      {/* Hint footer */}
      <div className="flex items-center gap-1.5 px-1 text-[11px] text-ink-muted">
        <Target className="size-3 shrink-0" strokeWidth={1.5} />
        <span>Press Ctrl+O anytime to open repo in VS Code</span>
      </div>
    </aside>
  )
}
