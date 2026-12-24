import * as THREE from 'three'
import gsap from 'gsap'
import { TREE, surface } from './Tree'
import { ball, box, cyl, facetStar, lathe, merge, part, starShape, torus, toyMat, tube } from './kit'

export const ORNAMENTS = ['red', 'gold', 'bell', 'cane', 'flake', 'angel', 'ginger', 'lantern'] as const
export type OrnamentType = (typeof ORNAMENTS)[number]

const GOLD = { rough: 0.22, metal: 0.85 }
const cap = (y: number) => [
  part(cyl(0.011, 0.013, 0.014, 12), '#e8bf62', { p: [0, y, 0], ...GOLD }),
  part(torus(0.007, 0.0016, Math.PI * 2, 6, 12), '#e8bf62', { p: [0, y + 0.012, 0], ...GOLD }),
]

const pill = (r: number, l: number) => new THREE.CapsuleGeometry(r, l, r > 0.005 ? 3 : 2, r > 0.005 ? 9 : 5)

/** Every shape hangs from the origin, so it can swing. */
function shape(t: OrnamentType): THREE.BufferGeometry {
  switch (t) {
    case 'red': return merge([...cap(-0.012), part(ball(0.041, 20, 13), '#c4141f', { p: [0, -0.058, 0], rough: 0.13, metal: 0.25 }),
      part(torus(0.0412, 0.0022, Math.PI * 2, 6, 32), '#f0c768', { p: [0, -0.058, 0], r: [Math.PI / 2, 0, 0], ...GOLD })])
    case 'gold': return merge([...cap(-0.012), part(ball(0.041, 20, 13), '#f0b440', { p: [0, -0.058, 0], rough: 0.2, metal: 0.9 }),
      ...[-0.6, 0, 0.6].map(k => part(torus(0.0412 * Math.cos(k), 0.002, Math.PI * 2, 6, 32), '#fff3d0', { p: [0, -0.058 + 0.0412 * Math.sin(k), 0], r: [Math.PI / 2, 0, 0], rough: 0.4 }))])
    case 'bell': return merge([...cap(-0.01),
      part(lathe([[0.001, 0], [0.018, -0.002], [0.026, -0.014], [0.03, -0.035], [0.036, -0.052], [0.046, -0.062], [0.044, -0.067], [0.034, -0.062]]), '#eab54a', { p: [0, -0.016, 0], ...GOLD }),
      part(ball(0.011, 12, 10), '#b9822a', { p: [0, -0.084, 0], ...GOLD }),
      part(torus(0.0375, 0.003, Math.PI * 2, 6, 28), '#b71c2a', { p: [0, -0.068, 0], r: [Math.PI / 2, 0, 0], rough: 0.4 }),
      ...[-1, 1].map(s => part(torus(0.012, 0.0045, Math.PI * 2, 8, 16), '#b71c2a', { p: [s * 0.013, -0.014, 0.02], s: [1, 0.7, 1], rough: 0.45 }))])
    case 'cane': {
      const pts: [number, number, number][] = [[0, -0.115, 0], [0, -0.05, 0], [0, -0.03, 0], [0.008, -0.012, 0], [0.024, -0.005, 0], [0.04, -0.014, 0], [0.045, -0.032, 0]]
      const g = part(tube(pts, 0.0095, 44), '#fff8f0', { p: [-0.018, 0, 0], rough: 0.18 })
      const p = g.attributes.position!, c = g.attributes.color!, red = new THREE.Color('#cf1626')
      for (let i = 0; i < p.count; i += 3) {
        let y = 0, a = 0
        for (let k = 0; k < 3; k++) { y += p.getY(i + k) / 3; a += p.getX(i + k) / 3 }
        const s = Math.sin((y * 1.0 + a * 0.75) * 260)
        if (s > 0) for (let k = 0; k < 3; k++) c.setXYZ(i + k, red.r, red.g, red.b)
      }
      return merge([g, part(ball(0.0095, 10, 8), '#fff8f0', { p: [-0.018, -0.115, 0], rough: 0.18 }), part(ball(0.0095, 10, 8), '#cf1626', { p: [0.027, -0.033, 0], rough: 0.18 })])
    }
    case 'flake': {
      const o = { rough: 0.25, metal: 0.15, glow: 0.18 }, C = '#dff1ff', out = [part(ball(0.009, 10, 8), C, { p: [0, -0.052, 0], ...o })]
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2, g = merge([
          part(pill(0.0036, 0.042), C, { p: [0, 0.024, 0], ...o }),
          ...[0.02, 0.034].flatMap(y => [-1, 1].map(s => part(pill(0.0028, 0.013), C, { p: [s * 0.007, y + 0.006, 0], r: [0, 0, -s * 0.85], ...o }))),
        ])
        out.push(g.applyMatrix4(new THREE.Matrix4().makeRotationZ(a)).translate(0, -0.052, 0))
      }
      return merge(out)
    }
    case 'angel': return merge([
      part(lathe([[0.001, 0], [0.012, -0.004], [0.018, -0.03], [0.034, -0.066], [0.03, -0.068]]), '#fffaf0', { p: [0, -0.034, 0], rough: 0.5 }),
      part(ball(0.0155, 18, 14), '#e9b48c', { p: [0, -0.026, 0], rough: 0.5 }),
      part(ball(0.0162, 18, 14), '#4a2c1a', { p: [0, -0.0235, -0.0035], rough: 0.7 }),
      part(torus(0.0135, 0.002, Math.PI * 2, 8, 24), '#ffd66e', { p: [0, -0.004, 0], r: [Math.PI / 2.3, 0, 0], ...GOLD, glow: 0.4 }),
      ...[-1, 1].map(s => part(ball(0.03, 16, 12), '#ffe7ab', { p: [s * 0.026, -0.048, -0.012], r: [0, s * 0.4, -s * 0.7], s: [0.55, 1, 0.16], rough: 0.35, metal: 0.4 })),
      part(ball(0.006, 8, 6), '#e9b48c', { p: [0, -0.053, 0.017] }),
      part(torus(0.0335, 0.0024, Math.PI * 2, 6, 28), '#ffd66e', { p: [0, -0.1, 0], r: [Math.PI / 2, 0, 0], ...GOLD }),
    ])
    case 'ginger': return gingerbread(1)
    case 'lantern': {
      const o = { rough: 0.55, glow: 0.55 }
      return merge([
        part(facetStar(0.058, 0.026, 0.02), '#ff7a2c', { p: [0, -0.062, 0], ...o }),
        part(facetStar(0.034, 0.015, 0.0235), '#ffe08a', { p: [0, -0.062, 0], ...o }),
        part(cyl(0.0012, 0.0012, 0.02, 6), '#e8bf62', { p: [0, -0.004, 0], ...GOLD }),
        ...[-1, 1].map(s => part(box(0.006, 0.034, 0.0012, 0.001, 1), '#ff4f7b', { p: [s * 0.03, -0.122, 0], r: [0, 0, s * 0.12], ...o })),
      ])
    }
  }
}

