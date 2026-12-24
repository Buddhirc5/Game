import * as THREE from 'three'
import gsap from 'gsap'
import { U, box, cyl, part, rng, toy } from './kit'

export const TREE = { base: 0.17, top: 1.24, radius: 0.47 }

/** Radius of the foliage at a height above the ground. */
export function surface(y: number) {
  const f = THREE.MathUtils.clamp((y - TREE.base) / (TREE.top - TREE.base), 0, 1)
  return (TREE.radius * Math.pow(1 - f, 0.92) + 0.03) * 0.9
}

export type TreeStyle = 'classic' | 'snowy' | 'gold'
const STYLES: Record<TreeStyle, { a: string; b: string; snow: number; metal: number }> = {
  classic: { a: '#0b3a22', b: '#3f8a45', snow: 0.42, metal: 0 },
  snowy: { a: '#1d4a45', b: '#8fbcae', snow: 1, metal: 0 },
  gold: { a: '#7a4a12', b: '#f3c766', snow: 0, metal: 0.75 },
}

/** A flat fir frond of unit length along +X, drooping then lifting at the tip. */
function frondGeometry(density: number) {
  const rnd = rng(7)
  const pos: number[] = [], nor: number[] = [], tip: number[] = []
  const curve = (t: number) => -0.2 * t + 0.22 * t * t * t
  const needles = (ox: number, oy: number, oz: number, dx: number, dz: number, len: number, along: number) => {
    const dir = new THREE.Vector3(dx, 0, dz).normalize()
    const side = new THREE.Vector3(-dir.z, 0, dir.x), up = new THREE.Vector3(0, 1, 0)
    const n = Math.max(6, Math.round(len * 46 * density))
    for (let i = 0; i < n; i++) {
      const t = i / n
      const px = ox + dir.x * len * t
      const base = new THREE.Vector3(px, oy + (along ? curve(px) - curve(ox) : 0), oz + dir.z * len * t)
      if (!along) base.y = curve(px)
      for (let k = 0; k < 5; k++) {
        const a = (k / 5) * Math.PI * 2 + rnd() * 1.2
        const radial = side.clone().multiplyScalar(Math.cos(a)).addScaledVector(up, Math.sin(a) * 0.8)
        const d = radial.clone().multiplyScalar(0.8).addScaledVector(dir, 0.75).normalize()
        const l = (0.1 + rnd() * 0.045) * (1 - t * 0.35)
        const w = 0.0115 / Math.sqrt(density)
        const wv = new THREE.Vector3().crossVectors(d, radial).normalize().multiplyScalar(w)
        const end = base.clone().addScaledVector(d, l)
        pos.push(base.x - wv.x, base.y - wv.y, base.z - wv.z, base.x + wv.x, base.y + wv.y, base.z + wv.z, end.x, end.y, end.z)
        const nn = radial.clone().multiplyScalar(0.7).addScaledVector(up, 0.55).normalize()
        for (let j = 0; j < 3; j++) nor.push(nn.x, nn.y, nn.z)
        const reach = Math.min(1, px * 0.75 + t * 0.25)
        tip.push(reach * 0.55, reach * 0.55, Math.min(1, reach * 0.7 + 0.35))
      }
    }
  }
  needles(0.1, 0, 0, 1, 0, 0.92, 1)
  for (let i = 0; i < 6; i++) {
    const t = 0.2 + i * 0.125, len = 0.4 * (1 - t * 0.7)
    needles(t, 0, 0, 0.72, 0.7, len, 0)
    needles(t + 0.05, 0, 0, 0.72, -0.7, len, 0)
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3))
  g.setAttribute('aTip', new THREE.Float32BufferAttribute(tip, 1))
  return g
}

