import { EN, LINE_INTENTS, ZH } from './i18n.js'
import { DESKTOP_PAD_TOP } from './desktop-layout.js'
import { alphaRuns, fallbackMask, runsToPath } from './mask.js'
import { createIdlePosePicker, groupForPhase, poseForGroup } from './scheduler.js'
import { createPhasePacer } from './phase-pacer.js'
import { DEFAULT_SETTINGS, sanitizeSettings } from './settings.js'
import { CSS } from './styles.js'

const dict = (navigator.language || '').toLowerCase().startsWith('zh') ? ZH : EN
const t = (key) => dict[key] ?? EN[key] ?? key
const apiBase = new URL('./', location.href).href
const api = (path) => new URL(path, apiBase).href
const reducedBySystem = window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches ?? false

function readConfig() {
  try {
    const value = new URL(location.href).searchParams.get('config')
    return value === null ? { ...DEFAULT_SETTINGS } : sanitizeSettings(JSON.parse(value))
  } catch {
    return { ...DEFAULT_SETTINGS }
  }
}

let settings = readConfig()
const reduceMotion = settings.reduceMotion || reducedBySystem
const desktop = window.nightSkyPetDesktop
if (!desktop) throw new Error('Night-sky pet desktop bridge is unavailable')

const stageSize = window.innerWidth
const stageTop = DESKTOP_PAD_TOP
const root = document.getElementById('root')
root.className = `nsp-root nsp-desktop${reduceMotion ? ' nsp-reduced' : ''}`

const style = document.createElement('style')
style.textContent = CSS
document.head.appendChild(style)

const pet = document.createElement('div')
pet.className = 'nsp-pet'
pet.style.cssText = `left:0;top:${stageTop}px;width:${stageSize}px;height:${stageSize}px;`
const motion = document.createElement('div')
motion.className = 'nsp-motion'
const hit = document.createElement('div')
hit.className = 'nsp-hit'
hit.setAttribute('role', 'button')
hit.setAttribute('aria-label', t('pet.label'))
hit.style.pointerEvents = 'none'
const focusRing = document.createElement('span')
focusRing.className = 'nsp-focus-ring'
focusRing.setAttribute('aria-hidden', 'true')
const bubble = document.createElement('div')
bubble.className = 'nsp-bubble'
bubble.setAttribute('role', 'status')
bubble.hidden = true
const announcement = document.createElement('span')
announcement.className = 'nsp-sr-only'
announcement.setAttribute('aria-live', 'polite')
announcement.setAttribute('aria-atomic', 'true')
pet.append(motion, hit, focusRing, announcement, bubble)
root.append(pet)

const imageCache = new Map()
const maskCache = new Map()

function imageUrl(pose) {
  return api(`pose/${encodeURIComponent(pose.id)}?v=${pose.sha256.slice(0, 16)}`)
}

function loadImage(pose) {
  if (imageCache.has(pose.id)) return imageCache.get(pose.id)
  const promise = new Promise((resolve, reject) => {
    const image = new Image()
    image.decoding = 'async'
    image.onload = () => resolve(image)
    image.onerror = () => {
      imageCache.delete(pose.id)
      reject(new Error(`pose image failed: ${pose.id}`))
    }
    image.src = imageUrl(pose)
  })
  imageCache.set(pose.id, promise)
  return promise
}

function computeMask(pose, image) {
  if (maskCache.has(pose.id)) return maskCache.get(pose.id)
  const promise = Promise.resolve().then(() => {
    const columns = 64
    const rows = 64
    const canvas = document.createElement('canvas')
    canvas.width = columns
    canvas.height = rows
    const context = canvas.getContext('2d', { willReadFrequently: true })
    if (!context) throw new Error('2d context unavailable')
    context.clearRect(0, 0, columns, rows)
    context.drawImage(image, 0, 0, columns, rows)
    const runs = alphaRuns(context.getImageData(0, 0, columns, rows).data, columns, rows)
    return runs.length > 0
      ? runs
      : fallbackMask(pose.alphaBBox, pose.width, pose.height)
  })
  maskCache.set(pose.id, promise)
  return promise
}

function poseTitle(pose) {
  return dict === ZH ? pose.title.zh : pose.title.en
}

function lineFor(intent) {
  const count = LINE_INTENTS[intent]
  if (!count) return ''
  return t(`line.${intent}.${1 + Math.floor(Math.random() * count)}`)
}

