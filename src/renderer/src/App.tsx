import { useEffect } from 'react'
import { TooltipProvider } from '@/components/ui/tooltip'
import { Toaster } from '@/components/ui/sonner'
import { cn } from '@/lib/utils'
import { useAppStore } from '@/store/useAppStore'
import { useThemeStore } from '@/store/useThemeStore'
import { useKeyboardShortcuts } from '@/hooks/useKeyboardShortcuts'
import { TitleBar } from '@/components/layout/TitleBar'
import { Sidebar } from '@/components/layout/Sidebar'
import { ActiveFocusView } from '@/views/ActiveFocusView'
import { InboxView } from '@/views/InboxView'
import { ProjectsRadarView } from '@/views/ProjectsRadarView'
import { ProjectView } from '@/views/ProjectView'
import { IssueDetailView } from '@/views/IssueDetailView'
import { QuickCreateModal } from '@/components/issues/QuickCreateModal'
import { GlobalTriageOverlay } from '@/components/issues/TriagePopovers'
import { ProjectModal } from '@/components/projects/ProjectModal'
import { CommandPalette } from '@/components/command/CommandPalette'
import { ShortcutsCheatSheet } from '@/components/command/ShortcutsCheatSheet'

export function App(): React.ReactElement {
  const hydrate = useAppStore((s) => s.hydrate)
  const activeView = useAppStore((s) => s.activeView)
  const drawerTaskId = useAppStore((s) => s.drawerTaskId)
  const sidebarCollapsed = useAppStore((s) => s.sidebarCollapsed)
  const syncFromStorage = useThemeStore((s) => s.syncFromStorage)

  useKeyboardShortcuts()

  useEffect(() => {
    void hydrate()
    const offData = window.api.system.onDataChanged(() => {
      void hydrate()
    })
    const onStorage = (e: StorageEvent): void => {
      if (e.key === 'trace-theme') syncFromStorage()
    }
    window.addEventListener('storage', onStorage)
    return () => {
      offData()
      window.removeEventListener('storage', onStorage)
    }
  }, [hydrate, syncFromStorage])

  return (
    <TooltipProvider delayDuration={250}>
      <div className="flex h-screen w-screen flex-col overflow-hidden bg-chrome text-ink">
        <TitleBar />
        <div className="flex min-h-0 flex-1 overflow-hidden">
          <Sidebar />
          <main
            className={cn(
              'min-w-0 flex-1 overflow-hidden pb-2 pr-2',
              sidebarCollapsed ? 'pl-2' : 'pl-0'
            )}
          >
            <div className="flex h-full w-full flex-col overflow-hidden rounded-xl border border-hairline bg-canvas shadow-[0_1px_2px_rgba(15,23,42,0.04)] dark:shadow-none">
              {drawerTaskId ? (
                <IssueDetailView />
              ) : (
                <>
                  {activeView === 'focus' && <ActiveFocusView />}
                  {activeView === 'inbox' && <InboxView />}
                  {activeView === 'radar' && <ProjectsRadarView />}
                  {activeView === 'project' && <ProjectView />}
                </>
              )}
            </div>
          </main>
        </div>

        <QuickCreateModal />
        <ProjectModal />
        <GlobalTriageOverlay />
        <CommandPalette />
        <ShortcutsCheatSheet />
        <Toaster position="bottom-right" />
      </div>
    </TooltipProvider>
  )
}

export default App
