import * as THREE from 'three'
import gsap from 'gsap'
import { ball, box, capsule, cone, cyl, lathe, part, torus, toy, tube } from '../scene/kit'
import { deer, type Deer } from './Reindeer'
import { GiftBox } from '../scene/Gifts'

const RED = '#b8172a', FUR = '#fdf8ef', SKIN = '#e8ac86', GOLD = '#e8bb58'

/** Santa from the waist up, about 0.2 tall. Head and waving arm move on their own. */
export function makeSanta() {
  const g = new THREE.Group()
  const body = toy([
    part(lathe([[0.001, 0], [0.07, 0], [0.082, 0.03], [0.078, 0.07], [0.055, 0.108], [0.03, 0.122], [0.001, 0.124]]), RED, { rough: 0.7 }),
    part(torus(0.081, 0.0085, Math.PI * 2, 10, 32), '#2a1b16', { p: [0, 0.04, 0], r: [Math.PI / 2, 0, 0], rough: 0.4 }),
    part(box(0.032, 0.024, 0.01, 0.004), GOLD, { p: [0, 0.04, 0.086], rough: 0.22, metal: 0.85 }),
    part(capsule(0.009, 0.075), FUR, { p: [0, 0.076, 0.072], r: [-0.28, 0, 0], rough: 1 }),
    part(capsule(0.021, 0.05), RED, { p: [-0.074, 0.07, 0.03], r: [-0.7, 0, -0.5], rough: 0.7 }),
    part(ball(0.021, 14, 10), FUR, { p: [-0.075, 0.045, 0.058], s: [1, 0.7, 1], rough: 1 }),
    part(ball(0.018, 14, 10), '#1f5a3a', { p: [-0.072, 0.036, 0.07], rough: 0.6 }),
  ])
  const head = toy([
    part(ball(0.047), SKIN, { rough: 0.55 }),
    part(ball(0.05), FUR, { p: [0, -0.024, 0.006], s: [1.02, 0.86, 0.95], rough: 1 }),
    part(ball(0.036), FUR, { p: [0, -0.056, 0.022], s: [0.9, 1, 0.72], rough: 1 }),
    part(ball(0.037), SKIN, { p: [0, 0.004, 0.018], s: [1, 0.72, 0.95], rough: 0.55 }),
    ...[-1, 1].flatMap(s => [
      part(ball(0.0058, 12, 10), '#21130d', { p: [s * 0.0175, 0.0085, 0.052], rough: 0.12 }),
      part(ball(0.0018, 6, 6), '#ffffff', { p: [s * 0.0175 + 0.002, 0.0108, 0.0568], rough: 0.1, glow: 0.5 }),
      part(capsule(0.0036, 0.012), FUR, { p: [s * 0.0175, 0.021, 0.05], r: [0, 0, Math.PI / 2 - s * 0.25], rough: 1 }),
      part(ball(0.0105, 12, 8), '#e07a68', { p: [s * 0.027, -0.005, 0.043], s: [1, 0.8, 0.5], rough: 0.6 }),
      part(ball(0.0145, 14, 10), FUR, { p: [s * 0.0125, -0.0145, 0.053], r: [0, 0, s * 0.35], s: [1.25, 0.62, 0.7], rough: 1 }),
    ]),
    part(ball(0.0092, 14, 10), '#dd8a70', { p: [0, -0.002, 0.0565], rough: 0.45 }),
    part(torus(0.0435, 0.0125, Math.PI * 2, 10, 30), FUR, { p: [0, 0.029, -0.002], r: [Math.PI / 2 - 0.15, 0, 0], rough: 1 }),
    part(tube([[0, 0.03, 0], [0.004, 0.06, -0.006], [0.022, 0.082, -0.016]], 0.024, 12), RED, { rough: 0.7 }),
    part(ball(0.042), RED, { p: [0, 0.034, -0.002], s: [1, 0.72, 1], rough: 0.7 }),
    part(cone(0.026, 0.05, 18), RED, { p: [0.043, 0.081, -0.021], r: [0, 0, -1.75], rough: 0.7 }),
    part(ball(0.0145, 14, 10), FUR, { p: [0.068, 0.07, -0.024], rough: 1 }),
  ])
  head.position.y = 0.158
  const arm = toy([
    part(capsule(0.021, 0.05), RED, { p: [0, 0.035, 0], rough: 0.7 }),
    part(ball(0.0215, 14, 10), FUR, { p: [0, 0.07, 0], s: [1, 0.62, 1], rough: 1 }),
    part(ball(0.019, 14, 10), '#1f5a3a', { p: [0, 0.087, 0], rough: 0.6 }),
    part(capsule(0.0065, 0.008), '#1f5a3a', { p: [-0.017, 0.092, 0], r: [0, 0, 0.8], rough: 0.6 }),
  ])
  arm.position.set(0.06, 0.09, 0.008)
  arm.rotation.z = -1
  g.add(body, head, arm)
  return { group: g, head, arm }
}