/** Shared with the dancing gingerbread man from the gift box. */
export function gingerbread(k: number) {
  const B = '#a8622c', W = '#fff6e6', y = -0.022
  const d = { rough: 0.8 }
  const g = merge([
    part(ball(0.019, 20, 14), B, { p: [0, y, 0], s: [1, 1, 0.42], ...d }),
    part(pill(0.0165, 0.022), B, { p: [0, y - 0.035, 0], s: [1, 1, 0.45], ...d }),
    ...[-1, 1].flatMap(s => [
      part(pill(0.0088, 0.022), B, { p: [s * 0.024, y - 0.026, 0], r: [0, 0, s * 1.15], s: [1, 1, 0.75], ...d }),
      part(pill(0.0098, 0.022), B, { p: [s * 0.012, y - 0.066, 0], r: [0, 0, s * 0.28], s: [1, 1, 0.7], ...d }),
      part(ball(0.0026, 8, 6), '#2a160c', { p: [s * 0.0065, y + 0.004, 0.0078], rough: 0.2 }),
      part(torus(0.0075, 0.0013, Math.PI, 6, 10), W, { p: [s * 0.031, y - 0.022, 0.0035], r: [0, 0, s > 0 ? -2 : 2.2 + Math.PI], s: [1, 1, 1], rough: 0.6 }),
      part(torus(0.008, 0.0013, Math.PI * 0.9, 6, 10), W, { p: [s * 0.0155, y - 0.077, 0.006], r: [0, 0, 0.2], rough: 0.6 }),
    ]),
    part(torus(0.008, 0.0013, Math.PI * 0.8, 6, 12), W, { p: [0, y - 0.002, 0.0075], r: [0, 0, Math.PI * 1.1], rough: 0.6 }),
    ...[0, 1].map(i => part(ball(0.0034, 8, 6), i ? '#2f9e57' : '#d1202f', { p: [0, y - 0.028 - i * 0.012, 0.0078], rough: 0.2 })),
    part(torus(0.0055, 0.0014, Math.PI * 2, 6, 12), '#e8bf62', { p: [0, y + 0.0225, 0], ...GOLD }),
  ])
  return k === 1 ? g : g.scale(k, k, k)
}

