export type ProjectStatus = 'active' | 'paused' | 'idea' | 'shipped'

export type TaskStatus = 'backlog' | 'todo' | 'in_progress' | 'done' | 'canceled'

export type TaskPriority = 0 | 1 | 2 | 3 | 4

export type GroupByMode = 'status' | 'section' | 'milestone'

export type ViewMode = 'list' | 'board'

export interface Project {
  id: string
  name: string
  key: string
  status: ProjectStatus
  color: string
  localPath: string | null
  repoUrl: string | null
  scratchpadMd: string
  issueCounter: number
  lastTouchedAt: number
  createdAt: number
}

export interface Milestone {
  id: string
  projectId: string
  name: string
  targetDate: string | null
  position: number
  completed: boolean
}

export interface Section {
  id: string
  projectId: string
  name: string
  position: number
}

export interface Task {
  id: string
  identifier: string | null
  projectId: string | null
  sectionId: string | null
  milestoneId: string | null
  title: string
  descriptionMd: string
  status: TaskStatus
  priority: TaskPriority
  isUpNext: boolean
  dueDate: string | null
  position: number
  createdAt: number
  updatedAt: number
  labelIds: string[]
}

export interface Subtask {
  id: string
  taskId: string
  title: string
  completed: boolean
  position: number
}

export interface Label {
  id: string
  name: string
  color: string
}

export interface BootstrapData {
  projects: Project[]
  milestones: Milestone[]
  sections: Section[]
  tasks: Task[]
  subtasks: Subtask[]
  labels: Label[]
}

export interface CreateProjectInput {
  name: string
  key: string
  status?: ProjectStatus
  color?: string
  localPath?: string | null
  repoUrl?: string | null
}

export interface UpdateProjectInput {
  id: string
  name?: string
  key?: string
  status?: ProjectStatus
  color?: string
  localPath?: string | null
  repoUrl?: string | null
  scratchpadMd?: string
}

export interface CreateTaskInput {
  title: string
  projectId?: string | null
  sectionId?: string | null
  milestoneId?: string | null
  descriptionMd?: string
  status?: TaskStatus
  priority?: TaskPriority
  isUpNext?: boolean
  dueDate?: string | null
  labelIds?: string[]
  position?: number
}

export interface UpdateTaskInput {
  id: string
  title?: string
  descriptionMd?: string
  status?: TaskStatus
  priority?: TaskPriority
  isUpNext?: boolean
  dueDate?: string | null
  sectionId?: string | null
  milestoneId?: string | null
  position?: number
}

export interface MoveTaskInput {
  id: string
  projectId: string | null
  sectionId?: string | null
  milestoneId?: string | null
  position?: number
}

export interface ReorderTaskInput {
  id: string
  position: number
  status?: TaskStatus
  sectionId?: string | null
  milestoneId?: string | null
}

export interface RestoreTaskInput {
  task: Task
  subtasks: Subtask[]
}

export interface CreateSubtaskInput {
  taskId: string
  title: string
  position?: number
}

export interface UpdateSubtaskInput {
  id: string
  title?: string
  completed?: boolean
  position?: number
}

export interface CreateMilestoneInput {
  projectId: string
  name: string
  targetDate?: string | null
  position?: number
}

export interface UpdateMilestoneInput {
  id: string
  name?: string
  targetDate?: string | null
  completed?: boolean
  position?: number
}

export interface CreateSectionInput {
  projectId: string
  name: string
  position?: number
}

export interface UpdateSectionInput {
  id: string
  name?: string
  position?: number
}

export interface CreateLabelInput {
  name: string
  color: string
}

export interface UpdateLabelInput {
  id: string
  name?: string
  color?: string
}

export const TASK_STATUS_LIST: { value: TaskStatus; label: string }[] = [
  { value: 'backlog', label: 'Backlog' },
  { value: 'todo', label: 'Todo' },
  { value: 'in_progress', label: 'In Progress' },
  { value: 'done', label: 'Done' },
  { value: 'canceled', label: 'Canceled' }
]

export const TASK_PRIORITY_LIST: { value: TaskPriority; label: string; shortcut: string }[] = [
  { value: 0, label: 'No priority', shortcut: '0' },
  { value: 1, label: 'Urgent', shortcut: '1' },
  { value: 2, label: 'High', shortcut: '2' },
  { value: 3, label: 'Medium', shortcut: '3' },
  { value: 4, label: 'Low', shortcut: '4' }
]

export const PROJECT_STATUS_LIST: { value: ProjectStatus; label: string }[] = [
  { value: 'active', label: 'Active' },
  { value: 'paused', label: 'Paused' },
  { value: 'idea', label: 'Idea' },
  { value: 'shipped', label: 'Shipped' }
]

export const PROJECT_COLORS = [
  '#5E6AD2',
  '#6BDA0A',
  '#F5A623',
  '#E5484D',
  '#F76B15',
  '#0EA5E9',
  '#A855F7',
  '#14B8A6',
  '#EC4899',
  '#8A8F98'
]
