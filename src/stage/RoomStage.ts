import * as THREE from 'three'
import gsap from 'gsap'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { U, ball, box, canvasTexture, cyl, facetStar, part, rng, toy, toyMat } from '../scene/kit'
import type { FrameFn, Stage } from './Stage'

export function softEnvironment(r: THREE.WebGLRenderer) {
  const g = new THREE.PMREMGenerator(r), t = g.fromScene(new RoomEnvironment(), 0.04).texture
  g.dispose()
  return t
}

/** Gets shaders and pictures onto the graphics chip before anything needs them. */
export function warmUp(s: Pick<Stage, 'renderer' | 'scene' | 'camera'>) {
  void s.renderer.compileAsync(s.scene, s.camera).catch(() => {})
  s.scene.traverse(o => {
    for (const m of [(o as THREE.Mesh).material].flat()) { const map = (m as THREE.MeshBasicMaterial | undefined)?.map; if (map) s.renderer.initTexture(map) }
  })
}

/** Bright studio on the first screen; a cosy room at night once the visitor steps in. */
export class RoomStage implements Stage {
  readonly kind = 'room'
  readonly scene = new THREE.Scene()
  readonly camera = new THREE.PerspectiveCamera(30, 1, 0.05, 40)
  readonly renderer: THREE.WebGLRenderer
  readonly anchor = new THREE.Group()
  private frames: FrameFn[] = []
  private after: (() => void)[] = []
  private room: THREE.Group | null = null
  private day = new THREE.Color('#eef1ec')
  private night = new THREE.Color('#0d1626')
  private bg = this.day.clone()
  private raf = 0
  private last = 0
  private clock = 0
  private ratio = 2
  /** Longest step after a slow frame. Raised in debug so slow test machines keep real time. */
  maxStep = 0.05
  /** Orbit state. `n` runs from 0 (first screen) to 1 (room). */
  readonly orbit = { yaw: 0, pitch: 0.2, dist: 1, n: 0, vYaw: 0, pan: 0 }
  private smooth = { yaw: 0, pitch: 0.2, dist: 1 }
  /** Shifts the tree sideways on wide first screens. */
  heroX = 0
  /** Pixels covered by an open sheet. The tree moves up into what is left. */
  lift = 0
  private lifted = 0
  /** Top and bottom, in screen pixels, of the space for the tree on the first screen. */
  heroBox: [number, number] = [260, 600]

