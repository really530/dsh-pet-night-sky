import assert from 'node:assert/strict'
import { readFileSync, mkdtempSync, rmSync } from 'node:fs'
import { createServer } from 'node:http'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { EventEmitter } from 'node:events'
import { PassThrough } from 'node:stream'
import { after, test } from 'node:test'
import { ActivityHub } from '../lib/activity.js'
import { createDesktopRoutes } from '../lib/desktop-routes.js'
import { createDesktopController } from '../lib/desktop-controller.js'

const root = new URL('..', import.meta.url).pathname
const manifest = JSON.parse(readFileSync(join(root, 'manifest.json'), 'utf8'))
const hub = new ActivityHub()
const token = 'a'.repeat(48)
let savedPreference = null
const fake = {
  token,
  preference: {
    read: () => savedPreference,
    save(value) { if (value) savedPreference = value },
  },
  running: false,
  openedSettings: null,
  status() {
    return { supported: true, running: this.running, pid: this.running ? 42 : null, error: null }
  },
  open(settings) {
    this.openedSettings = settings
    this.running = true
    return { ok: true, ...this.status() }
  },
  async close() {
    this.running = false
    return this.status()
  },
}
const routes = createDesktopRoutes({ controller: fake, manifest, root, hub })

const server = createServer((request, response) => {
  const pathname = new URL(request.url, 'http://test.local').pathname
  const route = routes.find((candidate) => (
    candidate.kind === 'exact'
      ? candidate.path === pathname
      : pathname === candidate.path || pathname.startsWith(`${candidate.path}/`)
  ))
  if (route === undefined) {
    response.writeHead(404)
    response.end()
    return
  }
  Promise.resolve(route.handler(request, response)).catch(() => {
    if (!response.headersSent) response.writeHead(500)
    response.end()
  })
})
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
const base = `http://127.0.0.1:${server.address().port}`
const session = `${base}/api/night-sky-pet/desktop-session/${token}`

after(async () => {
  hub.dispose()
  routes.closeConnections()
  server.closeAllConnections?.()
  await new Promise((resolve) => server.close(resolve))
})

test('desktop session is token-scoped and serves its page and image assets', async () => {
  assert.equal(routes[0].auth, 'anonymous')
  const view = await fetch(`${session}/view`)
  assert.equal(view.status, 200)
  assert.match(view.headers.get('content-type'), /text\/html/)
  assert.match(await view.text(), /renderer\.bundle\.js/)

  const script = await fetch(`${session}/renderer.bundle.js`)
  assert.equal(script.status, 200)
  assert.match(script.headers.get('content-type'), /javascript/)
  assert.match(await script.text(), /nightSkyPetDesktop/)

  const manifestResponse = await fetch(`${session}/manifest`)
  assert.equal(manifestResponse.status, 200)
  assert.equal((await manifestResponse.json()).poses.length, 35)

  const pose = await fetch(`${session}/pose/wave`)
  assert.equal(pose.status, 200)
  assert.equal(pose.headers.get('content-type'), 'image/png')
  assert.ok((await pose.arrayBuffer()).byteLength > 1024)

  const wrong = await fetch(`${base}/api/night-sky-pet/desktop-session/${'b'.repeat(48)}/manifest`)
  assert.equal(wrong.status, 404)
  const extra = await fetch(`${session}/view/extra`)
  assert.equal(extra.status, 404)
})

test('desktop control API reads status and opens/closes the helper', async () => {
  const initial = await fetch(`${base}/api/night-sky-pet/desktop`)
  assert.equal(initial.status, 200)
  assert.deepEqual(await initial.json(), {
    ok: true, supported: true, running: false, pid: null, error: null, preference: null,
  })

  const opened = await fetch(`${base}/api/night-sky-pet/desktop`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ action: 'open', preference: { desktopMode: true, visible: true }, settings: { size: 360, oldPoseOpacity: 30 } }),
  })
  assert.equal(opened.status, 200)
  assert.equal((await opened.json()).running, true)
  assert.equal(fake.openedSettings.size, 360)
  assert.equal(fake.openedSettings.oldPoseOpacity, 30)

  const closed = await fetch(`${base}/api/night-sky-pet/desktop`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ action: 'close', preference: { desktopMode: false, visible: true } }),
  })
  assert.equal(closed.status, 200)
  assert.equal((await closed.json()).running, false)
  assert.equal(fake.running, false)
  const restored = await fetch(`${base}/api/night-sky-pet/desktop`)
  assert.deepEqual((await restored.json()).preference, { desktopMode: false, visible: true })
})

