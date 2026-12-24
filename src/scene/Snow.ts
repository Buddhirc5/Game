import * as THREE from 'three'
import gsap from 'gsap'
import { U, rng } from './kit'

/** Falling snow in three depth layers, plus the drift it leaves on the table. */
export class Snow extends THREE.Group {
  private density = { value: 0 }
  private gust = { value: 0 }
  private cover = { value: 0 }
  level = 0

  constructor(count = 1100, radius = 1.25, height = 2) {
    super()
    const N = count, r = rng(3), pos = new Float32Array(N * 3), seed = new Float32Array(N * 3)
    for (let i = 0; i < N; i++) {
      const a = r() * Math.PI * 2, d = Math.sqrt(r()) * radius
      pos.set([Math.cos(a) * d, r() * height, Math.sin(a) * d], i * 3)
      seed.set([r(), i % 3, i / N], i * 3)
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    g.setAttribute('aS', new THREE.BufferAttribute(seed, 3))
    const pts = new THREE.Points(g, new THREE.ShaderMaterial({
      uniforms: { uTime: U.time, uVh: U.vh, uD: this.density, uG: this.gust, uH: { value: height } },
      transparent: true, depthWrite: false,
      vertexShader: `attribute vec3 aS; uniform float uTime, uVh, uD, uG, uH; varying float vA;
        void main() { vec3 p = position; float t = uTime * (0.1 + aS.x * 0.07 + aS.y * 0.035);
          p.y = mod(p.y - t, uH);
          p.x += sin(uTime * 0.7 + aS.x * 40.0) * 0.05 + uG * sin(uTime * 5.0 + p.y * 5.0) * 0.28;
          p.z += cos(uTime * 0.6 + aS.x * 60.0) * 0.05 + uG * cos(uTime * 4.4 + p.y * 4.0) * 0.28;
          vA = smoothstep(0.0, 0.12, p.y) * (1.0 - smoothstep(uH * 0.8, uH, p.y)) * step(aS.z, uD) * (0.55 + aS.y * 0.2);
          vec4 mv = modelViewMatrix * vec4(p, 1.0); float sc = length(modelMatrix[0].xyz);
          gl_PointSize = vA <= 0.0 ? 0.0 : (0.010 + aS.y * 0.0065) * sc * uVh * 0.5 * projectionMatrix[1][1] / -mv.z;
          gl_Position = projectionMatrix * mv; }`,
      fragmentShader: `varying float vA; void main() { float a = smoothstep(0.5, 0.18, length(gl_PointCoord - 0.5)) * vA;
          if (a < 0.01) discard; gl_FragColor = vec4(1.0, 1.0, 1.0, a); }`,
    }))
    pts.frustumCulled = false
    pts.renderOrder = 4

    const drift = new THREE.Mesh(
      new THREE.CircleGeometry(1.08, 64).rotateX(-Math.PI / 2),
      new THREE.MeshStandardMaterial({ color: '#f5f9ff', roughness: 0.95, transparent: true, depthWrite: false }),
    )
    ;(drift.material as THREE.MeshStandardMaterial).onBeforeCompile = sh => {
      sh.uniforms.uC = this.cover
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvP = position.xz;')
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', `#include <common>
          varying vec2 vP; uniform float uC;
          float h2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
          float ns(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
            return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }`)
        .replace('#include <color_fragment>', `
          float n = ns(vP * 5.0) * 0.55 + ns(vP * 14.0) * 0.3 + ns(vP * 60.0) * 0.15;
          float e = 1.0 - smoothstep(0.35, 1.05, length(vP));
          float m = smoothstep(0.62, 0.86, n * 0.55 + e * 0.55 + uC * 0.62 - 0.3) * step(0.01, uC);
          diffuseColor.a = m * 0.94 * (1.0 - smoothstep(0.92, 1.06, length(vP)));
          diffuseColor.rgb *= 0.9 + 0.12 * ns(vP * 90.0);`)
    }
    drift.position.y = 0.003
    drift.receiveShadow = true
    drift.renderOrder = 1
    this.add(pts, drift)
  }

  /** 0 off, 1 light, 2 heavy. */
  set(level: number, instant = false) {
    this.level = level
    const d = [0, 0.38, 1][level]!, c = [0, 0.55, 1][level]!
    gsap.to(this.density, { value: d, duration: instant ? 0 : 1.5, overwrite: true })
    gsap.to(this.cover, { value: c, duration: instant ? 0 : level ? 24 : 4, ease: 'none', overwrite: true })
  }

  flurry() {
    gsap.timeline().to(this.gust, { value: 1, duration: 0.5 }).to(this.gust, { value: 0, duration: 3.5, ease: 'power2.out' })
    gsap.timeline().to(this.density, { value: 1, duration: 0.3, overwrite: true }).to(this.density, { value: [0, 0.38, 1][this.level]!, duration: 4 }, 4)
  }
}