type Slot = { p: THREE.Vector3; n: THREE.Vector3; type: OrnamentType | null; a: number; v: number; s: number; index: number }
const m = new THREE.Matrix4(), q = new THREE.Quaternion(), q2 = new THREE.Quaternion(), eu = new THREE.Euler(), sv = new THREE.Vector3(), pv = new THREE.Vector3()
const UP = new THREE.Vector3(0, 1, 0)
const KEY = 'cotyt.decor.v1'

export class Ornaments extends THREE.Group {
  readonly slots: Slot[] = []
  private meshes = {} as Record<OrnamentType, THREE.InstancedMesh>
  private history: { slot: number; was: OrnamentType | null }[] = []
  readonly ghost = new THREE.Mesh(new THREE.BufferGeometry(), toyMat)
  private ring: THREE.Mesh
  geometries = {} as Record<OrnamentType, THREE.BufferGeometry>

  constructor() {
    super()
    for (let i = 0; i < 60; i++) {
      const t = (i + 0.5) / 60, y = THREE.MathUtils.lerp(TREE.base + 0.13, TREE.top - 0.12, 1 - Math.sqrt(1 - t * 0.985))
      const a = i * 2.39996
      const r = surface(y) + 0.018
      this.slots.push({ p: new THREE.Vector3(Math.sin(a) * r, y, Math.cos(a) * r), n: new THREE.Vector3(Math.sin(a), 0, Math.cos(a)), type: null, a: 0, v: 0, s: 0, index: i })
    }
    for (const t of ORNAMENTS) {
      const g = (this.geometries[t] = shape(t))
      const im = new THREE.InstancedMesh(g, toyMat, 60)
      im.count = 0
      im.frustumCulled = false
      this.meshes[t] = im
      this.add(im)
    }
    this.ghost.visible = false
    this.ring = new THREE.Mesh(new THREE.RingGeometry(0.05, 0.057, 40), new THREE.MeshBasicMaterial({ color: '#ffe3a0', transparent: true, opacity: 0.95, side: THREE.DoubleSide, depthTest: false }))
    this.ring.visible = false
    this.ring.renderOrder = 9
    this.add(this.ghost, this.ring)
  }

  get count() { return this.slots.reduce((n, s) => n + (s.type ? 1 : 0), 0) }
  get canUndo() { return this.history.length > 0 }

  put(i: number, type: OrnamentType | null, record = true) {
    const s = this.slots[i]!
    if (record) this.history.push({ slot: i, was: s.type })
    if (type) {
      s.type = type
      s.s = 0.01
      s.v = 5
      gsap.to(s, { s: 1, duration: 0.7, ease: 'back.out(2.2)', overwrite: true })
    } else if (s.type) gsap.to(s, { s: 0, duration: 0.25, ease: 'back.in(2)', overwrite: true, onComplete: () => { s.type = null } })
    if (record) setTimeout(() => this.save(), 400)
  }

  undo() {
    const h = this.history.pop()
    if (h) this.put(h.slot, h.was, false)
    setTimeout(() => this.save(), 400)
    return h ? this.slots[h.slot]! : null
  }