test('desktop session entry assets exist and entry config is passed in the URL', () => {
  assert.match(readFileSync(join(root, 'desktop', 'main.cjs'), 'utf8'), /setIgnoreMouseEvents/)
  assert.match(readFileSync(join(root, 'desktop', 'main.cjs'), 'utf8'), /setAlwaysOnTop/)
  assert.match(readFileSync(join(root, 'src', 'desktop.js'), 'utf8'), /window\.nightSkyPetDesktop/)
  const main = readFileSync(join(root, 'desktop', 'main.cjs'), 'utf8')
  assert.match(main, /app\.requestSingleInstanceLock\(\)/)
  assert.match(main, /process\.stdin\.once\('end', quitWithOwner\)/)
})

test('display preference survives a new Host and native launches are serialized', async () => {
  const temp = mkdtempSync(join(tmpdir(), 'nsp-controller-test-'))
  const children = []
  const options = {
    root, origin: 'http://127.0.0.1:12345',
    env: { DSH_HOME: temp, DSH_PROFILE_DIR: temp, NIGHT_SKY_PET_ELECTRON: process.execPath },
    spawnProcess(_exe, _args, config) {
      assert.equal(config.stdio[0], 'pipe')
      assert.equal(config.env.NIGHT_SKY_PET_WATCH_PARENT, '1')
      const child = new EventEmitter()
      child.stdin = new PassThrough()
      child.pid = 100 + children.length
      child.kill = () => { setImmediate(() => child.emit('exit', 0, null)); return true }
      children.push(child)
      return child
    },
  }
  const oldHost = createDesktopController(options)
  const nextHost = createDesktopController({ ...options, origin: 'http://127.0.0.1:23456' })
  try {
    assert.equal(oldHost.preference.read(), null)
    oldHost.preference.save({ desktopMode: false, visible: true })
    assert.deepEqual(nextHost.preference.read(), { desktopMode: false, visible: true })
    nextHost.preference.save({ desktopMode: true, visible: false })
    assert.deepEqual(oldHost.preference.read(), { desktopMode: true, visible: false })
    await oldHost.open({})
    await oldHost.open({})
    assert.equal(children.length, 1)
    const closing = oldHost.close()
    const reopening = oldHost.open({})
    await closing
    assert.equal(children[0].stdin.writableEnded, true)
    assert.equal((await reopening).running, true)
    assert.equal(children.length, 2)
    const stopAgain = oldHost.close()
    const staleOpen = oldHost.open({})
    const finalClose = oldHost.close()
    await Promise.all([stopAgain, finalClose])
    assert.equal((await staleOpen).ok, false)
    assert.equal(children.length, 2)
    await oldHost.open({})
    oldHost.dispose()
    await oldHost.close()
    assert.equal(children[2].stdin.writableEnded, true)
    assert.equal((await oldHost.open({})).ok, false)
    assert.deepEqual(nextHost.preference.read(), { desktopMode: true, visible: false })
  } finally {
    await oldHost.close()
    await nextHost.close()
    rmSync(temp, { recursive: true, force: true })
  }
})

test('desktop mode is the single default display path and falls back to inline on failure', () => {
  const client = readFileSync(join(root, 'src', 'client.js'), 'utf8')
  assert.match(client, /useState\('checking'\)/)
  assert.match(client, /if \(!preferenceReady\) return undefined/)
  assert.match(client, /store\.update\(preference\)/)
  assert.match(client, /setDesktopPhase\('starting'\)/)
  assert.match(client, /setDesktopPhase\('desktop'\)/)
  assert.match(client, /setDesktopPhase\('fallback'\)/)
  assert.match(client, /setDesktopPhase\('stopping'\)/)
  assert.match(client, /setDesktopPhase\('inline'\)/)
  assert.match(client, /desktopPhase === 'stopping'/)
  assert.doesNotMatch(client, /disabled: settings\.desktopMode/)
})
