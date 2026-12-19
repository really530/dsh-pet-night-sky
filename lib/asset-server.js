import { readFile } from 'node:fs/promises'
import { join } from 'node:path'

export const API_BASE = '/api/night-sky-pet'
export const MANIFEST_ROUTE = `${API_BASE}/manifest`
export const POSE_ROUTE = `${API_BASE}/pose`
export const EVENTS_ROUTE = `${API_BASE}/events`

const SSE_PING_MS = 30000

export function isLoopback(request) {
  const address = request.socket?.remoteAddress ?? ''
  return address === '' || address === '127.0.0.1' || address === '::1'
    || address === '::ffff:127.0.0.1'
}

function methodNotAllowed(response, allow) {
  response.writeHead(405, {
    allow,
    'cache-control': 'no-store',
    'x-content-type-options': 'nosniff',
  })
  response.end()
}

function loopbackGuard(request, response) {
  if (isLoopback(request)) return true
  response.writeHead(403, { 'cache-control': 'no-store' })
  response.end()
  return false
}

function readableMethod(request) {
  return request.method === 'GET' || request.method === 'HEAD'
}

function pathOnly(request) {
  try {
    return new URL(request.url ?? '/', 'http://night-sky-pet.local').pathname
  } catch {
    return undefined
  }
}

function notFound(response) {
  response.writeHead(404, { 'cache-control': 'no-store' })
  response.end()
}

/**
 * The manifest/pose/event serving logic without route-path assumptions. The
 * authenticated DSH page and the token-scoped desktop helper share this code.
 */
export function createAssetService({ manifest, root, hub }) {
  if (!manifest || !Array.isArray(manifest.poses)) {
    throw new Error('createAssetService: manifest is missing poses')
  }
  if (!hub || typeof hub.subscribe !== 'function') {
    throw new Error('createAssetService: hub is required')
  }
  const poses = new Map()
  const openConnections = new Set()
  for (const pose of manifest.poses) {
    if (!/^[a-z0-9-]+$/.test(pose.id) || poses.has(pose.id)) {
      throw new Error(`invalid or duplicate pose id: ${String(pose.id)}`)
    }
    if (!/^[a-f0-9]{64}$/.test(pose.sha256)) {
      throw new Error(`invalid sha256 for pose: ${pose.id}`)
    }
    poses.set(pose.id, pose)
  }

  function serveManifest(request, response) {
    if (!loopbackGuard(request, response)) return
    if (!readableMethod(request)) return methodNotAllowed(response, 'GET, HEAD')
    const body = JSON.stringify(manifest)
    response.writeHead(200, {
      'content-type': 'application/json; charset=utf-8',
      'content-length': Buffer.byteLength(body),
      'cache-control': 'no-store',
      'x-content-type-options': 'nosniff',
    })
    response.end(request.method === 'HEAD' ? undefined : body)
  }

  async function servePoseRoute(request, response, routePath = POSE_ROUTE) {
    if (!loopbackGuard(request, response)) return
    if (!readableMethod(request)) return methodNotAllowed(response, 'GET, HEAD')
    const pathname = pathOnly(request)
    if (pathname === undefined) {
      response.writeHead(400, { 'cache-control': 'no-store' })
      response.end()
      return
    }
    const prefix = `${routePath}/`
    if (!pathname.startsWith(prefix)) return notFound(response)
    const rawId = pathname.slice(prefix.length)
    if (rawId.includes('/')) return notFound(response)
    let id
    try {
      id = decodeURIComponent(rawId)
    } catch {
      response.writeHead(400, { 'cache-control': 'no-store' })
      response.end()
      return
    }
    const pose = poses.get(id)
    if (pose === undefined) return notFound(response)
    let bytes
    try {
      bytes = await readFile(join(root, pose.file))
    } catch {
      response.writeHead(500, { 'cache-control': 'no-store' })
      response.end()
      return
    }
    const version = new URL(request.url ?? '/', 'http://night-sky-pet.local')
      .searchParams.get('v')
    const immutable = version === pose.sha256.slice(0, 16)
    response.writeHead(200, {
      'content-type': 'image/png',
      'content-length': bytes.length,
      'cache-control': immutable
        ? 'public, max-age=31536000, immutable'
        : 'no-cache',
      etag: `"${pose.sha256}"`,
      'x-content-type-options': 'nosniff',
    })
    response.end(request.method === 'HEAD' ? undefined : bytes)
  }

  function serveEvents(request, response) {
    if (!loopbackGuard(request, response)) return
    if (request.method !== 'GET') return methodNotAllowed(response, 'GET')
    response.writeHead(200, {
      'content-type': 'text/event-stream; charset=utf-8',
      'cache-control': 'no-store',
      connection: 'keep-alive',
      'x-accel-buffering': 'no',
    })
    let closed = false
    let unsubscribe = () => {}
    let ping
    const close = () => {
      if (closed) return
      closed = true
      if (ping !== undefined) clearInterval(ping)
      unsubscribe()
      openConnections.delete(close)
      // A plugin reload disposes the old hub; ending its streams lets the
      // browser's native EventSource reconnect to the new one.
      if (!response.writableEnded) {
        try {
          response.end()
        } catch {
          // The peer may already have closed the socket.
        }
      }
    }
    const frame = (payload) => {
      if (closed) return
      try {
        response.write(`data: ${JSON.stringify(payload)}\n\n`)
      } catch {
        close()
      }
    }
    frame(hub.snapshot())
    unsubscribe = hub.subscribe(frame)
    openConnections.add(close)
    ping = setInterval(() => {
      if (!closed) {
        try {
          response.write(': ping\n\n')
        } catch {
          close()
        }
      }
    }, SSE_PING_MS)
    ping.unref?.()
    // Do not listen to request "close": on current Node it can fire as soon as
    // the GET request body is consumed, which would silently unsubscribe the
    // still-open EventSource and freeze the pet on its first phase. Response
    // "close" is the signal that the client actually went away.
    response.on('close', close)
    response.on('error', close)
  }

  function closeConnections() {
    for (const close of [...openConnections]) close()
  }

  return { poses, serveManifest, servePoseRoute, serveEvents, closeConnections }
}

/**
 * The authenticated, read-only local asset API for the DSH page.
 */
export function createAssetRoutes({ manifest, root, hub }) {
  const service = createAssetService({ manifest, root, hub })
  const routes = [
    {
      kind: 'exact',
      path: MANIFEST_ROUTE,
      handler: (request, response) => service.serveManifest(request, response),
    },
    {
      kind: 'prefix',
      path: POSE_ROUTE,
      handler: (request, response) => service.servePoseRoute(request, response, POSE_ROUTE),
    },
    {
      kind: 'exact',
      path: EVENTS_ROUTE,
      handler: (request, response) => service.serveEvents(request, response),
    },
  ]
  routes.closeConnections = service.closeConnections
  return routes
}