let manifest
const pickIdlePose = createIdlePosePicker()
let poseById = new Map()
let currentId = null
let currentPose = null
let currentMask = null
let displayGroup = 'greet'
let hostPhase = 'idle'
const phasePacer = createPhasePacer(onHostPhase, () => settings.workEverySec * 1000)
let reactionActive = true
let manualSleep = false
let reactionTimer = null
let bubbleTimer = null
let pointerState = null
let pointerOnPet = false
let switchSequence = 0
let settledOnce = false
let nextIdleAt = 0
let nextFidgetAt = 0
let bubbleShownAt = 0

function setIgnore(ignore) {
  if (pointerState !== null) return
  if (pointerOnPet === !ignore) return
  pointerOnPet = !ignore
  desktop.setIgnore(ignore)
}

function pointerInMask(x, y) {
  if (!currentMask) return false
  const nx = x / stageSize
  const ny = (y - stageTop) / stageSize
  if (nx < 0 || nx > 1 || ny < 0 || ny > 1) return false
  return currentMask.some((rect) => (
    nx >= rect.x0 && nx <= rect.x1 && ny >= rect.y0 && ny <= rect.y1
  ))
}

function refreshHover(x, y) {
  if (pointerState !== null) return
  const hit = pointerInMask(x, y)
  if (hit === pointerOnPet) return
  pointerOnPet = hit
  desktop.setIgnore(!hit)
}

async function syncHoverFromCursor() {
  if (pointerState !== null) return
  try {
    const point = await desktop.cursorInWindow()
    if (point) refreshHover(point.x, point.y)
  } catch {
    // A stale cursor reading is harmless; the next mousemove corrects it.
  }
}

function placeBubble() {
  if (!currentPose || bubble.hidden) return
  const bbox = currentPose.alphaBBox
  bubble.style.left = `${(((bbox[0] + bbox[2]) / 2) / currentPose.width) * stageSize}px`
  bubble.style.top = `${(bbox[1] / currentPose.height) * stageSize}px`
  bubble.style.transform = 'translate(-50%, calc(-100% - 8px))'
}

function showBubble(intent) {
  if (!settings.bubbles) return
  const text = lineFor(intent)
  if (text === '') return
  bubble.textContent = text
  bubble.hidden = false
  bubbleShownAt = Date.now()
  placeBubble()
  if (bubbleTimer !== null) clearTimeout(bubbleTimer)
  bubbleTimer = window.setTimeout(() => {
    bubbleTimer = null
    bubble.hidden = true
  }, 4200)
}

function announcePose() {
  announcement.textContent = currentPose ? poseTitle(currentPose) : ''
}

function removeOldLayers(keep) {
  for (const node of [...motion.children]) {
    if (node !== keep) node.remove()
  }
}

async function selectPose(id, options = {}) {
  if (!manifest || id === undefined || id === currentId) return
  const pose = poseById.get(id)
  if (!pose) return
  const sequence = ++switchSequence
  let image
  try {
    image = await loadImage(pose)
  } catch {
    showBubble('failed')
    return
  }
  if (sequence !== switchSequence) return

  const oldImage = motion.lastElementChild instanceof HTMLImageElement
    ? motion.lastElementChild
    : null
  const oldId = currentId
  currentId = id
  currentPose = pose
  currentMask = null
  hit.style.pointerEvents = 'none'
  if (pointerState === null) {
    pointerOnPet = false
    desktop.setIgnore(true)
  }

  const nextImage = document.createElement('img')
  nextImage.className = 'nsp-pose'
  nextImage.src = imageUrl(pose)
  nextImage.alt = poseTitle(pose)
  nextImage.draggable = false

  if (oldImage && oldId !== null && !reduceMotion && options.animate !== false) {
    removeOldLayers(oldImage)
    oldImage.className = 'nsp-pose nsp-pose-out'
    oldImage.style.setProperty('--nsp-fade-end', String(settings.oldPoseOpacity / 100))
    nextImage.classList.add('nsp-pose-in')
    motion.append(nextImage)
    window.setTimeout(() => oldImage.remove(), 280)
  } else {
    removeOldLayers(null)
    oldImage?.remove()
    motion.append(nextImage)
  }

  announcePose()
  placeBubble()

  try {
    const runs = await computeMask(pose, image)
    if (sequence !== switchSequence) return
    currentMask = runs
    hit.style.clipPath = `path("${runsToPath(runs, stageSize, stageSize)}")`
    hit.style.webkitClipPath = hit.style.clipPath
    hit.style.pointerEvents = 'auto'
    await syncHoverFromCursor()
  } catch {
    hit.style.pointerEvents = 'none'
  }
}

