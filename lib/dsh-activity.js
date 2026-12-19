/**
 * Translate the current DSH Host events into ActivityHub phases.
 * Every subscription is optional: a Host that lacks a particular event keeps
 * the others working instead of failing the whole plugin at activation.
 */

function safeOn(ctx, event, handler) {
  try {
    ctx.on(event, handler)
  } catch {
    // Older or differently composed Hosts may not publish this Event.
  }
}

function onWaterfall(ctx, event, handler) {
  safeOn(ctx, event, (...args) => {
    const next = args[args.length - 1]
    try {
      return handler(...args)
    } catch {
      // Never break the waterfall: the agent must keep running.
      return typeof next === 'function' ? next() : undefined
    }
  })
}

function lastTurnReason(agent) {
  try {
    const session = agent?.session
    const events = typeof session?.snapshotEvents === 'function'
      ? session.snapshotEvents()
      : undefined
    if (!Array.isArray(events)) return undefined
    for (let i = events.length - 1; i >= 0; i -= 1) {
      if (events[i]?.type === 'turn/end') return events[i].data?.reason
    }
  } catch {
    // A session snapshot is an optimisation, not a prerequisite.
  }
  return undefined
}

function isUserAbort(reason) {
  if (!reason || reason.kind !== 'aborted') return false
  const cause = reason.reason
  if (cause === 'user' || cause === 'cancel') return true
  return Boolean(cause && typeof cause === 'object'
    && (cause.kind === 'user' || cause.kind === 'cancel'))
}

function isFailure(reason) {
  // A non-user abort (interrupted, cancelled by the machine, etc.) is also a
  // failure from the pet's point of view. User aborts are filtered out above.
  return Boolean(reason && ['error', 'aborted', 'interrupted', 'max-tokens'].includes(reason.kind))
}

/**
 * Subscribe to Host activity. Returns a disposer for the one polling timer.
 * The hub's timers remain owned by the caller and must be disposed by it.
 */
export function attachDshActivity(ctx, hub, options = {}) {
  const pendingPollMs = options.pendingPollMs ?? 250
  const runs = new Map()

  const keyOf = (agent, fallback = 'main') => agent?.id ?? fallback
  const ensureRun = (id) => {
    let run = runs.get(id)
    if (run === undefined) {
      run = { running: false, errored: false, touched: false }
      runs.set(id, run)
    }
    return run
  }

  safeOn(ctx, 'agent/status', (payload) => {
    const agent = payload?.agent
    const status = payload?.status
    const id = keyOf(agent)
    if (status === 'running') {
      const run = ensureRun(id)
      run.running = true
      run.errored = false
      run.touched = true
      hub.thinking('')
      return
    }
    if (status !== 'idle') return
    const run = runs.get(id)
    // Startup and unrelated idle notifications are not a completed turn.
    if (run === undefined || (!run.running && !run.touched)) return
    runs.delete(id)
    const reason = lastTurnReason(agent)
    if (isUserAbort(reason)) hub.markRunEnd('aborted')
    else if (run.errored || isFailure(reason)) hub.markRunEnd('failed')
    else hub.markRunEnd('done')
  })

  safeOn(ctx, 'agent/error', (payload) => {
    const id = keyOf(payload?.agent)
    const run = ensureRun(id)
    run.errored = true
    run.touched = true
  })

  onWaterfall(ctx, 'tools/pre-execute', (exec, next) => {
    const id = keyOf(exec?.agent)
    const run = ensureRun(id)
    run.touched = true
    hub.startTool(typeof exec?.name === 'string' ? exec.name : '')
    return next()
  })

  onWaterfall(ctx, 'tools/post-execute', (_exec, _result, next) => {
    hub.finishTool()
    return next()
  })

  // The gateway's pending list is the authoritative cross-scope view of an
  // approval/question wait. Root-scope waterfall listeners do not always see
  // those agent-scoped events, so prefer the list when the Host exposes it.
  let gateway
  try {
    gateway = typeof ctx.get === 'function' ? ctx.get('typertGateway') : undefined
  } catch {
    gateway = undefined
  }

  if (typeof gateway?.getPendingRemoteEvents !== 'function') {
    onWaterfall(ctx, 'approval/request', (_request, next) => {
      hub.waiting('waiting')
      const answer = next()
      if (answer && typeof answer.then === 'function') {
        answer.then(() => hub.leaveWaiting(), () => hub.leaveWaiting())
      } else {
        hub.leaveWaiting()
      }
      return answer
    })
    onWaterfall(ctx, 'user-questions/request', (_request, next) => {
      hub.waiting('asking')
      const answer = next()
      if (answer && typeof answer.then === 'function') {
        answer.then(() => hub.leaveWaiting(), () => hub.leaveWaiting())
      } else {
        hub.leaveWaiting()
      }
      return answer
    })
    return () => {}
  }

  let seen = new Set()
  const tick = () => {
    let rows
    try {
      rows = gateway.getPendingRemoteEvents()
    } catch {
      return
    }
    if (!Array.isArray(rows)) return
    const next = new Set()
    let waitingKind
    for (const row of rows) {
      let kind
      if (row?.event === 'approval/request') kind = 'waiting'
      else if (row?.event === 'user-questions/request') kind = 'asking'
      else continue
      const agentId = row.agentId === undefined ? '' : String(row.agentId)
      const key = `${row.event}:${agentId}`
      next.add(key)
      if (kind === 'waiting') waitingKind = 'waiting'
      else if (waitingKind === undefined) waitingKind = 'asking'
    }
    if (waitingKind !== undefined) {
      if (hub.phase !== waitingKind) hub.waiting(waitingKind)
    } else if (seen.size > 0) {
      hub.leaveWaiting()
    }
    seen = next
  }
  tick()
  const timer = setInterval(tick, pendingPollMs)
  timer.unref?.()
  return () => clearInterval(timer)
}
