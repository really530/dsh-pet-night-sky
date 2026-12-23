import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createIdlePosePicker, groupForPhase, pickPose, poseForGroup } from '../src/scheduler.js'

test('idle rotation covers all poses in each cycle without immediate repeats', () => {
  const ids = Array.from({ length: 35 }, (_, i) => `pose-${i}`)
  const manifest = { groups: { idle: ids } }
  const pick = createIdlePosePicker(() => 0)
  let current = ids[0]
  for (let round = 0; round < 3; round++) {
    const seen = new Set()
    for (let i = 0; i < ids.length; i++) {
      const next = pick(manifest, current)
      assert.notEqual(next, current)
      seen.add(next)
      current = next
    }
    assert.deepEqual([...seen].sort(), [...ids].sort())
  }
})

test('idle rotation resumes after an interaction without repeating the visible pose', () => {
  const manifest = { groups: { idle: ['a', 'b', 'c'] } }
  const pick = createIdlePosePicker(() => 0)
  assert.equal(pick(manifest), 'a')
  assert.equal(pick(manifest, 'a'), 'b')
  // A temporary reaction has already displayed the last unvisited pose.
  assert.equal(pick(manifest, 'c'), 'a')
})

test('weighted selection is deterministic for a supplied random source', () => {
  const group = ['a', 'b']
  const weights = { a: 3, b: 1 }
  assert.equal(pickPose(group, { weights, random: () => 0 }), 'a')
  assert.equal(pickPose(group, { weights, random: () => 0.5 }), 'a')
  assert.equal(pickPose(group, { weights, random: () => 0.8 }), 'b')
  assert.equal(pickPose(group, { weights, random: () => 0.999 }), 'b')
})

test('the current pose is excluded whenever another option exists', () => {
  const group = ['a', 'b', 'c']
  for (const random of [0, 0.2, 0.5, 0.8, 0.999]) {
    assert.notEqual(pickPose(group, { avoid: 'b', random: () => random }), 'b')
  }
  assert.equal(pickPose(['only'], { avoid: 'only', random: () => 0.5 }), 'only')
})

test('empty groups, bad weights, and out-of-range random values are safe', () => {
  assert.equal(pickPose([]), undefined)
  assert.equal(pickPose(undefined), undefined)
  assert.ok(['a', 'b'].includes(pickPose(['a', 'b'], {
    weights: { a: NaN, b: -3 }, random: () => Number.NaN,
  })))
  assert.ok(['a', 'b'].includes(pickPose(['a', 'b'], { random: () => 100 })))
})

test('manifest helpers read the phase and interaction groups', () => {
  const manifest = {
    groups: { idle: ['x', 'y'], thinking: ['z'] },
    weights: { idle: { x: 2 } },
    phases: { idle: 'idle', thinking: 'thinking' },
    interactions: { click: 'idle' },
  }
  assert.equal(poseForGroup(manifest, 'thinking', { random: () => 0.5 }), 'z')
  assert.ok(['x', 'y'].includes(poseForGroup(manifest, 'idle', { random: () => 0.4 })))
  assert.equal(groupForPhase(manifest, 'unknown'), 'idle')
  assert.equal(groupForPhase(manifest, 'thinking'), 'thinking')
})
