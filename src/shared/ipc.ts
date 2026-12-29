import type {
  BootstrapData,
  CreateLabelInput,
  CreateMilestoneInput,
  CreateProjectInput,
  CreateSectionInput,
  CreateSubtaskInput,
  CreateTaskInput,
  Label,
  Milestone,
  MoveTaskInput,
  Project,
  ReorderTaskInput,
  RestoreTaskInput,
  Section,
  Subtask,
  Task,
  UpdateLabelInput,
  UpdateMilestoneInput,
  UpdateProjectInput,
  UpdateSectionInput,
  UpdateSubtaskInput,
  UpdateTaskInput
} from './types'

export const IPC = {
  // Bootstrap
  BOOTSTRAP: 'app:bootstrap',
  // Projects
  PROJECTS_LIST: 'projects:list',
  PROJECTS_CREATE: 'projects:create',
  PROJECTS_UPDATE: 'projects:update',
  PROJECTS_DELETE: 'projects:delete',
  PROJECTS_UPDATE_SCRATCHPAD: 'projects:updateScratchpad',
  // Tasks
  TASKS_LIST: 'tasks:list',
  TASKS_CREATE: 'tasks:create',
  TASKS_UPDATE: 'tasks:update',
  TASKS_MOVE: 'tasks:move',
  TASKS_REORDER: 'tasks:reorder',
  TASKS_DELETE: 'tasks:delete',
  TASKS_RESTORE: 'tasks:restore',
  // Subtasks
  SUBTASKS_LIST: 'subtasks:list',
  SUBTASKS_CREATE: 'subtasks:create',
  SUBTASKS_UPDATE: 'subtasks:update',
  SUBTASKS_REORDER: 'subtasks:reorder',
  SUBTASKS_DELETE: 'subtasks:delete',
  // Milestones
  MILESTONES_LIST: 'milestones:list',
  MILESTONES_CREATE: 'milestones:create',
  MILESTONES_UPDATE: 'milestones:update',
  MILESTONES_DELETE: 'milestones:delete',
  // Sections
  SECTIONS_LIST: 'sections:list',
  SECTIONS_CREATE: 'sections:create',
  SECTIONS_UPDATE: 'sections:update',
  SECTIONS_REORDER: 'sections:reorder',
  SECTIONS_DELETE: 'sections:delete',
  // Labels
  LABELS_LIST: 'labels:list',
  LABELS_CREATE: 'labels:create',
  LABELS_UPDATE: 'labels:update',
  LABELS_DELETE: 'labels:delete',
  LABELS_SET_TASK_LABELS: 'labels:setTaskLabels',
  // System
  SYSTEM_WINDOW_MINIMIZE: 'system:windowMinimize',
  SYSTEM_WINDOW_MAXIMIZE: 'system:windowMaximize',
  SYSTEM_WINDOW_CLOSE: 'system:windowClose',
  SYSTEM_WINDOW_IS_MAXIMIZED: 'system:windowIsMaximized',
  SYSTEM_OPEN_VSCODE: 'system:openVSCode',
  SYSTEM_OPEN_TERMINAL: 'system:openTerminal',
  SYSTEM_OPEN_EXTERNAL: 'system:openExternal',
  SYSTEM_PICK_DIRECTORY: 'system:pickDirectory',
  SYSTEM_SAVE_ATTACHMENT: 'system:saveAttachment',
  SYSTEM_EXPORT_SQLITE: 'system:exportSQLite',
  SYSTEM_EXPORT_JSON: 'system:exportJSON',
  SYSTEM_QUICK_CAPTURE_HIDE: 'system:quickCaptureHide',
  SYSTEM_COPY_TEXT: 'system:copyText',
  // Push events (Main -> Renderer)
  EVENT_DATA_CHANGED: 'events:dataChanged',
  EVENT_WINDOW_MAXIMIZED: 'events:windowMaximized'
} as const

export interface TraceAPI {
  bootstrap: () => Promise<BootstrapData>
  projects: {
    list: () => Promise<Project[]>
    create: (input: CreateProjectInput) => Promise<Project>
    update: (input: UpdateProjectInput) => Promise<Project>
    delete: (id: string) => Promise<{ id: string }>
    updateScratchpad: (id: string, scratchpadMd: string) => Promise<Project>
  }
  tasks: {
    list: () => Promise<Task[]>
    create: (input: CreateTaskInput) => Promise<Task>
    update: (input: UpdateTaskInput) => Promise<Task>
    move: (input: MoveTaskInput) => Promise<Task>
    reorder: (input: ReorderTaskInput) => Promise<Task>
    delete: (id: string) => Promise<{ id: string }>
    restore: (input: RestoreTaskInput) => Promise<{ task: Task; subtasks: Subtask[] }>
  }
  subtasks: {
    list: (taskId?: string) => Promise<Subtask[]>
    create: (input: CreateSubtaskInput) => Promise<Subtask>
    update: (input: UpdateSubtaskInput) => Promise<Subtask>
    reorder: (taskId: string, orderedIds: string[]) => Promise<Subtask[]>
    delete: (id: string) => Promise<{ id: string }>
  }
  milestones: {
    list: (projectId?: string) => Promise<Milestone[]>
    create: (input: CreateMilestoneInput) => Promise<Milestone>
    update: (input: UpdateMilestoneInput) => Promise<Milestone>
    delete: (id: string) => Promise<{ id: string }>
  }
  sections: {
    list: (projectId?: string) => Promise<Section[]>
    create: (input: CreateSectionInput) => Promise<Section>
    update: (input: UpdateSectionInput) => Promise<Section>
    reorder: (projectId: string, orderedIds: string[]) => Promise<Section[]>
    delete: (id: string) => Promise<{ id: string }>
  }
  labels: {
    list: () => Promise<Label[]>
    create: (input: CreateLabelInput) => Promise<Label>
    update: (input: UpdateLabelInput) => Promise<Label>
    delete: (id: string) => Promise<{ id: string }>
    setTaskLabels: (taskId: string, labelIds: string[]) => Promise<string[]>
  }
  system: {
    windowMinimize: () => Promise<void>
    windowMaximize: () => Promise<boolean>
    windowClose: () => Promise<void>
    windowIsMaximized: () => Promise<boolean>
    openInVSCode: (localPath: string) => Promise<{ ok: boolean; error?: string }>
    openInTerminal: (localPath: string) => Promise<{ ok: boolean; error?: string }>
    openExternal: (url: string) => Promise<void>
    pickDirectory: () => Promise<string | null>
    saveAttachment: (
      bytes: ArrayBuffer,
      mimeType: string
    ) => Promise<{ filename: string; url: string }>
    exportBackupSQLite: () => Promise<{ canceled: boolean; filePath?: string }>
    exportBackupJSON: () => Promise<{ canceled: boolean; filePath?: string }>
    quickCaptureHide: () => Promise<void>
    copyText: (text: string) => Promise<void>
    onDataChanged: (cb: () => void) => () => void
    onWindowMaximized: (cb: (isMaximized: boolean) => void) => () => void
  }
}
