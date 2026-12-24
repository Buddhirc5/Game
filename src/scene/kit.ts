import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'

/** Uniforms shared by every custom shader. */
export const U = {
  time: { value: 0 },
  /** Drawing-buffer height in pixels, for point sizes. */
  vh: { value: 1000 },
  glow: { value: 1 },
}

type V3 = [number, number, number]
export type PartOpts = { p?: V3; r?: V3; s?: number | V3; rough?: number; metal?: number; glow?: number }

const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler()
const v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), col = new THREE.Color()

let detail = 1
/** Roundness of everything built after this call. 1 is full; slower phones get less, which is hard to see at table size. */
export const setDetail = (d: number) => { detail = d }
const seg = (n: number, least: number) => Math.max(Math.min(n, least), Math.round(n * detail))

/** One coloured piece of a toy. Pieces are merged so a whole character is a single draw call. */
export function part(geo: THREE.BufferGeometry, color: THREE.ColorRepresentation, o: PartOpts = {}) {
  const g = geo.clone()
  // Shared corners stay shared, so the graphics chip works each one out once.
  if (!g.index) g.setIndex([...Array(g.attributes.position!.count).keys()])
  for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k)
  const s = o.s ?? 1
  if (Array.isArray(s)) v2.set(...s)
  else v2.setScalar(s)
  g.applyMatrix4(m4.compose(v1.set(...(o.p ?? [0, 0, 0])), q.setFromEuler(e.set(...(o.r ?? [0, 0, 0]))), v2))
  const n = g.attributes.position!.count
  const c = new Float32Array(n * 3), rm = new Float32Array(n * 3)
  col.set(color)
  for (let i = 0; i < n; i++) {
    col.toArray(c, i * 3)
    rm[i * 3] = o.rough ?? 0.5
    rm[i * 3 + 1] = o.metal ?? 0
    rm[i * 3 + 2] = o.glow ?? 0
  }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3))
  g.setAttribute('rm', new THREE.BufferAttribute(rm, 3))
  return g
}

/** Per-vertex roughness, metalness and glow, so everything can share this one material. */
export const toyMat = new THREE.MeshStandardMaterial({ vertexColors: true })
toyMat.onBeforeCompile = sh => {
  sh.uniforms.uGlow = U.glow
  sh.vertexShader = sh.vertexShader
    .replace('#include <common>', '#include <common>\nattribute vec3 rm; varying vec3 vRM;')
    .replace('#include <begin_vertex>', '#include <begin_vertex>\nvRM = rm;')
  sh.fragmentShader = sh.fragmentShader
    .replace('#include <common>', '#include <common>\nvarying vec3 vRM; uniform float uGlow;')
    .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vRM.x;')
    .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vRM.y;')
    .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vColor.rgb * vRM.z * uGlow;')
}

export const merge = (parts: THREE.BufferGeometry[]) => mergeGeometries(parts)!

export function toy(parts: THREE.BufferGeometry[], shadow = true) {
  const m = new THREE.Mesh(merge(parts), toyMat)
  m.castShadow = shadow
  return m
}

export const ball = (r: number, w = 24, h = 18) => new THREE.SphereGeometry(r, seg(w, 8), seg(h, 6))
export const box = (x: number, y: number, z: number, r = 0.01, n = 3) => new RoundedBoxGeometry(x, y, z, detail < 0.7 ? 1 : seg(n, 1), Math.min(r, x / 2.01, y / 2.01, z / 2.01))
export const cyl = (a: number, b: number, h: number, n = 24) => new THREE.CylinderGeometry(a, b, h, seg(n, 8))
export const cone = (r: number, h: number, n = 20) => new THREE.ConeGeometry(r, h, seg(n, 8))
export const torus = (r: number, t: number, arc = Math.PI * 2, a = 10, b = 28) => new THREE.TorusGeometry(r, t, seg(a, 5), seg(b, 9), arc)
export const capsule = (r: number, l: number) => new THREE.CapsuleGeometry(r, l, seg(4, 2), seg(11, 7))
export const lathe = (pts: [number, number][], n = 28) => new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(...p)), seg(n, 10))
export const tube = (pts: V3[], r: number, n = 20, closed = false) =>
  new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p)), closed), n, r, seg(8, 5), closed)

export function starShape(points: number, R: number, r: number) {
  const s = new THREE.Shape()
  for (let i = 0; i < points * 2; i++) {
    const a = (i / (points * 2)) * Math.PI * 2 + Math.PI / 2, d = i % 2 ? r : R
    if (i) s.lineTo(Math.cos(a) * d, Math.sin(a) * d)
    else s.moveTo(Math.cos(a) * d, Math.sin(a) * d)
  }
  s.closePath()
  return s
}

/** Faceted star that comes to a ridge on both sides. */
export function facetStar(R: number, r: number, depth: number, points = 5) {
  const pos: number[] = []
  const ring: V3[] = []
  for (let i = 0; i < points * 2; i++) {
    const a = (i / (points * 2)) * Math.PI * 2 + Math.PI / 2, d = i % 2 ? r : R
    ring.push([Math.cos(a) * d, Math.sin(a) * d, 0])
  }
  ring.forEach((a, i) => {
    const b = ring[(i + 1) % ring.length]!
    pos.push(0, 0, depth, ...a, ...b, 0, 0, -depth, ...b, ...a)
  })
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.computeVertexNormals()
  return g
}

export function canvasTexture(w: number, h: number, draw: (c: CanvasRenderingContext2D) => void) {
  const cv = document.createElement('canvas')
  cv.width = w
  cv.height = h
  draw(cv.getContext('2d')!)
  const t = new THREE.CanvasTexture(cv)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 4
  return t
}

/** Seeded random, so the scene looks the same on every visit. */
export function rng(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function disposeTree(o: THREE.Object3D) {
  o.traverse(n => {
    const m = n as THREE.Mesh
    m.geometry?.dispose()
    for (const x of [m.material].flat()) {
      if (!x || x === toyMat) continue
      ;(x as THREE.MeshBasicMaterial).map?.dispose()
      x.dispose()
    }
  })
  o.removeFromParent()
}
