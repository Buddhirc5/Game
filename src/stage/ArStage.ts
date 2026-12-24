import * as THREE from 'three'
import { config } from '../app/config'
import { U, canvasTexture } from '../scene/kit'
import { softEnvironment } from './RoomStage'
import type { FrameFn, Stage } from './Stage'

// The parts of the 8th Wall engine this app uses, as found in @8thwall/engine-binary 1.0.0.
type Status = { status: 'requesting' | 'hasStream' | 'hasVideo' | 'failed'; reason?: string }
type Reality = { trackingStatus?: string; trackingReason?: string }
type Module = {
  name: string
  onStart?(a: { canvas: HTMLCanvasElement }): void
  onUpdate?(a: { processCpuResult: { reality?: Reality } }): void
  onRender?(): void
  onCameraStatusChange?(s: Status): void
  onException?(e: unknown): void
}
type XR8 = {
  run(o: object): void
  stop(): void
  pause(): void
  resume(): void
  addCameraPipelineModules(m: unknown[]): void
  clearCameraPipelineModules(): void
  GlTextureRenderer: { pipelineModule(): unknown }
  Threejs: { pipelineModule(): unknown; xrScene(): { scene: THREE.Scene; camera: THREE.PerspectiveCamera; renderer: THREE.WebGLRenderer } }
  XrController: {
    pipelineModule(): unknown
    configure(o: object): void
    recenter(): void
    updateCameraProjectionMatrix(o: object): void
  }
  XrDevice: { isDeviceBrowserCompatible(o?: object): boolean }
  XrConfig: { camera(): { BACK: string }; device(): { ANY: string; MOBILE: string } }
}
declare global { interface Window { XR8?: XR8; THREE?: unknown } }

// One scene unit is about 32 cm, so a 1.32-unit tree stands roughly 42 cm tall when
// the phone starts about half a metre above the table.
const START_HEIGHT = 1.6

let loading: Promise<XR8> | null = null

/** Downloads the engine with real progress, then starts it. Safe to call more than once. */
export function loadEngine(progress: (f: number) => void = () => {}): Promise<XR8> {
  listeners.add(progress)
  return (loading ??= (async () => {
    let got = 0
    // Fills the browser cache and measures the download; the engine then loads from cache.
    await Promise.all(['xr.js', 'xr-slam.js'].map(async f => {
      const r = await fetch(`/external/xr/${f}`)
      if (!r.ok || !r.body) throw new Error('engine')
      const rd = r.body.getReader()
      for (;;) {
        const { done, value } = await rd.read()
        if (done) break
        got += value.length
        listeners.forEach(l => l(Math.min(1, got / config.engineBytes)))
      }
    }))
    // The engine's three.js module reads these from window.THREE.
    window.THREE = {
      REVISION: THREE.REVISION, Scene: THREE.Scene, PerspectiveCamera: THREE.PerspectiveCamera, WebGLRenderer: THREE.WebGLRenderer,
      WebGLRenderTarget: THREE.WebGLRenderTarget, Texture: THREE.Texture, Group: THREE.Group, Mesh: THREE.Mesh, Matrix4: THREE.Matrix4,
      Vector3: THREE.Vector3, Quaternion: THREE.Quaternion, Euler: THREE.Euler, Color: THREE.Color, BufferGeometry: THREE.BufferGeometry, BufferAttribute: THREE.BufferAttribute,
    }
    return new Promise<XR8>((ok, no) => {
      if (window.XR8) return ok(window.XR8)
      addEventListener('xrloaded', () => ok(window.XR8!), { once: true })
      const s = document.createElement('script')
      s.src = '/external/xr/xr.js'
      s.async = true
      s.dataset.preloadChunks = 'slam'
      s.onerror = () => no(new Error('engine'))
      document.head.append(s)
    })
  })().catch(e => { loading = null; throw e }))
}
const listeners = new Set<(f: number) => void>()

