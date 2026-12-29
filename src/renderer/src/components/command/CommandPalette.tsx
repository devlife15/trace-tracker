import { useMemo } from 'react'
import {
  Calendar,
  Code2,
  Columns3,
  Copy,
  Database,
  FileJson,
  FileText,
  Flame,
  FolderInput,
  FolderPlus,
  GitBranch,
  Inbox,
  Keyboard,
  Layers,
  Moon,
  PenSquare,
  Radar,
  Sun,
  Tag,
  Target,
  Terminal,
  Trash2
} from 'lucide-react'
import { toast } from 'sonner'
import { generateBranchSlug } from '@shared/utils/branch-slug'
import { useAppStore } from '@/store/useAppStore'
import { useThemeStore } from '@/store/useThemeStore'
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
  CommandShortcut
} from '@/components/ui/command'
import { StatusIcon } from '@/components/shared/StatusIcon'
import { PriorityIcon } from '@/components/shared/PriorityIcon'

export function CommandPalette(): React.ReactElement {
  const open = useAppStore((s) => s.commandPaletteOpen)
  const setOpen = useAppStore((s) => s.setCommandPaletteOpen)
  const projects = useAppStore((s) => s.projects)
  const tasks = useAppStore((s) => s.tasks)
  const labels = useAppStore((s) => s.labels)
  const activeProjectId = useAppStore((s) => s.activeProjectId)
  const activeTaskId = useAppStore((s) => s.activeTaskId)
  const drawerTaskId = useAppStore((s) => s.drawerTaskId)

  const setView = useAppStore((s) => s.setView)
  const openProject = useAppStore((s) => s.openProject)
  const openDrawer = useAppStore((s) => s.openDrawer)
  const openQuickCreate = useAppStore((s) => s.openQuickCreate)
  const openProjectModal = useAppStore((s) => s.openProjectModal)
  const openTriagePopover = useAppStore((s) => s.openTriagePopover)
  const updateTask = useAppStore((s) => s.updateTask)
  const deleteTask = useAppStore((s) => s.deleteTask)
  const toggleViewMode = useAppStore((s) => s.toggleViewMode)
  const setGroupBy = useAppStore((s) => s.setGroupBy)
  const toggleScratchpad = useAppStore((s) => s.toggleScratchpad)
  const setShortcutsSheetOpen = useAppStore((s) => s.setShortcutsSheetOpen)
  const theme = useThemeStore((s) => s.theme)
  const toggleTheme = useThemeStore((s) => s.toggleTheme)

  const contextTask = useMemo(() => {
    const id = drawerTaskId ?? activeTaskId
    return id ? tasks.find((t) => t.id === id) ?? null : null
  }, [drawerTaskId, activeTaskId, tasks])

  const currentProject = useMemo(
    () => (activeProjectId ? projects.find((p) => p.id === activeProjectId) ?? null : null),
    [projects, activeProjectId]
  )

  const run = (fn: () => void): void => {
    setOpen(false)
    fn()
  }

  return (
    <CommandDialog
      open={open}
      onOpenChange={setOpen}
      showCloseButton={false}
      className="max-w-[640px] sm:max-w-[640px] border border-hairline bg-surface p-0 text-ink shadow-2xl"
    >
      <CommandInput placeholder="Type a command or search..." />
      <CommandList>
        <CommandEmpty>No matching commands or issues.</CommandEmpty>

        {/* Group 1: Contextual Actions (only when an issue is selected or open) */}
        {contextTask && (
          <>
            <CommandGroup
              heading={`Current Issue · ${contextTask.identifier ?? 'INBOX'}`}
            >
              <CommandItem
                onSelect={() => run(() => openTriagePopover(contextTask.id, 'status'))}
              >
                <StatusIcon status={contextTask.status} />
                <span>Change Status</span>
                <CommandShortcut>S</CommandShortcut>
              </CommandItem>
              <CommandItem
                onSelect={() => run(() => openTriagePopover(contextTask.id, 'priority'))}
              >
                <PriorityIcon priority={contextTask.priority} />
                <span>Change Priority</span>
                <CommandShortcut>P</CommandShortcut>
              </CommandItem>
              <CommandItem
                onSelect={() => run(() => openTriagePopover(contextTask.id, 'labels'))}
              >
                <Tag className="size-3.5 text-ink-secondary" />
                <span>Edit Labels</span>
                <CommandShortcut>L</CommandShortcut>
              </CommandItem>
              <CommandItem
                onSelect={() => run(() => openTriagePopover(contextTask.id, 'milestone'))}
              >
                <Target className="size-3.5 text-ink-secondary" />
                <span>Set Milestone</span>
                <CommandShortcut>M</CommandShortcut>
              </CommandItem>
              <CommandItem
                onSelect={() => run(() => openTriagePopover(contextTask.id, 'move'))}
              >
                <FolderInput className="size-3.5 text-ink-secondary" />
                <span>Move Project / Section</span>
                <CommandShortcut>⇧ M</CommandShortcut>
              </CommandItem>
              <CommandItem
                onSelect={() => run(() => openTriagePopover(contextTask.id, 'due_date'))}
              >
                <Calendar className="size-3.5 text-ink-secondary" />
                <span>Set Due Date</span>
                <CommandShortcut>D</CommandShortcut>
              </CommandItem>
              <CommandItem
                onSelect={() =>
                  run(() => {
                    void updateTask(
                      { id: contextTask.id, isUpNext: !contextTask.isUpNext },
                      { undoLabel: 'Toggled Up Next' }
                    )
                  })
                }
              >
                <Flame className="size-3.5 text-[#F5A623]" />
                <span>
                  {contextTask.isUpNext ? 'Remove from Up Next' : 'Add to Up Next'}
                </span>
              </CommandItem>
              <CommandItem
                onSelect={() =>
                  run(() => {
                    const tLabels = labels.filter((l) => contextTask.labelIds.includes(l.id))
                    const slug = generateBranchSlug(contextTask, tLabels)
                    void window.api.system.copyText(slug)
                    toast.success(`Copied branch: ${slug}`)
                  })
                }
              >
                <GitBranch className="size-3.5 text-[#5E6AD2]" />
                <span>Copy Git Branch Slug</span>
                <CommandShortcut>B</CommandShortcut>
              </CommandItem>
              {contextTask.identifier && (
                <CommandItem
                  onSelect={() =>
                    run(() => {
                      void window.api.system.copyText(contextTask.identifier!)
                      toast.success(`Copied ${contextTask.identifier}`)
                    })
                  }
                >
                  <Copy className="size-3.5 text-ink-secondary" />
                  <span>Copy Issue ID ({contextTask.identifier})</span>
                  <CommandShortcut>⇧ C</CommandShortcut>
                </CommandItem>
              )}
              <CommandItem
                onSelect={() => run(() => void deleteTask(contextTask.id))}
                className="text-[#E5484D]"
              >
                <Trash2 className="size-3.5 text-[#E5484D]" />
                <span>Delete Issue</span>
                <CommandShortcut>⌫</CommandShortcut>
              </CommandItem>
            </CommandGroup>
            <CommandSeparator />
          </>
        )}

        {/* Group 2: Quick Jump */}
        <CommandGroup heading="Quick Jump">
          <CommandItem onSelect={() => run(() => setView('focus'))}>
            <Flame className="size-3.5 text-[#F5A623]" />
            <span>Go to Active Focus</span>
            <CommandShortcut>G F</CommandShortcut>
          </CommandItem>
          <CommandItem onSelect={() => run(() => setView('inbox'))}>
            <Inbox className="size-3.5 text-ink-secondary" />
            <span>Go to Inbox</span>
            <CommandShortcut>G I</CommandShortcut>
          </CommandItem>
          <CommandItem onSelect={() => run(() => setView('radar'))}>
            <Radar className="size-3.5 text-ink-secondary" />
            <span>Go to Projects Radar</span>
            <CommandShortcut>G P</CommandShortcut>
          </CommandItem>

          {projects.map((p) => (
            <CommandItem
              key={p.id}
              value={`project ${p.name} ${p.key}`}
              onSelect={() => run(() => openProject(p.id))}
            >
              <span
                className="size-2 shrink-0 rounded-full"
                style={{ backgroundColor: p.color }}
              />
              <span>{p.name}</span>
              <CommandShortcut>{p.key}</CommandShortcut>
            </CommandItem>
          ))}

          {tasks.slice(0, 60).map((t) => (
            <CommandItem
              key={t.id}
              value={`issue ${t.identifier ?? 'inbox'} ${t.title}`}
              onSelect={() => run(() => openDrawer(t.id))}
            >
              <StatusIcon status={t.status} />
              <span className="font-mono-tabular text-[11.5px] text-ink-secondary">
                {t.identifier ?? 'INBOX'}
              </span>
              <span className="truncate">{t.title}</span>
            </CommandItem>
          ))}
        </CommandGroup>

        <CommandSeparator />

        {/* Group 3: Create & View Controls */}
        <CommandGroup heading="Create & View Controls">
          <CommandItem onSelect={() => run(() => openQuickCreate())}>
            <PenSquare className="size-3.5 text-ink-secondary" />
            <span>New Issue</span>
            <CommandShortcut>C</CommandShortcut>
          </CommandItem>
          <CommandItem onSelect={() => run(() => openProjectModal(null))}>
            <FolderPlus className="size-3.5 text-ink-secondary" />
            <span>New Project</span>
          </CommandItem>
          <CommandItem onSelect={() => run(() => toggleViewMode())}>
            <Columns3 className="size-3.5 text-ink-secondary" />
            <span>Switch List / Board View</span>
            <CommandShortcut>V</CommandShortcut>
          </CommandItem>
          <CommandItem onSelect={() => run(() => setGroupBy('status'))}>
            <Layers className="size-3.5 text-ink-secondary" />
            <span>Group by Status</span>
          </CommandItem>
          <CommandItem onSelect={() => run(() => setGroupBy('section'))}>
            <Layers className="size-3.5 text-ink-secondary" />
            <span>Group by Section</span>
          </CommandItem>
          <CommandItem onSelect={() => run(() => setGroupBy('milestone'))}>
            <Target className="size-3.5 text-ink-secondary" />
            <span>Group by Milestone</span>
          </CommandItem>
          <CommandItem onSelect={() => run(() => toggleScratchpad())}>
            <FileText className="size-3.5 text-ink-secondary" />
            <span>Toggle &ldquo;Where I Left Off&rdquo; Scratchpad</span>
          </CommandItem>
        </CommandGroup>

        <CommandSeparator />

        {/* Group 4: Utilities */}
        <CommandGroup heading="Utilities">
          {currentProject && (
            <>
              <CommandItem
                onSelect={() =>
                  run(() => {
                    if (!currentProject.localPath) {
                      toast.error('No local repo path configured')
                      openProjectModal(currentProject.id)
                      return
                    }
                    void window.api.system.openInVSCode(currentProject.localPath).then((res) => {
                      if (!res.ok) toast.error(res.error ?? 'Failed to open VS Code')
                    })
                  })
                }
              >
                <Code2 className="size-3.5 text-ink-secondary" />
                <span>Open {currentProject.name} in VS Code</span>
                <CommandShortcut>Ctrl O</CommandShortcut>
              </CommandItem>
              <CommandItem
                onSelect={() =>
                  run(() => {
                    if (!currentProject.localPath) {
                      toast.error('No local repo path configured')
                      openProjectModal(currentProject.id)
                      return
                    }
                    void window.api.system.openInTerminal(currentProject.localPath).then((res) => {
                      if (!res.ok) toast.error(res.error ?? 'Failed to open Terminal')
                    })
                  })
                }
              >
                <Terminal className="size-3.5 text-ink-secondary" />
                <span>Open {currentProject.name} in Terminal</span>
              </CommandItem>
            </>
          )}
          <CommandItem
            onSelect={() =>
              run(() => {
                void window.api.system.exportBackupSQLite().then((r) => {
                  if (!r.canceled) toast.success('SQLite backup exported')
                })
              })
            }
          >
            <Database className="size-3.5 text-ink-secondary" />
            <span>Export SQLite Backup (.db)</span>
          </CommandItem>
          <CommandItem
            onSelect={() =>
              run(() => {
                void window.api.system.exportBackupJSON().then((r) => {
                  if (!r.canceled) toast.success('JSON backup exported')
                })
              })
            }
          >
            <FileJson className="size-3.5 text-ink-secondary" />
            <span>Export JSON Backup (.json)</span>
          </CommandItem>
          <CommandItem onSelect={() => run(() => toggleTheme())}>
            {theme === 'dark' ? (
              <Sun className="size-3.5 text-ink-secondary" />
            ) : (
              <Moon className="size-3.5 text-ink-secondary" />
            )}
            <span>Switch to {theme === 'dark' ? 'Light' : 'Dark'} Mode</span>
          </CommandItem>
          <CommandItem onSelect={() => run(() => setShortcutsSheetOpen(true))}>
            <Keyboard className="size-3.5 text-ink-secondary" />
            <span>Keyboard Shortcuts Cheat Sheet</span>
            <CommandShortcut>?</CommandShortcut>
          </CommandItem>
        </CommandGroup>
      </CommandList>

      <div className="flex items-center justify-between border-t border-hairline bg-panel/60 px-4 py-2 text-[11.5px] text-ink-muted">
        <div className="flex items-center gap-3">
          <span>↑↓ Navigate</span>
          <span>↵ Select</span>
        </div>
        <span>Esc Close</span>
      </div>
    </CommandDialog>
  )
}