/** Sleigh, two reindeer and Santa. Flies a closed curve around the tree. */
export class SantaFlight extends THREE.Group {
  private santa = makeSanta()
  private team: Deer[] = [deer(), deer()]
  private rig = new THREE.Group()
  private curve: THREE.CatmullRomCurve3
  private k = { t: 0 }
  busy = false
  onTrail?: (p: THREE.Vector3) => void
  private gift = new THREE.Group()

  constructor() {
    super()
    const pts: THREE.Vector3[] = []
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 - Math.PI * 0.75
      pts.push(new THREE.Vector3(Math.sin(a) * 0.98, 0.98 + Math.sin(a * 2 + 0.6) * 0.14 + (i % 2) * 0.03, Math.cos(a) * 0.86))
    }
    this.curve = new THREE.CatmullRomCurve3(pts, true)
    const R = { rough: 0.25, metal: 0.1 }, G = { rough: 0.22, metal: 0.85 }
    // Travels towards +Z.
    const sleigh = toy([
      part(box(0.19, 0.075, 0.24, 0.035, 5), RED, { p: [0, 0.075, 0], ...R }),
      part(box(0.19, 0.15, 0.05, 0.024, 5), RED, { p: [0, 0.125, -0.105], r: [-0.22, 0, 0], ...R }),
      part(tube([[0, 0.06, 0.1], [0, 0.09, 0.15], [0, 0.14, 0.165], [0, 0.165, 0.14]], 0.03, 16), RED, { s: [2.6, 1, 1], ...R }),
      part(tube([[-0.097, 0.2, -0.125], [-0.097, 0.115, -0.05], [-0.097, 0.108, 0.08], [-0.09, 0.17, 0.15]], 0.006, 24), GOLD, G),
      part(tube([[0.097, 0.2, -0.125], [0.097, 0.115, -0.05], [0.097, 0.108, 0.08], [0.09, 0.17, 0.15]], 0.006, 24), GOLD, G),
      ...[-1, 1].flatMap(s => [
        part(tube([[s * 0.075, 0.004, -0.17], [s * 0.075, 0, 0], [s * 0.075, 0.004, 0.16], [s * 0.075, 0.04, 0.215], [s * 0.075, 0.075, 0.2]], 0.007, 30), GOLD, G),
        part(cyl(0.005, 0.005, 0.05, 8), GOLD, { p: [s * 0.075, 0.025, -0.08], ...G }),
        part(cyl(0.005, 0.005, 0.05, 8), GOLD, { p: [s * 0.075, 0.025, 0.08], ...G }),
      ]),
      part(ball(0.075, 20, 16), '#7d4a2a', { p: [0, 0.18, -0.13], s: [1.05, 1.1, 0.8], rough: 0.9 }),
      part(torus(0.028, 0.008, Math.PI * 2, 8, 18), GOLD, { p: [0, 0.262, -0.13], r: [Math.PI / 2, 0, 0], rough: 0.5 }),
      part(cone(0.034, 0.04, 14), '#7d4a2a', { p: [0, 0.278, -0.13], r: [Math.PI, 0, 0], rough: 0.9 }),
      part(tube([[-0.06, 0.17, 0.09], [-0.075, 0.12, 0.25], [-0.075, 0.1, 0.44]], 0.0022, 16), '#5a3320', { rough: 0.7 }),
      part(tube([[0.06, 0.17, 0.09], [0.075, 0.12, 0.25], [0.075, 0.1, 0.44]], 0.0022, 16), '#5a3320', { rough: 0.7 }),
    ])
    this.santa.group.position.set(0, 0.1, -0.005)
    this.team.forEach((d, i) => { d.group.position.set(i ? 0.075 : -0.075, 0.0, 0.4); d.group.scale.setScalar(0.92) })
    this.rig.add(sleigh, this.santa.group, ...this.team.map(d => d.group))
    this.rig.rotation.order = 'YXZ'
    this.rig.scale.setScalar(0.001)