/** iOS only grants motion access when asked directly from a tap. */
export async function askForMotion() {
  type Ask = { requestPermission?: () => Promise<string> }
  for (const E of [window.DeviceMotionEvent, window.DeviceOrientationEvent] as unknown as (Ask | undefined)[]) {
    if (E?.requestPermission) { try { if ((await E.requestPermission()) !== 'granted') return false } catch { return false } }
  }
  return true
}

export class ArStage implements Stage {
  readonly kind = 'ar'
  scene!: THREE.Scene
  camera!: THREE.PerspectiveCamera
  renderer!: THREE.WebGLRenderer
  readonly anchor = new THREE.Group()
  private xr!: XR8
  private frames: FrameFn[] = []
  private after: (() => void)[] = []
  private last = performance.now()
  private clock = 0
  private ratio = 2
  private ray = new THREE.Raycaster()
  private ground = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0)
  private ring: THREE.Mesh | null = null
  private aim = new THREE.Vector3(0, 0, -1.4)
  private steady = 0
  tracking = ''
  /** True once the ring sits on a usable, steady surface. */
  ready = false
  placed = false
  onReady?: (r: boolean) => void

  constructor(readonly canvas: HTMLCanvasElement) {}

  private fit = () => {
    const r = Math.min(devicePixelRatio, this.ratio)
    this.canvas.width = Math.round(innerWidth * r)
    this.canvas.height = Math.round(innerHeight * r)
    U.vh.value = this.canvas.height
  }
  setPixelRatio(r: number) { this.ratio = r; this.fit() }

  /** Resolves when camera frames are arriving; rejects with a short reason. */
  async start(xr: XR8) {
    this.xr = xr
    if (!xr.XrDevice.isDeviceBrowserCompatible({ allowedDevices: xr.XrConfig.device().MOBILE })) throw new Error('unsupported')
    this.fit()
    addEventListener('resize', this.fit)
    addEventListener('orientationchange', this.fit)
    xr.XrController.configure({ scale: 'responsive', enableLighting: false, disableWorldTracking: false })
    await new Promise<void>((ok, no) => {
      let started = false, video = false
      const check = () => { if (started && video) ok() }
      const mine: Module = {
        name: 'christmas',
        onStart: () => {
          const s = xr.Threejs.xrScene()
          this.scene = s.scene
          this.camera = s.camera
          this.renderer = s.renderer
          s.renderer.toneMapping = THREE.NeutralToneMapping
          s.renderer.shadowMap.enabled = true
          s.renderer.shadowMap.type = THREE.PCFSoftShadowMap
          s.scene.environment = softEnvironment(s.renderer)
          s.scene.environmentIntensity = 0.8
          s.camera.position.set(0, START_HEIGHT, 0)
          s.camera.rotation.set(-0.7, 0, 0)
          s.camera.updateMatrixWorld()
          xr.XrController.updateCameraProjectionMatrix({ origin: s.camera.position, facing: s.camera.quaternion })
          s.scene.add(this.anchor)
          this.anchor.visible = false
          this.makeRing()
          started = true
          check()
        },
        onUpdate: ({ processCpuResult: { reality } }) => {
          if (reality) this.tracking = reality.trackingStatus ?? ''
          const now = performance.now(), dt = Math.min(0.05, (now - this.last) / 1000)
          this.last = now
          this.clock += dt
          this.camera.updateMatrixWorld()
          if (!this.placed) this.seek(dt)
          for (const f of this.frames) f(dt, this.clock)
        },
        onRender: () => { const a = this.after; this.after = []; a.forEach(f => f()) },
        onCameraStatusChange: s => {
          if (s.status === 'failed') no(new Error(s.reason === 'DENY_CAMERA' ? 'denied' : 'camera'))
          if (s.status === 'hasVideo') { video = true; check() }
        },
        onException: () => no(new Error('engine')),
      }
      xr.clearCameraPipelineModules()
      xr.addCameraPipelineModules([xr.GlTextureRenderer.pipelineModule(), xr.Threejs.pipelineModule(), xr.XrController.pipelineModule(), mine])
      xr.run({ canvas: this.canvas, allowedDevices: xr.XrConfig.device().MOBILE, cameraConfig: { direction: xr.XrConfig.camera().BACK } })
    })
  }

  private makeRing() {
    const map = canvasTexture(512, 512, c => {
      c.translate(256, 256)
      c.lineCap = 'round'
      for (const [blur, w, al] of [[26, 9, 0.55], [0, 5, 1]] as const) {
        c.shadowColor = '#ffd27a'; c.shadowBlur = blur; c.strokeStyle = `rgba(255,244,214,${al})`; c.lineWidth = w
        c.beginPath(); c.arc(0, 0, 212, 0, 7); c.stroke()
        for (let i = 0; i < 6; i++) {
          c.save(); c.rotate((i * Math.PI) / 3)
          c.beginPath(); c.moveTo(0, 26); c.lineTo(0, 176)
          for (const [y, l] of [[78, 32], [118, 42], [152, 24]] as const) { c.moveTo(0, y); c.lineTo(-l, y + l * 0.72); c.moveTo(0, y); c.lineTo(l, y + l * 0.72) }
          c.stroke(); c.restore()
        }
      }
    })
    this.ring = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, toneMapped: false }))
    this.ring.visible = false
    this.scene.add(this.ring)
  }

  private seek(dt: number) {
    const ring = this.ring
    if (!ring) return
    const p = this.groundAt(0, -0.12)
    const usable = !!p && this.tracking !== 'LIMITED' && p.distanceTo(this.camera.position) < 5 && this.camera.position.y > 0.25
    this.steady = usable ? Math.min(1, this.steady + dt / 0.7) : Math.max(0, this.steady - dt * 2)
    if (p) this.aim.lerp(p, 1 - Math.exp(-dt * 11))
    ring.visible = this.steady > 0.05
    ring.position.copy(this.aim).setY(0.004)
    ring.rotation.y += dt * 0.5
    ring.scale.setScalar((0.5 + 0.5 * this.steady) * (1.02 + Math.sin(this.clock * 3) * 0.03))
    ;(ring.material as THREE.MeshBasicMaterial).opacity = this.steady
    const ready = this.steady >= 1
    if (ready !== this.ready && (ready || this.steady < 0.3)) { this.ready = ready; this.onReady?.(ready) }
  }

  /** Where a screen point (NDC) meets the table. */
  groundAt(x: number, y: number) {
    this.ray.setFromCamera(new THREE.Vector2(x, y), this.camera)
    return this.ray.ray.intersectPlane(this.ground, new THREE.Vector3())
  }

  placeAt(p: THREE.Vector3, yaw: number) {
    this.anchor.position.copy(p).setY(0)
    this.anchor.rotation.y = yaw
    this.anchor.scale.setScalar(1)
    this.anchor.visible = true
    this.placed = true
    if (this.ring) this.ring.visible = false
  }
  place() {
    const p = this.aim.clone().setY(0)
    this.placeAt(p, Math.atan2(this.camera.position.x - p.x, this.camera.position.z - p.z))
  }
  /** Go back to choosing a spot. */
  unplace() {
    this.placed = this.ready = false
    this.steady = 0
    this.anchor.visible = false
  }

  onFrame(f: FrameFn) { this.frames.push(f) }
  afterRender(f: () => void) { this.after.push(f) }
  pause() { this.xr.pause() }
  resume() { this.last = performance.now(); this.xr.resume() }
  dispose() {
    removeEventListener('resize', this.fit)
    removeEventListener('orientationchange', this.fit)
    try { this.xr?.stop(); this.xr?.clearCameraPipelineModules() } catch { /* never started */ }
    this.anchor.clear()
  }
}
