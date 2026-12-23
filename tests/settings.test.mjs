import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  DEFAULT_SETTINGS,
  SETTINGS_KEY,
  createSettingsStore,
  readStoredSettings,
  sanitizeSettings,
} from '../src/settings.js'

function memoryStorage() {
  const map = new Map()
  return {
    getItem: (key) => (map.has(key) ? map.get(key) : null),
    setItem: (key, value) => map.set(key, String(value)),
    dump: () => map,
  }
}

test('settings are sanitized and ranges are clamped', () => {
  const value = sanitizeSettings({
    visible: 'yes',
    size: 999,
    idleEverySec: 1,
    workEverySec: 999,
    fidgetEverySec: 999,
    oldPoseOpacity: 150,
    x: '12.4',
    y: null,
    bubbles: false,
    unknown: true,
  })
  assert.equal(value.visible, true)
  assert.equal(value.desktopMode, true)
  assert.equal(value.size, 520)
  assert.equal(value.idleEverySec, 8)
  assert.equal(value.workEverySec, 60)
  assert.equal(value.fidgetEverySec, 240)
  assert.equal(value.oldPoseOpacity, 100)
  assert.equal(value.x, 12)
  assert.equal(value.y, null)
  assert.equal(value.bubbles, false)
  assert.equal('unknown' in value, false)
})

test('bad or missing storage falls back to defaults', () => {
  assert.deepEqual(readStoredSettings(memoryStorage()), { ...DEFAULT_SETTINGS })
  const broken = memoryStorage()
  broken.setItem(SETTINGS_KEY, '{bad json')
  assert.deepEqual(readStoredSettings(broken), { ...DEFAULT_SETTINGS })
})

test('existing stored settings receive the new fade endpoint default', () => {
  const storage = memoryStorage()
  storage.setItem(SETTINGS_KEY, JSON.stringify({ size: 360, bubbles: false }))
  const settings = readStoredSettings(storage)
  assert.equal(settings.size, 360)
  assert.equal(settings.bubbles, false)
  assert.equal(settings.oldPoseOpacity, DEFAULT_SETTINGS.oldPoseOpacity)
  assert.equal(settings.workEverySec, 12)
  assert.equal(settings.desktopMode, true)
})

test('desktop mode is enabled by default and can be turned off', () => {
  assert.equal(DEFAULT_SETTINGS.desktopMode, true)
  assert.equal(sanitizeSettings({}).desktopMode, true)
  assert.equal(sanitizeSettings({ desktopMode: false }).desktopMode, false)
  assert.equal(sanitizeSettings({ desktopMode: 'false' }).desktopMode, true)
  assert.equal(sanitizeSettings({ visible: false }).desktopMode, true)
  assert.equal(sanitizeSettings({ visible: false }).visible, false)
})

test('store persists updates, notifies subscribers, and resets', () => {
  const storage = memoryStorage()
  const store = createSettingsStore(storage)
  let calls = 0
  const stop = store.subscribe(() => { calls += 1 })
  store.update({ size: 360, x: 44, y: 55 })
  assert.equal(calls, 1)
  assert.equal(store.get().size, 360)
  assert.equal(JSON.parse(storage.getItem(SETTINGS_KEY)).x, 44)
  store.update({ size: 360 })
  assert.equal(calls, 1)
  store.update({ visible: false })
  assert.equal(calls, 2)
  assert.equal(store.get().visible, false)
  store.reset()
  assert.deepEqual(store.get(), { ...DEFAULT_SETTINGS })
  assert.equal(calls, 3)
  stop()
  store.update({ size: 400 })
  assert.equal(calls, 3)
})
