const { app, BrowserWindow, Menu, ipcMain, screen } = require('electron')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')

const stateFile = process.env.NIGHT_SKY_PET_DESKTOP_STATE
  || path.join(process.env.DSH_HOME || path.join(os.homedir(), '.dsh'), 'night-sky-pet-desktop-window.json')
const pageUrl = process.env.NIGHT_SKY_PET_DESKTOP_URL
const padTop = Math.max(0, Number(process.env.NIGHT_SKY_PET_DESKTOP_PAD_TOP) || 72)
const size = Math.min(520, Math.max(200, Number(process.env.NIGHT_SKY_PET_DESKTOP_SIZE) || 300))
const windowHeight = size + padTop
const diagFile = process.env.NIGHT_SKY_PET_DESKTOP_DIAG || ''
const captureFile = process.env.NIGHT_SKY_PET_DESKTOP_CAPTURE || ''
const diagDelay = Math.max(400, Number(process.env.NIGHT_SKY_PET_DESKTOP_DIAG_DELAY_MS) || 2200)
const userDataDir = process.env.NIGHT_SKY_PET_DESKTOP_USER_DATA
  || path.join(process.env.DSH_HOME || path.join(os.homedir(), '.dsh'), 'night-sky-pet-desktop-userdata')

try {
  fs.mkdirSync(userDataDir, { recursive: true })
  app.setPath('userData', userDataDir)
} catch {
  // Chromium will use its default if the custom profile directory is unavailable.
}

if (!pageUrl) {
  console.error('[night-sky-pet] NIGHT_SKY_PET_DESKTOP_URL is missing')
  app.exit(1)
}

// One native pet per shared user-data directory, even across Host restarts.
if (!app.requestSingleInstanceLock()) app.exit(75)

if (process.env.NIGHT_SKY_PET_WATCH_PARENT === '1') {
  const quitWithOwner = () => app.exit(0)
  process.stdin.once('end', quitWithOwner)
  process.stdin.once('error', quitWithOwner)
  process.stdin.resume()
}

let win
let ignoreMouse = true
let drag = null
let closed = false

function readState() {
  try {
    return JSON.parse(fs.readFileSync(stateFile, 'utf8'))
  } catch {
    return {}
  }
}

function saveState() {
  if (!win || closed) return
  try {
    const [x, y] = win.getPosition()
    fs.mkdirSync(path.dirname(stateFile), { recursive: true })
    fs.writeFileSync(stateFile, JSON.stringify({ x, y, width: size, height: windowHeight }))
  } catch {
    // Position persistence is optional.
  }
}

function clampToDisplay(x, y, anchorPoint) {
  const display = screen.getDisplayNearestPoint(anchorPoint || {
    x: Math.round(x + size / 2),
    y: Math.round(y + windowHeight / 2),
  })
  const area = display.workArea
  return {
    x: Math.max(area.x, Math.min(Math.round(x), Math.max(area.x, area.x + area.width - size))),
    y: Math.max(area.y, Math.min(Math.round(y), Math.max(area.y, area.y + area.height - windowHeight))),
  }
}

function initialPosition() {
  const saved = readState()
  if (Number.isFinite(saved.x) && Number.isFinite(saved.y)) {
    return clampToDisplay(saved.x, saved.y)
  }
  const area = screen.getPrimaryDisplay().workArea
  return clampToDisplay(area.x + area.width - size - 24, area.y + area.height - windowHeight - 24)
}

function fromThisWindow(event) {
  return win !== undefined && event.sender === win.webContents
}

function setIgnore(ignore) {
  ignoreMouse = Boolean(ignore)
  if (!win || closed) return
  win.setIgnoreMouseEvents(ignoreMouse, { forward: true })
}

function stopDrag(save = true) {
  if (drag) {
    clearInterval(drag.timer)
    if (drag.guard) clearTimeout(drag.guard)
    drag = null
    if (save) saveState()
  }
}

function startDrag() {
  if (drag || !win) return
  const cursor = screen.getCursorScreenPoint()
  const origin = win.getPosition()
  drag = {
    cursorX: cursor.x,
    cursorY: cursor.y,
    windowX: origin[0],
    windowY: origin[1],
    moved: false,
  }
  drag.timer = setInterval(() => {
    if (drag === null || !win || closed) return
    const point = screen.getCursorScreenPoint()
    const dx = point.x - drag.cursorX
    const dy = point.y - drag.cursorY
    if (!drag.moved && Math.hypot(dx, dy) < 3) return
    if (!drag.moved) {
      drag.moved = true
      if (win && !win.isDestroyed()) win.webContents.send('nsp:drag-moved')
    }
    const next = clampToDisplay(drag.windowX + dx, drag.windowY + dy, point)
    win.setPosition(next.x, next.y, false)
  }, 16)
  // A lost pointer-up must not leave the window following the cursor forever.
  drag.guard = setTimeout(() => stopDrag(), 20000)
}

