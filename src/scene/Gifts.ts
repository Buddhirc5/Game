import * as THREE from 'three'
import gsap from 'gsap'
import { ball, box, canvasTexture, cyl, facetStar, part, starShape, torus, toy } from './kit'

const CELLS = 4
/** All wrapping papers live in one texture so every box shares a material. */
function paper() {
  return canvasTexture(1024, 1024, c => {
    const S = 256
    const cell = (i: number, bg: string, draw: () => void) => {
      c.save()
      c.translate((i % CELLS) * S, Math.floor(i / CELLS) * S)
      c.beginPath(); c.rect(0, 0, S, S); c.clip()
      c.fillStyle = bg; c.fillRect(0, 0, S, S); draw(); c.restore()
    }
    const star = (x: number, y: number, r: number) => {
      c.beginPath()
      for (let k = 0; k < 10; k++) { const a = (k / 10) * Math.PI * 2 - Math.PI / 2, d = k % 2 ? r * 0.45 : r; c.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d) }
      c.fill()
    }
    cell(0, '#b5182a', () => { c.fillStyle = '#c93040'; for (let i = -8; i < 16; i += 2) { c.beginPath(); c.moveTo(i * 24, 0); c.lineTo(i * 24 + 24, 0); c.lineTo(i * 24 + 280, 256); c.lineTo(i * 24 + 256, 256); c.fill() } })
    cell(1, '#17573a', () => { c.fillStyle = '#f3e3bd'; for (let y = 0; y < 6; y++) for (let x = 0; x < 6; x++) { c.beginPath(); c.arc(x * 44 + (y % 2) * 22 + 10, y * 44 + 18, 7, 0, 7); c.fill() } })
    cell(2, '#f3ead8', () => { c.globalAlpha = 0.75; c.fillStyle = '#bd2233'; for (let i = 0; i < 4; i++) { c.fillRect(i * 64 + 14, 0, 24, 256); c.fillRect(0, i * 64 + 14, 256, 24) } c.globalAlpha = 1 })
    cell(3, '#1d3b66', () => { c.fillStyle = '#f2ca6d'; for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) star(x * 66 + (y % 2) * 33 + 18, y * 66 + 30, 14) })
    cell(4, '#d9a441', () => { c.strokeStyle = '#f7dc95'; c.lineWidth = 5; for (let i = -6; i < 12; i++) { c.beginPath(); c.moveTo(i * 36, 0); c.lineTo(i * 36 + 256, 256); c.moveTo(i * 36 + 256, 0); c.lineTo(i * 36, 256); c.stroke() } })
    cell(5, '#8fc3d6', () => {
      c.strokeStyle = '#fff'; c.lineWidth = 4; c.lineCap = 'round'
      for (let y = 0; y < 3; y++) for (let x = 0; x < 3; x++) for (let k = 0; k < 3; k++) {
        const a = (k * Math.PI) / 3, X = x * 86 + 42, Y = y * 86 + 42
        c.beginPath(); c.moveTo(X - Math.cos(a) * 24, Y - Math.sin(a) * 24); c.lineTo(X + Math.cos(a) * 24, Y + Math.sin(a) * 24); c.stroke()
      }
    })
  })
}

let mat: THREE.MeshStandardMaterial | null = null
const paperMat = () => (mat ??= new THREE.MeshStandardMaterial({ map: paper(), roughness: 0.42 }))

function wrapped(w: number, h: number, d: number, cell: number) {
  const g = box(w, h, d, 0.006, 2)
  const uv = g.attributes.uv!
  for (let i = 0; i < uv.count; i++) {
    const u = THREE.MathUtils.clamp(uv.getX(i), 0.02, 0.98), v = THREE.MathUtils.clamp(uv.getY(i), 0.02, 0.98) * Math.min(1, h / w)
    uv.setXY(i, ((cell % CELLS) + u) / CELLS, 1 - (Math.floor(cell / CELLS) + 1 - v) / CELLS)
  }
  const m = new THREE.Mesh(g, paperMat())
  m.castShadow = true
  return m
}

export function bow(size: number, color: string, y: number) {
  const o = { rough: 0.32, metal: 0.25 }
  return [
    ...[0, 1, 2, 3].map(i => {
      const a = (i / 4) * Math.PI * 2 + 0.6
      return part(torus(size * 0.34, size * 0.11, Math.PI * 2, 8, 20), color, { p: [Math.cos(a) * size * 0.34, y + size * 0.24, Math.sin(a) * size * 0.34], r: [0, -a, 0.35], s: [1, 0.72, 1.9], ...o })
    }),
    part(ball(size * 0.17, 14, 10), color, { p: [0, y + size * 0.26, 0], ...o }),
  ]
}

export class GiftBox extends THREE.Group {
  readonly body = new THREE.Group()
  readonly lid = new THREE.Group()
  opened = false

  constructor(readonly w: number, readonly h: number, cell: number, ribbon: string) {
    super()
    const lh = h * 0.24, rw = w * 0.17
    const o = { rough: 0.32, metal: 0.25 }
    this.body.add(wrapped(w, h, w, cell))
    this.body.children[0]!.position.y = h / 2
    this.body.add(toy([
      part(box(rw, h, w * 1.012, 0.001, 1), ribbon, { p: [0, h / 2, 0], ...o }),
      part(box(w * 1.012, h, rw, 0.001, 1), ribbon, { p: [0, h / 2, 0], ...o }),
    ], false))
    const top = wrapped(w * 1.07, lh, w * 1.07, cell)
    top.position.y = lh / 2
    this.lid.add(top, toy([
      part(box(rw, lh * 1.03, w * 1.082, 0.001, 1), ribbon, { p: [0, lh / 2, 0], ...o }),
      part(box(w * 1.082, lh * 1.03, rw, 0.001, 1), ribbon, { p: [0, lh / 2, 0], ...o }),
      ...bow(w * 0.62, ribbon, lh),
    ]))
    this.lid.position.y = h - lh * 0.35
    this.add(this.body, this.lid)
  }

