import assert from 'node:assert/strict'
import { test } from 'node:test'
import { EN, LINE_INTENTS, ZH } from '../src/i18n.js'

test('Chinese and English dictionaries have the same non-empty keys', () => {
  assert.deepEqual(Object.keys(ZH).sort(), Object.keys(EN).sort())
  for (const key of Object.keys(ZH)) {
    assert.ok(ZH[key].length > 0, `empty zh ${key}`)
    assert.ok(EN[key].length > 0, `empty en ${key}`)
  }
})

test('every line intent has all numbered strings in both locales', () => {
  for (const [intent, count] of Object.entries(LINE_INTENTS)) {
    for (let index = 1; index <= count; index += 1) {
      assert.ok(ZH[`line.${intent}.${index}`], `missing zh line.${intent}.${index}`)
      assert.ok(EN[`line.${intent}.${index}`], `missing en line.${intent}.${index}`)
    }
  }
})
