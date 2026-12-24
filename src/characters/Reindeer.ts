import * as THREE from 'three'
import gsap from 'gsap'
import { ball, capsule, cone, cyl, part, torus, toy, tube } from '../scene/kit'

const FURC = '#a86a3d', CREAM = '#f0d9b8', DARK = '#4a2c1c'

export type Deer = { group: THREE.Group; head: THREE.Group; gallop(p: number): void; walk(p: number): void }

/** Young reindeer, about 0.24 tall including antlers, facing +Z. */
export function deer(): Deer {
  const group = new THREE.Group(), head = new THREE.Group()
  const body = toy([
    part(capsule(0.036, 0.055), FURC, { p: [0, 0.098, 0], r: [Math.PI / 2, 0, 0], rough: 0.75 }),
    part(capsule(0.029, 0.045), CREAM, { p: [0, 0.087, 0.003], r: [Math.PI / 2, 0, 0], rough: 0.8 }),
    part(capsule(0.0195, 0.035), FURC, { p: [0, 0.135, 0.043], r: [0.45, 0, 0], rough: 0.75 }),
    part(ball(0.014, 12, 10), CREAM, { p: [0, 0.116, -0.064], s: [0.8, 1.1, 0.8], rough: 0.9 }),
    part(torus(0.0215, 0.0058, Math.PI * 2, 8, 20), '#c01c2e', { p: [0, 0.139, 0.046], r: [Math.PI / 2 + 0.45, 0, 0], rough: 0.4 }),
    part(ball(0.0088, 12, 10), '#edc05c', { p: [0, 0.122, 0.069], rough: 0.2, metal: 0.85 }),
    ...[[-0.018, 0.128, -0.02], [0.016, 0.131, -0.028], [0.02, 0.127, 0.002], [-0.013, 0.133, 0.004]].map(p => part(ball(0.0055, 8, 6), CREAM, { p: p as [number, number, number], s: [1, 0.5, 1], rough: 0.8 })),
  ])
  head.add(toy([
    part(ball(0.031), FURC, { p: [0, 0.01, 0], s: [0.95, 0.95, 1], rough: 0.7 }),
    part(ball(0.021), CREAM, { p: [0, -0.001, 0.027], s: [0.95, 0.8, 1], rough: 0.75 }),
    part(ball(0.0072, 12, 10), '#3a211a', { p: [0, 0.007, 0.047], s: [1.2, 0.9, 0.8], rough: 0.2 }),
    ...[-1, 1].flatMap(s => [
      part(ball(0.0078, 14, 12), '#1c100b', { p: [s * 0.0195, 0.0185, 0.0205], s: [0.8, 1.1, 0.8], rough: 0.08 }),
      part(ball(0.0024, 6, 6), '#ffffff', { p: [s * 0.0225, 0.022, 0.0265], glow: 0.6 }),
      part(ball(0.0135, 12, 8), FURC, { p: [s * 0.036, 0.023, -0.007], r: [0, 0, s * 0.45], s: [1.35, 0.6, 0.45], rough: 0.8 }),
      part(ball(0.009, 10, 8), '#e6a98c', { p: [s * 0.037, 0.0235, -0.0025], r: [0, 0, s * 0.45], s: [1.2, 0.5, 0.3], rough: 0.8 }),
      part(tube([[s * 0.012, 0.034, -0.004], [s * 0.022, 0.058, -0.01], [s * 0.021, 0.084, -0.002]], 0.0035, 12), DARK, { rough: 0.7 }),
      part(tube([[s * 0.021, 0.055, -0.009], [s * 0.036, 0.064, 0], [s * 0.039, 0.076, 0.002]], 0.0029, 10), DARK, { rough: 0.7 }),
      part(ball(0.0035, 8, 6), DARK, { p: [s * 0.021, 0.084, -0.002] }),
      part(ball(0.0029, 8, 6), DARK, { p: [s * 0.039, 0.076, 0.002] }),
    ]),
  ]))
  head.position.set(0, 0.17, 0.063)
  const legs = [[-0.02, 0.036], [0.02, 0.036], [-0.02, -0.036], [0.02, -0.036]].map(([x, z]) => {
    const l = toy([
      part(cyl(0.0088, 0.0065, 0.078, 10), FURC, { p: [0, -0.036, 0], rough: 0.75 }),
      part(cyl(0.0078, 0.0088, 0.014, 10), DARK, { p: [0, -0.075, 0], rough: 0.5 }),
    ], false)
    l.position.set(x!, 0.082, z!)
    return l
  })
  group.add(body, head, ...legs)
  return {
    group, head,
    gallop: p => legs.forEach((l, i) => { l.rotation.x = Math.sin(p + (i < 2 ? 0 : 2.3)) * 0.75 }),
    walk: p => legs.forEach((l, i) => { l.rotation.x = Math.sin(p + (i === 0 || i === 3 ? 0 : Math.PI)) * 0.42 }),
  }
}

/** Strolls around the tree, stops now and then, and looks at whoever is watching. */
export class Reindeer extends THREE.Group {
  private d = deer()
  private a = 2.4
  private pace = { v: 1 }
  private wait = 6
  private hop = { y: 0 }

  constructor() {
    super()
    this.add(this.d.group)
    // A soft muzzle blush makes it read as young at small sizes.
    this.d.head.add(toy([-1, 1].map(s => part(cone(0.0001, 0.0001, 3), CREAM, { p: [s * 0.01, 0, 0] })), false))
  }
  get target() { return this.d.group }

  jump() {
    gsap.timeline().to(this.hop, { y: 0.09, duration: 0.25, ease: 'power2.out' }).to(this.hop, { y: 0, duration: 0.3, ease: 'bounce.out' })
      .to(this.hop, { y: 0.06, duration: 0.2, ease: 'power2.out' }).to(this.hop, { y: 0, duration: 0.25, ease: 'bounce.out' })
    this.pause(3)
  }
  private pause(s: number) {
    gsap.timeline({ defaults: { duration: 0.5 } }).to(this.pace, { v: 0, overwrite: true }).to(this.pace, { v: 1 }, s)
  }

  update(dt: number, t: number, cam: THREE.Vector3) {
    this.wait -= dt
    if (this.wait < 0) { this.wait = 9 + Math.random() * 6; this.pause(4) }
    this.a += dt * 0.17 * this.pace.v
    const R = 0.96, g = this.d.group
    g.position.set(Math.sin(this.a) * R, this.hop.y + Math.abs(Math.sin(t * 5)) * 0.004 * this.pace.v, Math.cos(this.a) * R)
    g.rotation.y = this.a + Math.PI / 2
    this.d.walk(t * 6 * (this.pace.v > 0.05 ? 1 : 0))
    if (this.pace.v < 0.05) this.d.walk(0)
    const l = g.worldToLocal(cam.clone()), yaw = Math.atan2(l.x, l.z)
    const see = Math.abs(yaw) < 2.1 ? THREE.MathUtils.clamp(yaw, -1.15, 1.15) : 0
    this.d.head.rotation.y += (see - this.d.head.rotation.y) * Math.min(1, dt * 3)
    this.d.head.rotation.x = Math.sin(t * 1.3) * 0.05
  }
}