function applyGroup(groupName, options = {}) {
  if (!manifest) return
  const avoid = options.avoid === false ? undefined : currentId
  const id = groupName === 'idle'
    ? pickIdlePose(manifest, avoid)
    : poseForGroup(manifest, groupName, { avoid })
  if (id === undefined) return
  displayGroup = groupName
  void selectPose(id)
}

function currentBaseGroup() {
  return manualSleep ? 'sleep' : groupForPhase(manifest, hostPhase)
}

function applyBase() {
  if (!manifest || reactionActive) return
  applyGroup(currentBaseGroup())
  if (!manualSleep) phasePacer.markShown(hostPhase)
}

function clearReaction() {
  if (reactionTimer !== null) {
    clearTimeout(reactionTimer)
    reactionTimer = null
  }
}

function beginReaction(groupName, duration, lineIntent = null) {
  clearReaction()
  reactionActive = true
  displayGroup = groupName
  if (manifest) {
    const id = poseForGroup(manifest, groupName, { avoid: currentId })
    if (id !== undefined) void selectPose(id)
  }
  if (lineIntent !== null) showBubble(lineIntent)
  reactionTimer = window.setTimeout(() => {
    reactionTimer = null
    reactionActive = false
    if (manualSleep) {
      displayGroup = 'sleep'
      if (manifest) {
        const id = poseForGroup(manifest, 'sleep', { avoid: currentId })
        if (id !== undefined) void selectPose(id)
      }
    } else {
      applyBase()
    }
    schedulePassive()
  }, duration)
}

function pickAnother() {
  if (!manifest) return
  if (reactionActive) {
    clearReaction()
    reactionActive = false
    applyBase()
    schedulePassive()
    return
  }
  applyGroup(currentBaseGroup(), { avoid: true })
  schedulePassive()
}

function toggleSleep() {
  if (!manifest) return
  if (manualSleep) {
    manualSleep = false
    beginReaction('wake', 1800, 'wake')
  } else {
    clearReaction()
    reactionActive = false
    manualSleep = true
    displayGroup = 'sleep'
    const id = poseForGroup(manifest, 'sleep', { avoid: currentId })
    if (id !== undefined) void selectPose(id)
    showBubble('sleep')
    schedulePassive()
  }
}

function schedulePassive() {
  // Timers are managed by the polling loop below. Calling this function makes
  // the intent explicit at each state transition.
  nextIdleAt = 0
  nextFidgetAt = 0
}

function passiveTick() {
  if (!manifest || reduceMotion || reactionActive || pointerState !== null) {
    nextIdleAt = 0
    nextFidgetAt = 0
    return
  }
  const now = Date.now()
  if (manualSleep) {
    nextFidgetAt = 0
    if (!settings.idleRotation) {
      nextIdleAt = 0
      return
    }
    if (nextIdleAt === 0) {
      nextIdleAt = now + settings.idleEverySec * 1400 * (0.8 + Math.random() * 0.4)
      return
    }
    if (now >= nextIdleAt) {
      const id = poseForGroup(manifest, 'sleep', { avoid: currentId })
      if (id !== undefined) void selectPose(id)
      nextIdleAt = 0
    }
    return
  }
  if (hostPhase !== 'idle' || displayGroup !== 'idle') {
    nextIdleAt = 0
    nextFidgetAt = 0
    return
  }
  if (nextIdleAt === 0) nextIdleAt = now + settings.idleEverySec * 1000 * (0.8 + Math.random() * 0.4)
  if (nextFidgetAt === 0) nextFidgetAt = now + settings.fidgetEverySec * 1000 * (0.75 + Math.random() * 0.5)
  if (settings.idleRotation && now >= nextIdleAt) {
    const id = pickIdlePose(manifest, currentId)
    if (id !== undefined) void selectPose(id)
    nextIdleAt = 0
    return
  }
  if (settings.fidgetEnabled && now >= nextFidgetAt) {
    beginReaction('fidget', 5200)
    nextFidgetAt = 0
  }
}

function onHostPhase(phase) {
  if (phase === hostPhase) return
  hostPhase = phase
  if (!manualSleep && !reactionActive) applyBase()
  if (LINE_INTENTS[phase]) showBubble(phase)
  schedulePassive()
}

