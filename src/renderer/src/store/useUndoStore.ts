import { create } from 'zustand'
import type { Subtask, Task } from '@shared/types'

export type UndoAction =
  | {
      type: 'update_task'
      label: string
      taskId: string
      prev: Partial<Task>
    }
  | {
      type: 'move_task'
      label: string
      taskId: string
      prev: {
        projectId: string | null
        sectionId: string | null
        milestoneId: string | null
        position: number
      }
    }
  | {
      type: 'set_labels'
      label: string
      taskId: string
      prevLabelIds: string[]
    }
  | {
      type: 'delete_task'
      label: string
      task: Task
      subtasks: Subtask[]
    }

interface UndoState {
  stack: UndoAction[]
  push: (action: UndoAction) => void
  pop: () => UndoAction | undefined
  removeByTaskId: (taskId: string) => void
  clear: () => void
}

const MAX_UNDO = 50

export const useUndoStore = create<UndoState>((set, get) => ({
  stack: [],
  push: (action) =>
    set((state) => ({
      stack: [...state.stack.slice(-(MAX_UNDO - 1)), action]
    })),
  pop: () => {
    const current = get().stack
    if (current.length === 0) return undefined
    const last = current[current.length - 1]
    set({ stack: current.slice(0, -1) })
    return last
  },
  removeByTaskId: (taskId) =>
    set((state) => ({
      stack: state.stack.filter(
        (a) => !(a.type === 'delete_task' && a.task.id === taskId)
      )
    })),
  clear: () => set({ stack: [] })
}))
