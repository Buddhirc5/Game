export type GestureHandlers = {
  tap(x: number, y: number): void
  longPress(x: number, y: number): boolean
  dragStart(x: number, y: number): void
  drag(dx: number, dy: number, x: number, y: number): void
  dragEnd(vx: number): void
  pinch(ratio: number): void
  twist(rad: number): void
}

/** Turns pointer events on the canvas into taps, drags, pinches and twists. */
export function gestures(el: HTMLElement, h: GestureHandlers) {
  const pts = new Map<number, { x: number; y: number }>()
  let sx = 0, sy = 0, moved = false, multi = false, held = false, timer = 0, vx = 0, lastT = 0
  let dist = 0, ang = 0
  const pair = () => { const [a, b] = [...pts.values()]; return { d: Math.hypot(a!.x - b!.x, a!.y - b!.y), a: Math.atan2(b!.y - a!.y, b!.x - a!.x) } }

  el.addEventListener('pointerdown', e => {
    if (e.button) return
    try { el.setPointerCapture(e.pointerId) } catch { /* already released */ }
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY })
    clearTimeout(timer)
    if (pts.size === 1) {
      sx = e.clientX; sy = e.clientY; moved = multi = held = false; vx = 0
      timer = window.setTimeout(() => { if (!moved && !multi) held = h.longPress(sx, sy) }, 520)
    } else if (pts.size === 2) { multi = true; const p = pair(); dist = p.d; ang = p.a }
  })
  el.addEventListener('pointermove', e => {
    const p = pts.get(e.pointerId)
    if (!p) return
    const dx = e.clientX - p.x, dy = e.clientY - p.y
    p.x = e.clientX; p.y = e.clientY
    if (pts.size === 2) {
      const n = pair()
      if (dist > 0) h.pinch(n.d / dist)
      let da = n.a - ang
      da = Math.atan2(Math.sin(da), Math.cos(da))
      h.twist(da)
      dist = n.d; ang = n.a
    } else if (!multi && !held) {
      if (!moved && Math.hypot(e.clientX - sx, e.clientY - sy) > 9) { moved = true; clearTimeout(timer); h.dragStart(sx, sy) }
      if (moved) { h.drag(dx, dy, e.clientX, e.clientY); const now = performance.now(); vx = dx / Math.max(8, now - lastT) * 1000; lastT = now }
    }
  })
  const up = (e: PointerEvent) => {
    if (!pts.delete(e.pointerId)) return
    clearTimeout(timer)
    if (pts.size) return
    if (moved) h.dragEnd(performance.now() - lastT < 60 ? vx : 0)
    else if (!multi && !held && e.type === 'pointerup') h.tap(sx, sy)
  }
  el.addEventListener('pointerup', up)
  el.addEventListener('pointercancel', up)
  el.addEventListener('wheel', e => { e.preventDefault(); h.pinch(Math.exp(-e.deltaY * 0.0012)) }, { passive: false })
}

/** Calls back when the phone is shaken. */
export function onShake(f: () => void) {
  let last = 0, hits = 0, px = 0, py = 0, pz = 0
  addEventListener('devicemotion', e => {
    const a = e.accelerationIncludingGravity
    if (a?.x == null) return
    const d = Math.abs(a.x - px) + Math.abs(a.y! - py) + Math.abs(a.z! - pz)
    px = a.x; py = a.y!; pz = a.z!
    const now = performance.now()
    if (d > 24) hits++
    else if (now - last > 700) hits = 0
    if (hits > 3 && now - last > 3500) { last = now; hits = 0; f() }
  })
}
