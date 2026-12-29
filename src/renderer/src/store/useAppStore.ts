import { create } from 'zustand'
import { toast } from 'sonner'
import type {
  CreateLabelInput,
  CreateMilestoneInput,
  CreateProjectInput,
  CreateSectionInput,
  CreateSubtaskInput,
  CreateTaskInput,
  GroupByMode,
  Label,
  Milestone,
  MoveTaskInput,
  Project,
  ReorderTaskInput,
  Section,
  Subtask,
  Task,
  UpdateMilestoneInput,
  UpdateProjectInput,
  UpdateSectionInput,
  UpdateSubtaskInput,
  UpdateTaskInput,
  ViewMode
} from '@shared/types'
import { useUndoStore } from './useUndoStore'

export type AppView = 'focus' | 'inbox' | 'radar' | 'project'
export type ProjectTab = 'overview' | 'issues'
export type TriagePopoverType =
  | 'status'
  | 'priority'
  | 'labels'
  | 'milestone'
  | 'move'
  | 'due_date'

export interface ActiveTriagePopover {
  taskId: string
  type: TriagePopoverType
}

interface AppState {
  // Domain data
  hydrated: boolean
  projects: Project[]
  milestones: Milestone[]
  sections: Section[]
  tasks: Task[]
  subtasks: Subtask[]
  labels: Label[]

  // Navigation & View state
  activeView: AppView
  activeProjectId: string | null
  projectTab: ProjectTab
  projectInspectorOpen: boolean
  sidebarCollapsed: boolean
  viewMode: ViewMode
  groupBy: GroupByMode
  scratchpadOpen: boolean
  focusProjectFilter: string | null

  // Selection, Drawer & Overlays
  activeTaskId: string | null
  visibleTaskIds: string[]
  drawerTaskId: string | null
  drawerFullscreen: boolean
  quickCreateOpen: boolean
  quickCreateProjectId: string | null
  projectModalOpen: boolean
  editingProjectId: string | null
  commandPaletteOpen: boolean
  shortcutsSheetOpen: boolean
  activeTriagePopover: ActiveTriagePopover | null
  filterFocusTick: number

  // Hydration
  hydrate: () => Promise<void>

  // Navigation setters
  setView: (view: AppView, projectId?: string | null) => void
  openProject: (projectId: string, tab?: ProjectTab) => void
  setProjectTab: (tab: ProjectTab) => void
  toggleProjectInspector: () => void
  toggleSidebar: () => void
  setViewMode: (mode: ViewMode) => void
  toggleViewMode: () => void
  setGroupBy: (mode: GroupByMode) => void
  toggleScratchpad: () => void
  setFocusProjectFilter: (projectId: string | null) => void

  // Selection & Overlays
  setActiveTaskId: (id: string | null) => void
  setVisibleTaskIds: (ids: string[]) => void
  openDrawer: (taskId: string, fullscreen?: boolean) => void
  closeDrawer: () => void
  toggleDrawerFullscreen: () => void
  openQuickCreate: (defaultProjectId?: string | null) => void
  closeQuickCreate: () => void
  openProjectModal: (editingProjectId?: string | null) => void
  closeProjectModal: () => void
  setCommandPaletteOpen: (open: boolean) => void
  setShortcutsSheetOpen: (open: boolean) => void
  openTriagePopover: (taskId: string, type: TriagePopoverType) => void
  closeTriagePopover: () => void
  triggerFilterFocus: () => void

  // CRUD: Projects
  createProject: (input: CreateProjectInput) => Promise<Project | null>
  updateProject: (input: UpdateProjectInput) => Promise<void>
  updateScratchpad: (projectId: string, md: string) => Promise<void>
  deleteProject: (id: string) => Promise<void>

  // CRUD: Tasks
  createTask: (input: CreateTaskInput) => Promise<Task | null>
  updateTask: (input: UpdateTaskInput, opts?: { recordUndo?: boolean; undoLabel?: string }) => Promise<void>
  moveTask: (input: MoveTaskInput, opts?: { recordUndo?: boolean }) => Promise<void>
  reorderTask: (input: ReorderTaskInput) => Promise<void>
  deleteTask: (id: string) => Promise<void>
  restoreTask: (task: Task, subtasks: Subtask[]) => Promise<void>
  setTaskLabels: (taskId: string, labelIds: string[], opts?: { recordUndo?: boolean }) => Promise<void>