  open() {
    this.opened = true
    const l = this.lid, y = l.position.y
    return gsap.timeline()
      .to(this.scale, { x: 1.14, y: 0.78, z: 1.14, duration: 0.16, ease: 'power2.out' })
      .to(this.scale, { x: 1, y: 1, z: 1, duration: 0.7, ease: 'elastic.out(1.1, .4)' })
      .to(l.position, { y: y + this.h * 1.9, duration: 0.42, ease: 'power2.out' }, 0.16)
      .to(l.rotation, { x: -2.6, z: 0.5, duration: 0.8, ease: 'power1.inOut' }, 0.16)
      .to(l.position, { z: -this.w * 1.15, x: this.w * 0.25, duration: 0.8, ease: 'power1.inOut' }, 0.16)
      .to(l.position, { y: this.h * 0.32, duration: 0.42, ease: 'bounce.out' }, 0.58)
  }
  close() {
    this.opened = false
    gsap.killTweensOf([this.lid.position, this.lid.rotation, this.scale])
    this.lid.position.set(0, this.h - this.h * 0.084, 0)
    this.lid.rotation.set(0, 0, 0)
    this.scale.setScalar(1)
  }
}

export const GIFT_SPOTS: { a: number; d: number; w: number; h: number; cell: number; ribbon: string }[] = [
  { a: -0.62, d: 0.37, w: 0.135, h: 0.12, cell: 0, ribbon: '#f0c566' },
  { a: -0.14, d: 0.42, w: 0.115, h: 0.095, cell: 1, ribbon: '#c81f31' },
  { a: 0.32, d: 0.39, w: 0.13, h: 0.135, cell: 2, ribbon: '#1d6a43' },
  { a: 0.8, d: 0.38, w: 0.12, h: 0.1, cell: 3, ribbon: '#e9edf5' },
  { a: 1.4, d: 0.37, w: 0.125, h: 0.14, cell: 4, ribbon: '#a4152a' },
  { a: -1.2, d: 0.38, w: 0.12, h: 0.105, cell: 5, ribbon: '#e6b24a' },
]

export class Gifts extends THREE.Group {
  readonly boxes = GIFT_SPOTS.map(s => {
    const b = new GiftBox(s.w, s.h, s.cell, s.ribbon)
    b.position.set(Math.sin(s.a) * s.d, 0, Math.cos(s.a) * s.d)
    b.rotation.y = s.a + 0.25
    return b
  })
  constructor() { super(); this.add(...this.boxes) }

  slideOut(delay = 0) {
    this.boxes.forEach((b, i) => {
      const { x, z } = b.position
      gsap.fromTo(b.position, { x: x * 0.2, z: z * 0.2, y: 0 }, { x, z, duration: 0.75, delay: delay + i * 0.09, ease: 'back.out(1.5)' })
      gsap.fromTo(b.scale, { x: 0.001, y: 0.001, z: 0.001 }, { x: 1, y: 1, z: 1, duration: 0.7, delay: delay + i * 0.09, ease: 'back.out(1.8)' })
      gsap.fromTo(b.rotation, { y: b.rotation.y - 2 }, { y: b.rotation.y, duration: 0.8, delay: delay + i * 0.09, ease: 'power3.out' })
    })
  }
}

export const goldenStar = () => toy([part(facetStar(0.055, 0.025, 0.018), '#ffc94f', { rough: 0.2, metal: 0.6, glow: 0.4 })])
export const greetingCard = () => {
  const g = new THREE.Group()
  g.add(toy([part(box(0.11, 0.15, 0.004, 0.003), '#fdf7ea', { rough: 0.8 }),
    part(new THREE.ExtrudeGeometry(starShape(5, 0.02, 0.009), { depth: 0.002, bevelEnabled: false }), '#e0ab3e', { p: [0, 0.045, 0.002], rough: 0.3, metal: 0.6 }),
    ...[0, 1, 2].map(i => part(new THREE.CircleGeometry(0.018 + i * 0.012, 3), '#1d6a43', { p: [0, 0.018 - i * 0.02, 0.0025 + i * 0.0002], r: [0, 0, Math.PI / 2], rough: 0.8 })),
    part(box(0.012, 0.014, 0.001, 0.0005, 1), '#7a4a26', { p: [0, -0.05, 0.0025] })]))
  return g
}
/** Little spinning tree inside the music box gift. */
export const musicBox = () => toy([
  part(cyl(0.045, 0.045, 0.01, 28), '#e8bf62', { rough: 0.25, metal: 0.8 }),
  ...[0, 1, 2].map(i => part(new THREE.ConeGeometry(0.036 - i * 0.009, 0.042, 18), i % 2 ? '#2b8a56' : '#1d6a43', { p: [0, 0.03 + i * 0.023, 0], rough: 0.4 })),
  part(facetStar(0.012, 0.005, 0.004), '#ffd66e', { p: [0, 0.112, 0], rough: 0.2, metal: 0.6, glow: 0.5 }),
  ...Array.from({ length: 8 }, (_, i) => part(ball(0.0045, 8, 6), i % 2 ? '#d1202f' : '#ffd66e', { p: [Math.cos(i * 0.785) * 0.041, 0.009, Math.sin(i * 0.785) * 0.041], rough: 0.2, glow: 0.2 })),
])
