import {
  Fragment,
  createElement as h,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import { createIdlePosePicker, groupForPhase, poseForGroup } from './scheduler.js'
import { createPhasePacer } from './phase-pacer.js'
import {
  DEFAULT_SETTINGS,
  SETTINGS_LIMITS,
  SETTINGS_KEY,
  createSettingsStore,
} from './settings.js'
import { CSS } from './styles.js'
import { EN, LINE_INTENTS, LOCALE_NAMESPACE, ZH } from './i18n.js'
import { alphaRuns, fallbackMask, runsToPath } from './mask.js'

const API_PATH = '/api/night-sky-pet'
const GREET_MS = 3600
const REACTION_MS = 2000
const BUBBLE_MS = 4200
const FIDGET_MS = 5200

let settingsStore

function getStore() {
  if (settingsStore === undefined) {
    let storage = null
    try {
      storage = window.localStorage
    } catch {
      storage = null
    }
    settingsStore = createSettingsStore(storage)
  }
  return settingsStore
}

/**
 * The desktop shell can serve the page from a custom protocol. A bare
 * `/api/...` path would move that host into the wrong URL slot, so keep the
 * page host on every URL that reaches the browser's fetch/image machinery.
 */
function apiBase() {
  const location = window.location
  if (location.host) return `${location.protocol}//${location.host}${API_PATH}`
  if (location.origin && location.origin !== 'null') return `${location.origin}${API_PATH}`
  return API_PATH
}

function poseUrl(pose) {
  return `${apiBase()}/pose/${encodeURIComponent(pose.id)}?v=${pose.sha256.slice(0, 16)}`
}

function useStore(store) {
  const [state, setState] = useState(() => store.get())
  useEffect(() => {
    const refresh = () => setState(store.get())
    const dispose = store.subscribe(refresh)
    refresh()
    return dispose
  }, [store])
  return state
}

function useLocaleSnapshot(locale) {
  const [snapshot, setSnapshot] = useState(() => locale.getSnapshot())
  useEffect(() => locale.subscribe(() => setSnapshot(locale.getSnapshot())), [locale])
  return snapshot
}

function useViewport() {
  const [viewport, setViewport] = useState(() => ({
    width: window.innerWidth,
    height: window.innerHeight,
  }))
  useEffect(() => {
    const onResize = () => setViewport({
      width: window.innerWidth,
      height: window.innerHeight,
    })
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])
  return viewport
}

function usePrefersReducedMotion() {
  const media = useMemo(() => (
    typeof window.matchMedia === 'function'
      ? window.matchMedia('(prefers-reduced-motion: reduce)')
      : null
  ), [])
  const [reduced, setReduced] = useState(() => media?.matches ?? false)
  useEffect(() => {
    if (media === null) return undefined
    const onChange = () => setReduced(media.matches)
    media.addEventListener?.('change', onChange)
    onChange()
    return () => media.removeEventListener?.('change', onChange)
  }, [media])
  return reduced
}

function useManifest() {
  const [attempt, setAttempt] = useState(0)
  const [state, setState] = useState({ status: 'loading', manifest: null })
  useEffect(() => {
    let cancelled = false
    setState({ status: 'loading', manifest: null })
    fetch(`${apiBase()}/manifest`, { cache: 'no-store', credentials: 'same-origin' })
      .then((response) => {
        if (!response.ok) throw new Error(`manifest HTTP ${response.status}`)
        return response.json()
      })
      .then((manifest) => {
        if (!manifest || !Array.isArray(manifest.poses) || !manifest.poses.length) {
          throw new Error('manifest has no poses')
        }
        if (!cancelled) setState({ status: 'ready', manifest })
      })
      .catch(() => {
        if (!cancelled) setState({ status: 'error', manifest: null })
      })
    return () => {
      cancelled = true
    }
  }, [attempt])
  return { ...state, retry: () => setAttempt((value) => value + 1) }
}

function useHostPhase(store) {
  const [phase, setPhase] = useState('idle')
  const pacerRef = useRef(null)
  useEffect(() => {
    if (typeof EventSource === 'undefined') return undefined
    let source
    try {
      source = new EventSource(`${apiBase()}/events`)
    } catch {
      return undefined
    }
    const pacer = createPhasePacer(setPhase, () => store.get().workEverySec * 1000)
    pacerRef.current = pacer
    const unsubscribe = store.subscribe(pacer.refresh)
    source.onmessage = (event) => {
      try {
        const payload = JSON.parse(event.data)
        if (['idle', 'thinking', 'tool', 'waiting', 'asking', 'done', 'failed']
          .includes(payload?.phase)) {
          pacer.update(payload.phase)
        }
      } catch {
        // Ignore a malformed frame; native EventSource reconnect handles loss.
      }
    }
    return () => {
      source.close()
      unsubscribe()
      pacer.dispose()
      pacerRef.current = null
    }
  }, [store])
  return [phase, pacerRef]
}

const imageCache = new Map()
const maskCache = new Map()

function loadPoseImage(pose) {
  const key = `${pose.id}:${pose.sha256}`
  const cached = imageCache.get(key)
  if (cached !== undefined) return cached
  const pending = new Promise((resolve, reject) => {
    const image = new Image()
    image.decoding = 'async'
    image.onload = () => resolve(image)
    image.onerror = () => {
      imageCache.delete(key)
      reject(new Error(`pose image failed: ${pose.id}`))
    }
    image.src = poseUrl(pose)
  })
  imageCache.set(key, pending)
  return pending
}

/**
 * Sample the real alpha channel into a small normalized set of rectangles.
 * A CSS clip-path on the hit target then makes transparent pixels fall
 * through to the DSH UI underneath, as DOM hit testing follows clip-path.
 */
function computeMaskRuns(pose, image) {
  const key = `${pose.id}:${pose.sha256}`
  const cached = maskCache.get(key)
  if (cached !== undefined) return cached
  const pending = Promise.resolve().then(() => {
    const columns = 64
    const rows = 64
    const canvas = document.createElement('canvas')
    canvas.width = columns
    canvas.height = rows
    const context = canvas.getContext('2d', { willReadFrequently: true })
    if (context === null) throw new Error('2d context unavailable')
    context.clearRect(0, 0, columns, rows)
    context.drawImage(image, 0, 0, columns, rows)
    const pixels = context.getImageData(0, 0, columns, rows).data
    const rectangles = alphaRuns(pixels, columns, rows)
    return rectangles.length === 0
      ? fallbackMask(pose.alphaBBox, pose.width, pose.height)
      : rectangles
  })
  maskCache.set(key, pending)
  return pending
}

function poseTitle(pose, language) {
  if (!pose) return ''
  return language === 'zh' ? pose.title.zh : pose.title.en
}

function lineFor(t, intent, random = Math.random) {
  const count = LINE_INTENTS[intent]
  if (!count) return ''
  return t(`line.${intent}.${1 + Math.floor(random() * count)}`)
}

function clampAxis(value, limit) {
  const upper = Math.max(4, limit - 4)
  return Math.max(4, Math.min(value, upper))
}

function SettingsToggle({ id, label, hint, checked, onChange, disabled = false }) {
  return h('div', { className: 'nsp-settings-row' },
    h('label', { className: 'nsp-settings-copy', htmlFor: id },
      h('span', { className: 'nsp-settings-label' }, label),
      hint ? h('span', { className: 'nsp-settings-hint' }, hint) : null,
    ),
    h('span', { className: 'nsp-settings-control' },
      h('input', {
        id,
        type: 'checkbox',
        checked,
        disabled,
        onChange: (event) => onChange(event.target.checked),
      }),
    ),
  )
}

function SettingsRange({
  id, label, hint, value, min, max, unit, onChange, disabled = false,
}) {
  return h('div', { className: 'nsp-settings-row' },
    h('label', { className: 'nsp-settings-copy', htmlFor: id },
      h('span', { className: 'nsp-settings-label' }, label),
      hint ? h('span', { className: 'nsp-settings-hint' }, hint) : null,
    ),
    h('span', { className: 'nsp-settings-control' },
      h('input', {
        id,
        type: 'range',
        min,
        max,
        step: 1,
        value,
        disabled,
        'aria-valuetext': `${value} ${unit}`,
        onChange: (event) => onChange(Number(event.target.value)),
      }),
      h('output', { className: 'nsp-settings-value', htmlFor: id }, `${value} ${unit}`),
    ),
  )
}

function desktopWindowSettings(settings) {
  return {
    size: settings.size,
    oldPoseOpacity: settings.oldPoseOpacity,
    bubbles: settings.bubbles,
    reduceMotion: settings.reduceMotion,
    idleRotation: settings.idleRotation,
    idleEverySec: settings.idleEverySec,
    workEverySec: settings.workEverySec,
    fidgetEnabled: settings.fidgetEnabled,
    fidgetEverySec: settings.fidgetEverySec,
  }
}

function DesktopModeControl({ t, settings, update }) {
  const [state, setState] = useState({
    loading: true,
    status: null,
    error: null,
  })

  useEffect(() => {
    let disposed = false
    const refresh = async () => {
      try {
        const response = await fetch(`${apiBase()}/desktop`, {
          credentials: 'same-origin',
          cache: 'no-store',
        })
        const value = await response.json()
        if (!response.ok || value?.ok === false) throw new Error('desktop-status-failed')
        if (!disposed) {
          setState((previous) => ({
            ...previous,
            loading: false,
            error: null,
            status: value,
          }))
        }
      } catch {
        if (!disposed) {
          setState((previous) => ({
            ...previous,
            loading: false,
            error: 'unreachable',
          }))
        }
      }
    }
    void refresh()
    const timer = window.setInterval(() => void refresh(), 2000)
    return () => {
      disposed = true
      window.clearInterval(timer)
    }
  }, [])

  const status = state.status
  const running = Boolean(status?.running)
  let statusText
  if (state.error !== null) statusText = t('settings.desktopFailed')
  else if (state.loading) statusText = t('settings.desktopStarting')
  else if (status !== null && !status.supported) statusText = t('settings.desktopUnsupported')
  else if (status?.error) statusText = t('settings.desktopFailed')
  else if (running) statusText = t('settings.desktopRunning')
  else if (settings.desktopMode && status?.lastExit) statusText = t('settings.desktopFailed')
  else if (!settings.visible) statusText = t('hiddenNotice')
  else if (settings.desktopMode) statusText = t('settings.desktopStarting')
  else statusText = t('settings.desktopStopped')

  return h('div', { className: 'nsp-settings-card', 'data-nsp-desktop-card': '' },
    h(SettingsToggle, {
      id: 'nsp-setting-desktop-mode',
      label: t('settings.desktop'),
      hint: t('settings.desktopHint'),
      checked: settings.desktopMode,
      onChange: (value) => update({ desktopMode: value }),
    }),
    h('p', {
      className: 'nsp-settings-note nsp-desktop-status',
      role: 'status',
      'data-nsp-desktop-status': '',
    }, statusText),
  )
}

function SettingsSection({ store, t, locale }) {
  useLocaleSnapshot(locale)
  const settings = useStore(store)
  const update = (patch) => store.update(patch)
  const sizeLimit = SETTINGS_LIMITS.size
  const idleLimit = SETTINGS_LIMITS.idleEverySec
  const workLimit = SETTINGS_LIMITS.workEverySec
  const fidgetLimit = SETTINGS_LIMITS.fidgetEverySec
  const fadeLimit = SETTINGS_LIMITS.oldPoseOpacity

  return h('div', { className: 'nsp-settings', 'data-nsp-settings': '' },
    h('style', { key: 'style' }, CSS),
    h('div', { className: 'nsp-settings-card' },
      h('p', { className: 'nsp-settings-intro' }, t('settings.intro')),
    ),
    h(DesktopModeControl, { t, settings, update }),
    h('div', { className: 'nsp-settings-card' },
      h(SettingsToggle, {
        id: 'nsp-setting-visible',
        label: t('settings.visibility'),
        hint: t('settings.visibilityHint'),
        checked: settings.visible,
        onChange: (value) => update({ visible: value }),
      }),
      h(SettingsRange, {
        id: 'nsp-setting-size',
        label: t('settings.size'),
        value: settings.size,
        min: sizeLimit.min,
        max: sizeLimit.max,
        unit: t('unit.px'),
        onChange: (value) => update({ size: value }),
      }),
    ),
    h('div', { className: 'nsp-settings-card' },
      h(SettingsRange, {
        id: 'nsp-setting-work-every',
        label: t('settings.workEvery'),
        hint: t('settings.workHint'),
        value: settings.workEverySec,
        min: workLimit.min,
        max: workLimit.max,
        unit: t('unit.sec'),
        onChange: (value) => update({ workEverySec: value }),
      }),
      h(SettingsToggle, {
        id: 'nsp-setting-idle',
        label: t('settings.idle'),
        hint: t('settings.idleHint'),
        checked: settings.idleRotation,
        onChange: (value) => update({ idleRotation: value }),
      }),
      h(SettingsRange, {
        id: 'nsp-setting-idle-every',
        label: t('settings.idleEvery'),
        value: settings.idleEverySec,
        min: idleLimit.min,
        max: idleLimit.max,
        unit: t('unit.sec'),
        disabled: !settings.idleRotation,
        onChange: (value) => update({ idleEverySec: value }),
      }),
      h(SettingsToggle, {
        id: 'nsp-setting-fidget',
        label: t('settings.fidget'),
        hint: t('settings.fidgetHint'),
        checked: settings.fidgetEnabled,
        onChange: (value) => update({ fidgetEnabled: value }),
      }),
      h(SettingsRange, {
        id: 'nsp-setting-fidget-every',
        label: t('settings.fidgetEvery'),
        value: settings.fidgetEverySec,
        min: fidgetLimit.min,
        max: fidgetLimit.max,
        unit: t('unit.sec'),
        disabled: !settings.fidgetEnabled,
        onChange: (value) => update({ fidgetEverySec: value }),
      }),
    ),
    h('div', { className: 'nsp-settings-card' },
      h(SettingsToggle, {
        id: 'nsp-setting-bubbles',
        label: t('settings.bubbles'),
        checked: settings.bubbles,
        onChange: (value) => update({ bubbles: value }),
      }),
      h(SettingsRange, {
        id: 'nsp-setting-old-pose-opacity',
        label: t('settings.oldPoseOpacity'),
        hint: t('settings.oldPoseOpacityHint'),
        value: settings.oldPoseOpacity,
        min: fadeLimit.min,
        max: fadeLimit.max,
        unit: '%',
        disabled: settings.reduceMotion,
        onChange: (value) => update({ oldPoseOpacity: value }),
      }),
      h(SettingsToggle, {
        id: 'nsp-setting-reduced-motion',
        label: t('settings.reduceMotion'),
        hint: t('settings.reduceMotionHint'),
        checked: settings.reduceMotion,
        onChange: (value) => update({ reduceMotion: value }),
      }),
    ),
    h('div', { className: 'nsp-settings-actions' },
      h('button', {
        type: 'button',
        className: 'nsp-button',
        onClick: () => store.reset(),
      }, t('settings.reset')),
      h('p', { className: 'nsp-settings-note' },
        `${t('settings.resetHint')} ${t('settings.note')}`),
    ),
  )
}

function OverlayNotice({ t, busy, retry }) {
  return h(Fragment, null,
    h('style', { key: 'style' }, CSS),
    h('div', {
      className: 'nsp-root',
      'data-nsp-root': '',
      'aria-busy': busy ? 'true' : undefined,
    },
      h('div', { className: 'nsp-notice', role: busy ? 'status' : 'alert' },
        h('span', null, busy ? t('loading') : t('loadError')),
        busy ? null : h('button', { type: 'button', onClick: retry }, t('retry')),
      ),
    ),
  )
}

/**
 * One rendered pet. The hit target is a sibling overlay with a CSS path
 * derived from the current image's alpha channel; the images themselves never
 * receive pointer events.
 */
function ActivePet({ manifest, store, t, locale, retry }) {
  const settings = useStore(store)
  useLocaleSnapshot(locale)
  const [hostPhase, phasePacer] = useHostPhase(store)
  const viewport = useViewport()
  const prefersReducedMotion = usePrefersReducedMotion()
  const reduceMotion = settings.reduceMotion || prefersReducedMotion
  const poseById = useMemo(
    () => new Map(manifest.poses.map((pose) => [pose.id, pose])),
    [manifest],
  )
  const initialPose = useMemo(
    () => poseForGroup(manifest, 'greet') ?? manifest.defaultPose,
    [manifest],
  )

  const [poseId, setPoseId] = useState(initialPose)
  const [displayGroup, setDisplayGroup] = useState('greet')
  const [reactionActive, setReactionActive] = useState(true)
  const [manualSleep, setManualSleep] = useState(false)
  const [bubble, setBubble] = useState(null)
  const [menu, setMenu] = useState(null)
  const [dragPos, setDragPos] = useState(null)
  const [dragging, setDragging] = useState(false)
  const [layers, setLayers] = useState(() => ({
    current: initialPose,
    previous: null,
  }))
  const [mask, setMask] = useState({ poseId: null, runs: null })
  const [poseError, setPoseError] = useState(false)

  const poseIdRef = useRef(poseId)
  const pickIdlePose = useMemo(() => createIdlePosePicker(), [manifest])
  const displayGroupRef = useRef(displayGroup)
  const hostPhaseRef = useRef(hostPhase)
  const manualSleepRef = useRef(manualSleep)
  const reactionActiveRef = useRef(reactionActive)
  const settingsRef = useRef(settings)
  const previousPhaseRef = useRef(hostPhase)
  const reactionTimer = useRef(null)
  const bubbleTimer = useRef(null)
  const bubbleSeq = useRef(0)
  const dragRef = useRef(null)
  const hitRef = useRef(null)
  const menuRef = useRef(null)

  poseIdRef.current = poseId
  displayGroupRef.current = displayGroup
  hostPhaseRef.current = hostPhase
  manualSleepRef.current = manualSleep
  reactionActiveRef.current = reactionActive
  settingsRef.current = settings

  const language = locale.getSnapshot().active.startsWith('zh') ? 'zh' : 'en'
  const size = settings.size
  const currentPose = poseById.get(layers.current) ?? poseById.get(initialPose)
  const previousPose = layers.previous === null ? undefined : poseById.get(layers.previous)
  const fadeEnd = Math.min(1, Math.max(0, settings.oldPoseOpacity / 100))
  const showPrevious = !reduceMotion && previousPose !== undefined
  const currentTitle = poseTitle(currentPose, language)

  const showBubble = (intent) => {
    if (!settingsRef.current.bubbles) return
    const text = lineFor(t, intent)
    if (text === '') return
    bubbleSeq.current += 1
    setBubble({ text, id: bubbleSeq.current })
    if (bubbleTimer.current !== null) window.clearTimeout(bubbleTimer.current)
    bubbleTimer.current = window.setTimeout(() => {
      bubbleTimer.current = null
      setBubble(null)
    }, BUBBLE_MS)
  }

  const choosePose = (groupName, avoid = poseIdRef.current) => {
    const id = groupName === 'idle'
      ? pickIdlePose(manifest, avoid)
      : poseForGroup(manifest, groupName, { avoid, random: Math.random })
    if (id !== undefined) {
      poseIdRef.current = id
      setPoseId(id)
    }
    return id
  }

  const clearReactionTimer = () => {
    if (reactionTimer.current !== null) {
      window.clearTimeout(reactionTimer.current)
      reactionTimer.current = null
    }
  }

  const beginReaction = (groupName, duration, bubbleIntent = null) => {
    clearReactionTimer()
    reactionActiveRef.current = true
    setReactionActive(true)
    setDisplayGroup(groupName)
    choosePose(groupName)
    if (bubbleIntent !== null) showBubble(bubbleIntent)
    reactionTimer.current = window.setTimeout(() => {
      reactionTimer.current = null
      reactionActiveRef.current = false
      setReactionActive(false)
    }, duration)
  }

  useEffect(() => {
    const pose = poseById.get(poseId)
    if (pose === undefined || layers.current === pose.id) return undefined
    let cancelled = false
    loadPoseImage(pose)
      .then(() => {
        if (cancelled) return
        setPoseError(false)
        setLayers((previous) => {
          if (previous.current === pose.id) return previous
          return {
            current: pose.id,
            previous: reduceMotion ? null : previous.current,
          }
        })
      })
      .catch(() => {
        // Keep the last good pose. A later interaction retries the image.
        if (!cancelled) setPoseError(true)
      })
    return () => {
      cancelled = true
    }
  }, [poseId, layers.current, poseById, reduceMotion])

  useEffect(() => {
    if (layers.previous === null) return undefined
    const timer = window.setTimeout(() => {
      setLayers((previous) => previous.current === layers.current
        && previous.previous === layers.previous
        ? { ...previous, previous: null }
        : previous)
    }, 280)
    return () => window.clearTimeout(timer)
  }, [layers.current, layers.previous])

  useEffect(() => {
    if (!reduceMotion) return
    setLayers((previous) => (
      previous.previous === null
        ? previous
        : { ...previous, previous: null }
    ))
  }, [reduceMotion])

  useEffect(() => {
    const pose = poseById.get(layers.current)
    if (pose === undefined) return undefined
    let cancelled = false
    setMask({ poseId: null, runs: null })
    loadPoseImage(pose)
      .then((image) => computeMaskRuns(pose, image))
      .then((runs) => {
        if (!cancelled) setMask({ poseId: pose.id, runs })
      })
      .catch(() => {
        if (!cancelled) {
          setMask({
            poseId: pose.id,
            runs: fallbackMask(pose.alphaBBox, pose.width, pose.height),
          })
        }
      })
    return () => {
      cancelled = true
    }
  }, [layers.current, poseById])

  useEffect(() => {
    // The first pose is already selected in the state initialisers. Only the
    // short greeting hold and its bubble are scheduled here.
    clearReactionTimer()
    reactionActiveRef.current = true
    setReactionActive(true)
    setDisplayGroup('greet')
    showBubble('greet')
    reactionTimer.current = window.setTimeout(() => {
      reactionTimer.current = null
      reactionActiveRef.current = false
      setReactionActive(false)
    }, GREET_MS)
    return () => clearReactionTimer()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [manifest])

  useEffect(() => {
    if (manualSleep) {
      if (reactionActive) return
      if (displayGroupRef.current !== 'sleep') {
        setDisplayGroup('sleep')
        choosePose('sleep')
      }
      return
    }
    if (reactionActive) return
    const group = groupForPhase(manifest, hostPhase)
    setDisplayGroup(group)
    choosePose(group)
    phasePacer.current?.markShown(hostPhase)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [manualSleep, reactionActive, hostPhase, manifest])

  useEffect(() => {
    if (previousPhaseRef.current === hostPhase) return
    previousPhaseRef.current = hostPhase
    if (!manualSleepRef.current && LINE_INTENTS[hostPhase]) showBubble(hostPhase)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hostPhase])

  useEffect(() => {
    if (!settings.idleRotation || reduceMotion || reactionActive || dragging) return undefined
    const passive = manualSleep
      ? 'sleep'
      : (hostPhase === 'idle' && displayGroup === 'idle' ? 'idle' : null)
    if (passive === null) return undefined
    const base = manualSleep ? settings.idleEverySec * 1400 : settings.idleEverySec * 1000
    const delay = Math.max(2000, base * (0.8 + Math.random() * 0.4))
    const timer = window.setTimeout(() => {
      if (reactionActiveRef.current) return
      if (manualSleepRef.current && passive === 'sleep') {
        choosePose('sleep')
      } else if (
        hostPhaseRef.current === 'idle'
        && displayGroupRef.current === 'idle'
        && settingsRef.current.idleRotation
      ) {
        choosePose('idle')
      }
    }, delay)
    return () => window.clearTimeout(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    settings.idleRotation, settings.idleEverySec, manualSleep, reactionActive,
    reduceMotion, dragging, hostPhase, displayGroup, poseId, manifest,
  ])

  useEffect(() => {
    if (
      reduceMotion || !settings.fidgetEnabled || manualSleep || reactionActive || dragging
      || hostPhase !== 'idle' || displayGroup !== 'idle'
    ) return undefined
    const delay = Math.max(4000, settings.fidgetEverySec * 1000 * (0.75 + Math.random() * 0.5))
    const timer = window.setTimeout(() => {
      if (
        reactionActiveRef.current || manualSleepRef.current
        || hostPhaseRef.current !== 'idle' || displayGroupRef.current !== 'idle'
        || !settingsRef.current.fidgetEnabled
      ) return
      beginReaction('fidget', FIDGET_MS)
    }, delay)
    return () => window.clearTimeout(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    settings.fidgetEnabled, settings.fidgetEverySec, manualSleep, reactionActive,
    reduceMotion, dragging, hostPhase, displayGroup, manifest,
  ])

  useEffect(() => {
    if (menu === null) return undefined
    const onPointerDown = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) setMenu(null)
    }
    const onFocusIn = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) setMenu(null)
    }
    const onKeyDown = (event) => {
      if (event.key !== 'Escape') return
      event.preventDefault()
      setMenu(null)
      hitRef.current?.focus()
    }
    window.addEventListener('pointerdown', onPointerDown, true)
    window.addEventListener('focusin', onFocusIn, true)
    window.addEventListener('keydown', onKeyDown, true)
    const first = menuRef.current?.querySelector('button')
    first?.focus()
    return () => {
      window.removeEventListener('pointerdown', onPointerDown, true)
      window.removeEventListener('focusin', onFocusIn, true)
      window.removeEventListener('keydown', onKeyDown, true)
    }
  }, [menu])

  useEffect(() => () => {
    clearReactionTimer()
    if (bubbleTimer.current !== null) window.clearTimeout(bubbleTimer.current)
  }, [])

  const viewportBottom = viewport.height
  const rawX = settings.x ?? viewport.width - size - 24
  const rawY = settings.y ?? viewportBottom - size - 64
  const clampedX = clampAxis(rawX, viewport.width)
  const clampedY = clampAxis(rawY, viewport.height)
  const position = dragPos ?? {
    x: Math.min(clampedX, Math.max(4, viewport.width - size - 4)),
    y: Math.min(clampedY, Math.max(4, viewport.height - size - 4)),
  }
  const positionX = Math.min(position.x, Math.max(4, viewport.width - size - 4))
  const positionY = Math.min(position.y, Math.max(4, viewport.height - size - 4))

  // The mask below belongs to the currently displayed pose. The hit target is
  // inert during the few milliseconds between a layer switch and mask ready.
  const hitClip = mask.poseId === layers.current && Array.isArray(mask.runs)
    ? `path("${runsToPath(mask.runs, size, size)}")`
    : undefined
  const hitActive = hitClip !== undefined

  const openMenuAt = (x, y) => {
    const menuWidth = 220
    const menuHeight = 232
    setMenu({
      x: Math.max(8, Math.min(x, window.innerWidth - menuWidth - 8)),
      y: Math.max(8, Math.min(y, window.innerHeight - menuHeight - 8)),
    })
  }

  const closeMenuAndRefocus = () => {
    setMenu(null)
    window.requestAnimationFrame(() => hitRef.current?.focus())
  }

  const finishDrag = () => {
    const drag = dragRef.current
    dragRef.current = null
    setDragPos(null)
    setDragging(false)
    return drag
  }

  const onPointerDown = (event) => {
    if (event.button !== 0) return
    event.preventDefault()
    event.stopPropagation()
    if (menu !== null) setMenu(null)
    dragRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      originX: positionX,
      originY: positionY,
      moved: false,
      lastPos: { x: positionX, y: positionY },
    }
    try {
      event.currentTarget.setPointerCapture(event.pointerId)
    } catch {
      // Pointer capture is a nicety; the move/up handlers still work without.
    }
    setDragging(true)
  }

  const onPointerMove = (event) => {
    const drag = dragRef.current
    if (drag === null || drag.pointerId !== event.pointerId) return
    const dx = event.clientX - drag.startX
    const dy = event.clientY - drag.startY
    if (!drag.moved && Math.hypot(dx, dy) > 3) drag.moved = true
    if (!drag.moved) return
    const next = {
      x: Math.min(Math.max(4, drag.originX + dx), Math.max(4, viewport.width - size - 4)),
      y: Math.min(Math.max(4, drag.originY + dy), Math.max(4, viewport.height - size - 4)),
    }
    drag.lastPos = next
    setDragPos(next)
  }

  const onPointerUp = (event) => {
    const drag = dragRef.current
    if (drag === null || drag.pointerId !== event.pointerId) return
    const moved = drag.moved
    const lastPos = drag.lastPos
    finishDrag()
    try {
      event.currentTarget.releasePointerCapture(event.pointerId)
    } catch {
      // ignore
    }
    if (moved) {
      store.update({ x: lastPos.x, y: lastPos.y })
    } else {
      beginReaction('click', REACTION_MS, 'click')
    }
  }

  const onPointerCancel = (event) => {
    const drag = dragRef.current
    if (drag === null || drag.pointerId !== event.pointerId) return
    finishDrag()
  }

  const pickAnother = () => {
    if (reactionActiveRef.current) {
      clearReactionTimer()
      reactionActiveRef.current = false
      setReactionActive(false)
      return
    }
    const group = manualSleepRef.current
      ? 'sleep'
      : groupForPhase(manifest, hostPhaseRef.current)
    choosePose(group)
  }

  const toggleSleep = () => {
    if (manualSleepRef.current) {
      setManualSleep(false)
      beginReaction('wake', 1800, 'wake')
    } else {
      clearReactionTimer()
      reactionActiveRef.current = false
      setReactionActive(false)
      setManualSleep(true)
      showBubble('sleep')
    }
  }

  const onHitKeyDown = (event) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      beginReaction('click', REACTION_MS, 'click')
    } else if (
      event.altKey
      && ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.key)
    ) {
      event.preventDefault()
      const step = event.shiftKey ? 48 : 12
      const stored = store.get()
      const dx = event.key === 'ArrowLeft' ? -step : (event.key === 'ArrowRight' ? step : 0)
      const dy = event.key === 'ArrowUp' ? -step : (event.key === 'ArrowDown' ? step : 0)
      store.update({
        x: Math.min(Math.max(4, (stored.x ?? positionX) + dx), Math.max(4, viewport.width - size - 4)),
        y: Math.min(Math.max(4, (stored.y ?? positionY) + dy), Math.max(4, viewport.height - size - 4)),
      })
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault()
      pickAnother()
    } else if (event.key === 'ContextMenu' || (event.shiftKey && event.key === 'F10')) {
      event.preventDefault()
      const rect = event.currentTarget.getBoundingClientRect()
      openMenuAt(rect.left + rect.width - 200, rect.top + 40)
    }
  }

  const onMenuKeyDown = (event) => {
    if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return
    const buttons = Array.from(menuRef.current?.querySelectorAll('button') ?? [])
    if (buttons.length === 0) return
    event.preventDefault()
    const current = buttons.indexOf(document.activeElement)
    let next = current
    if (event.key === 'ArrowDown') next = (current + 1) % buttons.length
    else if (event.key === 'ArrowUp') next = (current - 1 + buttons.length) % buttons.length
    else if (event.key === 'Home') next = 0
    else if (event.key === 'End') next = buttons.length - 1
    buttons[next].focus()
  }

  const menuAction = (action) => () => {
    action()
    closeMenuAndRefocus()
  }

  const menuItems = menu === null ? [] : [
    { key: 'pick', label: t('menu.pick'), action: menuAction(pickAnother) },
    { key: 'pat', label: t('menu.pat'), action: menuAction(() => {
      beginReaction('pat', 2200, 'pat')
    }) },
    {
      key: 'sleep',
      label: manualSleep ? t('menu.wake') : t('menu.sleep'),
      action: menuAction(toggleSleep),
    },
    { key: 'hide', label: t('menu.hide'), action: () => {
      setMenu(null)
      store.update({ visible: false })
    } },
  ]

  const bubbleStyle = bubble === null || !settings.bubbles || currentPose === undefined ? undefined : {
    left: `${(((currentPose.alphaBBox[0] + currentPose.alphaBBox[2]) / 2) / currentPose.width) * size}px`,
    top: `${(currentPose.alphaBBox[1] / currentPose.height) * size}px`,
    transform: 'translate(-50%, calc(-100% - 8px))',
  }

  return h('div', {
    className: `nsp-root${reduceMotion ? ' nsp-reduced' : ''}`,
    'data-nsp-root': '',
    'data-nsp-phase': hostPhase,
    'data-nsp-group': displayGroup,
    'data-nsp-pose': poseId,
    'data-nsp-sleep': manualSleep ? '' : undefined,
    'data-nsp-reaction': reactionActive ? '' : undefined,
  },
    h('style', { key: 'style' }, CSS),
    h('div', {
      className: `nsp-pet${dragging ? ' is-dragging' : ''}`,
      'data-nsp-pet': '',
      style: {
        left: `${positionX}px`,
        top: `${positionY}px`,
        width: `${size}px`,
        height: `${size}px`,
      },
    },
      h('div', {
        className: 'nsp-motion',
        'data-nsp-pose-layer': layers.current,
      },
        showPrevious ? h('img', {
          key: `out-${previousPose.id}`,
          className: 'nsp-pose nsp-pose-out',
          style: { '--nsp-fade-end': `${fadeEnd}` },
          src: poseUrl(previousPose),
          alt: '',
          draggable: false,
          'aria-hidden': 'true',
        }) : null,
        currentPose === undefined ? null : h('img', {
          key: `in-${currentPose.id}`,
          className: `nsp-pose${showPrevious ? ' nsp-pose-in' : ''}`,
          src: poseUrl(currentPose),
          alt: poseTitle(currentPose, language),
          draggable: false,
        }),
      ),
      h('div', {
        ref: hitRef,
        className: 'nsp-hit',
        role: 'button',
        tabIndex: 0,
        'aria-label': t('pet.label'),
        'aria-haspopup': 'menu',
        'aria-expanded': menu !== null,
        title: currentTitle,
        'data-nsp-hit': '',
        'data-nsp-ready': hitActive ? '' : undefined,
        style: {
          clipPath: hitClip,
          WebkitClipPath: hitClip,
          pointerEvents: hitActive ? 'auto' : 'none',
        },
        onPointerDown,
        onPointerMove,
        onPointerUp,
        onPointerCancel,
        onContextMenu: (event) => {
          event.preventDefault()
          event.stopPropagation()
          openMenuAt(event.clientX, event.clientY)
        },
        onKeyDown: onHitKeyDown,
      }),
      h('span', { className: 'nsp-focus-ring', 'aria-hidden': 'true' }),
      h('span', {
        className: 'nsp-sr-only',
        'aria-live': 'polite',
        'aria-atomic': 'true',
        'data-nsp-pose-announcement': '',
      }, currentTitle),
      bubbleStyle ? h('div', {
        key: bubble.id,
        className: 'nsp-bubble',
        role: 'status',
        style: bubbleStyle,
        'data-nsp-bubble': '',
      }, bubble.text) : null,
    ),
    menu === null ? null : h('div', {
      ref: menuRef,
      className: 'nsp-menu',
      role: 'menu',
      tabIndex: -1,
      'aria-label': t('menu.label'),
      'data-nsp-menu': '',
      style: { left: `${menu.x}px`, top: `${menu.y}px` },
      onKeyDown: onMenuKeyDown,
      onContextMenu: (event) => event.preventDefault(),
    }, ...menuItems.map((item) => h('button', {
      key: item.key,
      type: 'button',
      role: 'menuitem',
      'data-nsp-menu-item': item.key,
      onClick: item.action,
    }, item.label))),
    poseError ? h('div', {
      className: 'nsp-notice',
      role: 'alert',
      'data-nsp-pose-error': '',
    },
      h('span', null, t('poseError')),
      h('button', { type: 'button', onClick: retry }, t('retry')),
    ) : null,
  )
}

