import { integer, primaryKey, real, sqliteTable, text } from 'drizzle-orm/sqlite-core'

export const projects = sqliteTable('projects', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  key: text('key').notNull().unique(),
  status: text('status').notNull().default('active'),
  color: text('color').notNull().default('#5E6AD2'),
  localPath: text('local_path'),
  repoUrl: text('repo_url'),
  scratchpadMd: text('scratchpad_md').notNull().default(''),
  issueCounter: integer('issue_counter').notNull().default(0),
  lastTouchedAt: integer('last_touched_at').notNull(),
  createdAt: integer('created_at').notNull()
})

export const milestones = sqliteTable('milestones', {
  id: text('id').primaryKey(),
  projectId: text('project_id')
    .notNull()
    .references(() => projects.id, { onDelete: 'cascade' }),
  name: text('name').notNull(),
  targetDate: text('target_date'),
  position: real('position').notNull(),
  completed: integer('completed').notNull().default(0)
})

export const sections = sqliteTable('sections', {
  id: text('id').primaryKey(),
  projectId: text('project_id')
    .notNull()
    .references(() => projects.id, { onDelete: 'cascade' }),
  name: text('name').notNull(),
  position: real('position').notNull()
})

export const tasks = sqliteTable('tasks', {
  id: text('id').primaryKey(),
  identifier: text('identifier'),
  projectId: text('project_id').references(() => projects.id, { onDelete: 'cascade' }),
  sectionId: text('section_id').references(() => sections.id, { onDelete: 'set null' }),
  milestoneId: text('milestone_id').references(() => milestones.id, { onDelete: 'set null' }),
  title: text('title').notNull(),
  descriptionMd: text('description_md').notNull().default(''),
  status: text('status').notNull().default('todo'),
  priority: integer('priority').notNull().default(0),
  isUpNext: integer('is_up_next').notNull().default(0),
  dueDate: text('due_date'),
  position: real('position').notNull(),
  createdAt: integer('created_at').notNull(),
  updatedAt: integer('updated_at').notNull()
})

export const subtasks = sqliteTable('subtasks', {
  id: text('id').primaryKey(),
  taskId: text('task_id')
    .notNull()
    .references(() => tasks.id, { onDelete: 'cascade' }),
  title: text('title').notNull(),
  completed: integer('completed').notNull().default(0),
  position: real('position').notNull()
})

export const labels = sqliteTable('labels', {
  id: text('id').primaryKey(),
  name: text('name').notNull().unique(),
  color: text('color').notNull().default('#8A8F98')
})

export const taskLabels = sqliteTable(
  'task_labels',
  {
    taskId: text('task_id')
      .notNull()
      .references(() => tasks.id, { onDelete: 'cascade' }),
    labelId: text('label_id')
      .notNull()
      .references(() => labels.id, { onDelete: 'cascade' })
  },
  (table) => [primaryKey({ columns: [table.taskId, table.labelId] })]
)
