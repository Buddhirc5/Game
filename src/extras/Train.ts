import * as THREE from 'three'
import gsap from 'gsap'
import { ball, box, cone, cyl, part, torus, toy, toyMat, merge } from '../scene/kit'

export const TRACK_R = 0.585
const BLUE = '#1f56a8', CREAM = '#f3e8cf', RED = '#b8172a', GOLD = { rough: 0.25, metal: 0.85 }

function wheels(zs: number[], r = 0.0135) {
  return zs.flatMap(z => [-1, 1].flatMap(s => [
    part(cyl(r, r, 0.006, 18), '#26282d', { p: [s * 0.027, r, z], r: [0, 0, Math.PI / 2], rough: 0.4, metal: 0.4 }),
    part(cyl(r * 0.45, r * 0.45, 0.008, 10), '#e8bb58', { p: [s * 0.028, r, z], r: [0, 0, Math.PI / 2], ...GOLD }),
  ]))
}

/** Blue hill-country train. Runs on its own ring of track around the tree. */
export class Train extends THREE.Group {
  readonly cars: THREE.Mesh[]
  private a = 0
  private speed = { v: 1 }
  private smoke = 0
  onSmoke?: (p: THREE.Vector3) => void

  constructor() {
    super()
    const n = 52, sleeper = new THREE.InstancedMesh(merge([part(box(0.082, 0.005, 0.013, 0.002, 1), '#6d452b', { rough: 0.9 })]), toyMat, n)
    const o = new THREE.Object3D()
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2
      o.position.set(Math.sin(a) * TRACK_R, 0.0035, Math.cos(a) * TRACK_R)
      o.rotation.y = a + Math.PI / 2
      o.rotation.y = a - Math.PI / 2
      o.updateMatrix()
      sleeper.setMatrixAt(i, o.matrix)
    }
    const rails = toy([-0.023, 0.023].map(d => part(new THREE.TorusGeometry(TRACK_R + d, 0.0026, 6, 120), '#b9bec7', { p: [0, 0.0082, 0], r: [Math.PI / 2, 0, 0], rough: 0.3, metal: 0.8 })), false)
    this.add(sleeper, rails)

    const eng = toy([
      part(box(0.056, 0.012, 0.135, 0.004), '#26282d', { p: [0, 0.021, 0], rough: 0.5 }),
      part(cyl(0.023, 0.023, 0.082, 26), BLUE, { p: [0, 0.05, 0.022], r: [Math.PI / 2, 0, 0], rough: 0.25 }),
      ...[0.0, 0.04].map(z => part(torus(0.0232, 0.0018, Math.PI * 2, 6, 26), '#e8bb58', { p: [0, 0.05, z], ...GOLD })),
      part(cyl(0.0205, 0.0205, 0.006, 26), '#26282d', { p: [0, 0.05, 0.064], r: [Math.PI / 2, 0, 0], rough: 0.4 }),
      part(torus(0.0165, 0.0058, Math.PI * 2, 8, 22), '#23804a', { p: [0, 0.05, 0.069], rough: 0.8 }),
      ...[0, 1, 2, 3, 4].map(i => part(ball(0.0028, 8, 6), '#e0303c', { p: [Math.cos(i * 1.257 + 0.3) * 0.0165, 0.05 + Math.sin(i * 1.257 + 0.3) * 0.0165, 0.0745], rough: 0.2 })),
      part(ball(0.0062, 10, 8), '#fff0b8', { p: [0, 0.05, 0.069], glow: 1 }),
      part(cyl(0.0078, 0.0068, 0.024, 14), '#26282d', { p: [0, 0.082, 0.043], rough: 0.4 }),
      part(cyl(0.0115, 0.0078, 0.009, 14), '#e8bb58', { p: [0, 0.097, 0.043], ...GOLD }),
      part(ball(0.0098, 14, 10), '#e8bb58', { p: [0, 0.073, 0.012], ...GOLD }),
      part(box(0.056, 0.058, 0.046, 0.006), BLUE, { p: [0, 0.056, -0.042], rough: 0.25 }),
      part(box(0.0575, 0.021, 0.03, 0.003), '#ffe2a0', { p: [0, 0.066, -0.042], rough: 0.3, glow: 0.45 }),
      part(box(0.0585, 0.005, 0.047, 0.002), CREAM, { p: [0, 0.047, -0.042], rough: 0.4 }),
      part(box(0.066, 0.0085, 0.058, 0.004), RED, { p: [0, 0.088, -0.042], rough: 0.3 }),
      part(box(0.05, 0.012, 0.012, 0.004), RED, { p: [0, 0.016, 0.07], rough: 0.3 }),
      ...wheels([-0.045, -0.005, 0.035], 0.0145),
    ])
    const car = (last: boolean) => toy([
      part(box(0.056, 0.01, 0.12, 0.004), '#26282d', { p: [0, 0.02, 0], rough: 0.5 }),
      part(box(0.056, 0.052, 0.117, 0.007), BLUE, { p: [0, 0.052, 0], rough: 0.25 }),
      part(box(0.0575, 0.008, 0.1175, 0.003), CREAM, { p: [0, 0.041, 0], rough: 0.4 }),
      ...[-0.038, -0.0127, 0.0127, 0.038].map(z => part(box(0.0578, 0.019, 0.0165, 0.003), '#ffe2a0', { p: [0, 0.061, z], rough: 0.3, glow: 0.45 })),
      part(cyl(0.0305, 0.0305, 0.121, 20), CREAM, { p: [0, 0.0765, 0], r: [Math.PI / 2, 0, 0], s: [1, 1, 0.42], rough: 0.4 }),
      ...(last ? [0, 1, 2].map(i => part(box(0.022, 0.02, 0.022, 0.003), ['#b8172a', '#e0ab3e', '#23804a'][i]!, { p: [(i - 1) * 0.008, 0.1, (i - 1) * 0.034], r: [0, i, 0], rough: 0.35 })) : []),
      ...wheels([-0.036, 0.036]),
    ])
    this.cars = [eng, car(false), car(true)]
    this.add(...this.cars)
    this.update(0, 0)
  }

  horn() {
    gsap.timeline().to(this.speed, { v: 2.6, duration: 0.5, overwrite: true }).to(this.speed, { v: 1, duration: 2.5 }, 2)
    gsap.fromTo(this.cars[0]!.scale, { y: 1.18 }, { y: 1, duration: 0.6, ease: 'elastic.out(1,.4)' })
  }

  update(dt: number, t: number) {
    this.a -= dt * 0.34 * this.speed.v
    this.cars.forEach((c, i) => {
      const a = this.a + i * 0.243
      c.position.set(Math.sin(a) * TRACK_R, 0.0085 + Math.abs(Math.sin(t * 9 + i)) * 0.0007, Math.cos(a) * TRACK_R)
      c.rotation.y = a - Math.PI / 2
    })
    this.smoke -= dt * this.speed.v
    if (this.smoke < 0 && this.onSmoke) {
      this.smoke = 0.24
      this.onSmoke(new THREE.Vector3(0, 0.105, 0.043).applyEuler(this.cars[0]!.rotation).add(this.cars[0]!.position))
    }
  }
}

