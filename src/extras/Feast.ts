import * as THREE from 'three'
import gsap from 'gsap'
import { U, ball, box, cone, cyl, lathe, part, torus, toy } from '../scene/kit'

/** Christmas cake, breudher and two candles on a wooden board. */
export class Feast extends THREE.Group {
  private flames: THREE.Mesh[] = []
  lit = false

  constructor() {
    super()
    const plate = { rough: 0.2 }
    this.add(toy([
      part(box(0.31, 0.012, 0.17, 0.006), '#8a5530', { p: [0, 0.007, 0], rough: 0.6 }),
      // Iced cake with a slice of fruit showing and a gold board under it.
      part(cyl(0.062, 0.062, 0.005, 40), '#e8bb58', { p: [-0.07, 0.016, 0], rough: 0.25, metal: 0.8 }),
      part(cyl(0.052, 0.054, 0.044, 40), '#fffaf2', { p: [-0.07, 0.04, 0], rough: 0.55 }),
      part(torus(0.0525, 0.0055, Math.PI * 2, 8, 40), '#b8172a', { p: [-0.07, 0.029, 0], r: [Math.PI / 2, 0, 0], rough: 0.4 }),
      ...Array.from({ length: 14 }, (_, i) => part(ball(0.0062, 10, 8), '#fffaf2', { p: [-0.07 + Math.cos(i * 0.449) * 0.047, 0.063, Math.sin(i * 0.449) * 0.047], rough: 0.5 })),
      ...[0, 1, 2].map(i => part(ball(0.0062, 10, 8), '#c4141f', { p: [-0.07 + Math.cos(i * 2.09) * 0.008, 0.066, Math.sin(i * 2.09) * 0.008], rough: 0.15 })),
      ...[0, 1].map(i => part(ball(0.013, 12, 8), '#23804a', { p: [-0.07 + (i ? 0.02 : -0.02), 0.064, 0.002], r: [0, i ? 0.4 : -0.4, 0], s: [1.2, 0.3, 0.55], rough: 0.4 })),
      // Breudher: a fluted ring of golden brown.
      part(lathe([[0.001, 0], [0.056, 0], [0.062, 0.005], [0.058, 0.008], [0.001, 0.006]], 40), '#f4f6f8', { p: [0.075, 0.013, 0], ...plate }),
      part(torus(0.03, 0.0175, Math.PI * 2, 14, 36), '#b06a2c', { p: [0.075, 0.037, 0], r: [Math.PI / 2, 0, 0], s: [1, 1, 1.15], rough: 0.5 }),
      ...Array.from({ length: 11 }, (_, i) => part(torus(0.0168, 0.0045, Math.PI, 8, 12), '#c98440', { p: [0.075 + Math.cos(i * 0.571) * 0.031, 0.039, Math.sin(i * 0.571) * 0.031], r: [0, -i * 0.571, 0], s: [1.08, 1.15, 1], rough: 0.5 })),
      ...Array.from({ length: 9 }, (_, i) => part(ball(0.0026, 6, 6), '#3b1f16', { p: [0.075 + Math.cos(i * 0.7 + 0.2) * 0.033, 0.058, Math.sin(i * 0.7 + 0.2) * 0.033], rough: 0.4 })),
    ]))
    for (const s of [-1, 1]) {
      const c = toy([
        part(cyl(0.02, 0.023, 0.008, 24), '#e8bb58', { p: [0, 0.004, 0], rough: 0.25, metal: 0.85 }),
        part(cyl(0.0105, 0.0112, s < 0 ? 0.085 : 0.065, 20), s < 0 ? '#b8172a' : '#fff6e6', { p: [0, s < 0 ? 0.05 : 0.04, 0], rough: 0.4 }),
        part(cyl(0.0009, 0.0009, 0.009, 6), '#2a1b16', { p: [0, s < 0 ? 0.0965 : 0.0765, 0] }),
      ])
      c.position.set(s * 0.19, 0, -0.03)
      const f = new THREE.Mesh(new THREE.PlaneGeometry(0.09, 0.09), new THREE.ShaderMaterial({
        uniforms: { uTime: U.time, uP: { value: s * 3 } }, transparent: true, depthWrite: false,
        blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
        vertexShader: `varying vec2 vUv; void main() { vUv = uv * 2.0 - 1.0; vec4 c = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0);
          c.xy += position.xy * length(modelMatrix[0].xyz); gl_Position = projectionMatrix * c; }`,
        fragmentShader: `varying vec2 vUv; uniform float uTime, uP; void main() { vec2 p = vUv; float f = sin(uTime * 9.0 + uP) * 0.05 + sin(uTime * 14.0 + uP) * 0.03;
          p.x += f * (p.y + 0.25); float w = 0.15 * smoothstep(0.42, -0.2, p.y); float body = smoothstep(w, w * 0.35, abs(p.x)) * smoothstep(-0.32, -0.18, p.y) * step(p.y, 0.42);
          float g = pow(max(0.0, 1.0 - length(vUv)), 2.5) * (0.5 + f); vec3 c = mix(vec3(1.0, 0.5, 0.1), vec3(1.0, 0.95, 0.7), smoothstep(0.35, -0.15, p.y)) * body + vec3(1.0, 0.55, 0.18) * g;
          gl_FragColor = vec4(c, max(body, g * 0.25)); }`,
      }))
      f.position.set(0, s < 0 ? 0.108 : 0.088, 0)
      f.scale.setScalar(0.001)
      f.renderOrder = 6
      f.visible = false
      this.flames.push(f)
      c.add(f)
      this.add(c)
    }
    // A sprig of holly between the candles.
    this.add(toy([...[-1, 1].map(s => part(cone(0.012, 0.045, 5), '#1d6a43', { p: [s * 0.024, 0.006, 0.098], r: [0, 0, -s * 1.5], s: [1, 1, 0.35], rough: 0.5 })), ...[0, 1, 2].map(i => part(ball(0.0062, 10, 8), '#c4141f', { p: [(i - 1) * 0.008, 0.009, 0.098 + (i % 2) * 0.007], rough: 0.15 }))]))
  }

  light() {
    this.lit = !this.lit
    this.flames.forEach((f, i) => {
      f.visible = true
      gsap.to(f.scale, { x: this.lit ? 1 : 0.001, y: this.lit ? 1 : 0.001, z: 1, duration: 0.45, delay: i * 0.2, ease: this.lit ? 'back.out(2)' : 'power2.in', onComplete: () => { f.visible = this.lit } })
    })
    return this.lit
  }
}
