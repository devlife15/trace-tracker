import { BrowserWindow, screen } from 'electron'
import { join } from 'path'
import { is } from '@electron-toolkit/utils'

let quickCaptureWindow: BrowserWindow | null = null

export function createQuickCaptureWindow(): BrowserWindow {
  if (quickCaptureWindow && !quickCaptureWindow.isDestroyed()) {
    return quickCaptureWindow
  }

  quickCaptureWindow = new BrowserWindow({
    width: 540,
    height: 156,
    show: false,
    frame: false,
    transparent: true,
    resizable: false,
    movable: false,
    minimizable: false,
    maximizable: false,
    fullscreenable: false,
    skipTaskbar: true,
    alwaysOnTop: true,
    hasShadow: false,
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      sandbox: false,
      contextIsolation: true
    }
  })

  quickCaptureWindow.on('blur', () => {
    if (quickCaptureWindow && !quickCaptureWindow.isDestroyed()) {
      quickCaptureWindow.hide()
    }
  })

  quickCaptureWindow.on('closed', () => {
    quickCaptureWindow = null
  })

  if (is.dev && process.env['ELECTRON_RENDERER_URL']) {
    quickCaptureWindow.loadURL(`${process.env['ELECTRON_RENDERER_URL']}/quick-capture.html`)
  } else {
    quickCaptureWindow.loadFile(join(__dirname, '../renderer/quick-capture.html'))
  }

  return quickCaptureWindow
}

export function toggleQuickCaptureWindow(): void {
  const win = createQuickCaptureWindow()
  if (win.isVisible()) {
    win.hide()
    return
  }

  const cursorPoint = screen.getCursorScreenPoint()
  const display = screen.getDisplayNearestPoint(cursorPoint)
  const { x, y, width, height } = display.workArea
  const [winWidth, winHeight] = win.getSize()

  const posX = Math.round(x + (width - winWidth) / 2)
  const posY = Math.round(y + Math.max(80, (height - winHeight) * 0.25))

  win.setPosition(posX, posY)
  win.setAlwaysOnTop(true, 'floating')
  win.show()
  win.focus()
}

export function hideQuickCaptureWindow(): void {
  if (quickCaptureWindow && !quickCaptureWindow.isDestroyed()) {
    quickCaptureWindow.hide()
  }
}