/** Little houses at the back. Their windows light up one at a time. */
export class Village extends THREE.Group {
  private windows: THREE.MeshBasicMaterial[] = []
  readonly houses: THREE.Group[] = []
  lit = true

  constructor() {
    super()
    const defs = [
      { a: 2.35, w: 0.12, h: 0.1, c: '#e9d8b8', r: '#a4152a' }, { a: 2.72, w: 0.1, h: 0.15, c: '#c86b4a', r: '#5b3524' },
      { a: 3.14, w: 0.14, h: 0.11, c: '#f1ece0', r: '#1f5a3a' }, { a: 3.56, w: 0.1, h: 0.13, c: '#7fa3b8', r: '#33435c' }, { a: 3.93, w: 0.12, h: 0.1, c: '#e3b566', r: '#8f2430' },
    ]
    defs.forEach((d, i) => {
      const g = new THREE.Group(), D = d.w * 0.8, rh = d.w * 0.52
      const roof = new THREE.CylinderGeometry(d.w * 0.7, d.w * 0.7, D * 1.18, 3, 1).rotateX(Math.PI / 2).rotateZ(Math.PI)
      const spire = i === 2
      g.add(toy([
        part(box(d.w, d.h, D, 0.006), d.c, { p: [0, d.h / 2, 0], rough: 0.8 }),
        part(roof, d.r, { p: [0, d.h + rh * 0.42, 0], s: [1, 0.72, 1], rough: 0.6 }),
        part(roof, '#f7fbff', { p: [0, d.h + rh * 0.42 + 0.011, 0], s: [0.99, 0.72, 0.93], rough: 0.95 }),
        part(box(0.02, 0.04, 0.02, 0.003), '#8c4b35', { p: [d.w * 0.24, d.h + rh * 0.75, -D * 0.2], rough: 0.9 }),
        part(box(0.026, 0.008, 0.026, 0.003), '#f7fbff', { p: [d.w * 0.24, d.h + rh * 0.75 + 0.022, -D * 0.2], rough: 0.95 }),
        part(box(0.027, 0.045, 0.006, 0.002), '#5d3622', { p: [0, 0.0225, D / 2 + 0.001], rough: 0.7 }),
        part(torus(0.0085, 0.003, Math.PI * 2, 6, 16), '#23804a', { p: [0, 0.033, D / 2 + 0.005], rough: 0.8 }),
        ...(spire ? [part(box(0.042, 0.09, 0.042, 0.004), d.c, { p: [0, d.h + 0.06, D * 0.22], rough: 0.8 }), part(cone(0.04, 0.09, 4), d.r, { p: [0, d.h + 0.15, D * 0.22], r: [0, Math.PI / 4, 0], rough: 0.6 }), part(ball(0.0065, 10, 8), '#ffd66e', { p: [0, d.h + 0.2, D * 0.22], glow: 0.6 })] : []),
        part(ball(0.05, 18, 10), '#f7fbff', { p: [d.w * 0.5, 0, D * 0.3], s: [1.1, 0.32, 0.9], rough: 0.95 }),
      ]))
      const mat = new THREE.MeshBasicMaterial({ color: '#ffc869' })
      const wins = [-1, 1].flatMap(s => [part(box(0.022, 0.026, 0.004, 0.002, 1), '#fff', { p: [s * d.w * 0.31, d.h * 0.6, D / 2 + 0.001] }), part(box(0.004, 0.026, 0.022, 0.002, 1), '#fff', { p: [s * (d.w / 2 + 0.001), d.h * 0.55, 0] })])
      g.add(new THREE.Mesh(merge(wins), mat))
      g.position.set(Math.sin(d.a) * 0.79, 0, Math.cos(d.a) * 0.79)
      // Turned a little towards the front so the doors can be seen past the tree.
      g.rotation.y = (Math.PI - d.a) * -0.5
      this.windows.push(mat)
      this.houses.push(g)
      this.add(g)
    })
  }

  light(on: boolean, each?: (i: number) => void) {
    this.lit = on
    this.windows.forEach((m, i) => {
      const c = new THREE.Color(on ? '#ffc869' : '#2b3340')
      gsap.to(m.color, { r: c.r, g: c.g, b: c.b, duration: 0.25, delay: i * 0.28, onStart: () => each?.(i) })
    })
  }
}
