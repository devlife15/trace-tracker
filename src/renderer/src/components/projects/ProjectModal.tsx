import { useEffect, useState } from 'react'
import { FolderOpen, Trash2 } from 'lucide-react'
import { PROJECT_COLORS, PROJECT_STATUS_LIST, type ProjectStatus } from '@shared/types'
import { cn } from '@/lib/utils'
import { useAppStore } from '@/store/useAppStore'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'

function deriveKey(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean)
  if (words.length === 0) return ''
  if (words.length === 1) {
    return words[0].replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(0, 4)
  }
  return words
    .map((w) => w[0])
    .join('')
    .replace(/[^a-zA-Z0-9]/g, '')
    .toUpperCase()
    .slice(0, 5)
}

export function ProjectModal(): React.ReactElement {
  const open = useAppStore((s) => s.projectModalOpen)
  const editingProjectId = useAppStore((s) => s.editingProjectId)
  const closeProjectModal = useAppStore((s) => s.closeProjectModal)
  const projects = useAppStore((s) => s.projects)
  const createProject = useAppStore((s) => s.createProject)
  const updateProject = useAppStore((s) => s.updateProject)
  const deleteProject = useAppStore((s) => s.deleteProject)
  const openProject = useAppStore((s) => s.openProject)

  const editing = editingProjectId ? projects.find((p) => p.id === editingProjectId) : null

  const [name, setName] = useState('')
  const [key, setKey] = useState('')
  const [keyTouched, setKeyTouched] = useState(false)
  const [status, setStatus] = useState<ProjectStatus>('active')
  const [color, setColor] = useState(PROJECT_COLORS[0])
  const [localPath, setLocalPath] = useState('')
  const [repoUrl, setRepoUrl] = useState('')
  const [confirmDelete, setConfirmDelete] = useState(false)

  useEffect(() => {
    if (!open) return
    setConfirmDelete(false)
    if (editing) {
      setName(editing.name)
      setKey(editing.key)
      setKeyTouched(true)
      setStatus(editing.status)
      setColor(editing.color)
      setLocalPath(editing.localPath ?? '')
      setRepoUrl(editing.repoUrl ?? '')
    } else {
      setName('')
      setKey('')
      setKeyTouched(false)
      setStatus('active')
      setColor(PROJECT_COLORS[projects.length % PROJECT_COLORS.length])
      setLocalPath('')
      setRepoUrl('')
    }
  }, [open, editing, projects.length])

  const handleNameChange = (val: string): void => {
    setName(val)
    if (!keyTouched) {
      setKey(deriveKey(val))
    }
  }

  const handlePickDir = async (): Promise<void> => {
    const picked = await window.api.system.pickDirectory()
    if (picked) setLocalPath(picked)
  }

  const handleSubmit = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault()
    if (!name.trim() || key.trim().length < 2) return

    if (editing) {
      await updateProject({
        id: editing.id,
        name: name.trim(),
        key: key.trim().toUpperCase(),
        status,
        color,
        localPath: localPath.trim() || null,
        repoUrl: repoUrl.trim() || null
      })
      closeProjectModal()
    } else {
      const created = await createProject({
        name: name.trim(),
        key: key.trim().toUpperCase(),
        status,
        color,
        localPath: localPath.trim() || null,
        repoUrl: repoUrl.trim() || null
      })
      if (created) {
        closeProjectModal()
        openProject(created.id)
      }
    }
  }

  const handleDelete = async (): Promise<void> => {
    if (!editing) return
    if (!confirmDelete) {
      setConfirmDelete(true)
      return
    }
    await deleteProject(editing.id)
    closeProjectModal()
  }

  return (
    <Dialog open={open} onOpenChange={(o) => !o && closeProjectModal()}>
      <DialogContent className="max-w-[460px] border border-hairline bg-surface p-0 text-ink shadow-none">
        <DialogHeader className="border-b border-hairline px-4 py-3">
          <DialogTitle className="text-[14px] font-medium">
            {editing ? `Edit ${editing.name}` : 'New Project'}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-3.5 px-4 py-3.5">
          <div className="grid grid-cols-[1fr_110px] gap-2.5">
            <div className="space-y-1">
              <label className="text-[11.5px] text-ink-secondary">Project Name</label>
              <input
                type="text"
                autoFocus
                value={name}
                onChange={(e) => handleNameChange(e.target.value)}
                placeholder="Trace Desktop"
                className="h-8 w-full rounded-md border border-hairline bg-canvas px-2.5 text-[13px] text-ink placeholder:text-ink-muted focus:border-[#5E6AD2] focus:outline-none"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[11.5px] text-ink-secondary">Key (2–5)</label>
              <input
                type="text"
                maxLength={5}
                value={key}
                onChange={(e) => {
                  setKeyTouched(true)
                  setKey(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))
                }}
                placeholder="TRC"
                className="h-8 w-full rounded-md border border-hairline bg-canvas px-2.5 font-mono-tabular text-[13px] uppercase text-ink placeholder:text-ink-muted focus:border-[#5E6AD2] focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div className="space-y-1">
              <label className="text-[11.5px] text-ink-secondary">Status</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as ProjectStatus)}
                className="h-8 w-full rounded-md border border-hairline bg-canvas px-2.5 text-[13px] text-ink focus:border-[#5E6AD2] focus:outline-none"
              >
                {PROJECT_STATUS_LIST.map((s) => (
                  <option key={s.value} value={s.value} className="bg-surface">
                    {s.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-[11.5px] text-ink-secondary">Color</label>
              <div className="flex h-8 items-center gap-1.5">
                {PROJECT_COLORS.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    onClick={() => setColor(hex)}
                    className={cn(
                      'size-4 rounded-full transition-transform duration-100',
                      color === hex && 'scale-125 ring-2 ring-ink/70 ring-offset-1 ring-offset-surface'
                    )}
                    style={{ backgroundColor: hex }}
                  />
                ))}
              </div>
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-[11.5px] text-ink-secondary">Local Git Repo Path</label>
            <div className="flex items-center gap-1.5">
              <input
                type="text"
                value={localPath}
                onChange={(e) => setLocalPath(e.target.value)}
                placeholder="E:\Code\my-project"
                className="h-8 flex-1 rounded-md border border-hairline bg-canvas px-2.5 font-mono-tabular text-[12px] text-ink placeholder:text-ink-muted focus:border-[#5E6AD2] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => void handlePickDir()}
                title="Browse folder"
                className="flex h-8 items-center gap-1 rounded-md border border-hairline bg-subtle px-2.5 text-[12px] text-ink-secondary hover:bg-active hover:text-ink"
              >
                <FolderOpen className="size-3.5" strokeWidth={1.5} />
              </button>
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-[11.5px] text-ink-secondary">Repository URL (optional)</label>
            <input
              type="text"
              value={repoUrl}
              onChange={(e) => setRepoUrl(e.target.value)}
              placeholder="https://github.com/user/repo"
              className="h-8 w-full rounded-md border border-hairline bg-canvas px-2.5 font-mono-tabular text-[12px] text-ink placeholder:text-ink-muted focus:border-[#5E6AD2] focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-between border-t border-hairline pt-3">
            {editing ? (
              <button
                type="button"
                onClick={() => void handleDelete()}
                className={cn(
                  'flex h-7 items-center gap-1.5 rounded-md px-2 text-[12px] transition-colors',
                  confirmDelete
                    ? 'bg-[#E5484D] text-white'
                    : 'text-ink-secondary hover:bg-[#E5484D]/15 hover:text-[#E5484D]'
                )}
              >
                <Trash2 className="size-3.5" strokeWidth={1.5} />
                {confirmDelete ? 'Confirm delete?' : 'Delete'}
              </button>
            ) : (
              <span />
            )}

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={closeProjectModal}
                className="h-7 rounded-md border border-hairline px-2.5 text-[12px] text-ink-secondary hover:bg-hover hover:text-ink"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={!name.trim() || key.trim().length < 2}
                className="h-7 rounded-md bg-[#5E6AD2] px-3 text-[12px] font-medium text-white hover:bg-[#5E6AD2]/90 disabled:opacity-40"
              >
                {editing ? 'Save changes' : 'Create project'}
              </button>
            </div>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