  /** Fills the empty points in a spiral. Calls back for each one, for sound. */
  auto(each?: (i: number) => void, instant = false) {
    const free = this.slots.filter(s => !s.type)
    const mix: OrnamentType[] = ['red', 'gold', 'flake', 'bell', 'red', 'ginger', 'gold', 'lantern', 'cane', 'red', 'angel', 'gold']
    free.forEach((s, k) => {
      if (s.index % 9 === 8) return
      const type = mix[s.index % mix.length]!
      if (instant) { this.put(s.index, type, false); gsap.killTweensOf(s); s.s = 1; s.v = 0 }
      else gsap.delayedCall(k * 0.035, () => { this.put(s.index, type); each?.(k) })
    })
  }

  strip() {
    for (const s of this.slots) { gsap.killTweensOf(s); s.type = null; s.s = 0 }
    this.history = []
  }

  save() {
    try { localStorage.setItem(KEY, JSON.stringify(this.slots.map(s => (s.type ? ORNAMENTS.indexOf(s.type) : -1)))) } catch { /* private mode */ }
  }

  restore() {
    try {
      const d = JSON.parse(localStorage.getItem(KEY) ?? '[]') as number[]
      d.slice(0, 60).forEach((t, i) => { const type = ORNAMENTS[t]; if (type) gsap.delayedCall(i * 0.03, () => this.put(i, type, false)) })
      return d.some(t => t >= 0)
    } catch { return false }
  }

  /** Nearest point facing the camera to a screen position (in NDC). */
  nearest(x: number, y: number, cam: THREE.Camera, aspect: number, want: 'free' | 'used', max: number) {
    const camLocal = this.worldToLocal(cam.getWorldPosition(new THREE.Vector3()))
    let best: Slot | null = null, bd = max
    for (const s of this.slots) {
      if ((want === 'free') === !!s.type) continue
      if (pv.copy(camLocal).sub(s.p).setY(0).normalize().dot(s.n) < 0.12) continue
      pv.copy(s.p).setY(s.p.y - 0.05)
      this.localToWorld(pv).project(cam)
      const d = Math.hypot((pv.x - x) * aspect, pv.y - y)
      if (d < bd) { bd = d; best = s }
    }
    return best
  }

  showGhost(type: OrnamentType, p: THREE.Vector3, target: Slot | null, cam: THREE.Camera) {
    this.ghost.geometry = this.geometries[type]
    this.ghost.visible = true
    this.ghost.scale.setScalar(1.25)
    this.ghost.position.lerp(target ? target.p : this.worldToLocal(p.clone()), 0.45)
    this.ring.visible = !!target
    if (target) {
      this.ring.position.copy(target.p).addScaledVector(target.n, 0.03).setY(target.p.y - 0.055)
      this.ring.lookAt(cam.getWorldPosition(pv))
    }
  }
  hideGhost() { this.ghost.visible = this.ring.visible = false }

  /** Knock everything on the tree. */
  shake(power = 4) { for (const s of this.slots) s.v += (Math.random() - 0.5) * power * 2 }

  update(dt: number, t: number) {
    const n = {} as Record<OrnamentType, number>
    for (const o of ORNAMENTS) n[o] = 0
    const step = Math.min(dt, 0.033)
    for (const s of this.slots) {
      if (!s.type) continue
      s.v += (-60 * s.a - 2.2 * s.v) * step
      s.a += s.v * step
      const idle = Math.sin(t * 1.4 + s.index) * 0.035
      q.setFromAxisAngle(UP, Math.atan2(s.n.x, s.n.z))
      q2.setFromEuler(eu.set(0, Math.sin(t * 0.5 + s.index * 2) * 0.3, s.a * 0.35 + idle))
      m.compose(s.p, q.multiply(q2), sv.setScalar(Math.max(0.001, s.s) * 1.12))
      this.meshes[s.type].setMatrixAt(n[s.type]++, m)
    }
    for (const o of ORNAMENTS) {
      const im = this.meshes[o]
      im.count = n[o]
      im.visible = n[o] > 0
      im.instanceMatrix.needsUpdate = true
    }
  }
}

export { starShape }