export class Tree extends THREE.Group {
  private u = {
    uGrow: { value: 1 },
    uA: { value: new THREE.Color(STYLES.classic.a) },
    uB: { value: new THREE.Color(STYLES.classic.b) },
    uSnow: { value: STYLES.classic.snow },
    uKick: { value: 0 },
    uSky: { value: 0.6 },
  }
  private mat: THREE.MeshStandardMaterial | THREE.MeshLambertMaterial
  private core: THREE.Mesh
  private trunk: THREE.Mesh
  private shade: THREE.Mesh
  style: TreeStyle = 'classic'

  /** `lite` lights the needles without reflections. They overlap many times over, so this is the biggest saving there is. */
  constructor(density = 1, lite = false) {
    super()
    this.mat = lite ? new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }) : new THREE.MeshStandardMaterial({ roughness: 0.72, side: THREE.DoubleSide })
    const rnd = rng(42)
    const mats: THREE.Matrix4[] = [], order: number[] = [], tint: number[] = []
    const TIERS = 17
    const o = new THREE.Object3D()
    o.rotation.order = 'YZX'
    for (let k = 0; k < TIERS; k++) {
      const f = k / (TIERS - 1)
      const y = TREE.base + 0.045 + (TREE.top - TREE.base - 0.1) * Math.pow(f, 0.94)
      const R = TREE.radius * Math.pow(1 - f, 0.92) + 0.055
      const n = Math.round(15 - f * 9.5)
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + k * 2.4 + (rnd() - 0.5) * 0.25
        o.position.set(0, y + (rnd() - 0.5) * 0.025, 0)
        o.rotation.set((rnd() - 0.5) * 0.3, a, THREE.MathUtils.lerp(-0.12, 0.85, f * f) + (rnd() - 0.5) * 0.14)
        const L = R * (0.92 + rnd() * 0.16)
        o.scale.set(L, L * 0.95 + 0.03, L * 0.92 + 0.03)
        o.updateMatrix()
        mats.push(o.matrix.clone())
        order.push(f * 0.85 + (((a / (Math.PI * 2)) % 1) + 1) % 1 * 0.15)
        tint.push(0.82 + rnd() * 0.36)
      }
    }
    const geo = frondGeometry(density) as THREE.BufferGeometry
    geo.setAttribute('aOrd', new THREE.InstancedBufferAttribute(new Float32Array(order), 1))
    geo.setAttribute('aTint', new THREE.InstancedBufferAttribute(new Float32Array(tint), 1))
    this.mat.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, this.u, { uTime: U.time })
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', `#include <common>
          attribute float aTip, aOrd, aTint; uniform float uGrow, uTime, uKick;
          varying float vTip, vTint, vUp;`)
        .replace('#include <begin_vertex>', `
          vTip = aTip; vTint = aTint; vUp = normal.y;
          float g = clamp(uGrow * 1.55 - aOrd * 1.0, 0.0, 0.55) / 0.55;
          float b = g - 1.0; float gs = g <= 0.0 ? 0.0 : 1.0 + 2.6 * b * b * b + 1.6 * b * b;
          vec3 transformed = position * gs;
          float ph = instanceMatrix[3].y * 6.0 + aTint * 40.0;
          transformed.y += (sin(uTime * 1.3 + ph) * 0.016 + sin(uTime * 13.0 + ph) * 0.05 * uKick) * position.x * position.x;
          transformed.z += sin(uTime * 0.9 + ph * 1.3) * 0.014 * position.x;`)
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', `#include <common>
          uniform vec3 uA, uB; uniform float uSnow; varying float vTip, vTint, vUp;`)
        .replace('#include <color_fragment>', `
          diffuseColor.rgb = mix(uA, uB, vTip) * vTint;
          float sn = smoothstep(0.62, 0.95, vUp * 0.45 + vTip * 0.62 + (vTint - 1.0) * 0.5) * uSnow;
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.93, 0.97, 1.0), sn);`)
        .replace('#include <normal_fragment_begin>', 'float faceDirection = 1.0; vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;')
      if (lite) sh.fragmentShader = sh.fragmentShader
        .replace('uniform vec3 uA, uB;', 'uniform float uSky; uniform vec3 uA, uB;')
        .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += diffuseColor.rgb * (0.62 + 0.38 * vUp) * uSky;')
    }
    const fir = new THREE.InstancedMesh(geo, this.mat, mats.length)
    mats.forEach((m, i) => fir.setMatrixAt(i, m))
    fir.frustumCulled = false
    if (lite) fir.onBeforeRender = (_r, scene) => { this.u.uSky.value = (scene as THREE.Scene).environmentIntensity }
    fir.receiveShadow = false
    this.add(fir)

    // Dark heart of the tree, so no light shows through the gaps.
    this.core = new THREE.Mesh(
      new THREE.ConeGeometry(TREE.radius * 0.62, TREE.top - TREE.base - 0.12, 20, 1),
      new THREE.MeshStandardMaterial({ color: '#06200f', roughness: 1 }),
    )
    this.core.position.y = (TREE.top + TREE.base) / 2 - 0.02
    this.add(this.core)

    // Cheap stand-in that throws the shadow instead of 90k needles.
    this.shade = new THREE.Mesh(
      new THREE.ConeGeometry(TREE.radius * 0.98, TREE.top - TREE.base, 24),
      new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }),
    )
    this.shade.position.y = (TREE.top + TREE.base) / 2
    this.shade.castShadow = true
    this.add(this.shade)

    this.trunk = toy([
      part(cyl(0.035, 0.05, 0.3, 12), '#6b4226', { p: [0, 0.16, 0], rough: 0.9 }),
      part(cyl(0.135, 0.105, 0.13, 32), '#a8222f', { p: [0, 0.07, 0], rough: 0.35 }),
      part(new THREE.TorusGeometry(0.135, 0.012, 10, 40), '#e2b75d', { p: [0, 0.135, 0], r: [Math.PI / 2, 0, 0], rough: 0.25, metal: 0.8 }),
      part(new THREE.TorusGeometry(0.108, 0.01, 10, 40), '#e2b75d', { p: [0, 0.012, 0], r: [Math.PI / 2, 0, 0], rough: 0.25, metal: 0.8 }),
      part(cyl(0.128, 0.128, 0.01, 32), '#f4f8ff', { p: [0, 0.132, 0], rough: 0.8 }),
      part(box(0.05, 0.05, 0.02, 0.008), '#e2b75d', { p: [0, 0.07, 0.122], rough: 0.25, metal: 0.8, r: [0.1, 0, Math.PI / 4] }),
    ])
    this.add(this.trunk)
  }

  set grow(v: number) {
    this.u.uGrow.value = v
    const s = Math.max(0.0001, Math.min(1, v * 1.25))
    this.core.scale.set(s, s, s)
    this.core.position.y = TREE.base + ((TREE.top - TREE.base) / 2 - 0.02) * s
    this.shade.scale.setScalar(s)
    this.trunk.scale.setScalar(Math.max(0.0001, Math.min(1, v * 4)))
    this.visible = v > 0
  }
  get grow() { return this.u.uGrow.value }

  setStyle(style: TreeStyle) {
    this.style = style
    const s = STYLES[style], a = new THREE.Color(s.a), b = new THREE.Color(s.b)
    gsap.to(this.u.uA.value, { r: a.r, g: a.g, b: a.b, duration: 0.8 })
    gsap.to(this.u.uB.value, { r: b.r, g: b.g, b: b.b, duration: 0.8 })
    gsap.to(this.u.uSnow, { value: s.snow, duration: 1.2 })
    if (this.mat instanceof THREE.MeshStandardMaterial) gsap.to(this.mat, { metalness: s.metal, roughness: s.metal ? 0.38 : 0.72, duration: 0.8 })
    this.kick()
  }

  /** A quick rustle through the branches. */
  kick(power = 1) {
    gsap.fromTo(this.u.uKick, { value: power }, { value: 0, duration: 1.4, ease: 'power2.out', overwrite: true })
  }
}
