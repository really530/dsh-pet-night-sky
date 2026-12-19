import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { test } from 'node:test'
import vm from 'node:vm'

const root = new URL('..', import.meta.url).pathname
const packageJson = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'))
const source = readFileSync(join(root, 'client.js'), 'utf8')

test('client.js is a ModuleLoader factory with the package id and expected exports', () => {
  let registration
  const react = {
    Fragment: Symbol('Fragment'),
    createElement: () => null,
    useEffect: () => {},
    useMemo: () => {},
    useRef: () => {},
    useState: () => {},
  }
  const context = {
    window: {
      __ModuleLoader__: {
        load(value) {
          registration = value
        },
      },
    },
    console,
  }
  vm.createContext(context)
  vm.runInContext(source, context, { filename: 'client.js' })
  assert.equal(registration.id, packageJson.name)
  const exports = registration.factory((specifier) => {
    if (specifier === 'react') return react
    throw new Error(`unexpected client require: ${specifier}`)
  })
  assert.equal(typeof exports.apply, 'function')
  assert.deepEqual([...exports.inject].sort(), ['locale', 'slots'])
})

test('the overlay is a slot contribution rather than a DOM append', () => {
  assert.doesNotMatch(source, /document\.body\.append/)
  assert.match(source, /shell\.overlay/)
  assert.match(source, /settings\.section/)
  assert.match(source, /ctx\.slots\.inject/)
})
