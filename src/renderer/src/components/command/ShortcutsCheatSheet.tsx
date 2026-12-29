import { useAppStore } from '@/store/useAppStore'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'

const GROUPS: { title: string; items: { keys: string; desc: string }[] }[] = [
  {
    title: 'Global & App',
    items: [
      { keys: 'Ctrl + Shift + Space', desc: 'OS-wide Quick Capture window' },
      { keys: 'Ctrl + K', desc: 'Open Command Palette' },
      { keys: 'C', desc: 'Create new issue' },
      { keys: '/', desc: 'Focus filter / search input' },
      { keys: '[', desc: 'Toggle left sidebar' },
      { keys: 'Ctrl + Z', desc: 'Undo last triage action' },
      { keys: 'Esc', desc: 'Close modal / drawer / deselect' },
      { keys: '?', desc: 'Open Shortcuts Cheat Sheet' }
    ]
  },
  {
    title: 'Navigation',
    items: [
      { keys: 'G then F', desc: 'Go to Active Focus' },
      { keys: 'G then I', desc: 'Go to Inbox' },
      { keys: 'G then P', desc: 'Go to Projects Radar' },
      { keys: 'V', desc: 'Toggle List / Board view' },
      { keys: 'J / K or ↑ / ↓', desc: 'Move active row down / up' },
      { keys: 'Enter', desc: 'Open issue detail drawer' },
      { keys: 'Shift + Enter', desc: 'Open issue full-screen' },
      { keys: 'Ctrl + O', desc: 'Open repo in VS Code' }
    ]
  },
  {
    title: 'Hover / Active Triage',
    items: [
      { keys: 'S', desc: 'Change Status' },
      { keys: 'P', desc: 'Change Priority' },
      { keys: '1 / 2 / 3 / 4 / 0', desc: 'Set Urgent / High / Med / Low / None' },
      { keys: 'L', desc: 'Edit Labels' },
      { keys: 'M', desc: 'Set Milestone' },
      { keys: 'Shift + M', desc: 'Move to Project / Section' },
      { keys: 'D', desc: 'Set Due Date' },
      { keys: 'B', desc: 'Copy Git branch slug' },
      { keys: 'Shift + C', desc: 'Copy Issue ID' },
      { keys: 'Backspace', desc: 'Delete issue (with 5s Undo)' }
    ]
  }
]

export function ShortcutsCheatSheet(): React.ReactElement {
  const open = useAppStore((s) => s.shortcutsSheetOpen)
  const setOpen = useAppStore((s) => s.setShortcutsSheetOpen)

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="max-w-[660px] border border-hairline bg-surface p-0 text-ink shadow-none">
        <DialogHeader className="border-b border-hairline px-5 py-3">
          <DialogTitle className="text-[14px] font-medium">Keyboard Shortcuts</DialogTitle>
        </DialogHeader>

        <div className="grid max-h-[70vh] grid-cols-1 gap-5 overflow-y-auto p-5 md:grid-cols-2">
          {GROUPS.map((group) => (
            <div key={group.title} className="space-y-2">
              <h3 className="text-[11px] font-medium tracking-[0.03em] text-ink-muted uppercase">
                {group.title}
              </h3>
              <div className="space-y-1">
                {group.items.map((item) => (
                  <div
                    key={item.keys}
                    className="flex items-center justify-between gap-3 rounded px-1.5 py-1 text-[12.5px] hover:bg-subtle"
                  >
                    <span className="text-ink-secondary">{item.desc}</span>
                    <span className="inline-flex shrink-0 items-center gap-1">
                      {item.keys.split(/\s*\+\s*|\s+then\s+/).map((k, idx) => (
                        <kbd
                          key={`${k}-${idx}`}
                          className="inline-flex h-[22px] min-w-[22px] items-center justify-center rounded-[5px] border border-hairline bg-subtle px-1.5 font-sans text-[11px] font-medium leading-none text-ink-secondary shadow-[0_1px_0_rgba(15,23,42,0.06)] dark:shadow-none"
                        >
                          {k}
                        </kbd>
                      ))}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  )
}
