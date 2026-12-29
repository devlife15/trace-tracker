import { useEffect, useRef } from 'react'
import { toast } from 'sonner'
import type { TaskPriority } from '@shared/types'
import { generateBranchSlug } from '@shared/utils/branch-slug'
import { useAppStore } from '@/store/useAppStore'

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false
  const tag = target.tagName
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true
  if (target.isContentEditable) return true
  if (target.closest('[contenteditable="true"], .ProseMirror')) return true
  return false
}

export function useKeyboardShortcuts(): void {
  const gChordRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const gChordActiveRef = useRef(false)

  useEffect(() => {
    const clearChord = (): void => {
      gChordActiveRef.current = false
      if (gChordRef.current) {
        clearTimeout(gChordRef.current)
        gChordRef.current = null
      }
    }

    const onKeyDown = (e: KeyboardEvent): void => {
      const store = useAppStore.getState()
      const key = e.key
      const lower = key.toLowerCase()
      const mod = e.ctrlKey || e.metaKey
      const editable = isEditableTarget(e.target)

      // 1. Ctrl+K ALWAYS overrides input focus
      if (mod && !e.shiftKey && !e.altKey && lower === 'k') {
        e.preventDefault()
        clearChord()
        store.setCommandPaletteOpen(!store.commandPaletteOpen)
        return
      }

      // 2. Escape ALWAYS overrides input focus
      if (key === 'Escape') {
        clearChord()
        if (store.activeTriagePopover) {
          e.preventDefault()
          store.closeTriagePopover()
          return
        }
        if (store.commandPaletteOpen) {
          e.preventDefault()
          store.setCommandPaletteOpen(false)
          return
        }
        if (store.shortcutsSheetOpen) {
          e.preventDefault()
          store.setShortcutsSheetOpen(false)
          return
        }
        if (store.quickCreateOpen) {
          e.preventDefault()
          store.closeQuickCreate()
          return
        }
        if (store.projectModalOpen) {
          e.preventDefault()
          store.closeProjectModal()
          return
        }
        if (editable && e.target instanceof HTMLElement) {
          e.target.blur()
          return
        }
        if (store.drawerTaskId) {
          e.preventDefault()
          store.closeDrawer()
          return
        }
        if (store.activeTaskId) {
          store.setActiveTaskId(null)
        }
        return
      }

      // Input-Focus Guard: ignore all other shortcuts while typing in inputs / Tiptap
      if (editable) return

      // Ignore shortcuts while a modal/palette/popover is open
      if (
        store.commandPaletteOpen ||
        store.quickCreateOpen ||
        store.projectModalOpen ||
        store.shortcutsSheetOpen ||
        store.activeTriagePopover
      ) {
        return
      }

      // Ctrl+Z -> Undo
      if (mod && !e.shiftKey && !e.altKey && lower === 'z') {
        e.preventDefault()
        clearChord()
        void store.undoLastAction()
        return
      }

      // Ctrl+O -> Open current project in VS Code
      if (mod && !e.shiftKey && !e.altKey && lower === 'o') {
        e.preventDefault()
        clearChord()
        const project = store.activeProjectId
          ? store.projects.find((p) => p.id === store.activeProjectId)
          : null
        if (!project) {
          toast('Open a project first to launch VS Code')
          return
        }
        if (!project.localPath) {
          toast.error(`Set a local repo path for ${project.name} first`)
          store.openProjectModal(project.id)
          return
        }
        void window.api.system.openInVSCode(project.localPath).then((res) => {
          if (!res.ok) toast.error(res.error ?? 'Failed to open VS Code')
        })
        return
      }

      if (mod || e.altKey) return

      // G + <key> chord completion (600ms timeout)
      if (gChordActiveRef.current) {
        clearChord()
        if (lower === 'f') {
          e.preventDefault()
          store.setView('focus')
          return
        }
        if (lower === 'i') {
          e.preventDefault()
          store.setView('inbox')
          return
        }
        if (lower === 'p') {
          e.preventDefault()
          store.setView('radar')
          return
        }
      }

      if (!e.shiftKey && lower === 'g') {
        e.preventDefault()
        gChordActiveRef.current = true
        gChordRef.current = setTimeout(clearChord, 600)
        return
      }

      // Global App Shortcuts
      if (!e.shiftKey && lower === 'c') {
        e.preventDefault()
        store.openQuickCreate()
        return
      }

      if (key === '/') {
        e.preventDefault()
        store.triggerFilterFocus()
        return
      }

      if (key === '[') {
        e.preventDefault()
        store.toggleSidebar()
        return
      }

      if (key === '?') {
        e.preventDefault()
        store.setShortcutsSheetOpen(true)
        return
      }

      if (!e.shiftKey && lower === 'v' && store.activeView === 'project') {
        e.preventDefault()
        store.toggleViewMode()
        return
      }

      // Navigation: J / K / ArrowDown / ArrowUp
      if (
        !store.drawerTaskId &&
        (lower === 'j' || key === 'ArrowDown' || lower === 'k' || key === 'ArrowUp')
      ) {
        const ids = store.visibleTaskIds
        if (ids.length === 0) return
        e.preventDefault()
        const down = lower === 'j' || key === 'ArrowDown'
        const idx = store.activeTaskId ? ids.indexOf(store.activeTaskId) : -1
        let nextIdx = 0
        if (idx === -1) {
          nextIdx = down ? 0 : ids.length - 1
        } else {
          nextIdx = down ? Math.min(ids.length - 1, idx + 1) : Math.max(0, idx - 1)
        }
        const nextId = ids[nextIdx]
        if (nextId) {
          store.setActiveTaskId(nextId)
          const el = document.querySelector(`[data-task-id="${nextId}"]`)
          el?.scrollIntoView({ block: 'nearest' })
        }
        return
      }

      // Enter / Shift+Enter -> Open issue drawer / fullscreen
      if (key === 'Enter') {
        if (store.drawerTaskId && e.shiftKey) {
          e.preventDefault()
          store.toggleDrawerFullscreen()
          return
        }
        if (!store.drawerTaskId && store.activeTaskId) {
          e.preventDefault()
          store.openDrawer(store.activeTaskId, e.shiftKey)
          return
        }
      }

      // Triage Shortcuts (operate on open drawer task or hovered/selected activeTaskId)
      const targetTaskId = store.drawerTaskId ?? store.activeTaskId
      if (!targetTaskId) return
      const targetTask = store.tasks.find((t) => t.id === targetTaskId)
      if (!targetTask) return

      if (!e.shiftKey && lower === 's') {
        e.preventDefault()
        store.openTriagePopover(targetTask.id, 'status')
        return
      }

      if (!e.shiftKey && lower === 'p') {
        e.preventDefault()
        store.openTriagePopover(targetTask.id, 'priority')
        return
      }

      if (!e.shiftKey && ['0', '1', '2', '3', '4'].includes(key)) {
        e.preventDefault()
        const priority = Number(key) as TaskPriority
        void store.updateTask({ id: targetTask.id, priority }, { undoLabel: 'Changed priority' })
        return
      }

      if (!e.shiftKey && lower === 'l') {
        e.preventDefault()
        store.openTriagePopover(targetTask.id, 'labels')
        return
      }

      if (!e.shiftKey && lower === 'm') {
        e.preventDefault()
        store.openTriagePopover(targetTask.id, 'milestone')
        return
      }

      if (e.shiftKey && lower === 'm') {
        e.preventDefault()
        store.openTriagePopover(targetTask.id, 'move')
        return
      }

      if (!e.shiftKey && lower === 'd') {
        e.preventDefault()
        store.openTriagePopover(targetTask.id, 'due_date')
        return
      }

      if (!e.shiftKey && lower === 'b') {
        e.preventDefault()
        const taskLabels = store.labels.filter((l) => targetTask.labelIds.includes(l.id))
        const slug = generateBranchSlug(targetTask, taskLabels)
        void window.api.system.copyText(slug)
        toast.success(`Copied branch: ${slug}`)
        return
      }

      if (e.shiftKey && lower === 'c') {
        e.preventDefault()
        const idText = targetTask.identifier ?? targetTask.title
        void window.api.system.copyText(idText)
        toast.success(`Copied ${idText}`)
        return
      }

      if (key === 'Backspace') {
        e.preventDefault()
        void store.deleteTask(targetTask.id)
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => {
      clearChord()
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [])
}
