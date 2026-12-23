import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'

export function createDisplayPreference(file) {
  function read() {
    try {
      const value = JSON.parse(readFileSync(file, 'utf8'))
      if (typeof value.desktopMode === 'boolean' && typeof value.visible === 'boolean') {
        return { desktopMode: value.desktopMode, visible: value.visible }
      }
    } catch { /* First launch or an unreadable preference. */ }
    return null
  }
  function save(value) {
    if (typeof value?.desktopMode !== 'boolean' || typeof value?.visible !== 'boolean') return false
    mkdirSync(dirname(file), { recursive: true })
    const temporary = `${file}.${process.pid}.tmp`
    writeFileSync(temporary, JSON.stringify({ desktopMode: value.desktopMode, visible: value.visible }), { mode: 0o600 })
    renameSync(temporary, file)
    return true
  }
  return { read, save }
}
