import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createPhasePacer } from '../src/phase-pacer.js'
import { FakeClock } from './fake-clock.mjs'

test('rapid thinking/tool bursts do not cause rapid pose switches', () => {
  const clock = new FakeClock()
  const shown = []
  const pacer = createPhasePacer((phase) => shown.push([phase, clock.now()]), () => 12000, clock)
  pacer.update('thinking')
  for (let i = 0; i < 5; i++) {
    clock.advance(1000)
    pacer.update('tool')
    clock.advance(1000)
    pacer.update('thinking')
  }
  clock.advance(1000)
  pacer.update('tool')
  clock.advance(999)
  assert.deepEqual(shown, [['thinking', 0]])
  clock.advance(1)
  assert.deepEqual(shown, [['thinking', 0], ['tool', 12000]])
  pacer.update('thinking')
  clock.advance(12000)
  assert.deepEqual(shown.at(-1), ['thinking', 24000])
  pacer.dispose()
})

test('urgent and finishing phases bypass delay and cancel stale working timers', () => {
  const clock = new FakeClock()
  const shown = []
  const pacer = createPhasePacer((phase) => shown.push(phase), () => 12000, clock)
  pacer.update('thinking')
  pacer.update('tool')
  pacer.update('waiting')
  pacer.update('asking')
  pacer.update('thinking')
  pacer.update('tool')
  pacer.update('done')
  pacer.update('idle')
  clock.advance(30000)
  assert.deepEqual(shown, ['thinking', 'waiting', 'asking', 'thinking', 'done', 'idle'])
  pacer.dispose()
})

test('changing the interval reschedules pending work and disposal clears timers', () => {
  const clock = new FakeClock()
  const shown = []
  let interval = 12000
  const pacer = createPhasePacer((phase) => shown.push(phase), () => interval, clock)
  pacer.update('thinking')
  pacer.update('tool')
  clock.advance(6000)
  interval = 5000
  pacer.refresh()
  assert.deepEqual(shown, ['thinking', 'tool'])
  pacer.update('thinking')
  pacer.dispose()
  clock.advance(30000)
  assert.deepEqual(shown, ['thinking', 'tool'])
})

test('an interaction covering the working pose does not shorten its visible hold', () => {
  const clock = new FakeClock()
  const shown = []
  const pacer = createPhasePacer((phase) => shown.push(phase), () => 12000, clock)
  pacer.update('thinking')
  pacer.update('tool')
  clock.advance(3600)
  // Greeting/interaction ends and the thinking pose is actually applied.
  pacer.markShown('thinking')
  clock.advance(11999)
  assert.deepEqual(shown, ['thinking'])
  clock.advance(1)
  assert.deepEqual(shown, ['thinking', 'tool'])
  pacer.dispose()
})
