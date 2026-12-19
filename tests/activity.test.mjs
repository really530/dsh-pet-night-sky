import assert from 'node:assert/strict'
import { test } from 'node:test'
import { ActivityHub } from '../lib/activity.js'
import { FakeClock } from './fake-clock.mjs'

function setup() {
  const clock = new FakeClock()
  const hub = new ActivityHub({ clock })
  return { clock, hub }
}

test('tool activity refines thinking, then debounces back to thinking', () => {
  const { clock, hub } = setup()
  hub.thinking()
  hub.startTool('read')
  assert.equal(hub.snapshot().phase, 'tool')
  assert.equal(hub.snapshot().detail, 'read')
  hub.finishTool()
  clock.advance(1199)
  assert.equal(hub.phase, 'tool')
  clock.advance(1)
  assert.equal(hub.phase, 'thinking')
  hub.dispose()
})

test('done and failed are short reactions followed by idle', () => {
  const { clock, hub } = setup()
  hub.markRunEnd('done')
  assert.equal(hub.phase, 'done')
  clock.advance(3499)
  assert.equal(hub.phase, 'done')
  clock.advance(1)
  assert.equal(hub.phase, 'idle')

  hub.markRunEnd('failed')
  assert.equal(hub.phase, 'failed')
  clock.advance(4499)
  assert.equal(hub.phase, 'failed')
  clock.advance(1)
  assert.equal(hub.phase, 'idle')
  hub.dispose()
})

test('new activity cancels the finishing hold and clears pending timers', () => {
  const { clock, hub } = setup()
  hub.markRunEnd('done')
  clock.advance(1000)
  hub.startTool('bash')
  clock.advance(5000)
  assert.equal(hub.phase, 'tool')
  hub.dispose()
  clock.advance(5000)
  assert.equal(hub.phase, 'tool')
})

test('waiting and asking are overridden but leave back to thinking', () => {
  const { hub } = setup()
  hub.waiting('waiting')
  assert.equal(hub.phase, 'waiting')
  hub.waiting('asking')
  assert.equal(hub.phase, 'asking')
  hub.leaveWaiting()
  assert.equal(hub.phase, 'thinking')
  hub.markRunEnd('aborted')
  assert.equal(hub.phase, 'idle')
  hub.dispose()
})

test('subscribers receive snapshots and disposal is silent', () => {
  const { hub } = setup()
  const seen = []
  const stop = hub.subscribe((snapshot) => seen.push(snapshot.phase))
  hub.thinking()
  hub.startTool('x')
  assert.deepEqual(seen, ['thinking', 'tool'])
  stop()
  hub.set('idle')
  assert.deepEqual(seen, ['thinking', 'tool'])
  const before = seen.length
  hub.subscribe((snapshot) => seen.push(snapshot.phase))
  hub.dispose()
  hub.thinking()
  assert.equal(seen.length, before)
})
