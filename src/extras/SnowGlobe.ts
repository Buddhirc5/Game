import * as THREE from 'three'
import gsap from 'gsap'
import { U, ball, box, canvasTexture, cone, cyl, facetStar, part, rng, torus, toy } from '../scene/kit'
import { config } from '../app/config'

const R = 0.1

/**
 * Snow globe cinema. Tapping it lifts the globe and plays a story inside.
 * If a clip exists in public/video it plays on a curved screen; otherwise
 * the built-in puppet story runs: a sleigh over the tea hills at dusk.
 */
export class SnowGlobe extends THREE.Group {
  readonly globe = new THREE.Group()
  private story = new THREE.Group()
  private sky: THREE.MeshBasicMaterial
  private windows: THREE.MeshBasicMaterial[] = []
  private sleigh: THREE.Mesh
  private train: THREE.Mesh
  private bigStar: THREE.Mesh
  private tree: THREE.Mesh
  private flakes: THREE.Points
  private swirl = { value: 0.25 }
  private tl: gsap.core.Timeline | null = null
  private screen: THREE.Mesh | null = null
  video: HTMLVideoElement | null = null
  private clip = 0
  open = false
  private spin = { v: 1 }

  constructor() {
    super()
    const G = { rough: 0.22, metal: 0.85 }
    const base = toy([
      part(cyl(0.088, 0.102, 0.034, 40), '#7c1522', { p: [0, 0.02, 0], rough: 0.3 }),
      part(torus(0.089, 0.0055, Math.PI * 2, 8, 44), '#e8bb58', { p: [0, 0.037, 0], r: [Math.PI / 2, 0, 0], ...G }),
      part(torus(0.102, 0.0055, Math.PI * 2, 8, 44), '#e8bb58', { p: [0, 0.006, 0], r: [Math.PI / 2, 0, 0], ...G }),
      ...Array.from({ length: 10 }, (_, i) => { const a = i * 0.628; return part(facetStar(0.009, 0.004, 0.003), '#e8bb58', { p: [Math.sin(a) * 0.097, 0.021, Math.cos(a) * 0.097], r: [0.2, a, 0], ...G }) }),
    ])
    const s = this.story
    s.position.y = 0.118
    this.sky = new THREE.MeshBasicMaterial({
      side: THREE.BackSide,
      map: canvasTexture(256, 256, c => {
        const g = c.createLinearGradient(0, 0, 0, 256)
        g.addColorStop(0.1, '#101d47'); g.addColorStop(0.36, '#3c3f7d'); g.addColorStop(0.5, '#c9748a'); g.addColorStop(0.62, '#f6b77c')
        c.fillStyle = g; c.fillRect(0, 0, 256, 256)
        const r = rng(5); c.fillStyle = '#fff'
        for (let i = 0; i < 70; i++) { c.globalAlpha = 0.3 + r() * 0.7; c.fillRect(r() * 256, r() * 92, 1.4, 1.4) }
      }),
    })
    s.add(new THREE.Mesh(new THREE.SphereGeometry(R * 0.965, 32, 24), this.sky))
    // Layered tea hills.
    const hill = (x: number, z: number, r: number, h: number, c: string) => [
      part(ball(r, 28, 16), c, { p: [x, -0.062, z], s: [1, h, 0.8], rough: 0.85 }),
      ...[0.55, 0.72, 0.87].map(k => part(torus(r * Math.sqrt(1 - k * k * 0.98), 0.0011, Math.PI * 2, 4, 40), '#1a5a38', { p: [x, -0.062 + r * h * k, z], r: [Math.PI / 2, 0, 0], s: [1, 0.8, 1], rough: 0.9 })),
    ]
    s.add(toy([
      part(cyl(0.0785, 0.0785, 0.012, 40), '#f3f8ff', { p: [0, -0.066, 0], rough: 0.9 }),
      ...hill(-0.035, -0.035, 0.045, 1.25, '#3f8a56'), ...hill(0.03, -0.045, 0.04, 1.5, '#2f7a55'), ...hill(0.005, -0.02, 0.042, 0.62, '#57a05c'),
      ...[[-0.045, 0.012, 0], [-0.028, 0.022, 1], [0.05, 0.004, 2]].flatMap(([x, z, i]) => [
        part(box(0.0125, 0.011, 0.011, 0.0015), ['#f3e8cf', '#e2a06a', '#dfe7ee'][i!]!, { p: [x!, -0.054, z!], rough: 0.8 }),
        part(cone(0.0115, 0.008, 4), ['#a4152a', '#5b3524', '#1f5a3a'][i!]!, { p: [x!, -0.0445, z!], r: [0, Math.PI / 4, 0], rough: 0.6 }),
      ]),
    ], false))
    for (const [x, z] of [[-0.045, 0.0182], [-0.028, 0.0282], [0.05, 0.0102]]) {
      const m = new THREE.MeshBasicMaterial({ color: '#ffc869' }), w = new THREE.Mesh(new THREE.PlaneGeometry(0.0062, 0.0055), m)
      w.position.set(x!, -0.054, z!)
      this.windows.push(m)
      s.add(w)
    }
    this.tree = toy([
      ...[0, 1, 2, 3].map(i => part(cone(0.0165 - i * 0.0033, 0.018, 16), i % 2 ? '#1c6b41' : '#23804a', { p: [0, -0.046 + i * 0.0098, 0], rough: 0.7 })),
      ...Array.from({ length: 16 }, (_, i) => { const y = i / 16, a = i * 2.4, r = 0.0155 * (1 - y * 0.8); return part(ball(0.0014, 6, 6), ['#ffd23f', '#ff5a5a', '#7fd0ff'][i % 3]!, { p: [Math.cos(a) * r, -0.052 + y * 0.037, Math.sin(a) * r], glow: 1 }) }),
    ], false)
    this.tree.position.set(0.012, 0, 0.026)
    this.bigStar = toy([part(facetStar(0.0075, 0.0033, 0.0025), '#ffd66e', { glow: 0.8, rough: 0.3 })], false)
    this.bigStar.position.set(0.012, 0.001, 0.026)
    this.sleigh = toy([
      part(box(0.013, 0.006, 0.007, 0.002), '#b8172a', { p: [-0.006, 0, 0] }), part(ball(0.0035, 10, 8), '#b8172a', { p: [-0.006, 0.0055, 0] }),
      part(ball(0.0023, 8, 6), '#fdf8ef', { p: [-0.0055, 0.0098, 0] }),
      ...[0, 1].flatMap(i => [part(ball(0.0033, 10, 8), '#8a5530', { p: [0.0085 + i * 0.0095, 0.001, 0], s: [1.4, 0.85, 0.75] }), part(ball(0.0018, 8, 6), '#8a5530', { p: [0.0125 + i * 0.0095, 0.0042, 0] })]),
    ], false)
    this.train = toy([0, 1, 2].flatMap(i => [
      part(box(0.0125, 0.0068, 0.0065, 0.0015), '#1f56a8', { p: [-i * 0.0138, 0.004, 0], rough: 0.3 }),
      part(box(0.0085, 0.0024, 0.0068, 0.0005, 1), '#ffe2a0', { p: [-i * 0.0138, 0.005, 0], glow: 0.7 }),
    ]), false)
    s.add(this.tree, this.bigStar, this.sleigh, this.train)

    const r = rng(9), n = 170, fp = new Float32Array(n * 3)
    for (let i = 0; i < n; i++) { const a = r() * 6.283, d = Math.sqrt(r()) * R * 0.8; fp.set([Math.cos(a) * d, (r() * 2 - 1) * R * 0.75, Math.sin(a) * d], i * 3) }
    const fg = new THREE.BufferGeometry()
    fg.setAttribute('position', new THREE.BufferAttribute(fp, 3))
    this.flakes = new THREE.Points(fg, new THREE.ShaderMaterial({
      uniforms: { uTime: U.time, uVh: U.vh, uS: this.swirl }, transparent: true, depthWrite: false,
      vertexShader: `uniform float uTime, uVh, uS; void main() { vec3 p = position; float a = uTime * (0.25 + uS * 1.6) + position.y * 9.0; float c = cos(a), s = sin(a);
        p.xz = mat2(c, s, -s, c) * p.xz; p.y = mod(p.y - uTime * (0.012 + uS * 0.02) + ${(R * 0.75).toFixed(4)}, ${(R * 1.5).toFixed(4)}) - ${(R * 0.75).toFixed(4)};
        vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_PointSize = 0.0024 * length(modelMatrix[0].xyz) * uVh * 0.5 * projectionMatrix[1][1] / -mv.z; gl_Position = projectionMatrix * mv; }`,
      fragmentShader: 'void main() { float a = smoothstep(0.5, 0.2, length(gl_PointCoord - 0.5)); gl_FragColor = vec4(1.0, 1.0, 1.0, a * 0.95); }',
    }))
    s.add(this.flakes)

    const glass = new THREE.Mesh(new THREE.SphereGeometry(R, 48, 32), new THREE.ShaderMaterial({
      transparent: true, depthWrite: false,
      vertexShader: 'varying vec3 vN, vV; void main() { vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }',
      fragmentShader: `varying vec3 vN, vV; void main() { vec3 n = normalize(vN); float f = pow(1.0 - max(dot(n, normalize(vV)), 0.0), 3.0);
        float hi = smoothstep(0.93, 0.985, dot(n, normalize(vec3(-0.5, 0.62, 0.62)))); float arc = smoothstep(0.03, 0.0, abs(length(n.xy - vec2(0.04, -0.03)) - 0.86)) * smoothstep(0.2, 0.9, n.x - n.y * 0.4) * 0.45;
        gl_FragColor = vec4(vec3(0.86, 0.93, 1.0), clamp(f * 0.75 + hi * 0.7 + arc, 0.0, 0.92)); }`,
    }))
    glass.position.y = 0.118
    glass.renderOrder = 7
    this.flakes.renderOrder = 6
    this.globe.add(base, s, glass)
    this.add(this.globe)
    this.rest()
  }

