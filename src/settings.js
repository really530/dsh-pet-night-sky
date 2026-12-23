export const SETTINGS_KEY = 'dsh-night-sky-pet.settings.v1'

export const SETTINGS_LIMITS = Object.freeze({
  size: { min: 200, max: 520 },
  idleEverySec: { min: 8, max: 120 },
  workEverySec: { min: 5, max: 60 },
  fidgetEverySec: { min: 15, max: 240 },
  oldPoseOpacity: { min: 0, max: 100 },
})

export const DEFAULT_SETTINGS = Object.freeze({
  version: 1,
  desktopMode: true,
  visible: true,
  size: 300,
  x: null,
  y: null,
  idleRotation: true,
  idleEverySec: 22,
  workEverySec: 12,
  fidgetEnabled: true,
  fidgetEverySec: 42,
  bubbles: true,
  reduceMotion: false,
  oldPoseOpacity: 20,
})

const boolKeys = ['desktopMode', 'visible', 'idleRotation', 'fidgetEnabled', 'bubbles', 'reduceMotion']
const numberKeys = ['size', 'idleEverySec', 'workEverySec', 'fidgetEverySec', 'oldPoseOpacity']

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value))
}

export function sanitizeSettings(input) {
  const source = input !== null && typeof input === 'object' ? input : {}
  const result = { ...DEFAULT_SETTINGS }
  for (const key of boolKeys) {
    if (typeof source[key] === 'boolean') result[key] = source[key]
  }
  for (const key of numberKeys) {
    const value = Number(source[key])
    if (Number.isFinite(value)) {
      const limit = SETTINGS_LIMITS[key]
      result[key] = Math.round(clamp(value, limit.min, limit.max) * 100) / 100
    }
  }
  for (const key of ['x', 'y']) {
    const value = source[key]
    if (value === null || value === undefined) result[key] = null
    else if (Number.isFinite(Number(value))) result[key] = Math.round(Number(value))
  }
  return result
}

export function readStoredSettings(storage, key = SETTINGS_KEY) {
  if (!storage) return { ...DEFAULT_SETTINGS }
  try {
    const raw = storage.getItem(key)
    if (raw === null) return { ...DEFAULT_SETTINGS }
    return sanitizeSettings(JSON.parse(raw))
  } catch {
    return { ...DEFAULT_SETTINGS }
  }
}

export function createSettingsStore(storage, key = SETTINGS_KEY) {
  let state = readStoredSettings(storage, key)
  const listeners = new Set()

  const persist = () => {
    try {
      storage?.setItem(key, JSON.stringify(state))
    } catch {
      // localStorage can be unavailable in privacy modes. The in-memory copy
      // still works for this tab.
    }
  }

  const store = {
    get() {
      return state
    },
    subscribe(listener) {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    update(patch) {
      const next = sanitizeSettings({ ...state, ...patch })
      if (JSON.stringify(next) === JSON.stringify(state)) return state
      state = next
      persist()
      for (const listener of [...listeners]) listener()
      return state
    },
    reset() {
      state = { ...DEFAULT_SETTINGS }
      persist()
      for (const listener of [...listeners]) listener()
      return state
    },
    refresh() {
      const next = readStoredSettings(storage, key)
      if (JSON.stringify(next) === JSON.stringify(state)) return
      state = next
      for (const listener of [...listeners]) listener()
    },
  }
  return store
}
