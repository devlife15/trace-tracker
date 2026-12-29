import { spawn } from 'child_process'
import { randomUUID } from 'crypto'
import { app, BrowserWindow, clipboard, dialog, ipcMain, shell } from 'electron'
import { existsSync, mkdirSync, writeFileSync } from 'fs'
import { join } from 'path'
import { asc } from 'drizzle-orm'
import { getDb, getSqlite } from '../db'
import * as schema from '../db/schema'
import { IPC } from '@shared/ipc'
import {
  getTaskLabelMap,
  mapLabel,
  mapMilestone,
  mapProject,
  mapSection,
  mapSubtask,
  mapTask
} from './helpers'

const MIME_TO_EXT: Record<string, string> = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/webp': 'webp',
  'image/gif': 'gif'
}

function timestampSlug(): string {
  const now = new Date()
  const pad = (n: number): string => String(n).padStart(2, '0')
  return `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}-${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}`
}

export function registerSystemHandlers(hideQuickCapture: () => void): void {
  ipcMain.handle(IPC.SYSTEM_WINDOW_MINIMIZE, (event) => {
    BrowserWindow.fromWebContents(event.sender)?.minimize()
  })

  ipcMain.handle(IPC.SYSTEM_WINDOW_MAXIMIZE, (event): boolean => {
    const win = BrowserWindow.fromWebContents(event.sender)
    if (!win) return false
    if (win.isMaximized()) {
      win.unmaximize()
      return false
    }
    win.maximize()
    return true
  })

  ipcMain.handle(IPC.SYSTEM_WINDOW_CLOSE, (event) => {
    BrowserWindow.fromWebContents(event.sender)?.close()
  })

  ipcMain.handle(IPC.SYSTEM_WINDOW_IS_MAXIMIZED, (event): boolean => {
    return BrowserWindow.fromWebContents(event.sender)?.isMaximized() ?? false
  })

  ipcMain.handle(
    IPC.SYSTEM_OPEN_VSCODE,
    (_event, localPath: string): { ok: boolean; error?: string } => {
      const cleaned = localPath?.trim()
      if (!cleaned) return { ok: false, error: 'No local path configured for this project.' }
      if (!existsSync(cleaned)) {
        return { ok: false, error: `Path does not exist: ${cleaned}` }
      }
      try {
        const child = spawn('code', [cleaned], {
          detached: true,
          stdio: 'ignore',
          shell: process.platform === 'win32'
        })
        child.unref()
        return { ok: true }
      } catch (err) {
        return {
          ok: false,
          error: err instanceof Error ? err.message : 'Failed to launch VS Code.'
        }
      }
    }
  )

  ipcMain.handle(
    IPC.SYSTEM_OPEN_TERMINAL,
    (_event, localPath: string): { ok: boolean; error?: string } => {
      const cleaned = localPath?.trim()
      if (!cleaned) return { ok: false, error: 'No local path configured for this project.' }
      if (!existsSync(cleaned)) {
        return { ok: false, error: `Path does not exist: ${cleaned}` }
      }
      try {
        if (process.platform === 'win32') {
          // Try Windows Terminal first, falling back to PowerShell
          const child = spawn('cmd.exe', ['/c', 'start', '', '/D', cleaned, 'powershell.exe'], {
            detached: true,
            stdio: 'ignore',
            windowsHide: false
          })
          child.unref()
        } else if (process.platform === 'darwin') {
          const child = spawn('open', ['-a', 'Terminal', cleaned], {
            detached: true,
            stdio: 'ignore'
          })
          child.unref()
        } else {
          const child = spawn('x-terminal-emulator', ['--working-directory', cleaned], {
            detached: true,
            stdio: 'ignore'
          })
          child.unref()
        }
        return { ok: true }
      } catch (err) {
        return {
          ok: false,
          error: err instanceof Error ? err.message : 'Failed to launch Terminal.'
        }
      }
    }
  )

  ipcMain.handle(IPC.SYSTEM_OPEN_EXTERNAL, async (_event, url: string) => {
    if (!url) return
    if (/^https?:\/\//i.test(url)) {
      await shell.openExternal(url)
    }
  })

  ipcMain.handle(IPC.SYSTEM_PICK_DIRECTORY, async (event): Promise<string | null> => {
    const win = BrowserWindow.fromWebContents(event.sender)
    const result = win
      ? await dialog.showOpenDialog(win, {
          properties: ['openDirectory']
        })
      : await dialog.showOpenDialog({
          properties: ['openDirectory']
        })
    if (result.canceled || result.filePaths.length === 0) return null
    return result.filePaths[0]
  })

  ipcMain.handle(
    IPC.SYSTEM_SAVE_ATTACHMENT,
    (_event, bytes: ArrayBuffer, mimeType: string): { filename: string; url: string } => {
      const ext = MIME_TO_EXT[mimeType.toLowerCase()] ?? 'png'
      const attachmentsDir = join(app.getPath('userData'), 'attachments')
      mkdirSync(attachmentsDir, { recursive: true })
      const filename = `${randomUUID()}.${ext}`
      const fullPath = join(attachmentsDir, filename)
      writeFileSync(fullPath, Buffer.from(bytes))
      return {
        filename,
        url: `local-asset://${filename}`
      }
    }
  )

  ipcMain.handle(
    IPC.SYSTEM_EXPORT_SQLITE,
    async (event): Promise<{ canceled: boolean; filePath?: string }> => {
      const win = BrowserWindow.fromWebContents(event.sender)
      const defaultPath = join(app.getPath('documents'), `trace-backup-${timestampSlug()}.db`)
      const options = {
        title: 'Export Trace SQLite Backup',
        defaultPath,
        filters: [{ name: 'SQLite Database', extensions: ['db', 'sqlite'] }]
      }
      const res = win
        ? await dialog.showSaveDialog(win, options)
        : await dialog.showSaveDialog(options)
      if (res.canceled || !res.filePath) return { canceled: true }

      const sqlite = getSqlite()
      await sqlite.backup(res.filePath)
      return { canceled: false, filePath: res.filePath }
    }
  )

  ipcMain.handle(
    IPC.SYSTEM_EXPORT_JSON,
    async (event): Promise<{ canceled: boolean; filePath?: string }> => {
      const win = BrowserWindow.fromWebContents(event.sender)
      const defaultPath = join(app.getPath('documents'), `trace-backup-${timestampSlug()}.json`)
      const options = {
        title: 'Export Trace JSON Backup',
        defaultPath,
        filters: [{ name: 'JSON', extensions: ['json'] }]
      }
      const res = win
        ? await dialog.showSaveDialog(win, options)
        : await dialog.showSaveDialog(options)
      if (res.canceled || !res.filePath) return { canceled: true }

      const db = getDb()
      const labelMap = getTaskLabelMap()
      const dump = {
        exportedAt: new Date().toISOString(),
        version: 1,
        projects: db
          .select()
          .from(schema.projects)
          .orderBy(asc(schema.projects.createdAt))
          .all()
          .map(mapProject),
        milestones: db
          .select()
          .from(schema.milestones)
          .orderBy(asc(schema.milestones.position))
          .all()
          .map(mapMilestone),
        sections: db
          .select()
          .from(schema.sections)
          .orderBy(asc(schema.sections.position))
          .all()
          .map(mapSection),
        tasks: db
          .select()
          .from(schema.tasks)
          .orderBy(asc(schema.tasks.position))
          .all()
          .map((t) => mapTask(t, labelMap.get(t.id) ?? [])),
        subtasks: db
          .select()
          .from(schema.subtasks)
          .orderBy(asc(schema.subtasks.position))
          .all()
          .map(mapSubtask),
        labels: db
          .select()
          .from(schema.labels)
          .orderBy(asc(schema.labels.name))
          .all()
          .map(mapLabel)
      }
      writeFileSync(res.filePath, JSON.stringify(dump, null, 2), 'utf-8')
      return { canceled: false, filePath: res.filePath }
    }
  )

  ipcMain.handle(IPC.SYSTEM_QUICK_CAPTURE_HIDE, () => {
    hideQuickCapture()
  })

  ipcMain.handle(IPC.SYSTEM_COPY_TEXT, (_event, text: string) => {
    clipboard.writeText(text)
  })
}
