import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { join } from 'node:path'
import { after, test } from 'node:test'
import { ActivityHub } from '../lib/activity.js'
import { createDesktopRoutes } from '../lib/desktop-routes.js'

const root = new URL('..', import.meta.url).pathname
const manifest = JSON.parse(readFileSync(join(root, 'manifest.json'), 'utf8'))
const hub = new ActivityHub()
const token = 'a'.repeat(48)
const fake = {
  token,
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
    ok: true, supported: true, running: false, pid: null, error: null,
  })

  const opened = await fetch(`${base}/api/night-sky-pet/desktop`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ action: 'open', settings: { size: 360, oldPoseOpacity: 30 } }),
  })
  assert.equal(opened.status, 200)
  assert.equal((await opened.json()).running, true)
  assert.equal(fake.openedSettings.size, 360)
  assert.equal(fake.openedSettings.oldPoseOpacity, 30)

  const closed = await fetch(`${base}/api/night-sky-pet/desktop`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ action: 'close' }),
  })
  assert.equal(closed.status, 200)
  assert.equal((await closed.json()).running, false)
  assert.equal(fake.running, false)
})

test('desktop session entry assets exist and entry config is passed in the URL', () => {
  assert.match(readFileSync(join(root, 'desktop', 'main.cjs'), 'utf8'), /setIgnoreMouseEvents/)
  assert.match(readFileSync(join(root, 'desktop', 'main.cjs'), 'utf8'), /setAlwaysOnTop/)
  assert.match(readFileSync(join(root, 'src', 'desktop.js'), 'utf8'), /window\.nightSkyPetDesktop/)
})

test('desktop mode is the single default display path and falls back to inline on failure', () => {
  const client = readFileSync(join(root, 'src', 'client.js'), 'utf8')
  assert.match(client, /settings\.desktopMode && settings\.visible \? 'checking' : 'inline'/)
  assert.match(client, /setDesktopPhase\('starting'\)/)
  assert.match(client, /setDesktopPhase\('desktop'\)/)
  assert.match(client, /setDesktopPhase\('fallback'\)/)
  assert.match(client, /setDesktopPhase\('stopping'\)/)
  assert.match(client, /setDesktopPhase\('inline'\)/)
  assert.match(client, /desktopPhase === 'stopping'/)
  assert.doesNotMatch(client, /disabled: settings\.desktopMode/)
})
