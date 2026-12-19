export class FakeClock {
  constructor() {
    this.time = 0
    this.nextId = 1
    this.timers = new Map()
  }

  now() {
    return this.time
  }

  set(fn, ms) {
    const id = this.nextId++
    this.timers.set(id, { fn, due: this.time + ms })
    return id
  }

  clear(id) {
    this.timers.delete(id)
  }

  advance(ms) {
    const target = this.time + ms
    for (;;) {
      let next
      for (const [id, timer] of this.timers) {
        if (timer.due <= target && (next === undefined || timer.due < next.timer.due)) {
          next = { id, timer }
        }
      }
      if (next === undefined) break
      this.time = next.timer.due
      this.timers.delete(next.id)
      next.timer.fn()
    }
    this.time = target
  }
}
