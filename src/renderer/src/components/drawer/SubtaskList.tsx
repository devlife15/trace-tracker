import { useEffect, useMemo, useRef, useState } from 'react'
import { Check, GripVertical, Plus, Trash2 } from 'lucide-react'
import type { Subtask } from '@shared/types'
import { cn } from '@/lib/utils'
import { useAppStore } from '@/store/useAppStore'
import { Sortable, SortableItem, SortableItemHandle } from '@/components/reui/sortable'

interface SubtaskListProps {
  taskId: string
}

export function SubtaskList({ taskId }: SubtaskListProps): React.ReactElement {
  const allSubtasks = useAppStore((s) => s.subtasks)
  const createSubtask = useAppStore((s) => s.createSubtask)
  const updateSubtask = useAppStore((s) => s.updateSubtask)
  const reorderSubtasks = useAppStore((s) => s.reorderSubtasks)
  const deleteSubtask = useAppStore((s) => s.deleteSubtask)

  const storeItems = useMemo(
    () =>
      allSubtasks
        .filter((st) => st.taskId === taskId)
        .sort((a, b) => a.position - b.position),
    [allSubtasks, taskId]
  )

  const [items, setItems] = useState<Subtask[]>(storeItems)
  const [adding, setAdding] = useState(false)
  const [newTitle, setNewTitle] = useState('')
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editingText, setEditingText] = useState('')
  const addInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    setItems(storeItems)
  }, [storeItems])

  useEffect(() => {
    setAdding(false)
    setNewTitle('')
  }, [taskId])

  const completedCount = items.filter((i) => i.completed).length

  const handleAdd = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault()
    const trimmed = newTitle.trim()
    if (!trimmed) return
    setNewTitle('')
    await createSubtask({ taskId, title: trimmed })
    addInputRef.current?.focus()
  }

  const startEdit = (st: Subtask): void => {
    setEditingId(st.id)
    setEditingText(st.title)
  }

  const commitEdit = (): void => {
    if (!editingId) return
    const trimmed = editingText.trim()
    const original = items.find((i) => i.id === editingId)
    if (trimmed && original && trimmed !== original.title) {
      void updateSubtask({ id: editingId, title: trimmed })
    }
    setEditingId(null)
  }

  return (
    <div className="space-y-3">
      {(items.length > 0 || adding) && (
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <h3 className="text-[13px] font-medium text-ink">Sub-tasks</h3>
            {items.length > 0 && (
              <span className="rounded-full border border-hairline px-2 py-0.5 font-mono-tabular text-[11px] text-ink-secondary">
                {completedCount}/{items.length}
              </span>
            )}
          </div>
          {items.length > 0 && (
            <div className="h-1.5 w-20 overflow-hidden rounded-full bg-active">
              <div
                className="h-full rounded-full bg-[#5E6AD2] transition-all duration-150"
                style={{ width: `${Math.round((completedCount / items.length) * 100)}%` }}
              />
            </div>
          )}
        </div>
      )}

      {items.length > 0 && (
        <Sortable
          value={items}
          onValueChange={setItems}
          getItemValue={(st) => st.id}
          onValueCommit={(reordered) => {
            void reorderSubtasks(
              taskId,
              reordered.map((st) => st.id)
            )
          }}
          className="divide-y divide-hairline/60 rounded-lg border border-hairline bg-canvas"
        >
          {items.map((st) => (
            <SortableItem
              key={st.id}
              value={st.id}
              className="group flex h-10 items-center gap-2.5 px-2.5 transition-colors duration-75 hover:bg-hover"
            >
              <SortableItemHandle className="flex size-4 shrink-0 items-center justify-center text-ink-muted opacity-0 transition-opacity group-hover:opacity-100">
                <GripVertical className="size-3.5" strokeWidth={1.5} />
              </SortableItemHandle>

              <button
                type="button"
                onClick={() => void updateSubtask({ id: st.id, completed: !st.completed })}
                className={cn(
                  'flex size-4 shrink-0 items-center justify-center rounded-full border transition-colors duration-100',
                  st.completed
                    ? 'border-[#5E6AD2] bg-[#5E6AD2] text-white'
                    : 'border-hairline-strong bg-transparent hover:border-ink-secondary'
                )}
              >
                {st.completed && <Check className="size-2.5" strokeWidth={2.5} />}
              </button>

              {editingId === st.id ? (
                <input
                  type="text"
                  autoFocus
                  value={editingText}
                  onChange={(e) => setEditingText(e.target.value)}
                  onBlur={commitEdit}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') commitEdit()
                    if (e.key === 'Escape') setEditingId(null)
                  }}
                  className="flex-1 bg-transparent text-[13px] text-ink focus:outline-none"
                />
              ) : (
                <span
                  onDoubleClick={() => startEdit(st)}
                  className={cn(
                    'flex-1 cursor-text truncate text-[13px]',
                    st.completed ? 'text-ink-muted line-through' : 'text-ink'
                  )}
                >
                  {st.title}
                </span>
              )}

              <button
                type="button"
                onClick={() => void deleteSubtask(st.id)}
                title="Delete sub-task"
                className="flex size-6 shrink-0 items-center justify-center rounded text-ink-muted opacity-0 transition-opacity duration-100 hover:bg-active hover:text-[#E5484D] group-hover:opacity-100"
              >
                <Trash2 className="size-3.5" strokeWidth={1.5} />
              </button>
            </SortableItem>
          ))}
        </Sortable>
      )}

      {adding || items.length > 0 ? (
        <form onSubmit={(e) => void handleAdd(e)} className="flex items-center gap-2">
          <Plus className="size-3.5 shrink-0 text-ink-muted" strokeWidth={1.6} />
          <input
            ref={addInputRef}
            type="text"
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape' && !newTitle.trim() && items.length === 0) {
                setAdding(false)
              }
            }}
            placeholder="Add sub-task and press Enter..."
            className="h-8 flex-1 rounded-md bg-transparent px-1.5 text-[13px] text-ink placeholder:text-ink-muted focus:bg-subtle focus:outline-none"
          />
          {newTitle.trim() && (
            <button
              type="submit"
              className="h-7 rounded-md bg-[#5E6AD2] px-2.5 text-[12px] font-medium text-white hover:bg-[#5E6AD2]/90"
            >
              Add
            </button>
          )}
        </form>
      ) : (
        <button
          type="button"
          onClick={() => {
            setAdding(true)
            requestAnimationFrame(() => addInputRef.current?.focus())
          }}
          className="inline-flex items-center gap-1.5 rounded-md px-1.5 py-1 text-[13px] text-ink-secondary transition-colors hover:bg-hover hover:text-ink"
        >
          <Plus className="size-3.5" strokeWidth={1.6} />
          Add sub-tasks
        </button>
      )}
    </div>
  )
}
