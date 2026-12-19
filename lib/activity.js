/**
 * Fold DSH activity into the small set of phases the pose pet understands.
 * This module is deliberately free of Cordis and HTTP imports so its timing
 * can be tested with a fake clock.
 */

export const ACTIVITY_PHASES = [
  'idle', 'thinking', 'tool', 'waiting', 'asking', 'done', 'failed',
]

const defaultClock = {
  now: () => Date.now(),
  set(fn, ms) {
    const timer = setTimeout(fn, ms)
    timer.unref?.()
    return timer
  },
  clear(timer) {
    clearTimeout(timer)
  },
}

export class ActivityHub {
  constructor(options = {}) {
    this.clock = options.clock ?? defaultClock
    this.doneHoldMs = options.doneHoldMs ?? 3500
    this.failedHoldMs = options.failedHoldMs ?? 4500
    this.toolIdleMs = options.toolIdleMs ?? 1200
    this.phase = 'idle'
    this.detail = ''
    this.at = this.clock.now()
    this.listeners = new Set()
    this.holdTimer = undefined
    this.holdToken = 0
    this.toolTimer = undefined
    this.disposed = false
  }

  snapshot() {
    return { phase: this.phase, detail: this.detail, at: this.at }
  }

  subscribe(listener) {
    this.listeners.add(listener)
    return () => this.listeners.delete(listener)
  }

  emit() {
    const payload = this.snapshot()
    for (const listener of [...this.listeners]) {
      try {
        listener(payload)
      } catch {
        // A closed SSE response must not affect other viewers or the agent.
      }
    }
  }

  assign(phase, detail) {
    if (!ACTIVITY_PHASES.includes(phase)) return
    if (this.phase === phase && this.detail === detail) return
    this.phase = phase
    this.detail = detail
    this.at = this.clock.now()
    this.emit()
  }

  cancelHold() {
    this.holdToken += 1
    if (this.holdTimer !== undefined) {
      this.clock.clear(this.holdTimer)
      this.holdTimer = undefined
    }
  }

  cancelToolTimer() {
    if (this.toolTimer !== undefined) {
      this.clock.clear(this.toolTimer)
      this.toolTimer = undefined
    }
  }

  set(phase, detail = '') {
    if (this.disposed) return
    this.cancelHold()
    this.cancelToolTimer()
    this.assign(phase, detail)
  }

  hold(phase, ms, fallback = 'idle') {
    if (this.disposed) return
    this.cancelHold()
    this.cancelToolTimer()
    const token = this.holdToken
    this.assign(phase, '')
    this.holdTimer = this.clock.set(() => {
      this.holdTimer = undefined
      if (this.disposed || token !== this.holdToken || this.phase !== phase) return
      this.assign(fallback, '')
    }, ms)
  }

  /** A new run, a new tool, or a new question supersedes any finishing pose. */
  thinking(detail = '') {
    this.set('thinking', detail)
  }

  startTool(name = '') {
    if (this.disposed) return
    this.cancelHold()
    this.cancelToolTimer()
    this.assign('tool', name)
  }

  finishTool() {
    if (this.disposed) return
    this.cancelToolTimer()
    this.toolTimer = this.clock.set(() => {
      this.toolTimer = undefined
      if (this.disposed || this.phase !== 'tool') return
      this.assign('thinking', '')
    }, this.toolIdleMs)
  }

  waiting(kind = 'waiting') {
    this.set(kind === 'asking' ? 'asking' : 'waiting')
  }

  leaveWaiting() {
    if (this.phase === 'waiting' || this.phase === 'asking') {
      this.set('thinking', '')
    }
  }

  markRunEnd(kind = 'done') {
    if (this.disposed) return
    this.cancelToolTimer()
    if (kind === 'failed') this.hold('failed', this.failedHoldMs, 'idle')
    else if (kind === 'done') this.hold('done', this.doneHoldMs, 'idle')
    else this.set('idle', '')
  }

  dispose() {
    this.disposed = true
    this.cancelHold()
    this.cancelToolTimer()
    this.listeners.clear()
  }
}
