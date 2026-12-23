import { spawn } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import { existsSync, mkdirSync } from 'node:fs'
import { homedir } from 'node:os'
import { dirname, join } from 'node:path'
import { DEFAULT_SETTINGS, sanitizeSettings } from '../src/settings.js'
import { DESKTOP_PAD_TOP } from '../src/desktop-layout.js'
import { createDisplayPreference } from './display-preference.js'

export const DESKTOP_SESSION_PATH = '/api/night-sky-pet/desktop-session'
export const DESKTOP_CONTROL_PATH = '/api/night-sky-pet/desktop'

const electronCandidates = (env) => {
  const home = env.DSH_HOME || join(homedir(), '.dsh')
  const result = []
  if (env.NIGHT_SKY_PET_ELECTRON) result.push(env.NIGHT_SKY_PET_ELECTRON)
  if (process.platform === 'darwin') {
    result.push(
      join(home, 'electron', 'Electron.app', 'Contents', 'MacOS', 'Electron'),
      '/Applications/Electron.app/Contents/MacOS/Electron',
    )
  } else if (process.platform === 'win32') {
    result.push(join(home, 'electron', 'electron.exe'))
  } else {
    result.push(join(home, 'electron', 'electron'))
  }
  return result
}

export function resolveElectron(env = process.env) {
  for (const candidate of electronCandidates(env)) {
    try {
      if (existsSync(candidate)) return candidate
    } catch {
      // Try the next known runtime location.
    }
  }
  return undefined
}

function desktopSettings(input) {
  const safe = sanitizeSettings(input ?? DEFAULT_SETTINGS)
  return {
    size: safe.size,
    oldPoseOpacity: safe.oldPoseOpacity,
    bubbles: safe.bubbles,
    reduceMotion: safe.reduceMotion,
    idleRotation: safe.idleRotation,
    idleEverySec: safe.idleEverySec,
    workEverySec: safe.workEverySec,
    fidgetEnabled: safe.fidgetEnabled,
    fidgetEverySec: safe.fidgetEverySec,
  }
}

/**
 * Owns the launch/stop lifecycle of the Electron desktop helper.
 * The helper is deliberately separate from the DSH renderer process: it can
 * sit above other macOS windows while this Host keeps the activity bridge.
 */
export function createDesktopController(options) {
  const {
    root,
    origin,
    env = process.env,
    spawnProcess = spawn,
    log = () => {},
  } = options
  if (!origin) throw new Error('createDesktopController: origin is required')

  const token = randomBytes(24).toString('hex')
  const electronPath = resolveElectron(env)
  const home = env.DSH_HOME || join(homedir(), '.dsh')
  const stateFile = join(home, 'night-sky-pet-desktop-window.json')
  const preference = createDisplayPreference(join(env.DSH_PROFILE_DIR || home, 'night-sky-pet-display.json'))
  const appDir = join(root, 'desktop')
  let child = null
  let lastError = null
  let lastExit = null
  let startedAt = 0
  let recentLog = ''
  let killTimer
  let exitWaiters = []
  let closing = null
  let disposed = false
  let intentRevision = 0

  function status() {
    return {
      supported: electronPath !== undefined,
      running: child !== null,
      pid: child?.pid ?? null,
      error: lastError,
      lastExit,
    }
  }

  function viewUrl(settings) {
    const query = new URLSearchParams({ config: JSON.stringify(settings) })
    return `${origin}${DESKTOP_SESSION_PATH}/${token}/view?${query.toString()}`
  }

  async function open(inputSettings) {
    const revision = ++intentRevision
    if (closing !== null) await closing
    if (disposed) return { ok: false, ...status(), error: 'disposed' }
    if (revision !== intentRevision) return { ok: false, ...status(), error: 'superseded' }
    if (child !== null) return { ok: true, alreadyRunning: true, ...status() }
    if (electronPath === undefined) {
      lastError = 'electron-not-found'
      return { ok: false, ...status() }
    }
    const config = desktopSettings(inputSettings)
    const childEnv = {
      ...env,
      NIGHT_SKY_PET_DESKTOP_URL: viewUrl(config),
      NIGHT_SKY_PET_DESKTOP_SIZE: String(config.size),
      NIGHT_SKY_PET_DESKTOP_PAD_TOP: String(DESKTOP_PAD_TOP),
      NIGHT_SKY_PET_DESKTOP_STATE: stateFile,
      NIGHT_SKY_PET_WATCH_PARENT: '1',
    }
    // The agent shell exports this for its own Node process; leaving it in the
    // Electron child would make it behave as Node instead of a GUI app.
    delete childEnv.ELECTRON_RUN_AS_NODE

    try {
      if (!existsSync(appDir)) throw new Error('desktop app directory missing')
      mkdirSync(dirname(stateFile), { recursive: true })
      const spawned = spawnProcess(electronPath, [appDir], {
        env: childEnv,
        stdio: ['pipe', 'pipe', 'pipe'],
        windowsHide: true,
      })
      child = spawned
      // An open stdin pipe is the child’s lifetime lease; OS closes it even
      // if the parent exits without running Cordis disposal callbacks.
      spawned.stdin?.on('error', () => {})
      startedAt = Date.now()
      lastError = null
      lastExit = null
      recentLog = ''
      const retain = (chunk) => {
        if (recentLog.length < 4000) recentLog += String(chunk).slice(0, 2000)
      }
      spawned.stdout?.on('data', retain)
      spawned.stderr?.on('data', retain)
      spawned.once('error', (error) => {
        if (child !== spawned) return
        child = null
        lastError = 'spawn-failed'
        log(`[night-sky-pet] desktop spawn failed: ${String(error)}`)
      })
      spawned.once('exit', (code, signal) => {
        if (child === spawned) child = null
        lastExit = { code, signal }
        if (code !== 0 && code !== null) lastError = `exit-${code}`
        if (killTimer !== undefined) {
          clearTimeout(killTimer)
          killTimer = undefined
        }
        const waiters = exitWaiters
        exitWaiters = []
        for (const finish of waiters) finish()
        log(`[night-sky-pet] desktop exited (${String(code)}, ${String(signal)})`)
      })
      spawned.unref?.()
      log(`[night-sky-pet] desktop started pid=${String(spawned.pid)}`)
      return { ok: true, ...status() }
    } catch (error) {
      child = null
      lastError = 'spawn-failed'
      log(`[night-sky-pet] desktop spawn failed: ${String(error)}`)
      return { ok: false, ...status() }
    }
  }

  function close() {
    intentRevision += 1
    if (closing !== null) return closing
    if (child === null) return Promise.resolve(status())
    const current = child
    closing = new Promise((resolve) => {
      let settled = false
      const finish = () => {
        if (settled) return
        settled = true
        if (killTimer !== undefined) clearTimeout(killTimer)
        resolve(status())
      }
      exitWaiters.push(finish)
      current.stdin?.end()
      try {
        current.kill('SIGTERM')
      } catch {
        finish()
        return
      }
      killTimer = setTimeout(() => {
        try {
          current.kill('SIGKILL')
        } catch {
          // The process already exited.
        }
        finish()
      }, 1500)
      killTimer.unref?.()
      setTimeout(finish, 2500).unref?.()
    }).finally(() => { closing = null })
    return closing
  }

  return {
    token,
    electronPath,
    stateFile,
    viewUrl,
    status,
    preference,
    open,
    close,
    dispose() {
      disposed = true
      void close()
    },
    get recentLog() {
      return recentLog
    },
    get startedAt() {
      return startedAt
    },
  }
}
