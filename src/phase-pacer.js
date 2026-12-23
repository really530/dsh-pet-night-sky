const phases = new Set(['idle', 'thinking', 'tool', 'waiting', 'asking', 'done', 'failed'])
const working = (phase) => phase === 'thinking' || phase === 'tool'
const systemClock = { now: () => Date.now(), set: (fn, ms) => setTimeout(fn, ms), clear: (id) => clearTimeout(id) }

// Pace the visual phase, not the Host activity or the agent itself. Brief tool
// bursts are coalesced, and the latest sustained phase wins at the deadline.
export function createPhasePacer(show, intervalMs, clock = systemClock) {
  let displayed = 'idle'
  let latest = displayed
  let shownAt = clock.now()
  let timer
  const cancel = () => {
    if (timer !== undefined) clock.clear(timer)
    timer = undefined
  }
  const flush = () => {
    cancel()
    if (latest === displayed) return
    if (working(displayed) && working(latest)) {
      const delay = intervalMs() - (clock.now() - shownAt)
      if (delay > 0) {
        timer = clock.set(flush, delay)
        return
      }
    }
    // Completion, failure, approval and explicit idle are never delayed.
    displayed = latest
    shownAt = clock.now()
    show(displayed)
  }
  return {
    update(phase) {
      if (!phases.has(phase)) return
      latest = phase
      flush()
    },
    refresh: flush,
    markShown(phase) {
      if (phase !== displayed || !working(phase)) return
      shownAt = clock.now()
      flush()
    },
    dispose: cancel,
  }
}