function OverlayRoot({ store, t, locale }) {
  const settings = useStore(store)
  useLocaleSnapshot(locale)
  const [restoreNotice, setRestoreNotice] = useState(false)
  const [desktopPhase, setDesktopPhase] = useState('checking')
  const [preferenceReady, setPreferenceReady] = useState(false)
  const wasVisibleRef = useRef(settings.visible)

  useEffect(() => {
    let cancelled = false
    let timer
    const initial = store.get()
    const restore = async () => {
      try {
        const response = await fetch(`${apiBase()}/desktop`, { credentials: 'same-origin', cache: 'no-store' })
        if (!response.ok) throw new Error('desktop-status-failed')
        const { preference } = await response.json()
        const current = store.get()
        if (!cancelled && preference && current.desktopMode === initial.desktopMode && current.visible === initial.visible) {
          store.update(preference)
        }
      } catch {
        // Do not overwrite a saved mode with defaults during a slow startup.
        if (!cancelled) timer = window.setTimeout(restore, 1000)
        return
      }
      if (!cancelled) setPreferenceReady(true)
    }
    void restore()
    return () => {
      cancelled = true
      if (timer !== undefined) window.clearTimeout(timer)
    }
  }, [store])

  useEffect(() => {
    const wasVisible = wasVisibleRef.current
    wasVisibleRef.current = settings.visible
    if (wasVisible && !settings.visible) {
      setRestoreNotice(true)
      const timer = window.setTimeout(() => setRestoreNotice(false), 10000)
      return () => window.clearTimeout(timer)
    }
    if (settings.visible) setRestoreNotice(false)
    return undefined
  }, [settings.visible])

  useEffect(() => {
    if (!preferenceReady) return undefined
    let cancelled = false
    let timer
    const desiredDesktop = settings.desktopMode && settings.visible
    const request = async (action, includeSettings) => {
      const response = await fetch(`${apiBase()}/desktop`, {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          action,
          preference: { desktopMode: settings.desktopMode, visible: settings.visible },
          ...(includeSettings ? { settings: desktopWindowSettings(settings) } : {}),
        }),
      })
      let value = null
      try {
        value = await response.json()
      } catch {
        value = null
      }
      if (!response.ok && !(response.status === 503 && value?.running === false)) throw new Error('desktop-action-failed')
      return value
    }
    const sleep = (ms) => new Promise((resolve) => {
      timer = window.setTimeout(resolve, ms)
    })
    const sync = async () => {
      if (desiredDesktop) {
        setDesktopPhase('starting')
        while (!cancelled) {
          try {
            const opened = await request('open', true)
            if (cancelled) return
            if (opened?.running === false) {
              setDesktopPhase('fallback')
              return
            }
            if (opened?.running !== true) throw new Error('desktop-status-unknown')
            setDesktopPhase('desktop')
            // A transient connection error does not mean the native window
            // has closed. Never show the inline pet until confirmed stopped.
            while (!cancelled) {
              await sleep(2000)
              if (cancelled) return
              try {
                const response = await fetch(`${apiBase()}/desktop`, { credentials: 'same-origin', cache: 'no-store' })
                if (!response.ok) continue
                const current = await response.json()
                if (cancelled) return
                if (current.running === false) {
                  // Exit 75 means another native instance owns the lock.
                  // Allow the previous Host time to finish shutting down.
                  if (current.lastExit?.code === 75) break
                  setDesktopPhase('fallback')
                  return
                }
              } catch { /* Still unknown; keep the inline pet hidden. */ }
            }
          } catch {
            if (cancelled) return
          }
          if (!cancelled) await sleep(1000)
        }
      } else {
        setDesktopPhase('stopping')
        while (!cancelled) {
          try {
            const closed = await request('close', false)
            if (cancelled) return
            if (closed?.running === false) {
              setDesktopPhase('inline')
              return
            }
          } catch { /* Retry until native window closure is confirmed. */ }
          if (!cancelled) await sleep(1000)
        }
      }
    }
    void sync()
    return () => {
      cancelled = true
      if (timer !== undefined) window.clearTimeout(timer)
    }
  }, [preferenceReady, settings.desktopMode, settings.visible])

  if (!settings.visible) {
    if (!restoreNotice) return null
    return h(Fragment, null,
      h('style', { key: 'style' }, CSS),
      h('div', { className: 'nsp-root', 'data-nsp-hidden-notice': '' },
        h('div', { className: 'nsp-notice', role: 'status' },
          h('span', null, t('hiddenNotice')),
          h('button', {
            type: 'button',
            autoFocus: true,
            'data-nsp-restore': '',
            onClick: () => {
              setRestoreNotice(false)
              store.update({ visible: true })
            },
          }, t('restore')),
        ),
      ),
    )
  }
  if (!preferenceReady || desktopPhase === 'checking' || desktopPhase === 'starting' ||
      desktopPhase === 'desktop' || desktopPhase === 'stopping' ||
      (settings.desktopMode && desktopPhase === 'inline')) return null
  return h(OverlayContent, { store, t, locale })
}

