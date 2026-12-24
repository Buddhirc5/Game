import * as THREE from 'three'
import { U } from './kit'
import { TREE, surface } from './Tree'

export const LIGHT_MODES = ['warm', 'multi', 'twinkle', 'chase'] as const
const N = 150, TURNS = 8

// Shared by the bulbs and their halos so they always agree. Twinkle stays well under 3 Hz.
const GLSL = `
  uniform float uTime, uMode, uRun;
  vec3 pal(float i) {
    float k = mod(i, 5.0);
    if (k < 0.5) return vec3(1.0, 0.13, 0.1);
    if (k < 1.5) return vec3(1.0, 0.62, 0.12);
    if (k < 2.5) return vec3(0.15, 0.85, 0.3);
    if (k < 3.5) return vec3(0.16, 0.45, 1.0);
    return vec3(1.0, 0.25, 0.65);
  }
  vec4 lamp(float i, float h) {
    vec3 warm = vec3(1.0, 0.66, 0.26);
    vec3 c = warm; float a = 1.0;
    if (uMode > 2.5) { c = mix(warm, pal(floor(i / 6.0)), 0.75); a = 0.22 + 0.95 * pow(0.5 + 0.5 * sin(i * 0.42 - uTime * 4.0), 3.0); }
    else if (uMode > 1.5) { a = 0.3 + 0.8 * pow(0.5 + 0.5 * sin(uTime * (1.6 + fract(i * 0.37) * 2.2) + i * 2.4), 2.0); }
    else if (uMode > 0.5) { c = pal(i); a = 0.9 + 0.1 * sin(uTime * 1.5 + i); }
    float on = smoothstep(h, h + 0.02, uRun * 1.05);
    float flare = 1.0 + 1.6 * on * (1.0 - smoothstep(h + 0.02, h + 0.16, uRun * 1.05));
    return vec4(c, a * on * flare);
  }`

export class Lights extends THREE.Group {
  readonly mode = { value: 0 }
  readonly run = { value: 1 }
  private wire: THREE.Mesh
  private wireCount: number

  constructor() {
    super()
    const at = (t: number, out = 0) => {
      const y = THREE.MathUtils.lerp(TREE.base + 0.04, TREE.top - 0.05, t)
      const a = t * TURNS * Math.PI * 2 + Math.sin(t * 90) * 0.03
      const r = surface(y) + out + Math.sin(a * 5) * 0.012
      return new THREE.Vector3(Math.cos(a) * r, y + Math.sin(a * 3.1) * 0.014, Math.sin(a) * r)
    }
    // Even spacing along the string, so the base is not sparse and the top not crowded.
    const pts: THREE.Vector3[] = []
    for (let i = 0; i <= 900; i++) pts.push(at(i / 900))
    const len = [0]
    for (let i = 1; i < pts.length; i++) len.push(len[i - 1]! + pts[i]!.distanceTo(pts[i - 1]!))
    const total = len.at(-1)!
    const pos = new Float32Array(N * 3), idx = new Float32Array(N), h = new Float32Array(N)
    for (let i = 0, j = 0; i < N; i++) {
      const d = ((i + 0.5) / N) * total
      while (len[j]! < d) j++
      pts[j]!.toArray(pos, i * 3)
      idx[i] = i
      h[i] = i / N
    }
    const uniforms = { uTime: U.time, uVh: U.vh, uMode: this.mode, uRun: this.run }

    const bulb = new THREE.InstancedBufferGeometry()
    const s = new THREE.SphereGeometry(0.0095, 10, 8)
    s.scale(1, 1.25, 1)
    bulb.index = s.index
    bulb.setAttribute('position', s.attributes.position!)
    bulb.setAttribute('normal', s.attributes.normal!)
    bulb.setAttribute('aPos', new THREE.InstancedBufferAttribute(pos, 3))
    bulb.setAttribute('aI', new THREE.InstancedBufferAttribute(idx, 1))
    bulb.setAttribute('aH', new THREE.InstancedBufferAttribute(h, 1))
    bulb.instanceCount = N
    const bulbs = new THREE.Mesh(bulb, new THREE.ShaderMaterial({
      uniforms,
      vertexShader: `attribute vec3 aPos; attribute float aI, aH; varying vec4 vL; varying float vF; ${GLSL}
        void main() { vL = lamp(aI, aH); vec4 mv = modelViewMatrix * vec4(position + aPos, 1.0);
          vF = pow(max(dot(normalize(normalMatrix * normal), normalize(-mv.xyz)), 0.0), 1.5); gl_Position = projectionMatrix * mv; }`,
      fragmentShader: `varying vec4 vL; varying float vF;
        void main() { vec3 off = vL.rgb * 0.3 + 0.05; vec3 lit = mix(vL.rgb, vec3(1.0, 0.97, 0.9), vF * 0.75);
          gl_FragColor = vec4(mix(off, lit, clamp(vL.a, 0.0, 1.0)), 1.0); 
          #include <colorspace_fragment>
        }`,
    }))
    bulbs.frustumCulled = false

    const hg = new THREE.BufferGeometry()
    hg.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    hg.setAttribute('aI', new THREE.BufferAttribute(idx, 1))
    hg.setAttribute('aH', new THREE.BufferAttribute(h, 1))
    const halos = new THREE.Points(hg, new THREE.ShaderMaterial({
      uniforms, transparent: true, depthWrite: false,
      blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
      vertexShader: `attribute float aI, aH; uniform float uVh; varying vec4 vL; ${GLSL}
        void main() { vL = lamp(aI, aH); vec4 mv = modelViewMatrix * vec4(position, 1.0);
          float sc = length(modelMatrix[0].xyz); mv.z += 0.03 * sc;
          gl_PointSize = 0.13 * sc * uVh * 0.5 * projectionMatrix[1][1] / -mv.z; gl_Position = projectionMatrix * mv; }`,
      fragmentShader: `varying vec4 vL;
        void main() { float d = length(gl_PointCoord - 0.5) * 2.0; float g = max(0.0, 1.0 - d);
          float a = (pow(g, 3.0) * 0.8 + pow(g, 9.0)) * vL.a; if (a < 0.004) discard;
          gl_FragColor = vec4(vL.rgb * a, a * 0.22); }`,
    }))
    halos.frustumCulled = false
    halos.renderOrder = 5

    const curve = new THREE.CatmullRomCurve3(pts.filter((_, i) => i % 3 === 0))
    const wg = new THREE.TubeGeometry(curve, 700, 0.0022, 3)
    this.wire = new THREE.Mesh(wg, new THREE.MeshStandardMaterial({ color: '#0a2415', roughness: 0.6 }))
    this.wireCount = wg.index!.count
    this.add(bulbs, halos, this.wire)
  }

  setRun(v: number) {
    this.run.value = v
    this.wire.geometry.setDrawRange(0, Math.floor((this.wireCount * Math.min(1, v * 1.05)) / 18) * 18)
    this.visible = v > 0
  }

  next() {
    this.mode.value = (this.mode.value + 1) % LIGHT_MODES.length
    return this.mode.value
  }
}
