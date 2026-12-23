import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { existsSync, readFileSync } from 'node:fs'
import { test } from 'node:test'
import { join } from 'node:path'

const root = new URL('..', import.meta.url).pathname
const manifest = JSON.parse(readFileSync(join(root, 'manifest.json'), 'utf8'))

test('manifest describes all 35 supplied poses with stable, existing files', () => {
  assert.equal(manifest.schemaVersion, 1)
  assert.equal(manifest.id, 'night-sky-girl')
  assert.equal(manifest.poses.length, 35)
  const ids = manifest.poses.map((pose) => pose.id)
  assert.equal(new Set(ids).size, ids.length)
  assert.ok(manifest.poses.some((pose) => pose.id === manifest.defaultPose))

  for (const pose of manifest.poses) {
    assert.match(pose.id, /^[a-z0-9-]+$/)
    assert.ok(pose.title.zh && pose.title.en)
    assert.ok(pose.description)
    assert.equal(pose.width, 1254)
    assert.equal(pose.height, 1254)
    assert.equal(pose.alphaBBox.length, 4)
    const [x0, y0, x1, y1] = pose.alphaBBox
    assert.ok(0 <= x0 && x0 < x1 && x1 <= pose.width)
    assert.ok(0 <= y0 && y0 < y1 && y1 <= pose.height)
    const file = join(root, pose.file)
    assert.ok(existsSync(file), `missing ${pose.file}`)
    const bytes = readFileSync(file)
    assert.equal(bytes.subarray(0, 8).toString('hex'), '89504e470d0a1a0a')
    assert.equal(bytes.readUInt32BE(16), pose.width)
    assert.equal(bytes.readUInt32BE(20), pose.height)
    assert.equal(createHash('sha256').update(bytes).digest('hex'), pose.sha256)
  }
})

test('every pose is assigned to a real group and every category stays usable', () => {
  const poseIds = new Set(manifest.poses.map((pose) => pose.id))
  const grouped = new Set()
  for (const [name, members] of Object.entries(manifest.groups)) {
    assert.ok(Array.isArray(members) && members.length > 0, `empty group ${name}`)
    assert.equal(new Set(members).size, members.length, `duplicate in ${name}`)
    for (const member of members) {
      assert.ok(poseIds.has(member), `${name} references unknown ${member}`)
      grouped.add(member)
    }
    for (const id of Object.keys(manifest.weights[name] ?? {})) {
      assert.ok(members.includes(id), `weight for absent ${id} in ${name}`)
    }
  }
  assert.deepEqual([...grouped].sort(), [...poseIds].sort())

  for (const group of Object.values(manifest.phases)) {
    assert.ok(manifest.groups[group], `phase references missing group ${group}`)
  }
  for (const [name, group] of Object.entries(manifest.interactions)) {
    assert.ok(manifest.groups[group], `interaction ${name} references missing group ${group}`)
  }
  assert.deepEqual([...manifest.groups.idle].sort(), [...poseIds].sort())
  for (const phase of ['thinking', 'tool', 'waiting', 'asking', 'done', 'failed']) {
    assert.ok(manifest.phases[phase], `missing phase ${phase}`)
  }
})
