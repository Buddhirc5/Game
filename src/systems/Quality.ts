import * as THREE from 'three'
import type { Stage } from '../stage/Stage'
import type { ChristmasScene } from '../scene/ChristmasScene'
import { params } from '../app/config'

/** Largest pixel ratio, frames between shadow updates, and shadow map size, from best looking to fastest. */
const TIERS = [
  { ratio: 2, shadow: 1, map: 1024 },
  { ratio: 1.5, shadow: 2, map: 1024 },
  { ratio: 1.2, shadow: 4, map: 512 },
  { ratio: 0.9, shadow: 6, map: 512 },
]
const named = ['high', 'mid', 'low'].indexOf(params.get('q') ?? '')

/** Where to start. Most budget Android phones have eight cores, so the graphics chip and memory say more. */
export function startTier(r: THREE.WebGLRenderer, android: boolean) {
  if (named >= 0) return named
  if (!android) return 0
  const gl = r.getContext(), x = gl.getExtension('WEBGL_debug_renderer_info')
  const gpu = String(gl.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : gl.RENDERER))
  const slow = /Mali-(4\d\d|T\d|G3\d|G5[1-8])\b|Adreno\D*([1-5]\d\d|6[01]\d)\b|PowerVR|IMG|VideoCore/i.test(gpu)
  const memory = (navigator as unknown as { deviceMemory?: number }).deviceMemory ?? 8
  return slow || memory <= 4 || (navigator.hardwareConcurrency ?? 8) <= 4 ? 2 : 1
}

/** Watches the real frame rate and steps down as soon as the phone cannot keep up. */
export class Quality {
  readonly locked = named >= 0
  fps = 60
  private n = 0
  private sum = 0
  private bad = 0
  private count = 0
  private last = 0
  private settle = 1.5
  /** Frame rate before the last step down. Zero when there is nothing to compare. */
  private before = 0
  private capped = false

  constructor(private scene: ChristmasScene, public tier: number) {}

  apply(stage: Stage) {
    const q = TIERS[this.tier]!, sh = this.scene.sun.shadow
    stage.setPixelRatio(q.ratio)
    if (sh.mapSize.x !== q.map) { sh.mapSize.set(q.map, q.map); sh.map?.dispose(); sh.map = null }
    stage.renderer.shadowMap.autoUpdate = false
    stage.renderer.shadowMap.needsUpdate = true
    this.settle = 1
    this.n = this.sum = this.bad = 0
  }
  /** Shadow maps belong to one renderer, so drop them when moving between stages. */
  moved(stage: Stage) { this.before = 0; this.capped = false; const s = this.scene.sun.shadow; s.map?.dispose(); s.map = null; this.apply(stage) }

  frame(stage: Stage) {
    const now = performance.now(), dt = (now - this.last) / 1000
    this.last = now
    if (this.count++ % TIERS[this.tier]!.shadow === 0) stage.renderer.shadowMap.needsUpdate = true
    // One long gap is the app loading something or coming back from another tab.
    if (dt > 0.3) return
    if (this.settle > 0) { this.settle -= dt; return }
    this.n++
    this.sum += dt
    if (this.sum < 1.2) return
    this.fps = this.n / this.sum
    this.n = this.sum = 0
    if (this.locked || this.capped) return
    if (this.before) {
      // No faster? Then something else sets the pace, such as low power mode. Take the better picture back.
      const helped = this.fps > this.before * 1.12
      this.before = 0
      if (!helped && this.fps > 26) { this.capped = true; this.tier--; this.apply(stage); return }
    }
    // In AR the phone's camera often runs at 30 frames a second, so 30 is as good as it gets there.
    this.bad = this.fps < (stage.kind === 'ar' ? 25 : 46) ? this.bad + 1 : 0
    if (this.bad >= 2 && this.tier < TIERS.length - 1) { const was = this.fps; this.tier++; this.apply(stage); this.before = was }
  }
}
