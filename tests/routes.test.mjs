import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { createServer, get as httpGet } from 'node:http'
import { join } from 'node:path'
import { after, test } from 'node:test'
import { ActivityHub } from '../lib/activity.js'
import {
  EVENTS_ROUTE,
  MANIFEST_ROUTE,
  POSE_ROUTE,
  createAssetRoutes,
} from '../lib/asset-server.js'

const root = new URL('..', import.meta.url).pathname
const manifest = JSON.parse(readFileSync(join(root, 'manifest.json'), 'utf8'))
const hub = new ActivityHub()
const routes = createAssetRoutes({ manifest, root, hub })

const server = createServer((request, response) => {
  try {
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
  } catch {
    if (!response.headersSent) response.writeHead(500)
    response.end()
  }
})
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
const port = server.address().port
const base = `http://127.0.0.1:${port}`

after(async () => {
  hub.dispose()
  server.closeAllConnections?.()
  await new Promise((resolve) => server.close(resolve))
})

test('manifest route serves the bundled catalog to loopback', async () => {
  const response = await fetch(`${base}${MANIFEST_ROUTE}`)
  assert.equal(response.status, 200)
  assert.match(response.headers.get('content-type'), /application\/json/)
  assert.equal(response.headers.get('cache-control'), 'no-store')
  assert.equal(response.headers.get('x-content-type-options'), 'nosniff')
  const body = await response.json()
  assert.equal(body.poses.length, 35)
  assert.equal(body.id, manifest.id)
})

test('pose route serves the exact file named by the id, with versioned caching', async () => {
  const pose = manifest.poses.find((entry) => entry.id === 'wave')
  const version = pose.sha256.slice(0, 16)
  const response = await fetch(`${base}${POSE_ROUTE}/${pose.id}?v=${version}`)
  assert.equal(response.status, 200)
  assert.equal(response.headers.get('content-type'), 'image/png')
  assert.match(response.headers.get('cache-control'), /immutable/)
  const bytes = Buffer.from(await response.arrayBuffer())
  assert.equal(bytes.toString('hex', 0, 8), '89504e470d0a1a0a')
  assert.equal(createHash('sha256').update(bytes).digest('hex'), pose.sha256)
  assert.equal(response.headers.get('content-length'), String(bytes.length))

  const head = await fetch(`${base}${POSE_ROUTE}/${pose.id}`, { method: 'HEAD' })
  assert.equal(head.status, 200)
  assert.equal(head.headers.get('content-length'), String(bytes.length))
  assert.equal(head.body, null)
})

test('only manifest pose ids reachable; traversal and unknown ids are 404', async () => {
  for (const path of [
    `${POSE_ROUTE}/not-a-pose`,
    `${POSE_ROUTE}/..%2Fmanifest.json`,
    `${POSE_ROUTE}/../manifest.json`,
    `${POSE_ROUTE}/wave/extra`,
    `${POSE_ROUTE}/`,
  ]) {
    const response = await fetch(`${base}${path}`)
    assert.equal(response.status, 404, path)
  }
})

test('writes to the read-only API are refused with Allow', async () => {
  const post = await fetch(`${base}${MANIFEST_ROUTE}`, { method: 'POST', body: '{}' })
  assert.equal(post.status, 405)
  assert.equal(post.headers.get('allow'), 'GET, HEAD')
  const put = await fetch(`${base}${POSE_ROUTE}/wave`, { method: 'PUT' })
  assert.equal(put.status, 405)
  assert.equal(put.headers.get('allow'), 'GET, HEAD')
})

test('non-loopback requests get 403', async () => {
  const route = routes.find((candidate) => candidate.path === MANIFEST_ROUTE)
  let status
  await route.handler({
    method: 'GET',
    url: MANIFEST_ROUTE,
    socket: { remoteAddress: '203.0.113.5' },
  }, {
    writeHead(code) { status = code },
    end() {},
  })
  assert.equal(status, 403)
})

test('the event stream pushes the initial snapshot and later phase changes', async () => {
  await new Promise((resolve, reject) => {
    let settled = false
    const finish = (error) => {
      if (settled) return
      settled = true
      if (error) reject(error)
      else resolve()
    }
    const timer = setTimeout(() => finish(new Error('SSE did not push the next phase')), 2000)
    const request = httpGet(`${base}${EVENTS_ROUTE}`, (response) => {
      let text = ''
      let sawInitial = false
      response.setEncoding('utf8')
      response.on('data', (chunk) => {
        text += chunk
        while (text.includes('\n\n')) {
          const split = text.indexOf('\n\n')
          const frame = text.slice(0, split)
          text = text.slice(split + 2)
          if (!frame.startsWith('data: ')) continue
          const payload = JSON.parse(frame.slice('data: '.length))
          if (!sawInitial) {
            assert.equal(payload.phase, 'idle')
            sawInitial = true
            hub.thinking()
          } else {
            assert.equal(payload.phase, 'thinking')
            clearTimeout(timer)
            response.destroy()
            finish()
            return
          }
        }
      })
    })
    request.on('error', (error) => {
      if (!settled) finish(error)
    })
  })
})

test('closing connections ends open streams so EventSource can reconnect', async () => {
  await new Promise((resolve, reject) => {
    let settled = false
    const finish = (error) => {
      if (settled) return
      settled = true
      if (error) reject(error)
      else resolve()
    }
    const timer = setTimeout(() => finish(new Error('stream was not ended')), 2000)
    const request = httpGet(`${base}${EVENTS_ROUTE}`, (response) => {
      response.setEncoding('utf8')
      response.on('data', () => {
        if (!settled) routes.closeConnections()
      })
      response.on('end', () => {
        clearTimeout(timer)
        finish()
      })
      response.on('error', (error) => {
        clearTimeout(timer)
        finish(error)
      })
    })
    request.on('error', (error) => finish(error))
  })
})
