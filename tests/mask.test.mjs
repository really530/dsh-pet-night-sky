import assert from 'node:assert/strict'
import { test } from 'node:test'
import { alphaRuns, fallbackMask, runsToPath } from '../src/mask.js'

function pixels(columns, rows) {
  return new Uint8ClampedArray(columns * rows * 4)
}

function setAlpha(data, columns, x, y, alpha) {
  data[(y * columns + x) * 4 + 3] = alpha
}

test('opaque alpha cells become dilated, vertically merged rectangles', () => {
  const columns = 4
  const rows = 4
  const data = pixels(columns, rows)
  setAlpha(data, columns, 1, 1, 255)
  setAlpha(data, columns, 2, 1, 255)
  setAlpha(data, columns, 1, 2, 255)
  setAlpha(data, columns, 2, 2, 255)
  const runs = alphaRuns(data, columns, rows)
  assert.equal(runs.length, 1)
  assert.deepEqual(runs[0], { x0: 0, y0: 0.25, x1: 1, y1: 0.75 })
})

test('disjoint rows remain separate and fully transparent input is empty', () => {
  const columns = 4
  const rows = 4
  const data = pixels(columns, rows)
  setAlpha(data, columns, 0, 0, 255)
  setAlpha(data, columns, 3, 2, 255)
  const runs = alphaRuns(data, columns, rows)
  assert.equal(runs.length, 2)
  assert.notEqual(runs[0].y1, runs[1].y0)
  assert.deepEqual(alphaRuns(pixels(columns, rows), columns, rows), [])
})

test('fallback and CSS path use normalized coordinates', () => {
  const runs = fallbackMask([100, 20, 500, 220], 1000, 1000)
  assert.deepEqual(runs, [{ x0: 0.1, y0: 0.02, x1: 0.5, y1: 0.22 }])
  assert.equal(
    runsToPath([{ x0: 0.1, y0: 0.2, x1: 0.5, y1: 0.6 }], 100, 50),
    'M10 10H50V30H10Z',
  )
})
