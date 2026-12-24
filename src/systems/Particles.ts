import * as THREE from 'three'
import { U } from '../scene/kit'

const MAX = 900
type Opts = {
  color?: string | string[]
  speed?: number
  up?: number
  gravity?: number
  life?: number
  size?: number
  spread?: number
  drag?: number
  /** 0 glows, 1 is a solid paper square, 2 is soft smoke. */
  kind?: 0 | 1 | 2
}
const c = new THREE.Color()

/** One pooled cloud for sparks, confetti and smoke. One draw call. */
export class Particles extends THREE.Points {
  private vel = new Float32Array(MAX * 3)
  private life = new Float32Array(MAX)
  private span = new Float32Array(MAX).fill(1)
  private grav = new Float32Array(MAX)
  private drag = new Float32Array(MAX)
  private next = 0
  private pos: Float32Array
  private col = new Float32Array(MAX * 3)
  private meta = new Float32Array(MAX * 3)

  constructor() {
    const g = new THREE.BufferGeometry()
    const pos = new Float32Array(MAX * 3)
    super(g, new THREE.ShaderMaterial({
      uniforms: { uVh: U.vh, uTime: U.time }, transparent: true, depthWrite: false,
      blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
      vertexShader: `attribute vec3 aCol, aMeta; uniform float uVh; varying vec3 vC; varying vec2 vM; varying float vR;
        void main() { vC = aCol; vM = aMeta.yz; vR = position.y * 40.0 + position.x * 30.0;
          vec4 mv = modelViewMatrix * vec4(position, 1.0); float sc = length(modelMatrix[0].xyz);
          float grow = aMeta.z > 1.5 ? 2.2 - aMeta.y * 1.4 : 1.0;
          gl_PointSize = aMeta.y <= 0.0 ? 0.0 : aMeta.x * grow * sc * uVh * 0.5 * projectionMatrix[1][1] / -mv.z;
          gl_Position = projectionMatrix * mv; }`,
      fragmentShader: `varying vec3 vC; varying vec2 vM; varying float vR;
        void main() { if (vM.x <= 0.0) discard; vec2 p = gl_PointCoord - 0.5; float a;
          if (vM.y > 1.5) { a = smoothstep(0.5, 0.0, length(p)) * vM.x * 0.55; gl_FragColor = vec4(vC * a, a); }
          else if (vM.y > 0.5) { float s = sin(vR), k = cos(vR); p = mat2(k, -s, s, k) * p; p.y *= 1.4 + 1.6 * abs(sin(vR * 0.7));
            if (max(abs(p.x), abs(p.y)) > 0.34) discard; a = min(1.0, vM.x * 4.0); gl_FragColor = vec4(vC * (0.75 + 0.35 * abs(s)) * a, a); }
          else { float g = max(0.0, 1.0 - length(p) * 2.0); a = (pow(g, 2.5) + pow(g, 8.0)) * vM.x; gl_FragColor = vec4(vC * a, a * 0.3); }
          #include <colorspace_fragment>
        }`,
    }))
    this.pos = pos
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage))
    g.setAttribute('aCol', new THREE.BufferAttribute(this.col, 3).setUsage(THREE.DynamicDrawUsage))
    g.setAttribute('aMeta', new THREE.BufferAttribute(this.meta, 3).setUsage(THREE.DynamicDrawUsage))
    this.frustumCulled = false
    this.renderOrder = 6
  }

  burst(p: { x: number; y: number; z: number }, n: number, o: Opts = {}) {
    const cols = [o.color ?? '#ffcf6b'].flat()
    for (let k = 0; k < n; k++) {
      const i = this.next
      this.next = (this.next + 1) % MAX
      const a = Math.random() * Math.PI * 2, z = Math.random() * 2 - 1, r = Math.sqrt(1 - z * z)
      const sp = (o.speed ?? 0.6) * (0.35 + Math.random() * 0.65), j = o.spread ?? 0.02
      this.pos[i * 3] = p.x + (Math.random() - 0.5) * j
      this.pos[i * 3 + 1] = p.y + (Math.random() - 0.5) * j
      this.pos[i * 3 + 2] = p.z + (Math.random() - 0.5) * j
      this.vel[i * 3] = Math.cos(a) * r * sp
      this.vel[i * 3 + 1] = z * sp + (o.up ?? 0)
      this.vel[i * 3 + 2] = Math.sin(a) * r * sp
      c.set(cols[(Math.random() * cols.length) | 0]!).toArray(this.col, i * 3)
      this.span[i] = (o.life ?? 1.2) * (0.6 + Math.random() * 0.4)
      this.life[i] = 1
      this.grav[i] = o.gravity ?? 0.7
      this.drag[i] = o.drag ?? 1.2
      this.meta[i * 3] = (o.size ?? 0.03) * (0.6 + Math.random() * 0.7)
      this.meta[i * 3 + 2] = o.kind ?? 0
    }
    this.geometry.attributes.aCol!.needsUpdate = true
  }

  confetti(p: { x: number; y: number; z: number }, n = 90) {
    this.burst(p, n, { kind: 1, speed: 0.55, up: 0.75, gravity: 0.85, life: 2.6, size: 0.028, drag: 1.5, color: ['#c8202f', '#f0b73f', '#1f8a4c', '#ffffff', '#3f7de0', '#ff8fa8'] })
  }

  update(dt: number) {
    let live = false
    for (let i = 0; i < MAX; i++) {
      if (this.life[i]! <= 0) continue
      live = true
      this.life[i]! -= dt / this.span[i]!
      const d = Math.exp(-this.drag[i]! * dt)
      this.vel[i * 3]! *= d
      this.vel[i * 3 + 1] = this.vel[i * 3 + 1]! * d - this.grav[i]! * dt
      this.vel[i * 3 + 2]! *= d
      this.pos[i * 3]! += this.vel[i * 3]! * dt
      this.pos[i * 3 + 1] = Math.max(0.006, this.pos[i * 3 + 1]! + this.vel[i * 3 + 1]! * dt)
      this.pos[i * 3 + 2]! += this.vel[i * 3 + 2]! * dt
      this.meta[i * 3 + 1] = Math.max(0, this.life[i]!)
    }
    this.visible = live
    if (live) {
      this.geometry.attributes.position!.needsUpdate = true
      this.geometry.attributes.aMeta!.needsUpdate = true
    }
  }
}