function OverlayContent({ store, t, locale }) {
  useLocaleSnapshot(locale)
  const state = useManifest()
  if (state.status === 'loading') return h(OverlayNotice, { t, busy: true })
  if (state.status === 'error') return h(OverlayNotice, { t, busy: false, retry: state.retry })
  return h(ActivePet, { manifest: state.manifest, store, t, locale, retry: state.retry })
}

function installLocale(ctx) {
  const disposers = [
    ctx.locale.register(LOCALE_NAMESPACE, 'zh', ZH),
    ctx.locale.register(LOCALE_NAMESPACE, 'en', EN),
  ]
  return () => {
    for (const dispose of disposers) {
      try {
        dispose()
      } catch {
        // A reload may already have withdrawn the dictionary.
      }
    }
  }
}

export const inject = ['slots', 'locale']

export function apply(ctx) {
  const store = getStore()
  const t = ctx.locale.bind(LOCALE_NAMESPACE)
  ctx.effect(() => installLocale(ctx), 'night-sky-pet: locale')

  ctx.slots.inject('shell.overlay', () => ctx.slots.register({
    name: 'shell.overlay',
    id: 'night-sky-pet',
    order: 50,
    label: () => t('nav'),
  }, () => h(OverlayRoot, { store, t, locale: ctx.locale })))

  ctx.slots.inject('settings.section', () => ctx.slots.register({
    name: 'settings.section',
    id: 'night-sky-pet-settings',
    order: 45,
    label: () => t('nav'),
  }, () => h(SettingsSection, { store, t, locale: ctx.locale })))

  ctx.effect(() => {
    const onStorage = (event) => {
      if (event.key === SETTINGS_KEY) store.refresh()
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, 'night-sky-pet: settings sync')
}
