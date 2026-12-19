import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { test } from 'node:test'

const root = new URL('..', import.meta.url).pathname
const packageJson = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'))

test('public package metadata points at the GitHub repository', () => {
  assert.equal(packageJson.name, 'dsh-pet-night-sky')
  assert.equal(packageJson.private, undefined)
  assert.equal(packageJson.license, 'MIT')
  assert.equal(packageJson.repository.url, 'https://github.com/really530/dsh-pet-night-sky.git')
  assert.equal(packageJson.bugs.url, 'https://github.com/really530/dsh-pet-night-sky/issues')
  assert.ok(packageJson.keywords.includes('dsh-plugin'))
  assert.ok(packageJson.dsh?.bundle?.patch)
  assert.equal(packageJson.engines.dsh, '^0.3.0-rc.4')
})

test('storefront screenshot manifest is valid and all images exist', () => {
  const screenshots = JSON.parse(readFileSync(join(root, 'screenshots.json'), 'utf8'))
  assert.ok(Array.isArray(screenshots))
  assert.ok(screenshots.length >= 1 && screenshots.length <= 8)
  for (const path of screenshots) {
    assert.ok(!path.startsWith('/') && !path.includes('..'))
    assert.match(path, /\.(png|jpe?g|webp)$/i)
    assert.ok(existsSync(join(root, path)), `missing screenshot ${path}`)
  }
})
