import { app, BrowserWindow, globalShortcut, net, protocol, shell } from 'electron'
import { existsSync } from 'fs'
import { basename, join } from 'path'
import { pathToFileURL } from 'url'
import { electronApp, is, optimizer } from '@electron-toolkit/utils'
import icon from '../../resources/icon.png?asset'
import { IPC } from '@shared/ipc'
import { closeDatabase, initDatabase } from './db'
import { registerAllIpcHandlers } from './ipc'
import {
  createQuickCaptureWindow,
  hideQuickCaptureWindow,
  toggleQuickCaptureWindow
} from './quick-capture-window'

protocol.registerSchemesAsPrivileged([
  {
    scheme: 'local-asset',
    privileges: {
      standard: true,
      secure: true,
      supportFetchAPI: true,
      corsEnabled: true
    }
  }
])

let mainWindow: BrowserWindow | null = null

function createMainWindow(): BrowserWindow {
  mainWindow = new BrowserWindow({
    width: 1320,
    height: 840,
    minWidth: 960,
    minHeight: 620,
    show: false,
    backgroundColor: '#0D0E11',
    titleBarStyle: 'hidden',
    autoHideMenuBar: true,
    icon,
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      sandbox: false,
      contextIsolation: true
    }
  })

  mainWindow.on('ready-to-show', () => {
    mainWindow?.show()
  })

  mainWindow.on('maximize', () => {
    mainWindow?.webContents.send(IPC.EVENT_WINDOW_MAXIMIZED, true)
  })

  mainWindow.on('unmaximize', () => {
    mainWindow?.webContents.send(IPC.EVENT_WINDOW_MAXIMIZED, false)
  })

  mainWindow.on('closed', () => {
    mainWindow = null
  })

  mainWindow.webContents.setWindowOpenHandler((details) => {
    if (/^https?:\/\//i.test(details.url)) {
      shell.openExternal(details.url)
    }
    return { action: 'deny' }
  })

  if (is.dev && process.env['ELECTRON_RENDERER_URL']) {
    mainWindow.loadURL(process.env['ELECTRON_RENDERER_URL'])
  } else {
    mainWindow.loadFile(join(__dirname, '../renderer/index.html'))
  }

  return mainWindow
}

function registerLocalAssetProtocol(): void {
  protocol.handle('local-asset', (request) => {
    try {
      const parsed = new URL(request.url)
      const rawName = decodeURIComponent(parsed.hostname || parsed.pathname.replace(/^\/+/, ''))
      const safeName = basename(rawName)
      const attachmentsDir = join(app.getPath('userData'), 'attachments')
      const fullPath = join(attachmentsDir, safeName)
      if (!safeName || !existsSync(fullPath)) {
        return new Response('Not found', { status: 404 })
      }
      return net.fetch(pathToFileURL(fullPath).toString())
    } catch {
      return new Response('Bad request', { status: 400 })
    }
  })
}

app.whenReady().then(() => {
  electronApp.setAppUserModelId('com.trace.app')

  initDatabase()
  registerLocalAssetProtocol()
  registerAllIpcHandlers(hideQuickCaptureWindow)

  app.on('browser-window-created', (_, window) => {
    optimizer.watchWindowShortcuts(window)
  })

  createMainWindow()
  createQuickCaptureWindow()

  globalShortcut.register('CommandOrControl+Shift+Space', () => {
    toggleQuickCaptureWindow()
  })

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createMainWindow()
    }
  })
})

app.on('will-quit', () => {
  globalShortcut.unregisterAll()
  closeDatabase()
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})