  // CRUD: Subtasks
  createSubtask: (input: CreateSubtaskInput) => Promise<Subtask | null>
  updateSubtask: (input: UpdateSubtaskInput) => Promise<void>
  reorderSubtasks: (taskId: string, orderedIds: string[]) => Promise<void>
  deleteSubtask: (id: string) => Promise<void>

  // CRUD: Milestones
  createMilestone: (input: CreateMilestoneInput) => Promise<Milestone | null>
  updateMilestone: (input: UpdateMilestoneInput) => Promise<void>
  deleteMilestone: (id: string) => Promise<void>

  // CRUD: Sections
  createSection: (input: CreateSectionInput) => Promise<Section | null>
  updateSection: (input: UpdateSectionInput) => Promise<void>
  deleteSection: (id: string) => Promise<void>

  // CRUD: Labels
  createLabel: (input: CreateLabelInput) => Promise<Label | null>
  deleteLabel: (id: string) => Promise<void>

  // Undo
  undoLastAction: () => Promise<void>
}

export const useAppStore = create<AppState>((set, get) => ({
  hydrated: false,
  projects: [],
  milestones: [],
  sections: [],
  tasks: [],
  subtasks: [],
  labels: [],

  activeView: 'focus',
  activeProjectId: null,
  projectTab: 'overview',
  projectInspectorOpen: true,
  sidebarCollapsed: false,
  viewMode: 'list',
  groupBy: 'status',
  scratchpadOpen: true,
  focusProjectFilter: null,

  activeTaskId: null,
  visibleTaskIds: [],
  drawerTaskId: null,
  drawerFullscreen: false,
  quickCreateOpen: false,
  quickCreateProjectId: null,
  projectModalOpen: false,
  editingProjectId: null,
  commandPaletteOpen: false,
  shortcutsSheetOpen: false,
  activeTriagePopover: null,
  filterFocusTick: 0,

  hydrate: async () => {
    try {
      const data = await window.api.bootstrap()
      set({
        hydrated: true,
        projects: data.projects,
        milestones: data.milestones,
        sections: data.sections,
        tasks: data.tasks,
        subtasks: data.subtasks,
        labels: data.labels
      })
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to load database')
    }
  },

  setView: (view, projectId = null) =>
    set({
      activeView: view,
      activeProjectId: view === 'project' ? projectId : null,
      drawerTaskId: null,
      activeTriagePopover: null
    }),

  openProject: (projectId, tab = 'overview') =>
    set({
      activeView: 'project',
      activeProjectId: projectId,
      projectTab: tab,
      drawerTaskId: null,
      activeTriagePopover: null
    }),

  setProjectTab: (tab) => set({ projectTab: tab }),
  toggleProjectInspector: () =>
    set((s) => ({ projectInspectorOpen: !s.projectInspectorOpen })),

  toggleSidebar: () => set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),
  setViewMode: (mode) => set({ viewMode: mode, projectTab: 'issues' }),
  toggleViewMode: () =>
    set((s) => ({
      projectTab: 'issues',
      viewMode: s.viewMode === 'list' ? 'board' : 'list'
    })),
  setGroupBy: (mode) => set({ groupBy: mode }),
  toggleScratchpad: () => set((s) => ({ scratchpadOpen: !s.scratchpadOpen })),
  setFocusProjectFilter: (projectId) => set({ focusProjectFilter: projectId }),

  setActiveTaskId: (id) => set({ activeTaskId: id }),
  setVisibleTaskIds: (ids) => set({ visibleTaskIds: ids }),
  openDrawer: (taskId, fullscreen = false) =>
    set({ drawerTaskId: taskId, drawerFullscreen: fullscreen, activeTaskId: taskId }),
  closeDrawer: () => set({ drawerTaskId: null, drawerFullscreen: false }),
  toggleDrawerFullscreen: () => set((s) => ({ drawerFullscreen: !s.drawerFullscreen })),
  openQuickCreate: (defaultProjectId) =>
    set((s) => ({
      quickCreateOpen: true,
      quickCreateProjectId:
        defaultProjectId !== undefined
          ? defaultProjectId
          : s.activeView === 'project'
            ? s.activeProjectId
            : null
    })),
  closeQuickCreate: () => set({ quickCreateOpen: false }),
  openProjectModal: (editingProjectId = null) =>
    set({ projectModalOpen: true, editingProjectId }),
  closeProjectModal: () => set({ projectModalOpen: false, editingProjectId: null }),
  setCommandPaletteOpen: (open) => set({ commandPaletteOpen: open }),
  setShortcutsSheetOpen: (open) => set({ shortcutsSheetOpen: open }),
  openTriagePopover: (taskId, type) => set({ activeTriagePopover: { taskId, type } }),
  closeTriagePopover: () => set({ activeTriagePopover: null }),
  triggerFilterFocus: () => set((s) => ({ filterFocusTick: s.filterFocusTick + 1 })),

  // --- Projects ---
  createProject: async (input) => {
    try {
      const created = await window.api.projects.create(input)
      set((s) => ({ projects: [...s.projects, created] }))
      toast.success(`Project ${created.key} created`)
      return created
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to create project')
      return null
    }
  },

  updateProject: async (input) => {
    const prev = get().projects
    set((s) => ({
      projects: s.projects.map((p) =>
        p.id === input.id ? { ...p, ...input, lastTouchedAt: Date.now() } : p
      )
    }))
    try {
      const updated = await window.api.projects.update(input)
      set((s) => ({
        projects: s.projects.map((p) => (p.id === updated.id ? updated : p))
      }))
    } catch (err) {
      set({ projects: prev })
      toast.error(err instanceof Error ? err.message : 'Failed to update project')
    }
  },

  updateScratchpad: async (projectId, md) => {
    const prev = get().projects
    set((s) => ({
      projects: s.projects.map((p) =>
        p.id === projectId ? { ...p, scratchpadMd: md, lastTouchedAt: Date.now() } : p
      )
    }))
    try {
      const updated = await window.api.projects.updateScratchpad(projectId, md)
      set((s) => ({
        projects: s.projects.map((p) => (p.id === updated.id ? updated : p))
      }))
    } catch (err) {
      set({ projects: prev })
      toast.error(err instanceof Error ? err.message : 'Failed to save scratchpad')
    }
  },

  deleteProject: async (id) => {
    const prevState = {
      projects: get().projects,
      tasks: get().tasks,
      sections: get().sections,
      milestones: get().milestones,
      activeView: get().activeView,
      activeProjectId: get().activeProjectId
    }
    set((s) => ({
      projects: s.projects.filter((p) => p.id !== id),
      tasks: s.tasks.filter((t) => t.projectId !== id),
      sections: s.sections.filter((sec) => sec.projectId !== id),
      milestones: s.milestones.filter((m) => m.projectId !== id),
      activeView: s.activeProjectId === id ? 'focus' : s.activeView,
      activeProjectId: s.activeProjectId === id ? null : s.activeProjectId
    }))
    try {
      await window.api.projects.delete(id)
      toast.success('Project deleted')
    } catch (err) {
      set(prevState)
      toast.error(err instanceof Error ? err.message : 'Failed to delete project')
    }
  },

  // --- Tasks ---
  createTask: async (input) => {
    try {
      const created = await window.api.tasks.create(input)
      set((s) => ({
        tasks: [...s.tasks, created],
        projects: created.projectId
          ? s.projects.map((p) =>
              p.id === created.projectId
                ? { ...p, issueCounter: p.issueCounter + 1, lastTouchedAt: Date.now() }
                : p
            )
          : s.projects
      }))
      return created
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to create issue')
      return null
    }
  },

  updateTask: async (input, opts) => {
    const prevTasks = get().tasks
    const existing = prevTasks.find((t) => t.id === input.id)
    if (!existing) return

    if (opts?.recordUndo !== false) {
      const prevPatch: Partial<Task> = {}
      if (input.status !== undefined && input.status !== existing.status)
        prevPatch.status = existing.status
      if (input.priority !== undefined && input.priority !== existing.priority)
        prevPatch.priority = existing.priority
      if (input.isUpNext !== undefined && input.isUpNext !== existing.isUpNext)
        prevPatch.isUpNext = existing.isUpNext
      if (input.dueDate !== undefined && input.dueDate !== existing.dueDate)
        prevPatch.dueDate = existing.dueDate
      if (input.sectionId !== undefined && input.sectionId !== existing.sectionId)
        prevPatch.sectionId = existing.sectionId
      if (input.milestoneId !== undefined && input.milestoneId !== existing.milestoneId)
        prevPatch.milestoneId = existing.milestoneId
      if (Object.keys(prevPatch).length > 0) {
        useUndoStore.getState().push({
          type: 'update_task',
          label: opts?.undoLabel ?? 'Updated issue',
          taskId: existing.id,
          prev: prevPatch
        })
      }
    }

    set((s) => ({
      tasks: s.tasks.map((t) =>
        t.id === input.id ? { ...t, ...input, updatedAt: Date.now() } : t
      ),
      projects: existing.projectId
        ? s.projects.map((p) =>
            p.id === existing.projectId ? { ...p, lastTouchedAt: Date.now() } : p
          )
        : s.projects
    }))

    try {
      const updated = await window.api.tasks.update(input)
      set((s) => ({
        tasks: s.tasks.map((t) => (t.id === updated.id ? updated : t))
      }))
    } catch (err) {
      set({ tasks: prevTasks })
      toast.error(err instanceof Error ? err.message : 'Failed to update issue — reverted')
    }
  },

  moveTask: async (input, opts) => {
    const prevTasks = get().tasks
    const existing = prevTasks.find((t) => t.id === input.id)
    if (!existing) return

    if (opts?.recordUndo !== false) {
      useUndoStore.getState().push({
        type: 'move_task',
        label: 'Moved issue',
        taskId: existing.id,
        prev: {
          projectId: existing.projectId,
          sectionId: existing.sectionId,
          milestoneId: existing.milestoneId,
          position: existing.position
        }
      })
    }

    const projectChanged = existing.projectId !== input.projectId
    set((s) => ({
      tasks: s.tasks.map((t) =>
        t.id === input.id
          ? {
              ...t,
              projectId: input.projectId,
              sectionId:
                input.sectionId !== undefined
                  ? input.sectionId
                  : projectChanged
                    ? null
                    : t.sectionId,
              milestoneId:
                input.milestoneId !== undefined
                  ? input.milestoneId
                  : projectChanged
                    ? null
                    : t.milestoneId,
              position: input.position ?? t.position,
              updatedAt: Date.now()
            }
          : t
      )
    }))

    try {
      const moved = await window.api.tasks.move(input)
      set((s) => ({
        tasks: s.tasks.map((t) => (t.id === moved.id ? moved : t))
      }))
    } catch (err) {
      set({ tasks: prevTasks })
      toast.error(err instanceof Error ? err.message : 'Failed to move issue — reverted')
    }
  },

  reorderTask: async (input) => {
    const prevTasks = get().tasks
    const existing = prevTasks.find((t) => t.id === input.id)
    if (!existing) return

    set((s) => ({
      tasks: s.tasks.map((t) =>
        t.id === input.id
          ? {
              ...t,
              position: input.position,
              status: input.status !== undefined ? input.status : t.status,
              sectionId: input.sectionId !== undefined ? input.sectionId : t.sectionId,
              milestoneId: input.milestoneId !== undefined ? input.milestoneId : t.milestoneId,
              updatedAt: Date.now()
            }
          : t
      )
    }))

    try {
      const updated = await window.api.tasks.reorder(input)
      set((s) => ({
        tasks: s.tasks.map((t) => (t.id === updated.id ? updated : t))
      }))
    } catch (err) {
      set({ tasks: prevTasks })
      toast.error(err instanceof Error ? err.message : 'Failed to reorder issue — reverted')
    }
  },

  deleteTask: async (id) => {
    const prevTasks = get().tasks
    const prevSubtasks = get().subtasks
    const existing = prevTasks.find((t) => t.id === id)
    if (!existing) return
    const taskSubtasks = prevSubtasks.filter((st) => st.taskId === id)

    useUndoStore.getState().push({
      type: 'delete_task',
      label: `Deleted ${existing.identifier ?? existing.title}`,
      task: existing,
      subtasks: taskSubtasks
    })

    set((s) => ({
      tasks: s.tasks.filter((t) => t.id !== id),
      subtasks: s.subtasks.filter((st) => st.taskId !== id),
      drawerTaskId: s.drawerTaskId === id ? null : s.drawerTaskId,
      activeTaskId: s.activeTaskId === id ? null : s.activeTaskId
    }))

    try {
      await window.api.tasks.delete(id)
      toast(`Deleted ${existing.identifier ?? 'issue'}`, {
        duration: 5000,
        action: {
          label: 'Undo',
          onClick: () => {
            useUndoStore.getState().removeByTaskId(existing.id)
            void get().restoreTask(existing, taskSubtasks)
          }
        }
      })
    } catch (err) {
      set({ tasks: prevTasks, subtasks: prevSubtasks })
      toast.error(err instanceof Error ? err.message : 'Failed to delete issue — reverted')
    }
  },

  restoreTask: async (task, taskSubtasks) => {
    try {
      const restored = await window.api.tasks.restore({ task, subtasks: taskSubtasks })
      set((s) => ({
        tasks: [...s.tasks.filter((t) => t.id !== restored.task.id), restored.task],
        subtasks: [
          ...s.subtasks.filter((st) => st.taskId !== restored.task.id),
          ...restored.subtasks
        ]
      }))
      toast.success(`Restored ${restored.task.identifier ?? 'issue'}`)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to restore issue')
    }
  },

  setTaskLabels: async (taskId, labelIds, opts) => {
    const prevTasks = get().tasks
    const existing = prevTasks.find((t) => t.id === taskId)
    if (!existing) return

    if (opts?.recordUndo !== false) {
      useUndoStore.getState().push({
        type: 'set_labels',
        label: 'Updated labels',
        taskId,
        prevLabelIds: existing.labelIds
      })
    }

    set((s) => ({
      tasks: s.tasks.map((t) => (t.id === taskId ? { ...t, labelIds } : t))
    }))

    try {
      const saved = await window.api.labels.setTaskLabels(taskId, labelIds)
      set((s) => ({
        tasks: s.tasks.map((t) => (t.id === taskId ? { ...t, labelIds: saved } : t))
      }))
    } catch (err) {
      set({ tasks: prevTasks })
      toast.error(err instanceof Error ? err.message : 'Failed to update labels — reverted')
    }
  },

  // --- Subtasks ---
  createSubtask: async (input) => {
    try {
      const created = await window.api.subtasks.create(input)
      set((s) => ({ subtasks: [...s.subtasks, created] }))
      return created
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to add sub-task')
      return null
    }
  },

  updateSubtask: async (input) => {
    const prev = get().subtasks
    set((s) => ({
      subtasks: s.subtasks.map((st) => (st.id === input.id ? { ...st, ...input } : st))
    }))
    try {
      const updated = await window.api.subtasks.update(input)
      set((s) => ({
        subtasks: s.subtasks.map((st) => (st.id === updated.id ? updated : st))
      }))
    } catch (err) {
      set({ subtasks: prev })
      toast.error(err instanceof Error ? err.message : 'Failed to update sub-task')
    }
  },

  reorderSubtasks: async (taskId, orderedIds) => {
    const prev = get().subtasks
    const orderMap = new Map(orderedIds.map((id, i) => [id, (i + 1) * 1024]))
    set((s) => ({
      subtasks: s.subtasks
        .map((st) => (st.taskId === taskId ? { ...st, position: orderMap.get(st.id) ?? st.position } : st))
        .sort((a, b) => a.position - b.position)
    }))
    try {
      const updated = await window.api.subtasks.reorder(taskId, orderedIds)
      set((s) => ({
        subtasks: [...s.subtasks.filter((st) => st.taskId !== taskId), ...updated]
      }))
    } catch (err) {
      set({ subtasks: prev })
      toast.error(err instanceof Error ? err.message : 'Failed to reorder sub-tasks')
    }
  },

  deleteSubtask: async (id) => {
    const prev = get().subtasks
    set((s) => ({ subtasks: s.subtasks.filter((st) => st.id !== id) }))
    try {
      await window.api.subtasks.delete(id)
    } catch (err) {
      set({ subtasks: prev })
      toast.error(err instanceof Error ? err.message : 'Failed to delete sub-task')
    }
  },

  // --- Milestones ---
  createMilestone: async (input) => {
    try {
      const created = await window.api.milestones.create(input)
      set((s) => ({ milestones: [...s.milestones, created] }))
      return created
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to create milestone')
      return null
    }
  },

  updateMilestone: async (input) => {
    const prev = get().milestones
    set((s) => ({
      milestones: s.milestones.map((m) => (m.id === input.id ? { ...m, ...input } : m))
    }))
    try {
      const updated = await window.api.milestones.update(input)
      set((s) => ({
        milestones: s.milestones.map((m) => (m.id === updated.id ? updated : m))
      }))
    } catch (err) {
      set({ milestones: prev })
      toast.error(err instanceof Error ? err.message : 'Failed to update milestone')
    }
  },

  deleteMilestone: async (id) => {
    const prevM = get().milestones
    const prevT = get().tasks
    set((s) => ({
      milestones: s.milestones.filter((m) => m.id !== id),
      tasks: s.tasks.map((t) => (t.milestoneId === id ? { ...t, milestoneId: null } : t))
    }))
    try {
      await window.api.milestones.delete(id)
    } catch (err) {
      set({ milestones: prevM, tasks: prevT })
      toast.error(err instanceof Error ? err.message : 'Failed to delete milestone')
    }
  },

  // --- Sections ---
  createSection: async (input) => {
    try {
      const created = await window.api.sections.create(input)
      set((s) => ({ sections: [...s.sections, created] }))
      return created
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to create section')
      return null
    }
  },

  updateSection: async (input) => {
    const prev = get().sections
    set((s) => ({
      sections: s.sections.map((sec) => (sec.id === input.id ? { ...sec, ...input } : sec))
    }))
    try {
      const updated = await window.api.sections.update(input)
      set((s) => ({
        sections: s.sections.map((sec) => (sec.id === updated.id ? updated : sec))
      }))
    } catch (err) {
      set({ sections: prev })
      toast.error(err instanceof Error ? err.message : 'Failed to update section')
    }
  },

  deleteSection: async (id) => {
    const prevS = get().sections
    const prevT = get().tasks
    set((s) => ({
      sections: s.sections.filter((sec) => sec.id !== id),
      tasks: s.tasks.map((t) => (t.sectionId === id ? { ...t, sectionId: null } : t))
    }))
    try {
      await window.api.sections.delete(id)
    } catch (err) {
      set({ sections: prevS, tasks: prevT })
      toast.error(err instanceof Error ? err.message : 'Failed to delete section')
    }
  },

  // --- Labels ---
  createLabel: async (input) => {
    try {
      const created = await window.api.labels.create(input)
      set((s) => ({ labels: [...s.labels, created].sort((a, b) => a.name.localeCompare(b.name)) }))
      return created
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to create label')
      return null
    }
  },

  deleteLabel: async (id) => {
    const prevL = get().labels
    const prevT = get().tasks
    set((s) => ({
      labels: s.labels.filter((l) => l.id !== id),
      tasks: s.tasks.map((t) => ({ ...t, labelIds: t.labelIds.filter((lid) => lid !== id) }))
    }))
    try {
      await window.api.labels.delete(id)
    } catch (err) {
      set({ labels: prevL, tasks: prevT })
      toast.error(err instanceof Error ? err.message : 'Failed to delete label')
    }
  },

  // --- Undo ---
  undoLastAction: async () => {
    const action = useUndoStore.getState().pop()
    if (!action) {
      toast('Nothing to undo', { duration: 1500 })
      return
    }

    if (action.type === 'update_task') {
      await get().updateTask(
        {
          id: action.taskId,
          status: action.prev.status,
          priority: action.prev.priority,
          isUpNext: action.prev.isUpNext,
          dueDate: action.prev.dueDate,
          sectionId: action.prev.sectionId,
          milestoneId: action.prev.milestoneId
        },
        { recordUndo: false }
      )
      toast('Undid: ' + action.label, { duration: 1800 })
    } else if (action.type === 'move_task') {
      await get().moveTask(
        {
          id: action.taskId,
          projectId: action.prev.projectId,
          sectionId: action.prev.sectionId,
          milestoneId: action.prev.milestoneId,
          position: action.prev.position
        },
        { recordUndo: false }
      )
      toast('Undid: ' + action.label, { duration: 1800 })
    } else if (action.type === 'set_labels') {
      await get().setTaskLabels(action.taskId, action.prevLabelIds, { recordUndo: false })
      toast('Undid: ' + action.label, { duration: 1800 })
    } else if (action.type === 'delete_task') {
      await get().restoreTask(action.task, action.subtasks)
    }
  }
}))
