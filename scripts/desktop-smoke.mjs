// Manual, local-only smoke test for the Electron desktop helper.
// Usage: node scripts/desktop-smoke.mjs [screenshot.png] [greet|thinking|tool|waiting|done|failed]
import { existsSync, mkdtempSync, readFileSync, rmSync, copyFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { ActivityHub } from '../lib/activity.js'
import { createDesktopController, resolveElectron } from '../lib/desktop-controller.js'
import { createDesktopRoutes } from '../lib/desktop-routes.js'

const root = join(fileURLToPath(new URL('..', import.meta.url)))
const manifest = JSON.parse(readFileSync(join(root, 'manifest.json'), 'utf8'))
const hub = new ActivityHub()
const temp = mkdtempSync(join(tmpdir(), 'nsp-desktop-smoke-'))
const diagFile = join(temp, 'diag.json')
const captureFile = join(temp, 'capture.png')
const electron = resolveElectron()
if (!electron) throw new Error('Electron runtime not found')
const scenario = process.argv[3] || 'greet'
const scenarioTick = {
  greet: () => {},
  thinking: () => hub.thinking(),
  tool: () => hub.startTool('read_file'),
  waiting: () => hub.waiting('waiting'),
  done: () => hub.hold('done', 12000, 'idle'),
  failed: () => hub.hold('failed', 12000, 'idle'),
}[scenario]
if (!scenarioTick) throw new Error(`unknown smoke scenario: ${scenario}`)
const diagDelay = scenario === 'greet' ? 2000 : 4200

let routes
const server = createServer((request, response) => {
  const pathname = new URL(request.url, 'http://smoke.local').pathname
  const route = routes?.find((candidate) => (
    candidate.kind === 'exact'
      ? candidate.path === pathname
      : pathname === candidate.path || pathname.startsWith(`${candidate.path}/`)
  ))
  if (!route) {
    response.writeHead(404)
    response.end()
    return
  }
  Promise.resolve(route.handler(request, response)).catch((error) => {
    console.error('smoke route failed', error)
    if (!response.headersSent) response.writeHead(500)
    response.end()
  })
})
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
const origin = `http://127.0.0.1:${server.address().port}`
const controller = createDesktopController({
  root,
  origin,
  env: {
    ...process.env,
    DSH_HOME: join(temp, 'home'),
    NIGHT_SKY_PET_ELECTRON: electron,
    NIGHT_SKY_PET_DESKTOP_DIAG: diagFile,
    NIGHT_SKY_PET_DESKTOP_CAPTURE: captureFile,
    NIGHT_SKY_PET_DESKTOP_DIAG_DELAY_MS: String(diagDelay),
  },
  log: (message) => console.log(message),
})
routes = createDesktopRoutes({ controller, manifest, root, hub })

let failed
try {
  const opened = await controller.open({
    size: 300,
    oldPoseOpacity: 20,
    bubbles: true,
    reduceMotion: false,
    idleRotation: true,
    idleEverySec: 22,
    fidgetEnabled: true,
    fidgetEverySec: 42,
  })
  console.log('open result:', JSON.stringify(opened))
  if (!opened.ok) throw new Error(`desktop open failed: ${JSON.stringify(opened)}`)
  scenarioTick()
  for (let attempt = 0; attempt < 80 && !existsSync(diagFile); attempt += 1) {
    await new Promise((resolve) => setTimeout(resolve, 200))
  }
  if (!existsSync(diagFile)) {
    throw new Error(`desktop did not become ready. recent log: ${controller.recentLog}`)
  }
  const diag = JSON.parse(readFileSync(diagFile, 'utf8'))
  console.log('diagnostic:', JSON.stringify(diag, null, 2))
  for (let attempt = 0; attempt < 40 && !existsSync(captureFile); attempt += 1) {
    await new Promise((resolve) => setTimeout(resolve, 200))
  }
  if (process.argv[2] && existsSync(captureFile)) {
    copyFileSync(captureFile, process.argv[2])
    console.log('screenshot:', process.argv[2])
  } else if (process.argv[2]) {
    console.error('screenshot was not produced')
  }
} catch (error) {
  failed = error
  console.error(String(error))
  console.error('recent helper log:', controller.recentLog)
} finally {
  await controller.close()
  hub.dispose()
  routes.closeConnections()
  server.closeAllConnections?.()
  await new Promise((resolve) => server.close(resolve))
  rmSync(temp, { recursive: true, force: true })
}
if (failed) process.exitCode = 1
