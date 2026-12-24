import * as THREE from 'three'
import { U, facetStar, part, toy, tube } from './kit'
import { TREE } from './Tree'
import { config } from '../app/config'

/** Seven-segment style digits, drawn as rounded golden tubes. */
function digits(text: string) {
  const w = 0.045, h = 0.085, r = 0.0085
  const P: Record<string, [number, number, number]> = { tl: [0, h, 0], tr: [w, h, 0], ml: [0, h / 2, 0], mr: [w, h / 2, 0], bl: [0, 0, 0], br: [w, 0, 0] }
  const S: Record<string, string[][]> = {
    '2': [['tl', 'tr', 'mr', 'ml', 'bl', 'br']], '0': [['tl', 'tr', 'mr', 'br', 'bl', 'ml', 'tl']], '7': [['tl', 'tr', 'mr', 'br']],
  }
  const out: THREE.BufferGeometry[] = []
  ;[...text].forEach((d, i) => {
    const ox = (i - (text.length - 1) / 2) * 0.072 - w / 2
    for (const path of S[d]!) for (let k = 1; k < path.length; k++) {
      const a = P[path[k - 1]!]!, b = P[path[k]!]!
      out.push(part(tube([[a[0] + ox, a[1], 0], [b[0] + ox, b[1], 0]], r, 1), '#ffd98a', { rough: 0.2, metal: 0.6, glow: 0.35 }))
      for (const q of [a, b]) out.push(part(new THREE.SphereGeometry(r, 8, 6), '#ffd98a', { p: [q[0] + ox, q[1], 0], rough: 0.2, metal: 0.6, glow: 0.35 }))
    }
  })
  return out
}

export class Star extends THREE.Group {
  private body: THREE.Mesh
  private glow: THREE.Mesh
  readonly home = new THREE.Vector3(0, TREE.top + 0.075, 0)

  constructor() {
    super()
    this.body = config.theme === 'newyear'
      ? toy(digits('2027').map(g => g.translate(0, -0.045, 0)))
      : toy([part(facetStar(0.092, 0.042, 0.03), '#ffc94f', { rough: 0.22, metal: 0.55, glow: 0.45 })])
    this.glow = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.62), new THREE.ShaderMaterial({
      uniforms: { uTime: U.time }, transparent: true, depthWrite: false,
      blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
      vertexShader: `varying vec2 vUv; void main() { vUv = uv - 0.5; vec4 c = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0);
        float s = length(modelMatrix[0].xyz); c.xy += position.xy * s; c.z -= 0.06 * s; gl_Position = projectionMatrix * c; }`,
      fragmentShader: `varying vec2 vUv; uniform float uTime; void main() { float d = length(vUv) * 2.0; float an = atan(vUv.y, vUv.x);
        float rays = 0.72 + 0.28 * sin(an * 10.0 + uTime * 0.5) * sin(an * 6.0 - uTime * 0.35);
        float a = pow(max(0.0, 1.0 - d), 2.6) * rays * 0.8; gl_FragColor = vec4(vec3(1.0, 0.76, 0.34) * a, a * 0.25); }`,
    }))
    this.glow.renderOrder = 5
    this.glow.frustumCulled = false
    this.add(this.glow, this.body)
    this.position.copy(this.home)
  }

  update(t: number) {
    this.body.rotation.y = config.theme === 'newyear' ? Math.sin(t * 0.6) * 0.25 : Math.sin(t * 0.7) * 0.5
  }
}
