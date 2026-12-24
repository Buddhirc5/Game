import * as THREE from 'three'
import gsap from 'gsap'
import { ball, box, capsule, cone, cyl, part, torus, toy, tube } from '../scene/kit'

export class Snowman extends THREE.Group {
  private head = new THREE.Group()
  private body = new THREE.Group()
  private arms: THREE.Mesh[]
  private eyes: THREE.Mesh
  private mood: 'idle' | 'wave' | 'dance' = 'idle'
  private taps = 0

  constructor() {
    super()
    const S = '#f6faff', G = '#1f7a4a', K = '#23201f'
    this.body.add(toy([
      part(ball(0.092, 32, 24), S, { p: [0, 0.08, 0], s: [1, 0.92, 1], rough: 0.85 }),
      part(torus(0.05, 0.0165, Math.PI * 2, 12, 32), G, { p: [0, 0.158, 0], r: [Math.PI / 2, 0, 0], s: [1, 1, 0.9], rough: 0.95 }),
      part(box(0.032, 0.076, 0.013, 0.006), G, { p: [0.03, 0.118, 0.072], r: [-0.25, 0.2, 0.18], rough: 0.95 }),
      ...[0, 1, 2].map(i => part(box(0.034, 0.008, 0.0145, 0.003), '#f3e3bd', { p: [0.0355 - i * 0.003 + 0.002, 0.092 + i * 0.022, 0.078 - i * 0.005], r: [-0.25, 0.2, 0.18], rough: 0.95 })),
      ...[0, 1].map(i => part(ball(0.0075, 12, 10), '#b8172a', { p: [-0.006, 0.105 - i * 0.032, 0.088 + i * 0.004], rough: 0.25 })),
    ]))
    this.head.add(toy([
      part(ball(0.063, 30, 22), S, { rough: 0.85 }),
      part(cone(0.0115, 0.055, 14), '#f07a24', { p: [0, -0.002, 0.085], r: [Math.PI / 2, 0, 0], rough: 0.6 }),
      ...[-1, 1].map(s => part(ball(0.012, 12, 8), '#f2a7a2', { p: [s * 0.036, -0.013, 0.048], s: [1, 0.7, 0.4], rough: 0.8 })),
      ...[-2, -1, 0, 1, 2].map(i => part(ball(0.0036, 8, 6), K, { p: [i * 0.0088, -0.027 + i * i * 0.0021, 0.0565 - i * i * 0.0014], rough: 0.4 })),
      part(cyl(0.062, 0.062, 0.007, 30), K, { p: [0, 0.052, 0], rough: 0.6 }),
      part(cyl(0.043, 0.04, 0.055, 28), K, { p: [0, 0.08, 0], rough: 0.6 }),
      part(cyl(0.0425, 0.0415, 0.013, 28), '#b8172a', { p: [0, 0.0625, 0], rough: 0.5 }),
      part(ball(0.008, 10, 8), '#d1202f', { p: [0.02, 0.064, 0.038], rough: 0.2 }),
      ...[-1, 1].map(s => part(ball(0.013, 10, 8), '#1f7a4a', { p: [0.02 + s * 0.012, 0.067, 0.037], r: [0, 0, s * 0.5], s: [1, 0.45, 0.4], rough: 0.5 })),
    ]))
    this.eyes = toy([-1, 1].flatMap(s => [
      part(ball(0.0078, 14, 12), '#16100e', { p: [s * 0.021, 0, 0], s: [0.9, 1.1, 0.6], rough: 0.08 }),
      part(ball(0.0024, 6, 6), '#ffffff', { p: [s * 0.021 + 0.0025, 0.0032, 0.0045], glow: 0.7 }),
    ]), false)
    this.eyes.position.set(0, 0.0165, 0.0572)
    this.head.add(this.eyes)
    this.head.position.y = 0.205
    this.arms = [-1, 1].map(s => {
      const a = toy([
        part(tube([[0, 0, 0], [0.035, 0.008, 0], [0.085, 0.002, 0]], 0.0042, 10), '#5a3a22', { rough: 0.9 }),
        part(capsule(0.0029, 0.016), '#5a3a22', { p: [0.074, 0.011, 0], r: [0, 0, -0.7], rough: 0.9 }),
        part(ball(0.0135, 14, 10), '#b8172a', { p: [0.09, 0.004, 0], s: [1.2, 1, 0.9], rough: 0.9 }),
      ])
      a.scale.x = s
      a.position.set(s * 0.078, 0.108, 0.005)
      return a
    })
    this.body.add(...this.arms, this.head)
    this.add(this.body)
  }

  tap() {
    this.taps++
    this.mood = this.taps % 2 ? 'wave' : 'dance'
    gsap.killTweensOf(this.endMood)
    gsap.delayedCall(this.mood === 'dance' ? 5 : 2.2, this.endMood)
    gsap.fromTo(this.body.scale, { y: 0.86, x: 1.1, z: 1.1 }, { y: 1, x: 1, z: 1, duration: 0.7, ease: 'elastic.out(1, .4)' })
    return this.mood
  }
  private endMood = () => { this.mood = 'idle' }

  update(dt: number, t: number) {
    const k = Math.min(1, dt * 9), [l, r] = this.arms as [THREE.Mesh, THREE.Mesh]
    const to = (o: THREE.Euler, ax: 'x' | 'y' | 'z', v: number) => { o[ax] += (v - o[ax]) * k }
    const b = t * 7.2
    if (this.mood === 'wave') {
      to(r.rotation, 'z', 0.95 + Math.sin(t * 11) * 0.35); to(l.rotation, 'z', 0.25)
      to(this.head.rotation, 'z', -0.14); to(this.body.rotation, 'y', 0); this.body.position.y = 0
    } else if (this.mood === 'dance') {
      to(r.rotation, 'z', Math.sin(b) * 0.9 + 0.3); to(l.rotation, 'z', Math.sin(b) * 0.9 - 0.3)
      to(this.head.rotation, 'z', Math.sin(b) * 0.22); to(this.body.rotation, 'y', Math.sin(b * 0.5) * 0.8)
      to(this.body.rotation, 'z', Math.cos(b * 0.5) * 0.1)
      this.body.position.y = Math.abs(Math.sin(b)) * 0.03
    } else {
      to(r.rotation, 'z', -0.2 + Math.sin(t * 1.4) * 0.06); to(l.rotation, 'z', 0.2 - Math.sin(t * 1.4) * 0.06)
      to(this.head.rotation, 'z', Math.sin(t * 0.8) * 0.05); to(this.head.rotation, 'y', Math.sin(t * 0.43) * 0.25)
      to(this.body.rotation, 'y', 0); to(this.body.rotation, 'z', 0); this.body.position.y = 0
    }
    this.eyes.scale.y = t % 3.7 < 0.13 ? 0.1 : 1
  }
}
