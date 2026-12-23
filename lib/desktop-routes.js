import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { timingSafeEqual } from 'node:crypto'
import {
  createAssetService,
  isLoopback,
} from './asset-server.js'
import {
  DESKTOP_CONTROL_PATH,
  DESKTOP_SESSION_PATH,
} from './desktop-controller.js'

function sendJson(response, status, value) {
  const body = JSON.stringify(value)
  response.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'content-length': Buffer.byteLength(body),
    'cache-control': 'no-store',
    'x-content-type-options': 'nosniff',
  })
  response.end(body)
}

function methodsNotAllowed(response, allow) {
  response.writeHead(405, {
    allow,
    'cache-control': 'no-store',
    'x-content-type-options': 'nosniff',
  })
  response.end()
}

function pathOnly(request) {
  try {
    return new URL(request.url ?? '/', 'http://night-sky-pet.local').pathname
  } catch {
    return undefined
  }
}

async function readJsonBody(request, limit = 64 * 1024) {
  const chunks = []
  let size = 0
  for await (const chunk of request) {
    size += chunk.length
    if (size > limit) throw new Error('body-too-large')
    chunks.push(chunk)
  }
  if (size === 0) return {}
  return JSON.parse(Buffer.concat(chunks).toString('utf8'))
}

function sameToken(given, expected) {
  if (typeof given !== 'string') return false
  const left = Buffer.from(given)
  const right = Buffer.from(expected)
  return left.length === right.length && timingSafeEqual(left, right)
}

async function serveFile(request, response, file, type) {
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    return methodsNotAllowed(response, 'GET, HEAD')
  }
  let bytes
  try {
    bytes = await readFile(file)
  } catch {
    response.writeHead(404, { 'cache-control': 'no-store' })
    response.end()
    return
  }
  response.writeHead(200, {
    'content-type': type,
    'content-length': bytes.length,
    'cache-control': 'no-store',
    'x-content-type-options': 'nosniff',
  })
  response.end(request.method === 'HEAD' ? undefined : bytes)
}

/**
 * Routes for opening/closing the desktop window and for serving the private
 * desktop page. The page's token is generated per Host lifetime and is the
 * only way to reach the session assets without an authenticated DSH cookie.
 */
export function createDesktopRoutes({ controller, manifest, root, hub }) {
  const service = createAssetService({ manifest, root, hub })
  const sessionBase = `${DESKTOP_SESSION_PATH}/${controller.token}`

  const sessionRoute = {
    kind: 'prefix',
    path: DESKTOP_SESSION_PATH,
    // The helper runs in its own Electron profile without DSH's cookie. The
    // handler below still requires loopback plus an unguessable session token.
    auth: 'anonymous',
    async handler(request, response) {
      if (!isLoopback(request)) {
        response.writeHead(403, { 'cache-control': 'no-store' })
        response.end()
        return
      }
      const pathname = pathOnly(request)
      if (pathname === undefined) {
        response.writeHead(400)
        response.end()
        return
      }
      const prefix = `${DESKTOP_SESSION_PATH}/`
      if (!pathname.startsWith(prefix)) {
        response.writeHead(404)
        response.end()
        return
      }
      const rest = pathname.slice(prefix.length).split('/')
      const givenToken = rest.shift()
      if (!sameToken(givenToken, controller.token)) {
        response.writeHead(404, { 'cache-control': 'no-store' })
        response.end()
        return
      }
      const leaf = rest.join('/')
      if (leaf === 'view') {
        return serveFile(
          request, response, join(root, 'desktop', 'view.html'),
          'text/html; charset=utf-8',
        )
      }
      if (leaf === 'renderer.bundle.js') {
        return serveFile(
          request, response, join(root, 'desktop', 'renderer.bundle.js'),
          'text/javascript; charset=utf-8',
        )
      }
      if (leaf === 'manifest') return service.serveManifest(request, response)
      if (leaf === 'events') return service.serveEvents(request, response)
      if (rest[0] === 'pose' && rest.length === 2) {
        return service.servePoseRoute(request, response, `${sessionBase}/pose`)
      }
      response.writeHead(404, { 'cache-control': 'no-store' })
      response.end()
    },
  }

  const controlRoute = {
    kind: 'exact',
    path: DESKTOP_CONTROL_PATH,
    async handler(request, response) {
      if (!isLoopback(request)) {
        response.writeHead(403, { 'cache-control': 'no-store' })
        response.end()
        return
      }
      if (request.method === 'GET') {
        sendJson(response, 200, { ok: true, ...controller.status(), preference: controller.preference?.read() ?? null })
        return
      }
      if (request.method !== 'POST') {
        methodsNotAllowed(response, 'GET, POST')
        return
      }
      let payload
      try {
        payload = await readJsonBody(request)
      } catch {
        sendJson(response, 400, { ok: false, error: 'bad-json' })
        return
      }
      if (payload.action === 'open' || payload.action === 'close') {
        try {
          controller.preference?.save(payload.preference)
        } catch {
          sendJson(response, 500, { ok: false, error: 'preference-write-failed' })
          return
        }
      }
      if (payload.action === 'open') {
        const result = await controller.open(payload.settings)
        sendJson(response, result.ok === false ? 503 : 200, result)
        return
      }
      if (payload.action === 'close') {
        sendJson(response, 200, { ok: true, ...(await controller.close()) })
        return
      }
      sendJson(response, 400, { ok: false, error: 'unknown-action' })
    },
  }

  const routes = [sessionRoute, controlRoute]
  routes.closeConnections = service.closeConnections
  return routes
}
