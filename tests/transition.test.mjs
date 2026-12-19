import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { DEFAULT_SETTINGS, SETTINGS_LIMITS } from '../src/settings.js'
import { CSS } from '../src/styles.js'

const clientSource = readFileSync(
  new URL('../src/client.js', import.meta.url),
  'utf8',
)

test('the old pose fades out to the user-configurable opacity endpoint', () => {
  assert.match(CSS, /\.nsp-pose-out\s*\{\s*animation:\s*nsp-pose-out/)
  const keyframes = CSS.match(/@keyframes nsp-pose-out\s*\{([\s\S]*?)\n\}/)
  assert.ok(keyframes)
  assert.match(keyframes[1], /opacity:\s*var\(--nsp-fade-end/)
  assert.match(clientSource, /'--nsp-fade-end':/)
})

test('the new pose still fades in while the previous pose remains underneath', () => {
  assert.match(CSS, /\.nsp-pose-in\s*\{\s*animation:\s*nsp-pose-in/)
  assert.match(clientSource, /className: `nsp-pose\$\{showPrevious \? ' nsp-pose-in' : ''\}`/)
  assert.match(clientSource, /previous:\s*reduceMotion \? null : previous\.current/)
})

test('the old pose is removed when the transition ends, not kept as a ghost', () => {
  assert.doesNotMatch(clientSource, /nsp-pose-residual/)
  assert.doesNotMatch(clientSource, /opacity:\s*fadeEnd/)
  const finish = clientSource.match(
    /if \(layers\.previous === null\) return undefined[\s\S]*?\}, 280\)/,
  )
  assert.ok(finish)
  assert.match(finish[0], /previous: null/)
  assert.match(finish[0], /previous\.previous === layers\.previous/)
})

test('fade endpoint is a bounded setting with a non-zero default', () => {
  const limit = SETTINGS_LIMITS.oldPoseOpacity
  assert.deepEqual(limit, { min: 0, max: 100 })
  assert.ok(DEFAULT_SETTINGS.oldPoseOpacity > 0)
  assert.ok(DEFAULT_SETTINGS.oldPoseOpacity <= limit.max)
})
