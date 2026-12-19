import assert from 'node:assert/strict'
import { test } from 'node:test'
import { ActivityHub } from '../lib/activity.js'
import { attachDshActivity } from '../lib/dsh-activity.js'
import { FakeClock } from './fake-clock.mjs'

function makeContext() {
  const handlers = new Map()
  return {
    handlers,
    on(event, handler) {
      const list = handlers.get(event) ?? []
      list.push(handler)
      handlers.set(event, list)
      return () => {
        const index = list.indexOf(handler)
        if (index >= 0) list.splice(index, 1)
      }
    },
    get() {
      return undefined
    },
    emit(event, ...args) {
      return (handlers.get(event) ?? []).map((handler) => handler(...args))
    },
  }
}

function turn(agent, reason) {
  agent.session = {
    snapshotEvents: () => [{ type: 'turn/end', data: { reason } }],
  }
  return agent
}

function setup() {
  const clock = new FakeClock()
  const hub = new ActivityHub({ clock })
  const ctx = makeContext()
  const stop = attachDshActivity(ctx, hub, { pendingPollMs: 1000 })
  return { clock, hub, ctx, stop }
}

test('Host status and tool events drive thinking, tool, done, then idle', async () => {
  const { clock, hub, ctx, stop } = setup()
  const agent = { id: 'agent-a' }
  ctx.emit('agent/status', { agent, status: 'running' })
  assert.equal(hub.phase, 'thinking')

  let continued = false
  const pre = ctx.handlers.get('tools/pre-execute')[0]
  pre({ name: 'read_file', agent }, () => {
    continued = true
    return Promise.resolve({ kind: 'allow' })
  })
  assert.equal(continued, true)
  assert.equal(hub.phase, 'tool')
  assert.equal(hub.detail, 'read_file')

  let postContinued = false
  const post = ctx.handlers.get('tools/post-execute')[0]
  post({}, {}, () => {
    postContinued = true
    return Promise.resolve()
  })
  assert.equal(postContinued, true)
  clock.advance(1199)
  assert.equal(hub.phase, 'tool')
  clock.advance(1)
  assert.equal(hub.phase, 'thinking')

  ctx.emit('agent/status', {
    agent: turn(agent, { kind: 'completed' }),
    status: 'idle',
  })
  assert.equal(hub.phase, 'done')
  clock.advance(3500)
  assert.equal(hub.phase, 'idle')
  stop()
  hub.dispose()
})

test('errors and abnormal turn ends become failed, user aborts do not', () => {
  const { clock, hub, ctx, stop } = setup()
  const agent = { id: 'agent-b' }
  ctx.emit('agent/status', { agent, status: 'running' })
  ctx.emit('agent/error', { agent, error: new Error('boom') })
  ctx.emit('agent/status', { agent: turn(agent, { kind: 'error' }), status: 'idle' })
  assert.equal(hub.phase, 'failed')
  clock.advance(4500)
  assert.equal(hub.phase, 'idle')

  ctx.emit('agent/status', { agent, status: 'running' })
  ctx.emit('agent/status', {
    agent: turn(agent, { kind: 'aborted', reason: 'user' }),
    status: 'idle',
  })
  assert.equal(hub.phase, 'idle')

  ctx.emit('agent/status', { agent, status: 'running' })
  ctx.emit('agent/status', {
    agent: turn(agent, { kind: 'aborted', reason: 'interrupted' }),
    status: 'idle',
  })
  assert.equal(hub.phase, 'failed')
  stop()
  hub.dispose()
})

test('an idle notification without an observed run does not celebrate', () => {
  const { hub, ctx, stop } = setup()
  const agent = { id: 'fresh-agent' }
  ctx.emit('agent/status', { agent, status: 'idle' })
  assert.equal(hub.phase, 'idle')
  stop()
  hub.dispose()
})

test('approval/question waterfalls override and resume the activity phase', async () => {
  const { hub, ctx, stop } = setup()
  hub.thinking()
  const approval = ctx.handlers.get('approval/request')[0]
  const answer = await approval({}, async () => {
    assert.equal(hub.phase, 'waiting')
    return 'allowed'
  })
  assert.equal(answer, 'allowed')
  await Promise.resolve()
  assert.equal(hub.phase, 'thinking')

  const question = ctx.handlers.get('user-questions/request')[0]
  await question({}, async () => {
    assert.equal(hub.phase, 'asking')
    return 'answered'
  })
  await Promise.resolve()
  assert.equal(hub.phase, 'thinking')
  stop()
  hub.dispose()
})

test('gateway pending list is polled when the service is available', async () => {
  const clock = new FakeClock()
  const hub = new ActivityHub({ clock })
  const ctx = makeContext()
  let rows = [{ event: 'approval/request', agentId: 'a' }]
  ctx.get = (name) => (name === 'typertGateway'
    ? { getPendingRemoteEvents: () => rows }
    : undefined)
  const stop = attachDshActivity(ctx, hub, { pendingPollMs: 5 })
  assert.equal(hub.phase, 'waiting')
  rows = []
  await new Promise((resolve) => setTimeout(resolve, 25))
  assert.equal(hub.phase, 'thinking')
  stop()
  hub.dispose()
})
