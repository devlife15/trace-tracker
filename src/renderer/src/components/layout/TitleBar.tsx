import { useEffect, useState } from 'react'
import { Copy, Minus, Moon, PanelLeft, Square, Sun, X } from 'lucide-react'
import { useAppStore } from '@/store/useAppStore'
import { useThemeStore } from '@/store/useThemeStore'
import { TraceLogo } from '@/components/shared/TraceLogo'

export function TitleBar(): React.ReactElement {
  const [isMaximized, setIsMaximized] = useState(false)
  const sidebarCollapsed = useAppStore((s) => s.sidebarCollapsed)
  const toggleSidebar = useAppStore((s) => s.toggleSidebar)
  const theme = useThemeStore((s) => s.theme)
  const toggleTheme = useThemeStore((s) => s.toggleTheme)

  useEffect(() => {
    void window.api.system.windowIsMaximized().then(setIsMaximized)
    return window.api.system.onWindowMaximized(setIsMaximized)
  }, [])

  return (
    <header className="app-drag flex h-9 shrink-0 items-center justify-between bg-chrome px-3 select-none">
      <div className="app-no-drag flex items-center gap-2">
        <button
          type="button"
          onClick={toggleSidebar}
          title="Toggle sidebar ([)"
          className="flex size-6 items-center justify-center rounded-md text-ink-secondary transition-colors duration-100 hover:bg-hover hover:text-ink"
        >
          <PanelLeft className="size-3.5" strokeWidth={1.5} />
        </button>
        <div className="flex items-center gap-2 pl-0.5">
          <TraceLogo className="h-3.5 w-auto" />
          <span className="text-[13px] font-medium tracking-[-0.01em] text-ink">Trace</span>
          {sidebarCollapsed && (
            <span className="rounded bg-subtle px-1.5 py-0.5 font-mono-tabular text-[10px] text-ink-muted">
              [
            </span>
          )}
        </div>
      </div>

      <div className="app-no-drag flex items-center gap-0.5">
        <button
          type="button"
          onClick={toggleTheme}
          title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          aria-label="Toggle theme"
          className="mr-1.5 flex size-7 items-center justify-center rounded-md text-ink-secondary transition-colors duration-100 hover:bg-hover hover:text-ink"
        >
          {theme === 'dark' ? (
            <Sun className="size-3.5" strokeWidth={1.5} />
          ) : (
            <Moon className="size-3.5" strokeWidth={1.5} />
          )}
        </button>
        <button
          type="button"
          onClick={() => void window.api.system.windowMinimize()}
          aria-label="Minimize"
          className="flex h-7 w-8 items-center justify-center rounded-md text-ink-secondary transition-colors duration-100 hover:bg-hover hover:text-ink"
        >
          <Minus className="size-3.5" strokeWidth={1.5} />
        </button>
        <button
          type="button"
          onClick={() => void window.api.system.windowMaximize().then(setIsMaximized)}
          aria-label={isMaximized ? 'Restore' : 'Maximize'}
          className="flex h-7 w-8 items-center justify-center rounded-md text-ink-secondary transition-colors duration-100 hover:bg-hover hover:text-ink"
        >
          {isMaximized ? (
            <Copy className="size-3 rotate-90" strokeWidth={1.5} />
          ) : (
            <Square className="size-3" strokeWidth={1.5} />
          )}
        </button>
        <button
          type="button"
          onClick={() => void window.api.system.windowClose()}
          aria-label="Close"
          className="flex h-7 w-8 items-center justify-center rounded-md text-ink-secondary transition-colors duration-100 hover:bg-[#E5484D]/85 hover:text-white"
        >
          <X className="size-3.5" strokeWidth={1.5} />
        </button>
      </div>
    </header>
  )
}
