import type * as THREE from 'three'

export type FrameFn = (dt: number, t: number) => void

/** What the app needs from either AR or the 3D room. The scene never sees more than this. */
export interface Stage {
  readonly kind: 'ar' | 'room'
  readonly canvas: HTMLCanvasElement
  readonly scene: THREE.Scene
  readonly camera: THREE.PerspectiveCamera
  readonly renderer: THREE.WebGLRenderer
  readonly anchor: THREE.Group
  placeAt(p: THREE.Vector3, yaw: number): void
  onFrame(f: FrameFn): void
  /** Runs once, straight after the next frame is drawn, while its pixels are still readable. */
  afterRender(f: () => void): void
  setPixelRatio(r: number): void
  pause(): void
  resume(): void
  dispose(): void
}
