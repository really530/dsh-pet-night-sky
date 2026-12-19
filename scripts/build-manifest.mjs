import { createHash } from 'node:crypto'
import { readFileSync, writeFileSync } from 'node:fs'
import { basename, dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const source = JSON.parse(
  readFileSync(join(root, 'scripts', 'source-manifest.json'), 'utf8'),
)

const titleEn = {
  yawn: 'Yawning',
  stare: 'Staring into space',
  'rub-eyes': 'Rubbing sleepy eyes',
  'nod-off': 'Nodding off',
  'doze-lean': 'Dozing sideways',
  'curl-doze': 'Curled up for a nap',
  'blanket-sit': 'Sitting under a blanket',
  'nap-cheek-hand': 'Napping on her hand',
  'look-at-moon': 'Looking up at the moon',
  'look-at-palm': 'Looking at her palm',
  'point-at-stars': 'Pointing at the stars',
  'count-stars': 'Counting stars',
  'one-hand-chin': 'Chin in one hand',
  'two-hands-chin': 'Chin in both hands',
  'look-up-leaning': 'Leaning back to stargaze',
  'look-afar': 'Looking into the distance',
  'hug-self': 'Hugging herself',
  'cheek-rest-hand': 'Resting her cheek on her hand',
  'touch-hood-nose': 'Touching the little creature on her hood',
  'adjust-star-badge': 'Adjusting her star badge',
  'lie-forward-sleep': 'Sleeping face down',
  'hands-behind-sit': 'Sitting with her hands behind her',
  wave: 'Waving hello',
  'adjust-bow': 'Adjusting her bow',
  'swing-feet': 'Swinging her feet',
  'stretch-sitting': 'Stretching while sitting',
  'adjust-hat-corner': 'Adjusting the corner of her hat',
  'put-on-shoes': 'Putting on her shoes',
  'open-arms-goodnight': 'Opening her arms for goodnight',
  'tiptoe-touch-star': 'On tiptoe reaching for a star',
  'look-back-hat': 'Looking back while holding her hat',
  'walk-hold-hem': 'Walking while lifting her hem',
  twirl: 'Spinning lightly',
  'stand-sideways': 'Standing sideways',
  'squat-look-up': 'Squatting and looking up',
}

const groups = {
  idle: [
    'stare', 'look-at-moon', 'look-at-palm', 'count-stars', 'look-up-leaning',
    'look-afar', 'hands-behind-sit', 'swing-feet', 'look-back-hat', 'stand-sideways',
  ],
  thinking: [
    'one-hand-chin', 'two-hands-chin', 'count-stars', 'look-at-moon',
    'look-at-palm', 'squat-look-up',
  ],
  tool: [
    'look-at-palm', 'count-stars', 'touch-hood-nose', 'adjust-star-badge',
    'adjust-bow', 'adjust-hat-corner', 'put-on-shoes', 'tiptoe-touch-star',
    'walk-hold-hem',
  ],
  waiting: [
    'hug-self', 'two-hands-chin', 'hands-behind-sit', 'look-back-hat',
    'stand-sideways', 'squat-look-up',
  ],
  asking: ['one-hand-chin', 'wave', 'count-stars', 'squat-look-up', 'look-at-moon'],
  done: [
    'wave', 'stretch-sitting', 'swing-feet', 'open-arms-goodnight',
    'point-at-stars', 'twirl',
  ],
  failed: ['hug-self', 'squat-look-up', 'two-hands-chin', 'rub-eyes'],
  greet: ['wave', 'rub-eyes', 'open-arms-goodnight', 'stretch-sitting'],
  sleep: [
    'yawn', 'nod-off', 'doze-lean', 'curl-doze', 'blanket-sit',
    'nap-cheek-hand', 'cheek-rest-hand', 'lie-forward-sleep',
  ],
  pat: ['touch-hood-nose', 'adjust-star-badge', 'adjust-hat-corner', 'wave'],
  click: ['point-at-stars', 'count-stars', 'wave', 'swing-feet', 'open-arms-goodnight'],
  fidget: [
    'touch-hood-nose', 'adjust-star-badge', 'adjust-bow', 'adjust-hat-corner',
    'put-on-shoes', 'tiptoe-touch-star', 'walk-hold-hem', 'twirl',
  ],
  wake: ['rub-eyes', 'yawn', 'stretch-sitting'],
}

// A higher weight means "pick me more often"; unlisted members have weight 1.
const weights = {
  idle: { stare: 3, 'look-at-moon': 2 },
  thinking: { 'one-hand-chin': 2 },
  waiting: { 'two-hands-chin': 2 },
  done: { wave: 2, 'open-arms-goodnight': 2 },
  failed: { 'hug-self': 2 },
  greet: { wave: 2 },
  sleep: { 'nod-off': 2, 'doze-lean': 2 },
  pat: { 'touch-hood-nose': 2 },
  wake: { 'rub-eyes': 2 },
}

function poseId(file) {
  return basename(file, '.png')
    .replace(/^desktop-pet-girl-/, '')
    .replace(/^\d+-/, '')
}

const seen = new Set()
const poses = source.map((row) => {
  const id = poseId(row.file)
  if (seen.has(id)) throw new Error(`duplicate pose id: ${id}`)
  seen.add(id)
  if (!(id in titleEn)) throw new Error(`missing English title: ${id}`)
  const bytes = readFileSync(join(root, 'poses', basename(row.file)))
  const sha256 = createHash('sha256').update(bytes).digest('hex')
  if (sha256 !== row.sha256) throw new Error(`sha256 mismatch for ${id}`)
  if (bytes.readUInt32BE(16) !== row.width || bytes.readUInt32BE(20) !== row.height) {
    throw new Error(`dimensions mismatch for ${id}`)
  }
  return {
    id,
    file: `poses/${basename(row.file)}`,
    number: row.num,
    title: { zh: row.title, en: titleEn[id] },
    description: row.pose,
    width: row.width,
    height: row.height,
    alphaBBox: row.alpha_bbox,
    sha256,
  }
})

for (const [name, members] of Object.entries(groups)) {
  if (members.length === 0) throw new Error(`group ${name} is empty`)
  for (const member of members) {
    if (!seen.has(member)) throw new Error(`group ${name} references unknown pose ${member}`)
  }
  if (new Set(members).size !== members.length) throw new Error(`group ${name} has duplicates`)
  for (const id of Object.keys(weights[name] ?? {})) {
    if (!members.includes(id)) throw new Error(`weight for ${id} outside group ${name}`)
  }
}

const grouped = new Set(Object.values(groups).flat())
const unused = poses.filter((pose) => !grouped.has(pose.id)).map((pose) => pose.id)
if (unused.length > 0) throw new Error(`poses not placed in any group: ${unused.join(', ')}`)

const manifest = {
  schemaVersion: 1,
  id: 'night-sky-girl',
  displayName: { zh: '星夜少女', en: 'Night-sky girl' },
  stage: { width: 1254, height: 1254 },
  defaultPose: 'stare',
  poses,
  groups,
  weights,
  phases: {
    idle: 'idle',
    thinking: 'thinking',
    tool: 'tool',
    waiting: 'waiting',
    asking: 'asking',
    done: 'done',
    failed: 'failed',
  },
  interactions: {
    greet: 'greet',
    click: 'click',
    pat: 'pat',
    fidget: 'fidget',
    sleep: 'sleep',
    wake: 'wake',
  },
}

writeFileSync(join(root, 'manifest.json'), `${JSON.stringify(manifest, null, 2)}\n`)
console.log(`manifest.json: ${poses.length} poses, ${Object.keys(groups).length} groups`)
