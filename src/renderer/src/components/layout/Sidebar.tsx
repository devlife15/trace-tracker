import { useMemo, useState } from 'react'
import {
  ChevronDown,
  ChevronRight,
  Database,
  Flame,
  FolderKanban,
  Inbox,
  Keyboard,
  PenSquare,
  Plus,
  Search
} from 'lucide-react'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'
import { useAppStore } from '@/store/useAppStore'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'

export function Sidebar(): React.ReactElement | null {
  const sidebarCollapsed = useAppStore((s) => s.sidebarCollapsed)
  const activeView = useAppStore((s) => s.activeView)
  const activeProjectId = useAppStore((s) => s.activeProjectId)
  const projects = useAppStore((s) => s.projects)
  const tasks = useAppStore((s) => s.tasks)

  const setView = useAppStore((s) => s.setView)
  const openProject = useAppStore((s) => s.openProject)
  const openQuickCreate = useAppStore((s) => s.openQuickCreate)
  const openProjectModal = useAppStore((s) => s.openProjectModal)
  const setCommandPaletteOpen = useAppStore((s) => s.setCommandPaletteOpen)
  const setShortcutsSheetOpen = useAppStore((s) => s.setShortcutsSheetOpen)

  const [projectsSectionOpen, setProjectsSectionOpen] = useState(true)
  const [archivedOpen, setArchivedOpen] = useState(false)

  const inboxCount = useMemo(
    () =>
      tasks.filter(
        (t) => t.projectId === null && t.status !== 'done' && t.status !== 'canceled'
      ).length,
    [tasks]
  )

  const focusCount = useMemo(
    () =>
      tasks.filter(
        (t) =>
          t.status === 'in_progress' ||
          (t.isUpNext && t.status !== 'done' && t.status !== 'canceled')
      ).length,
    [tasks]
  )

  const activeProjects = useMemo(
    () => projects.filter((p) => p.status === 'active'),
    [projects]
  )

  const otherProjects = useMemo(
    () => projects.filter((p) => p.status !== 'active'),
    [projects]
  )

  if (sidebarCollapsed) return null

  const handleExportSQLite = async (): Promise<void> => {
    const res = await window.api.system.exportBackupSQLite()
    if (!res.canceled) toast.success('SQLite backup saved')
  }

  const handleExportJSON = async (): Promise<void> => {
    const res = await window.api.system.exportBackupJSON()
    if (!res.canceled) toast.success('JSON backup saved')
  }

  return (
    <aside className="flex h-full w-[236px] shrink-0 flex-col bg-chrome px-3 pb-2.5 pt-1 text-[13px]">
      {/* Top Search + Quick Compose */}
      <div className="mb-3 flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => setCommandPaletteOpen(true)}
          className="flex h-8 flex-1 items-center justify-between rounded-md border border-hairline bg-surface px-2.5 text-[12.5px] text-ink-secondary transition-colors duration-100 hover:border-hairline-strong hover:text-ink"
        >
          <span className="flex items-center gap-2">
            <Search className="size-3.5 text-ink-muted" strokeWidth={1.5} />
            <span>Search</span>
          </span>
          <kbd className="font-mono-tabular text-[10.5px] text-ink-muted">Ctrl K</kbd>
        </button>

        <button
          type="button"
          onClick={() => openQuickCreate()}
          title="New Issue (C)"
          className="flex size-8 shrink-0 items-center justify-center rounded-md border border-hairline bg-surface text-ink transition-colors duration-100 hover:border-hairline-strong hover:bg-hover"
        >
          <PenSquare className="size-3.5" strokeWidth={1.5} />
        </button>
      </div>

      {/* Scrollable Navigation */}
      <nav className="flex-1 space-y-5 overflow-y-auto pr-0.5">
        {/* Primary Views */}
        <div className="space-y-0.5">
          <button
            type="button"
            onClick={() => setView('focus')}
            className={cn(
              'flex h-8 w-full items-center justify-between rounded-md px-2.5 text-left transition-colors duration-100',
              activeView === 'focus'
                ? 'bg-active font-medium text-ink'
                : 'text-ink-secondary hover:bg-hover hover:text-ink'
            )}
          >
            <span className="flex items-center gap-2.5 truncate">
              <Flame
                className={cn(
                  'size-4 shrink-0',
                  activeView === 'focus' ? 'text-[#F5A623]' : 'text-ink-secondary'
                )}
                strokeWidth={1.5}
              />
              <span className="truncate">Active Focus</span>
            </span>
            {focusCount > 0 && (
              <span className="font-mono-tabular text-[11.5px] text-ink-muted">{focusCount}</span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setView('inbox')}
            className={cn(
              'flex h-8 w-full items-center justify-between rounded-md px-2.5 text-left transition-colors duration-100',
              activeView === 'inbox'
                ? 'bg-active font-medium text-ink'
                : 'text-ink-secondary hover:bg-hover hover:text-ink'
            )}
          >
            <span className="flex items-center gap-2.5 truncate">
              <Inbox className="size-4 shrink-0" strokeWidth={1.5} />
              <span className="truncate">Inbox</span>
            </span>
            {inboxCount > 0 && (
              <span className="font-mono-tabular text-[11.5px] font-medium text-ink-secondary">
                {inboxCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setView('radar')}
            className={cn(
              'flex h-8 w-full items-center justify-between rounded-md px-2.5 text-left transition-colors duration-100',
              activeView === 'radar'
                ? 'bg-active font-medium text-ink'
                : 'text-ink-secondary hover:bg-hover hover:text-ink'
            )}
          >
            <span className="flex items-center gap-2.5 truncate">
              <FolderKanban className="size-4 shrink-0" strokeWidth={1.5} />
              <span className="truncate">Projects</span>
            </span>
            {projects.length > 0 && (
              <span className="font-mono-tabular text-[11.5px] text-ink-muted">
                {projects.length}
              </span>
            )}
          </button>
        </div>

        {/* Active Projects Section */}
        <div>
          <div className="mb-1 flex items-center justify-between px-2.5">
            <button
              type="button"
              onClick={() => setProjectsSectionOpen((v) => !v)}
              className="flex items-center gap-1 text-[11.5px] font-medium text-ink-muted transition-colors duration-100 hover:text-ink-secondary"
            >
              <span>Your projects</span>
              {projectsSectionOpen ? (
                <ChevronDown className="size-3" strokeWidth={1.5} />
              ) : (
                <ChevronRight className="size-3" strokeWidth={1.5} />
              )}
            </button>
            <button
              type="button"
              onClick={() => openProjectModal(null)}
              title="New Project"
              className="flex size-5 items-center justify-center rounded text-ink-muted transition-colors duration-100 hover:bg-hover hover:text-ink"
            >
              <Plus className="size-3.5" strokeWidth={1.5} />
            </button>
          </div>

          {projectsSectionOpen && (
            <div className="space-y-0.5">
              {activeProjects.length === 0 ? (
                <button
                  type="button"
                  onClick={() => openProjectModal(null)}
                  className="flex h-8 w-full items-center gap-2.5 rounded-md px-2.5 text-[12.5px] text-ink-muted transition-colors duration-100 hover:bg-hover hover:text-ink-secondary"
                >
                  <Plus className="size-3.5" strokeWidth={1.5} />
                  <span>New project</span>
                </button>
              ) : (
                activeProjects.map((project) => {
                  const isSelected = activeView === 'project' && activeProjectId === project.id
                  return (
                    <button
                      key={project.id}
                      type="button"
                      onClick={() => openProject(project.id)}
                      className={cn(
                        'group flex h-8 w-full items-center justify-between rounded-md px-2.5 text-left transition-colors duration-100',
                        isSelected
                          ? 'bg-active font-medium text-ink'
                          : 'text-ink-secondary hover:bg-hover hover:text-ink'
                      )}
                    >
                      <span className="flex min-w-0 items-center gap-2.5">
                        <span
                          className="size-2 shrink-0 rounded-full"
                          style={{ backgroundColor: project.color }}
                        />
                        <span className="truncate">{project.name}</span>
                      </span>
                      <span className="ml-2 shrink-0 font-mono-tabular text-[11px] text-ink-muted opacity-0 transition-opacity group-hover:opacity-100">
                        {project.key}
                      </span>
                    </button>
                  )
                })
              )}
            </div>
          )}
        </div>

        {/* Collapsed Paused / Idea / Shipped drawer */}
        {otherProjects.length > 0 && (
          <div>
            <button
              type="button"
              onClick={() => setArchivedOpen((v) => !v)}
              className="mb-1 flex w-full items-center justify-between px-2.5 text-[11.5px] font-medium text-ink-muted transition-colors duration-100 hover:text-ink-secondary"
            >
              <span className="flex items-center gap-1">
                <span>Paused &amp; Shipped</span>
                {archivedOpen ? (
                  <ChevronDown className="size-3" strokeWidth={1.5} />
                ) : (
                  <ChevronRight className="size-3" strokeWidth={1.5} />
                )}
              </span>
              <span className="font-mono-tabular text-[11px]">{otherProjects.length}</span>
            </button>

            {archivedOpen && (
              <div className="space-y-0.5">
                {otherProjects.map((project) => {
                  const isSelected = activeView === 'project' && activeProjectId === project.id
                  return (
                    <button
                      key={project.id}
                      type="button"
                      onClick={() => openProject(project.id)}
                      className={cn(
                        'flex h-8 w-full items-center justify-between rounded-md px-2.5 text-left transition-colors duration-100',
                        isSelected
                          ? 'bg-active font-medium text-ink'
                          : 'text-ink-muted hover:bg-hover hover:text-ink-secondary'
                      )}
                    >
                      <span className="flex min-w-0 items-center gap-2.5">
                        <span
                          className="size-2 shrink-0 rounded-full opacity-60"
                          style={{ backgroundColor: project.color }}
                        />
                        <span className="truncate">{project.name}</span>
                      </span>
                      <span className="ml-2 shrink-0 text-[10.5px] capitalize text-ink-muted">
                        {project.status}
                      </span>
                    </button>
                  )
                })}
              </div>
            )}
          </div>
        )}
      </nav>

      {/* Quiet Bottom Footer */}
      <div className="mt-2 flex items-center justify-between pt-2">
        <button
          type="button"
          onClick={() => setShortcutsSheetOpen(true)}
          title="Keyboard shortcuts (?)"
          className="flex h-7 items-center gap-1.5 rounded-md px-2 text-[12px] text-ink-muted transition-colors duration-100 hover:bg-hover hover:text-ink-secondary"
        >
          <Keyboard className="size-3.5" strokeWidth={1.5} />
          <span>Shortcuts</span>
        </button>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              title="Export local backup"
              className="flex h-7 items-center gap-1.5 rounded-md px-2 text-[12px] text-ink-muted transition-colors duration-100 hover:bg-hover hover:text-ink-secondary"
            >
              <Database className="size-3.5" strokeWidth={1.5} />
              <span>Backup</span>
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            align="end"
            side="top"
            className="w-44 border-hairline bg-surface text-ink"
          >
            <DropdownMenuItem
              onClick={() => void handleExportSQLite()}
              className="text-[12.5px] focus:bg-hover"
            >
              Export SQLite (.db)
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={() => void handleExportJSON()}
              className="text-[12.5px] focus:bg-hover"
            >
              Export JSON Dump
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </aside>
  )
}
