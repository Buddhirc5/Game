import * as THREE from 'three'
import gsap from 'gsap'
import { GiftBox } from '../scene/Gifts'
import { ball, lathe, part, torus, toy } from '../scene/kit'
import { bus } from '../app/state'

const LENGTH = 30, W = 0.62
const KEY = 'cotyt.best.v1'
type Drop = { box: GiftBox; vy: number; vr: number; gold: boolean; live: boolean }

/** Thirty seconds of falling gifts. The play field always faces the camera. */
export class CatchGame extends THREE.Group {
  private sack: THREE.Mesh
  private pool: Drop[] = []
  private x = 0
  private left = 0
  private next = 0
  score = 0
  running = false
  onCatch?: (p: THREE.Vector3, gold: boolean) => void
  onMiss?: (p: THREE.Vector3) => void

  constructor() {
    super()
    this.sack = toy([
      part(lathe([[0.001, 0], [0.06, 0.002], [0.088, 0.03], [0.094, 0.07], [0.08, 0.112], [0.074, 0.13], [0.09, 0.155], [0.084, 0.155], [0.066, 0.128], [0.07, 0.1], [0.05, 0.05], [0.001, 0.045]]), '#b8172a', { rough: 0.8 }),
      part(torus(0.0765, 0.0085, Math.PI * 2, 8, 32), '#e8bb58', { p: [0, 0.129, 0], r: [Math.PI / 2, 0, 0], rough: 0.4, metal: 0.5 }),
      part(torus(0.0875, 0.0125, Math.PI * 2, 10, 32), '#fdf8ef', { p: [0, 0.157, 0], r: [Math.PI / 2, 0, 0], rough: 1 }),
      part(ball(0.013, 12, 10), '#e8bb58', { p: [0.02, 0.112, 0.082], rough: 0.2, metal: 0.8 }),
    ])
    this.add(this.sack)
    for (let i = 0; i < 9; i++) {
      const gold = i % 5 === 4
      const box = new GiftBox(0.085, 0.08, gold ? 4 : [0, 1, 2, 3, 5][i % 5]!, gold ? '#fff0c0' : ['#e8bb58', '#c81f31', '#1d6a43', '#ffffff', '#c81f31'][i % 5]!)
      box.visible = false
      this.pool.push({ box, vy: 0, vr: 0, gold, live: false })
      this.add(box)
    }
    this.visible = false
  }

  get best() { try { return +(localStorage.getItem(KEY) ?? 0) } catch { return 0 } }

  start() {
    this.score = 0
    this.left = LENGTH
    this.next = 0.8
    this.x = 0
    this.running = this.visible = true
    for (const d of this.pool) { d.live = false; d.box.visible = false }
    gsap.fromTo(this.sack.scale, { x: 0.001, y: 0.001, z: 0.001 }, { x: 1, y: 1, z: 1, duration: 0.6, ease: 'back.out(2)' })
    bus.emit('score', { score: 0, left: LENGTH })
  }
  stop() {
    this.running = false
    for (const d of this.pool) { d.live = false; d.box.visible = false }
    gsap.to(this.sack.scale, { x: 0.001, y: 0.001, z: 0.001, duration: 0.35, ease: 'back.in(2)', onComplete: () => { if (!this.running) this.visible = false } })
  }
  /** -1 to 1 across the play field. */
  steer(v: number) { this.x = THREE.MathUtils.clamp(v, -1, 1) * W }
  nudge(d: number) { this.x = THREE.MathUtils.clamp(this.x + d, -W, W) }

  update(dt: number, camLocal: THREE.Vector3) {
    if (!this.visible) return
    const a = Math.atan2(camLocal.x, camLocal.z)
    this.rotation.y = a
    this.position.set(Math.sin(a) * 0.72, 0, Math.cos(a) * 0.72)
    const dx = this.x - this.sack.position.x
    this.sack.position.x += dx * Math.min(1, dt * 14)
    this.sack.rotation.z = THREE.MathUtils.clamp(-dx * 1.6, -0.4, 0.4)
    if (!this.running) return
    const before = Math.ceil(this.left)
    this.left -= dt
    if (Math.ceil(this.left) !== before) bus.emit('score', { score: this.score, left: Math.max(0, Math.ceil(this.left)) })
    if (this.left <= 0) {
      this.stop()
      try { localStorage.setItem(KEY, String(Math.max(this.best, this.score))) } catch { /* private mode */ }
      bus.emit('gameover', this.score)
      return
    }
    const pace = 1 - this.left / LENGTH
    this.next -= dt
    if (this.next < 0) {
      const d = this.pool.filter(p => !p.live)[(Math.random() * 3) | 0]
      if (d) {
        d.live = d.box.visible = true
        d.vy = -(0.42 + pace * 0.5 + Math.random() * 0.15) * (d.gold ? 1.25 : 1)
        d.vr = (Math.random() - 0.5) * 5
        d.box.position.set((Math.random() * 2 - 1) * W, 1.55, 0)
        d.box.rotation.set(0, 0, 0)
        gsap.fromTo(d.box.scale, { x: 0.01, y: 0.01, z: 0.01 }, { x: 1, y: 1, z: 1, duration: 0.35, ease: 'back.out(2)' })
      }
      this.next = 0.85 - pace * 0.4
    }
    for (const d of this.pool) {
      if (!d.live) continue
      const p = d.box.position
      p.y += d.vy * dt
      d.box.rotation.y += d.vr * dt
      d.box.rotation.z = Math.sin(p.y * 6) * 0.3
      if (p.y < 0.15 && p.y > 0.03 && Math.abs(p.x - this.sack.position.x) < 0.115) {
        d.live = d.box.visible = false
        this.score += d.gold ? 3 : 1
        gsap.fromTo(this.sack.scale, { x: 1.18, y: 0.84, z: 1.18 }, { x: 1, y: 1, z: 1, duration: 0.45, ease: 'elastic.out(1, .4)' })
        this.onCatch?.(this.localToParent(p.clone().setY(0.17)), d.gold)
        bus.emit('score', { score: this.score, left: Math.ceil(this.left) })
      } else if (p.y < 0) {
        d.live = d.box.visible = false
        this.onMiss?.(this.localToParent(p.clone().setY(0.02)))
      }
    }
  }
  private localToParent(v: THREE.Vector3) { return v.applyMatrix4(this.matrix) }
}
