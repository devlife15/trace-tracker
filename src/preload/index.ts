import { contextBridge, ipcRenderer } from 'electron'
import { IPC, type TraceAPI } from '@shared/ipc'

const api: TraceAPI = {
  bootstrap: () => ipcRenderer.invoke(IPC.BOOTSTRAP),
  projects: {
    list: () => ipcRenderer.invoke(IPC.PROJECTS_LIST),
    create: (input) => ipcRenderer.invoke(IPC.PROJECTS_CREATE, input),
    update: (input) => ipcRenderer.invoke(IPC.PROJECTS_UPDATE, input),
    delete: (id) => ipcRenderer.invoke(IPC.PROJECTS_DELETE, id),
    updateScratchpad: (id, scratchpadMd) =>
      ipcRenderer.invoke(IPC.PROJECTS_UPDATE_SCRATCHPAD, id, scratchpadMd)
  },
  tasks: {
    list: () => ipcRenderer.invoke(IPC.TASKS_LIST),
    create: (input) => ipcRenderer.invoke(IPC.TASKS_CREATE, input),
    update: (input) => ipcRenderer.invoke(IPC.TASKS_UPDATE, input),
    move: (input) => ipcRenderer.invoke(IPC.TASKS_MOVE, input),
    reorder: (input) => ipcRenderer.invoke(IPC.TASKS_REORDER, input),
    delete: (id) => ipcRenderer.invoke(IPC.TASKS_DELETE, id),
    restore: (input) => ipcRenderer.invoke(IPC.TASKS_RESTORE, input)
  },
  subtasks: {
    list: (taskId) => ipcRenderer.invoke(IPC.SUBTASKS_LIST, taskId),
    create: (input) => ipcRenderer.invoke(IPC.SUBTASKS_CREATE, input),
    update: (input) => ipcRenderer.invoke(IPC.SUBTASKS_UPDATE, input),
    reorder: (taskId, orderedIds) => ipcRenderer.invoke(IPC.SUBTASKS_REORDER, taskId, orderedIds),
    delete: (id) => ipcRenderer.invoke(IPC.SUBTASKS_DELETE, id)
  },
  milestones: {
    list: (projectId) => ipcRenderer.invoke(IPC.MILESTONES_LIST, projectId),
    create: (input) => ipcRenderer.invoke(IPC.MILESTONES_CREATE, input),
    update: (input) => ipcRenderer.invoke(IPC.MILESTONES_UPDATE, input),
    delete: (id) => ipcRenderer.invoke(IPC.MILESTONES_DELETE, id)
  },
  sections: {
    list: (projectId) => ipcRenderer.invoke(IPC.SECTIONS_LIST, projectId),
    create: (input) => ipcRenderer.invoke(IPC.SECTIONS_CREATE, input),
    update: (input) => ipcRenderer.invoke(IPC.SECTIONS_UPDATE, input),
    reorder: (projectId, orderedIds) =>
      ipcRenderer.invoke(IPC.SECTIONS_REORDER, projectId, orderedIds),
    delete: (id) => ipcRenderer.invoke(IPC.SECTIONS_DELETE, id)
  },
  labels: {
    list: () => ipcRenderer.invoke(IPC.LABELS_LIST),
    create: (input) => ipcRenderer.invoke(IPC.LABELS_CREATE, input),
    update: (input) => ipcRenderer.invoke(IPC.LABELS_UPDATE, input),
    delete: (id) => ipcRenderer.invoke(IPC.LABELS_DELETE, id),
    setTaskLabels: (taskId, labelIds) =>
      ipcRenderer.invoke(IPC.LABELS_SET_TASK_LABELS, taskId, labelIds)
  },
  system: {
    windowMinimize: () => ipcRenderer.invoke(IPC.SYSTEM_WINDOW_MINIMIZE),
    windowMaximize: () => ipcRenderer.invoke(IPC.SYSTEM_WINDOW_MAXIMIZE),
    windowClose: () => ipcRenderer.invoke(IPC.SYSTEM_WINDOW_CLOSE),
    windowIsMaximized: () => ipcRenderer.invoke(IPC.SYSTEM_WINDOW_IS_MAXIMIZED),
    openInVSCode: (localPath) => ipcRenderer.invoke(IPC.SYSTEM_OPEN_VSCODE, localPath),
    openInTerminal: (localPath) => ipcRenderer.invoke(IPC.SYSTEM_OPEN_TERMINAL, localPath),
    openExternal: (url) => ipcRenderer.invoke(IPC.SYSTEM_OPEN_EXTERNAL, url),
    pickDirectory: () => ipcRenderer.invoke(IPC.SYSTEM_PICK_DIRECTORY),
    saveAttachment: (bytes, mimeType) =>
      ipcRenderer.invoke(IPC.SYSTEM_SAVE_ATTACHMENT, bytes, mimeType),
    exportBackupSQLite: () => ipcRenderer.invoke(IPC.SYSTEM_EXPORT_SQLITE),
    exportBackupJSON: () => ipcRenderer.invoke(IPC.SYSTEM_EXPORT_JSON),
    quickCaptureHide: () => ipcRenderer.invoke(IPC.SYSTEM_QUICK_CAPTURE_HIDE),
    copyText: (text) => ipcRenderer.invoke(IPC.SYSTEM_COPY_TEXT, text),
    onDataChanged: (cb) => {
      const listener = (): void => cb()
      ipcRenderer.on(IPC.EVENT_DATA_CHANGED, listener)
      return () => ipcRenderer.removeListener(IPC.EVENT_DATA_CHANGED, listener)
    },
    onWindowMaximized: (cb) => {
      const listener = (_event: Electron.IpcRendererEvent, isMax: boolean): void => cb(isMax)
      ipcRenderer.on(IPC.EVENT_WINDOW_MAXIMIZED, listener)
      return () => ipcRenderer.removeListener(IPC.EVENT_WINDOW_MAXIMIZED, listener)
    }
  }
}

if (process.contextIsolated) {
  contextBridge.exposeInMainWorld('api', api)
} else {
  // @ts-ignore fallback
  window.api = api
}