ipcMain.on('nsp:set-ignore', (event, ignore) => {
  if (fromThisWindow(event)) setIgnore(ignore)
})

ipcMain.on('nsp:drag-start', (event) => {
  if (fromThisWindow(event)) startDrag()
})

ipcMain.on('nsp:drag-end', (event) => {
  if (fromThisWindow(event)) stopDrag()
})

ipcMain.on('nsp:close', (event) => {
  if (fromThisWindow(event)) app.quit()
})

ipcMain.handle('nsp:show-menu', (event, items) => {
  if (!fromThisWindow(event)) return null
  return new Promise((resolve) => {
    let settled = false
    const finish = (value) => {
      if (settled) return
      settled = true
      if (win && !closed) setIgnore(true)
      resolve(value || null)
    }
    const template = []
    if (Array.isArray(items)) {
      for (const item of items.slice(0, 20)) {
        if (!item || typeof item.id !== 'string' || typeof item.label !== 'string') continue
        template.push({
          label: item.label.slice(0, 80),
          enabled: item.enabled !== false,
          click: () => finish(item.id),
        })
      }
    }
    if (template.length === 0) {
      finish(null)
      return
    }
    Menu.buildFromTemplate(template).popup({
      window: win,
      callback: () => finish(null),
    })
  })
})

ipcMain.handle('nsp:runtime-state', () => ({
  bounds: win ? win.getBounds() : null,
  alwaysOnTop: win ? win.isAlwaysOnTop() : false,
  visible: win ? win.isVisible() : false,
  ignoreMouse,
  size,
  padTop,
}))

ipcMain.handle('nsp:local-cursor', () => {
  if (!win || closed) return null
  const point = screen.getCursorScreenPoint()
  const bounds = win.getBounds()
  return { x: point.x - bounds.x, y: point.y - bounds.y }
})

app.whenReady().then(async () => {
  app.dock?.hide()
  app.setActivationPolicy?.('accessory')
  Menu.setApplicationMenu(null)

  const position = initialPosition()
  win = new BrowserWindow({
    x: position.x,
    y: position.y,
    width: size,
    height: windowHeight,
    show: false,
    transparent: true,
    frame: false,
    hasShadow: false,
    resizable: false,
    fullscreenable: false,
    maximizable: false,
    minimizable: false,
    alwaysOnTop: true,
    skipTaskbar: true,
    focusable: false,
    acceptFirstMouse: true,
    backgroundColor: '#00000000',
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      spellcheck: false,
      backgroundThrottling: false,
    },
  })
  win.setAlwaysOnTop(true, 'floating')
  win.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true })
  win.setIgnoreMouseEvents(true, { forward: true })
  ignoreMouse = true

  win.once('ready-to-show', () => {
    if (win && !closed) win.showInactive()
  })
  win.on('closed', () => {
    closed = true
    win = undefined
    stopDrag(false)
    app.quit()
  })
  win.webContents.on('did-fail-load', (_event, code, description) => {
    console.error(`[night-sky-pet] desktop page failed: ${code} ${description}`)
  })
  win.webContents.on('console-message', (_event, level, message) => {
    if (level >= 2) console.error(`[night-sky-pet] desktop page: ${message}`)
  })

  try {
    await win.loadURL(pageUrl)
  } catch (error) {
    console.error(`[night-sky-pet] desktop load failed: ${String(error)}`)
    app.quit()
    return
  }
  saveState()

  if (diagFile || captureFile) {
    setTimeout(async () => {
      if (!win || closed) return
      try {
        const state = await win.webContents.executeJavaScript(
          'typeof window.__nightSkyPetDesktopState === "function" ? window.__nightSkyPetDesktopState() : null',
        )
        if (diagFile) {
          fs.writeFileSync(diagFile, JSON.stringify({
            bounds: win.getBounds(),
            alwaysOnTop: win.isAlwaysOnTop(),
            visible: win.isVisible(),
            ignoreMouse,
            renderer: state,
          }, null, 2))
        }
        if (captureFile) {
          const image = await win.webContents.capturePage()
          fs.writeFileSync(captureFile, image.toPNG())
        }
      } catch (error) {
        console.error(`[night-sky-pet] desktop diagnostic failed: ${String(error)}`)
      }
    }, diagDelay)
  }
})

app.on('window-all-closed', () => app.quit())
app.on('before-quit', () => stopDrag(false))