  constructor(readonly canvas: HTMLCanvasElement) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' })
    this.renderer.toneMapping = THREE.NeutralToneMapping
    this.renderer.toneMappingExposure = 1.05
    this.renderer.shadowMap.enabled = true
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap
    this.scene.background = this.bg
    this.scene.environment = softEnvironment(this.renderer)
    this.scene.environmentIntensity = 0.75
    this.scene.add(this.anchor)
    addEventListener('resize', this.resize)
    this.resize()
  }

  private resize = () => {
    const w = innerWidth, h = innerHeight
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, this.ratio))
    this.renderer.setSize(w, h, false)
    this.camera.aspect = w / h
    this.camera.updateProjectionMatrix()
    U.vh.value = this.renderer.domElement.height
  }
  setPixelRatio(r: number) { this.ratio = r; this.resize() }

  start() {
    this.last = performance.now()
    cancelAnimationFrame(this.raf)
    const loop = (now: number) => {
      this.raf = requestAnimationFrame(loop)
      const dt = Math.min(this.maxStep, (now - this.last) / 1000)
      this.last = now
      this.clock += dt
      this.moveCamera(dt)
      for (const f of this.frames) f(dt, this.clock)
      this.renderer.render(this.scene, this.camera)
      const a = this.after
      this.after = []
      a.forEach(f => f())
    }
    this.raf = requestAnimationFrame(loop)
  }

  private moveCamera(dt: number) {
    const o = this.orbit, s = this.smooth, k = 1 - Math.exp(-dt * 9)
    o.yaw += o.vYaw * dt
    o.vYaw *= Math.exp(-dt * 4)
    if (o.n > 0.5) o.yaw = THREE.MathUtils.clamp(o.yaw, -1.15, 1.15)
    s.yaw += (o.yaw - s.yaw) * k
    s.pitch += (o.pitch - s.pitch) * k
    s.dist += (o.dist - s.dist) * k
    const a = this.camera.aspect, tan = Math.tan((this.camera.fov * Math.PI) / 360)
    // Far enough back for the tree to fill the width it is given.
    const H = innerHeight, [top, bot] = this.heroBox
    const ppu = Math.min((bot - top) / 1.6, (H * Math.min(a, 1.1)) / 1.28)
    const hero = H / (2 * tan * ppu)
    const room = Math.max(1.72 / tan / 2, 1.42 / (tan * a) / 2 + 0.35)
    this.lifted += (this.lift - this.lifted) * (1 - Math.exp(-dt * 7))
    const up = this.lifted, fit = Math.max(0.5, (H - up - 40) / (H - 40))
    const near = (room * s.dist) / fit
    const d = THREE.MathUtils.lerp(hero, near, o.n)
    const wide = a > 1
    const ty = THREE.MathUtils.lerp(0.68 + ((top + bot - H) / 2) / ppu, (wide ? 0.62 : 0.6) - (up / 2 / H) * 2 * tan * near, o.n)
    const cp = Math.cos(s.pitch)
    const tx = -this.heroX * (1 - o.n)
    this.camera.position.set(Math.sin(s.yaw) * cp * d, ty + Math.sin(s.pitch) * d, Math.cos(s.yaw) * cp * d)
    this.camera.lookAt(0, ty, 0)
    this.camera.translateX(tx)
    this.anchor.rotation.y = 0
  }

  /** Builds the room out of sight, so stepping in does not stutter. */
  prepare() {
    if (this.room) return
    this.room = this.build()
    this.room.visible = false
    this.scene.add(this.room)
    warmUp(this)
  }

  /** The lights go down and the room appears around the tree. */
  async enterRoom() {
    if (!this.room) { this.room = this.build(); this.scene.add(this.room) }
    this.room.visible = true
    const o = this.orbit
    // Forget whole turns from the first screen, so the camera takes the short way round.
    const turns = Math.round(o.yaw / (Math.PI * 2)) * Math.PI * 2
    o.yaw -= turns
    this.smooth.yaw -= turns
    o.vYaw = 0
    gsap.to(this.bg, { r: this.night.r, g: this.night.g, b: this.night.b, duration: 1.1, ease: 'power2.inOut' })
    gsap.to(this.scene, { environmentIntensity: 0.36, duration: 1.2 })
    const veil = this.room.userData.veil as { value: number }
    gsap.to(veil, { value: 1, duration: 1.2, ease: 'power2.inOut' })
    await gsap.to(o, { n: 1, yaw: 0, pitch: 0.26, dist: 1, duration: 1.5, ease: 'power3.inOut' })
  }

  private build() {
    const g = new THREE.Group()
    const veil = { value: 0 }, fog = { value: this.bg }
    g.userData.veil = veil
    // Fades each surface up from the background colour, without needing transparency.
    const dim = (m: THREE.Material) => {
      const prev = m.onBeforeCompile
      m.onBeforeCompile = (sh, r) => {
        prev.call(m, sh, r)
        sh.uniforms.uVeil = veil
        sh.uniforms.uBg = fog
        sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uVeil; uniform vec3 uBg;').replace('#include <dithering_fragment>', '#include <dithering_fragment>\ngl_FragColor.rgb = mix(sRGBTransferOETF(vec4(uBg, 1.0)).rgb, gl_FragColor.rgb, uVeil);')
      }
      return m
    }
    const wood = canvasTexture(1024, 1024, c => {
      const r = rng(11)
      c.fillStyle = '#7d4d2c'; c.fillRect(0, 0, 1024, 1024)
      for (let p = 0; p < 7; p++) {
        const x = p * 147
        c.fillStyle = ['#84532f', '#754627', '#8b5933', '#7a4b2b', '#80502d', '#6f4225', '#86552f'][p]!
        c.fillRect(x, 0, 145, 1024)
        for (let i = 0; i < 46; i++) {
          c.strokeStyle = `rgba(${r() > 0.5 ? '52,27,12' : '176,122,76'},${0.06 + r() * 0.14})`
          c.lineWidth = 0.6 + r() * 2.2
          const X = x + r() * 142, w = 4 + r() * 9, ph = r() * 7
          c.beginPath()
          for (let y = 0; y <= 1024; y += 32) c.lineTo(Math.min(x + 143, Math.max(x + 1, X + Math.sin(y / 190 + ph) * w)), y)
          c.stroke()
        }
        c.fillStyle = 'rgba(28,13,6,.75)'; c.fillRect(x + 144, 0, 3, 1024)
      }
    })
    const table = new THREE.Mesh(new THREE.CylinderGeometry(1.32, 1.3, 0.07, 72), dim(new THREE.MeshStandardMaterial({ map: wood, roughness: 0.42 })))
    table.position.y = -0.036
    const rim = new THREE.Mesh(new THREE.TorusGeometry(1.312, 0.036, 12, 90).rotateX(Math.PI / 2), dim(new THREE.MeshStandardMaterial({ color: '#5a3219', roughness: 0.4 })))
    rim.position.y = -0.037

    const view = canvasTexture(512, 768, c => {
      const s = c.createLinearGradient(0, 0, 0, 768)
      s.addColorStop(0, '#0b1636'); s.addColorStop(0.55, '#27427a'); s.addColorStop(0.8, '#5b6fa6')
      c.fillStyle = s; c.fillRect(0, 0, 512, 768)
      const r = rng(4)
      for (let i = 0; i < 130; i++) { c.fillStyle = `rgba(255,255,255,${0.25 + r() * 0.7})`; const q = r() * 1.7 + 0.5; c.fillRect(r() * 512, r() * 430, q, q) }
      const mx = 375, my = 150, m = c.createRadialGradient(mx, my, 20, mx, my, 170)
      m.addColorStop(0, 'rgba(255,244,214,.85)'); m.addColorStop(0.25, 'rgba(210,222,255,.28)'); m.addColorStop(1, 'rgba(180,200,255,0)')
      c.fillStyle = m; c.fillRect(0, 0, 512, 768)
      c.fillStyle = '#fff7e2'; c.beginPath(); c.arc(mx, my, 40, 0, 7); c.fill()
      // Layers of hill country, lighter as they recede.
      ;[['#48619a', 470, 60, 0.9], ['#334f86', 530, 55, 2.2], ['#213c69', 595, 44, 4.1], ['#132a4c', 660, 34, 5.6]].forEach(([col, y, h, ph], L) => {
        c.fillStyle = col as string
        c.beginPath(); c.moveTo(0, 768)
        for (let x = 0; x <= 512; x += 8) c.lineTo(x, (y as number) - Math.sin(x / 88 + (ph as number)) * (h as number) * 0.6 - Math.sin(x / 37 + (ph as number) * 2) * (h as number) * 0.25)
        c.lineTo(512, 768); c.fill()
        if (L > 1) for (let i = 0; i < 9; i++) { const x = r() * 512, Y = (y as number) + 24 + r() * 46; c.fillStyle = 'rgba(255,205,120,.22)'; c.beginPath(); c.arc(x, Y, 7, 0, 7); c.fill(); c.fillStyle = '#ffdf9c'; c.fillRect(x - 1.5, Y - 1.5, 3.4, 3.4) }
      })
    })
    const Z = -2.35, X = -0.1, W = 1.5, H = 2.15, Y = 1.18
    const pane = new THREE.Mesh(new THREE.PlaneGeometry(W, H), dim(new THREE.MeshBasicMaterial({ map: view })))
    pane.position.set(X, Y, Z - 0.02)

    const wallTex = canvasTexture(1024, 512, c => {
      const w = c.createRadialGradient(512, 280, 60, 512, 280, 640)
      w.addColorStop(0, '#2b4a48'); w.addColorStop(0.45, '#1c3538'); w.addColorStop(1, '#0c1826')
      c.fillStyle = w; c.fillRect(0, 0, 1024, 512)
      for (let i = 0; i < 24; i++) { c.fillStyle = 'rgba(0,0,0,.2)'; c.fillRect(i * 43, 0, 2.4, 512); c.fillStyle = 'rgba(255,255,255,.035)'; c.fillRect(i * 43 + 2.4, 0, 1.6, 512) }
    })
    const wallShape = new THREE.Shape([[-6, -3], [6, -3], [6, 5], [-6, 5]].map(p => new THREE.Vector2(p[0], p[1])))
    wallShape.holes.push(new THREE.Path([[X - W / 2, Y - H / 2], [X + W / 2, Y - H / 2], [X + W / 2, Y + H / 2], [X - W / 2, Y + H / 2]].map(p => new THREE.Vector2(p[0], p[1]))))
    const wg = new THREE.ShapeGeometry(wallShape), uv = wg.attributes.uv!, wp = wg.attributes.position!
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (wp.getX(i) + 6) / 12, (wp.getY(i) + 3) / 8)
    const wall = new THREE.Mesh(wg, dim(new THREE.MeshBasicMaterial({ map: wallTex })))
    wall.position.z = Z

    const F = '#e9dfcc', fr = { rough: 0.6 }
    const frameParts = [
      part(box(W + 0.18, 0.1, 0.12, 0.012), F, { p: [X, Y + H / 2 + 0.04, Z + 0.03], ...fr }),
      part(box(W + 0.34, 0.075, 0.26, 0.016), F, { p: [X, Y - H / 2 - 0.03, Z + 0.1], ...fr }),
      ...[-1, 1].map(s => part(box(0.1, H + 0.1, 0.12, 0.012), F, { p: [X + s * (W / 2 + 0.04), Y, Z + 0.03], ...fr })),
      part(box(0.038, H, 0.05, 0.006), F, { p: [X, Y, Z], ...fr }),
      ...[-0.34, 0.34].map(y => part(box(W, 0.034, 0.05, 0.006), F, { p: [X, Y + y, Z], ...fr })),
      // Snow resting on the sill and glazing bars.
      part(ball(0.3, 20, 10), '#eef5ff', { p: [X - 0.42, Y - H / 2 + 0.005, Z - 0.005], s: [1.1, 0.13, 0.07], rough: 0.95 }),
      part(ball(0.26, 20, 10), '#eef5ff', { p: [X + 0.45, Y - H / 2 + 0.005, Z - 0.005], s: [1.1, 0.16, 0.07], rough: 0.95 }),
    ]
    // Garland along the top of the window, with warm lamps in it.
    const r = rng(21)
    for (let i = 0; i < 74; i++) {
      const f = i / 73, x = X + (f - 0.5) * (W + 0.36), y = Y + H / 2 + 0.03 - Math.sin(f * Math.PI * 2) ** 2 * 0.13
      frameParts.push(part(new THREE.ConeGeometry(0.04, 0.14, 5), r() > 0.5 ? '#1c5a38' : '#2c7a4a', { p: [x, y, Z + 0.13], r: [r() * 6, r() * 6, r() * 6], rough: 0.8 }))
      if (i % 5 === 2) frameParts.push(part(ball(0.019, 10, 8), '#ffc56e', { p: [x, y - 0.02, Z + 0.2], glow: 1.3 }))
      if (i % 12 === 5) frameParts.push(part(ball(0.04, 16, 12), '#b8172a', { p: [x, y - 0.05, Z + 0.19], rough: 0.18, metal: 0.2 }))
    }
    // Paper star lanterns, hung either side.
    for (const [x, y, c1, s] of [[-1.17, 1.72, '#ff7a2c', 1], [1.02, 1.85, '#e8364e', 0.82]] as const) {
      frameParts.push(
        part(facetStar(0.24 * s, 0.105 * s, 0.085 * s), c1, { p: [x, y, Z + 0.36], rough: 0.6, glow: 0.6 }),
        part(facetStar(0.14 * s, 0.062 * s, 0.099 * s), '#ffe08a', { p: [x, y, Z + 0.36], rough: 0.6, glow: 0.7 }),
        part(cyl(0.004, 0.004, 2, 5), '#c9a45a', { p: [x, y + 1 + 0.23 * s, Z + 0.36] }),
        ...[-1, 1].map(k => part(box(0.024 * s, 0.15 * s, 0.003, 0.001, 1), '#ff6d8f', { p: [x + k * 0.125 * s, y - 0.27 * s, Z + 0.36], glow: 0.45 })),
      )
    }
    const joinery = toy(frameParts, false), jm = toyMat.clone()
    jm.onBeforeCompile = toyMat.onBeforeCompile
    dim(jm)
    joinery.material = jm
    const curtain = canvasTexture(256, 8, c => {
      for (let i = 0; i < 256; i++) { const v = 0.5 + 0.5 * Math.sin(i / 6.2) * Math.cos(i / 17); c.fillStyle = `rgb(${78 + v * 62 | 0},${14 + v * 14 | 0},${26 + v * 18 | 0})`; c.fillRect(i, 0, 1, 8) }
    })
    const cm = dim(new THREE.MeshBasicMaterial({ map: curtain, side: THREE.DoubleSide }))
    const drapes = [-1, 1].map(s => {
      const pg = new THREE.PlaneGeometry(0.42, H + 0.75, 24, 14), p = pg.attributes.position!
      for (let i = 0; i < p.count; i++) {
        const v = p.getY(i) / (H + 0.75) + 0.5, pinch = 1 - 0.42 * Math.exp(-((v - 0.36) ** 2) * 26)
        p.setX(i, (p.getX(i) + s * 0.21) * pinch - s * 0.21)
        p.setZ(i, Math.sin(p.getX(i) * 42) * 0.02)
      }
      const m = new THREE.Mesh(pg, cm)
      m.position.set(X + s * (W / 2 + 0.24), Y + 0.02, Z + 0.16)
      return m
    })

    // Snow outside the glass.
    const n = 170, sp = new Float32Array(n * 3)
    for (let i = 0; i < n; i++) sp.set([X + (r() - 0.5) * W, r() * H, Z - 0.012], i * 3)
    const sg = new THREE.BufferGeometry()
    sg.setAttribute('position', new THREE.BufferAttribute(sp, 3))
    const outside = new THREE.Points(sg, new THREE.ShaderMaterial({
      uniforms: { uTime: U.time, uVh: U.vh, uVeil: veil }, transparent: true, depthWrite: false,
      vertexShader: `uniform float uTime, uVh; void main() { vec3 p = position; float s = fract(position.x * 91.7); p.y = ${(Y - H / 2).toFixed(3)} + mod(p.y - uTime * (0.12 + s * 0.12), ${H.toFixed(3)}); p.x += sin(uTime * 0.6 + s * 30.0) * 0.03;
        vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_PointSize = (0.012 + s * 0.016) * uVh * 0.5 * projectionMatrix[1][1] / -mv.z; gl_Position = projectionMatrix * mv; }`,
      fragmentShader: 'uniform float uVeil; void main() { gl_FragColor = vec4(1.0, 1.0, 1.0, smoothstep(0.5, 0.1, length(gl_PointCoord - 0.5)) * 0.8 * uVeil); }',
    }))
    g.add(table, rim, wall, pane, joinery, ...drapes, outside)
    return g
  }

  placeAt() { this.anchor.position.set(0, 0, 0) }
  onFrame(f: FrameFn) { this.frames.push(f) }
  afterRender(f: () => void) { this.after.push(f) }
  pause() { cancelAnimationFrame(this.raf); this.raf = 0 }
  resume() { if (!this.raf) this.start() }
  dispose() {
    this.pause()
    removeEventListener('resize', this.resize)
    this.renderer.dispose()
    this.canvas.remove()
  }
}
