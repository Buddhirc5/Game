import * as THREE from 'three'
import gsap from 'gsap'
import { ball, box, cyl, part, torus, toy, tube } from '../scene/kit'
import { makeSanta } from '../characters/Santa'

/** Santa's other ride: a red tuk-tuk dressed in tinsel. Star tapped three times. */
export class TukTuk extends THREE.Group {
  private car = new THREE.Group()
  private santa = makeSanta()
  private k = { a: 0 }
  busy = false
  onPuff?: (p: THREE.Vector3) => void
  private puff = 0

  constructor() {
    super()
    const R = '#c3182b', D = '#22252b', G = { rough: 0.22, metal: 0.85 }, C = '#f6ecd6'
    const lamp = ['#ffd23f', '#3fd07a', '#ff5a5a', '#5aa2ff']
    const wheel = (x: number, z: number) => [
      part(torus(0.023, 0.0095, Math.PI * 2, 10, 22), D, { p: [x, 0.032, z], r: [0, Math.PI / 2, 0], rough: 0.8 }),
      part(cyl(0.016, 0.016, 0.012, 16), '#d8dbe0', { p: [x, 0.032, z], r: [0, 0, Math.PI / 2], rough: 0.3, metal: 0.8 }),
    ]
    this.car.add(toy([
      part(box(0.19, 0.075, 0.2, 0.022, 5), R, { p: [0, 0.078, -0.05], rough: 0.22 }),
      part(box(0.125, 0.085, 0.1, 0.03, 5), R, { p: [0, 0.083, 0.092], rough: 0.22 }),
      part(box(0.192, 0.012, 0.202, 0.005), C, { p: [0, 0.085, -0.05], rough: 0.4 }),
      part(box(0.165, 0.09, 0.022, 0.012), '#3c2a22', { p: [0, 0.145, -0.115], r: [-0.15, 0, 0], rough: 0.7 }),
      part(box(0.2, 0.026, 0.265, 0.013, 4), D, { p: [0, 0.29, -0.015], rough: 0.55 }),
      part(box(0.185, 0.02, 0.235, 0.01, 4), '#f7fbff', { p: [0, 0.306, -0.015], rough: 0.95 }),
      ...[-1, 1].flatMap(s => [
        part(tube([[s * 0.086, 0.11, -0.14], [s * 0.09, 0.2, -0.142], [s * 0.088, 0.285, -0.13]], 0.0052, 10), D, { rough: 0.4 }),
        part(tube([[s * 0.056, 0.115, 0.12], [s * 0.066, 0.2, 0.105], [s * 0.084, 0.285, 0.095]], 0.0052, 10), D, { rough: 0.4 }),
        part(ball(0.013, 14, 10), '#fff0c4', { p: [s * 0.042, 0.098, 0.137], s: [1, 1, 0.6], glow: 0.9 }),
        part(torus(0.0135, 0.0025, Math.PI * 2, 6, 18), '#e8bb58', { p: [s * 0.042, 0.098, 0.139], ...G }),
      ]),
      part(box(0.11, 0.012, 0.045, 0.006), R, { p: [0, 0.045, 0.118], rough: 0.25 }),
      part(torus(0.026, 0.0085, Math.PI * 2, 8, 22), '#23804a', { p: [0, 0.075, 0.147], rough: 0.85 }),
      part(ball(0.006, 8, 6), '#d1202f', { p: [0, 0.1, 0.15], rough: 0.2 }),
      ...wheel(0, 0.115), ...wheel(-0.092, -0.095), ...wheel(0.092, -0.095),
      ...Array.from({ length: 22 }, (_, i) => { const f = i / 21, a = (f - 0.5) * 2; return part(ball(0.0058, 8, 6), lamp[i % 4]!, { p: [a * 0.1, 0.276 - Math.sin(f * Math.PI * 4) ** 2 * 0.012, 0.121 - Math.abs(a) * 0.004], glow: 0.9 }) }),
      ...[-1, 1].flatMap(s => Array.from({ length: 12 }, (_, i) => part(ball(0.0058, 8, 6), lamp[(i + 1) % 4]!, { p: [s * 0.102, 0.276 - Math.sin((i / 11) * Math.PI * 3) ** 2 * 0.012, 0.1 - i * 0.021], glow: 0.9 }))),
      ...[['#1d6a43', -0.05, 0.05], ['#e0ab3e', 0.03, 0.06], ['#1f56a8', 0.0, -0.05], ['#f3e8cf', -0.055, -0.045]].map(([c, x, z], i) => part(box(0.055, 0.045, 0.05, 0.005), c as string, { p: [x as number, 0.337, (z as number) - 0.015], r: [0, i * 0.5, 0], rough: 0.35 })),
    ]))
    this.santa.group.scale.setScalar(0.86)
    this.santa.group.position.set(0, 0.095, -0.03)
    this.car.add(this.santa.group)
    this.add(this.car)
    this.visible = false
  }

  ride(onHonk: () => void, done: () => void) {
    if (this.busy) return false
    this.busy = this.visible = true
    this.k.a = -2.6
    gsap.timeline({ onComplete: () => { this.busy = this.visible = false; done() } })
      .fromTo(this.car.scale, { x: 0.001, y: 0.001, z: 0.001 }, { x: 1, y: 1, z: 1, duration: 0.8, ease: 'back.out(1.5)' }, 0)
      .to(this.k, { a: 0, duration: 3.2, ease: 'power2.out' }, 0)
      .call(onHonk, [], 2.6)
      .to(this.car.scale, { y: 0.93, duration: 0.12, yoyo: true, repeat: 5 }, 3.1)
      .call(onHonk, [], 4.6)
      .to(this.k, { a: 2.7, duration: 3.2, ease: 'power2.in' }, 5.6)
      .to(this.car.scale, { x: 0.001, y: 0.001, z: 0.001, duration: 0.6, ease: 'back.in(1.5)' }, 8.3)
    return true
  }

  update(dt: number, t: number, cam: THREE.Vector3) {
    if (!this.visible) return
    const a = this.k.a, R = 1.0
    this.car.position.set(Math.sin(a) * R, Math.abs(Math.sin(t * 16)) * 0.0025, Math.cos(a) * R)
    this.car.rotation.y = a + Math.PI / 2
    this.car.rotation.z = Math.sin(t * 13) * 0.012
    const l = this.car.worldToLocal(cam.clone())
    this.santa.head.rotation.y = THREE.MathUtils.clamp(Math.atan2(l.x, l.z), -1.5, 1.5)
    this.santa.group.rotation.y = this.santa.head.rotation.y * 0.5
    this.santa.arm.rotation.z = -0.5 + Math.sin(t * 9) * 0.3
    this.puff -= dt
    if (this.puff < 0) { this.puff = 0.14; this.onPuff?.(new THREE.Vector3(-0.05, 0.03, -0.17).applyEuler(this.car.rotation).add(this.car.position)) }
  }
}