    const present = new GiftBox(0.085, 0.08, 3, '#e8bb58')
    const canopy = new THREE.Mesh(new THREE.SphereGeometry(0.11, 20, 8, 0, Math.PI * 2, 0, Math.PI * 0.42), new THREE.MeshStandardMaterial({ color: '#c81f31', roughness: 0.6, side: THREE.DoubleSide }))
    canopy.position.y = 0.17
    canopy.scale.y = 0.8
    const cords = toy([0, 1, 2, 3].map(i => { const a = i * 1.571; return part(tube([[Math.cos(a) * 0.1, 0.2, Math.sin(a) * 0.1], [0, 0.085, 0]], 0.0015, 1), FUR) }), false)
    this.gift.add(present, canopy, cords)
    this.gift.visible = false
    this.gift.userData.canopy = [canopy, cords]
    this.add(this.rig, this.gift)
    this.visible = false
  }

  fly(o: { onNear: () => void; onLand: (p: THREE.Vector3) => void; onDone: () => void }) {
    if (this.busy) return false
    this.busy = this.visible = true
    this.k.t = 0
    let dropped = false
    gsap.timeline({ onComplete: () => { this.busy = this.visible = false; o.onDone() } })
      .fromTo(this.rig.scale, { x: 0.001, y: 0.001, z: 0.001 }, { x: 1, y: 1, z: 1, duration: 1.4, ease: 'power2.out' }, 0)
      .to(this.k, {
        t: 2, duration: 12.5, ease: 'sine.inOut',
        onUpdate: () => {
          if (!dropped && this.k.t > 1.32) { dropped = true; o.onNear(); this.drop(o.onLand) }
        },
      }, 0)
      .to(this.rig.scale, { x: 0.001, y: 0.001, z: 0.001, duration: 1.2, ease: 'power2.in' }, 11.3)
    return true
  }

  private drop(land: (p: THREE.Vector3) => void) {
    const g = this.gift, [canopy, cords] = g.userData.canopy as THREE.Object3D[]
    g.position.copy(this.rig.position)
    g.visible = true
    const to = new THREE.Vector3(-0.14, 0, 0.78)
    gsap.timeline()
      .fromTo(g.scale, { x: 0.01, y: 0.01, z: 0.01 }, { x: 1, y: 1, z: 1, duration: 0.5, ease: 'back.out(2)' })
      .set([canopy, cords], { visible: true }, 0)
      .to(g.position, { x: to.x, z: to.z, duration: 3, ease: 'sine.inOut' }, 0)
      .to(g.position, { y: 0, duration: 3, ease: 'sine.in' }, 0)
      .fromTo(g.rotation, { z: -0.25 }, { z: 0.25, duration: 0.75, ease: 'sine.inOut', yoyo: true, repeat: 3 }, 0)
      .to(g.rotation, { z: 0, duration: 0.2 }, 3)
      .set([canopy, cords], { visible: false }, 3.05)
      .call(() => land(to), [], 3.35)
      .to(g.scale, { x: 0.001, y: 0.001, z: 0.001, duration: 0.25, ease: 'back.in(2)' }, 3.3)
      .set(g, { visible: false })
  }

  update(t: number, cam: THREE.Vector3) {
    if (!this.visible) return
    const u = this.k.t % 1, p = this.curve.getPointAt(u), d = this.curve.getTangentAt(u), d2 = this.curve.getTangentAt((u + 0.03) % 1)
    this.rig.position.copy(p)
    this.rig.position.y += Math.sin(t * 2.4) * 0.015
    const yaw = Math.atan2(d.x, d.z)
    let turn = Math.atan2(d2.x, d2.z) - yaw
    turn = Math.atan2(Math.sin(turn), Math.cos(turn))
    this.rig.rotation.set(-Math.asin(d.y) * 0.8, yaw, -turn * 1.5)
    this.team.forEach((x, i) => { x.gallop(t * 9 + i * 1.6); x.group.position.y = Math.sin(t * 9 + i * 1.6) * 0.01 })
    // He turns towards the camera whenever it is on his side.
    const look = this.rig.worldToLocal(cam.clone())
    const a = THREE.MathUtils.clamp(Math.atan2(look.x, look.z), -1.5, 1.5)
    this.santa.head.rotation.y += (a - this.santa.head.rotation.y) * 0.08
    this.santa.group.rotation.y = this.santa.head.rotation.y * 0.35
    this.santa.arm.rotation.z = -0.35 + Math.sin(t * 8) * 0.38
    if (this.onTrail) this.onTrail(this.rig.localToWorld(new THREE.Vector3((Math.random() - 0.5) * 0.16, 0.03, -0.18)))
  }
}