async function openMenu() {
  const items = [
    { id: 'pick', label: t('menu.pick') },
    { id: 'pat', label: t('menu.pat') },
    { id: 'sleep', label: manualSleep ? t('menu.wake') : t('menu.sleep') },
  ]
  const action = await desktop.showMenu(items)
  pointerOnPet = false
  await syncHoverFromCursor()
  if (!action) return
  if (action === 'pick') pickAnother()
  else if (action === 'pat') beginReaction('pat', 2200, 'pat')
  else if (action === 'sleep') toggleSleep()
}

hit.addEventListener('pointerdown', (event) => {
  if (event.button !== 0) return
  event.preventDefault()
  pointerOnPet = true
  try {
    hit.setPointerCapture(event.pointerId)
  } catch {
    // best effort
  }
  pointerState = {
    pointerId: event.pointerId,
    startX: event.clientX,
    startY: event.clientY,
    screenX: event.screenX,
    screenY: event.screenY,
    moved: false,
  }
  desktop.dragStart()
})

hit.addEventListener('pointermove', (event) => {
  if (pointerState === null || pointerState.pointerId !== event.pointerId) return
  if (Math.hypot(event.screenX - pointerState.screenX, event.screenY - pointerState.screenY) > 3) {
    pointerState.moved = true
  }
})

function finishPointer(event, cancelled) {
  if (pointerState === null || pointerState.pointerId !== event.pointerId) return
  const moved = pointerState.moved
  pointerState = null
  desktop.dragEnd()
  if (event.pointerId !== undefined) {
    try {
      hit.releasePointerCapture(event.pointerId)
    } catch {
      // ignore
    }
  }
  if (!cancelled && !moved) beginReaction('click', 2000, 'click')
  void syncHoverFromCursor()
}

hit.addEventListener('pointerup', (event) => finishPointer(event, false))
hit.addEventListener('pointercancel', (event) => finishPointer(event, true))
hit.addEventListener('contextmenu', (event) => {
  event.preventDefault()
  if (pointerState !== null) return
  void openMenu()
})
window.addEventListener('contextmenu', (event) => event.preventDefault())
window.addEventListener('mousemove', (event) => {
  if (pointerState === null) refreshHover(event.clientX, event.clientY)
})
window.addEventListener('mouseleave', () => {
  if (pointerState === null) refreshHover(-1, -1)
})
desktop.onDragMoved(() => {
  if (pointerState !== null) pointerState.moved = true
})

async function loadManifest() {
  for (;;) {
    try {
      const response = await fetch(api('manifest'), { cache: 'no-store' })
      if (!response.ok) throw new Error(`manifest HTTP ${response.status}`)
      const value = await response.json()
      if (value && Array.isArray(value.poses) && value.poses.length > 0) return value
    } catch {
      // DSH may still be restarting. Retry without blocking the desktop loop.
    }
    await new Promise((resolve) => setTimeout(resolve, 1200))
  }
}

async function start() {
  manifest = await loadManifest()
  poseById = new Map(manifest.poses.map((pose) => [pose.id, pose]))
  const greetId = poseForGroup(manifest, 'greet') ?? manifest.defaultPose
  await selectPose(greetId, { animate: false })
  showBubble('greet')
  reactionTimer = window.setTimeout(() => {
    reactionTimer = null
    reactionActive = false
    applyBase()
    schedulePassive()
  }, 3600)

  try {
    const source = new EventSource(api('events'))
    window.addEventListener('pagehide', () => {
      source.close()
      phasePacer.dispose()
    }, { once: true })
    source.onmessage = (event) => {
      try {
        const payload = JSON.parse(event.data)
        if (typeof payload?.phase === 'string') phasePacer.update(payload.phase)
      } catch {
        // Ignore a malformed frame; the EventSource reconnects natively.
      }
    }
  } catch {
    // Keep the pet usable; it will just remain on the idle phase.
  }

  window.setInterval(passiveTick, 500)
  void syncHoverFromCursor()
}

window.__nightSkyPetDesktopState = () => ({
  pose: currentId,
  group: displayGroup,
  phase: hostPhase,
  reactionActive,
  sleep: manualSleep,
  maskRuns: currentMask === null ? 0 : currentMask.length,
  hitReady: currentMask !== null,
  pointerOnPet,
  width: window.innerWidth,
  height: window.innerHeight,
  padTop: stageTop,
})

void start().catch((error) => {
  console.error(`[night-sky-pet] desktop renderer failed: ${String(error)}`)
  bubble.hidden = false
  bubble.textContent = t('loadError')
})