  private rest() {
    this.sleigh.position.set(-0.03, 0.045, 0.02)
    this.train.position.set(0.02, -0.0595, 0.05)
    this.windows.forEach(w => w.color.set('#ffc869'))
    this.tree.scale.setScalar(1)
    this.bigStar.scale.setScalar(1)
    this.bigStar.position.y = 0.001
  }

  /** target is in this group's parent space. */
  play(target: THREE.Vector3, yaw: number, scale: number, onBeat: (n: string) => void) {
    this.open = true
    this.swirl.value = 0.25
    const g = this.globe
    const local = target.clone().sub(this.position)
    gsap.killTweensOf([g.position, g.scale, g.rotation])
    gsap.to(g.position, { x: local.x, z: local.z, duration: 1.4, ease: 'power3.inOut' })
    gsap.to(g.position, { y: local.y, duration: 1.4, ease: 'back.inOut(1.2)' })
    gsap.to(g.scale, { x: scale, y: scale, z: scale, duration: 1.4, ease: 'power3.inOut' })
    gsap.to(g.rotation, { y: yaw - this.rotation.y, duration: 1.4, ease: 'power3.inOut' })
    gsap.to(this.spin, { v: 0, duration: 0.5 })
    if (config.clips.length) this.playClip()
    else this.puppets(onBeat)
  }

