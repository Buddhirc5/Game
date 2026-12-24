import * as THREE from 'three'
import gsap from 'gsap'
import { ball, capsule, cone, cyl, lathe, part, torus, toy } from '../scene/kit'

/** Hides behind the tree, peeks out at random, and runs when spotted. */
export class Elf extends THREE.Group {
  readonly target: THREE.Mesh
  private rig = new THREE.Group()
  private timer = 9
  out = false

  constructor() {
    super()
    const G = '#24834f', S = '#e2a57c', R = '#c01c2e'
    this.target = toy([
      part(lathe([[0.001, 0.05], [0.042, 0.05], [0.034, 0.09], [0.02, 0.116], [0.001, 0.12]]), G, { rough: 0.7 }),
      part(torus(0.0385, 0.005, Math.PI * 2, 8, 24), '#e8bb58', { p: [0, 0.068, 0], r: [Math.PI / 2, 0, 0], rough: 0.25, metal: 0.8 }),
      ...[-1, 1].flatMap(s => [
        part(cyl(0.0085, 0.0085, 0.045, 10), s > 0 ? R : '#fdf3e2', { p: [s * 0.015, 0.032, 0], rough: 0.8 }),
        part(ball(0.0135, 12, 10), R, { p: [s * 0.016, 0.01, 0.008], s: [0.9, 0.75, 1.6], rough: 0.4 }),
        part(ball(0.005, 8, 6), '#e8bb58', { p: [s * 0.016, 0.02, 0.03], rough: 0.2, metal: 0.8 }),
        part(capsule(0.0085, 0.03), G, { p: [s * 0.037, 0.096, 0.004], r: [0, 0, s * 0.75], rough: 0.7 }),
        part(ball(0.009, 10, 8), S, { p: [s * 0.053, 0.08, 0.006], rough: 0.6 }),
        part(cone(0.0095, 0.032, 10), S, { p: [s * 0.045, 0.151, 0], r: [0, 0, -s * 1.15], s: [1, 1, 0.5], rough: 0.6 }),
        part(ball(0.0066, 12, 10), '#1c100b', { p: [s * 0.0135, 0.151, 0.0325], s: [0.85, 1.15, 0.6], rough: 0.08 }),
        part(ball(0.0021, 6, 6), '#ffffff', { p: [s * 0.0135 + 0.002, 0.1545, 0.036], glow: 0.7 }),
        part(ball(0.0085, 10, 8), '#ea8471', { p: [s * 0.022, 0.14, 0.029], s: [1, 0.7, 0.4], rough: 0.7 }),
      ]),
      part(ball(0.037, 26, 20), S, { p: [0, 0.148, 0], rough: 0.6 }),
      part(torus(0.009, 0.0016, Math.PI, 6, 12), '#8a2c22', { p: [0, 0.138, 0.0345], r: [0.25, 0, Math.PI], rough: 0.5 }),
      part(ball(0.0055, 10, 8), '#e8917a', { p: [0, 0.146, 0.0385], rough: 0.5 }),
      part(torus(0.0325, 0.0085, Math.PI * 2, 10, 26), R, { p: [0, 0.172, -0.002], r: [Math.PI / 2 - 0.12, 0, 0], rough: 0.8 }),
      part(cone(0.034, 0.08, 20), G, { p: [0, 0.212, -0.006], r: [-0.12, 0, -0.12], rough: 0.7 }),
      part(ball(0.0095, 12, 10), '#e8bb58', { p: [0.0055, 0.254, -0.012], rough: 0.2, metal: 0.85 }),
    ])
    this.rig.add(this.target)
    this.add(this.rig)
    this.visible = false
  }

  /** side: angle around the tree, chosen relative to the viewer so it really peeks. */
  peek(camAngle: number) {
    if (this.out) return
    this.out = this.visible = true
    const s = Math.random() < 0.5 ? -1 : 1
    this.rotation.y = camAngle
    this.target.scale.setScalar(1)
    this.target.rotation.set(0, 0, 0)
    gsap.timeline({ onComplete: () => this.gone() })
      .fromTo(this.target.position, { x: s * 0.22, y: 0, z: -0.42 }, { x: s * 0.49, duration: 0.7, ease: 'back.out(1.6)' })
      .to(this.target.rotation, { z: -s * 0.25, duration: 0.5, ease: 'back.out(2)' }, 0.2)
      .to(this.target.rotation, { y: -s * 0.3, duration: 0.4, yoyo: true, repeat: 3, ease: 'sine.inOut' }, 1)
      .to(this.target.position, { x: s * 0.2, duration: 0.45, ease: 'power2.in' }, 4.2)
  }
  private gone() { this.out = this.visible = false; this.timer = 10 + Math.random() * 10 }

  run() {
    if (!this.out) return
    gsap.killTweensOf([this.target.position, this.target.rotation])
    const s = Math.sign(this.target.position.x)
    gsap.timeline({ onComplete: () => this.gone() })
      .to(this.target.position, { y: 0.09, duration: 0.14, ease: 'power2.out' })
      .to(this.target.position, { y: 0, duration: 0.14, ease: 'power2.in' })
      .to(this.target.rotation, { y: -s * 1.7, z: 0, duration: 0.15 }, 0.2)
      .to(this.target.position, { x: s * 0.1, duration: 0.55, ease: 'power2.in' }, 0.3)
      .to(this.target.rotation, { z: 0.18, duration: 0.07, yoyo: true, repeat: 7 }, 0.3)
  }

  update(dt: number, camAngle: number) {
    if (this.out) return
    this.timer -= dt
    if (this.timer < 0) this.peek(camAngle)
  }
}