  private playClip() {
    const v = document.createElement('video')
    Object.assign(v, { src: config.clips[this.clip++ % config.clips.length], muted: true, playsInline: true, loop: true })
    v.setAttribute('playsinline', '')
    this.video = v
    const t = new THREE.VideoTexture(v)
    t.colorSpace = THREE.SRGBColorSpace
    this.screen = new THREE.Mesh(new THREE.SphereGeometry(R * 0.955, 32, 24, Math.PI * 0.2, Math.PI * 0.6, Math.PI * 0.14, Math.PI * 0.72), new THREE.MeshBasicMaterial({ map: t, side: THREE.DoubleSide, toneMapped: false }))
    this.screen.position.y = 0.118
    this.screen.rotation.y = 0
    this.globe.add(this.screen)
    void v.play().catch(() => { this.dropClip(); this.puppets(() => {}) })
  }
  private dropClip() {
    this.video?.pause()
    this.video?.removeAttribute('src')
    this.video = null
    if (this.screen) {
      ;(this.screen.material as THREE.MeshBasicMaterial).map?.dispose()
      ;(this.screen.material as THREE.Material).dispose()
      this.screen.geometry.dispose()
      this.screen.removeFromParent()
      this.screen = null
    }
  }

  private puppets(beat: (n: string) => void) {
    const tl = (this.tl = gsap.timeline({ repeat: -1, repeatDelay: 1.5 }))
    const dark = new THREE.Color('#27304a'), lit = new THREE.Color('#ffc869')
    tl.call(() => { this.windows.forEach(w => w.color.copy(dark)); this.tree.scale.setScalar(0.001); this.bigStar.scale.setScalar(0.001) }, [], 0)
      .fromTo(this.swirl, { value: 0.8 }, { value: 0.1, duration: 2.5 }, 0)
      .fromTo(this.train.position, { x: -0.06, z: 0.048 }, { x: 0.075, z: 0.048, duration: 6, ease: 'sine.inOut' }, 1)
      .call(() => beat('train'), [], 1.4)
    this.windows.forEach((w, i) => {
      tl.to(w.color, { r: lit.r, g: lit.g, b: lit.b, duration: 0.3 }, 2.6 + i * 0.7).call(() => beat('window'), [], 2.6 + i * 0.7)
    })
    const s = { t: 0 }
    tl.call(() => beat('sleigh'), [], 4.6).to(s, {
      t: 1, duration: 5, ease: 'sine.inOut',
      onUpdate: () => {
        const x = -0.075 + s.t * 0.15, y = 0.02 + Math.sin(s.t * Math.PI) * 0.032
        this.sleigh.position.set(x, y, 0.028)
        this.sleigh.rotation.z = Math.cos(s.t * Math.PI) * 0.45
      },
    }, 4.6)
      .to(this.tree.scale, { x: 1, y: 1, z: 1, duration: 1, ease: 'elastic.out(1, .5)' }, 8.6)
      .call(() => beat('tree'), [], 8.6)
      .fromTo(this.bigStar.position, { y: 0.06 }, { y: 0.001, duration: 0.8, ease: 'bounce.out' }, 9.6)
      .to(this.bigStar.scale, { x: 1, y: 1, z: 1, duration: 0.3 }, 9.6)
      .call(() => beat('star'), [], 10.1)
      .to(this.swirl, { value: 1, duration: 1.2 }, 10.4)
      .to(this.swirl, { value: 0.25, duration: 2 }, 12)
  }

  close() {
    this.open = false
    this.tl?.kill()
    this.tl = null
    this.dropClip()
    const g = this.globe
    gsap.to(g.position, { x: 0, y: 0, z: 0, duration: 1.1, ease: 'power3.inOut' })
    gsap.to(g.scale, { x: 1, y: 1, z: 1, duration: 1.1, ease: 'power3.inOut' })
    gsap.to(g.rotation, { y: 0, duration: 1.1, ease: 'power3.inOut' })
    gsap.to(this.swirl, { value: 0.25, duration: 1 })
    this.spin.v = 1
    this.rest()
  }
  shake() { gsap.fromTo(this.swirl, { value: 1 }, { value: 0.25, duration: 5 }) }
}
