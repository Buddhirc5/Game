import * as THREE from 'three'
import gsap from 'gsap'
import { U, canvasTexture, toy } from './kit'
import { TREE, Tree } from './Tree'
import { Lights } from './Lights'
import { Star } from './Star'
import { Ornaments, gingerbread, type OrnamentType } from './Ornaments'
import { GiftBox, Gifts, goldenStar, greetingCard, musicBox } from './Gifts'
import { Snow } from './Snow'
import { Particles } from '../systems/Particles'
import type { AudioEngine } from '../systems/Audio'
import { SantaFlight } from '../characters/Santa'
import { Snowman } from '../characters/Snowman'
import { Reindeer } from '../characters/Reindeer'
import { Elf } from '../characters/Elf'
import { Train, Village } from '../extras/Train'
import { Feast } from '../extras/Feast'
import { TukTuk } from '../extras/TukTuk'
import { SnowGlobe } from '../extras/SnowGlobe'
import { CatchGame } from '../extras/CatchGame'
import { Fireworks } from '../themes/newyear'
import { bus, getState, setState } from '../app/state'
import { config, reducedMotion } from '../app/config'

type Hit = { o: THREE.Object3D; r: number; y: number; on: () => void; when?: () => boolean }
const vA = new THREE.Vector3(), vB = new THREE.Vector3(), vC = new THREE.Vector3()
const buzz = (n: number | number[]) => { if (!reducedMotion) navigator.userActivation?.hasBeenActive && navigator.vibrate?.(n) }

/** Everything that stands on the table. Knows nothing about AR or the room. */
export class ChristmasScene extends THREE.Group {
  readonly tree: Tree
  readonly lights = new Lights()
  readonly star = new Star()
  readonly decor = new Ornaments()
  readonly gifts = new Gifts()
  readonly snow: Snow
  readonly fx = new Particles()
  readonly santa = new SantaFlight()
  readonly globe = new SnowGlobe()
  readonly game = new CatchGame()
  readonly train = new Train()
  readonly village = new Village()
  readonly feast = new Feast()
  readonly snowman = new Snowman()
  readonly deer = new Reindeer()
  readonly elf = new Elf()
  readonly tuktuk = new TukTuk()
  readonly sun: THREE.DirectionalLight
  readonly glow: THREE.PointLight
  readonly shadow: THREE.Mesh
  private contact: THREE.Mesh
  private twist = new THREE.Group()
  private hero: GiftBox | null = null
  private fireworks: Fireworks | null = null
  private hits: Hit[]
  private tl: gsap.core.Timeline | null = null
  private starTaps: number[] = []
  private prizes: THREE.Object3D[] = []
  private camLocal = new THREE.Vector3(0, 1, 3)
  private world: THREE.Object3D[]
  private worldOn = false

  constructor(readonly audio: AudioEngine, density: number, lite = false) {
    super()
    this.tree = new Tree(density, lite)
    this.snow = new Snow(lite ? 600 : 1100)
    this.twist.add(this.tree, this.lights, this.decor)
    this.globe.position.set(0.63, 0, 0.47)
    this.globe.rotation.y = 0.5
    this.snowman.position.set(-0.63, 0, 0.46)
    this.snowman.rotation.y = -0.45
    this.snowman.scale.setScalar(1.12)
    this.feast.position.set(0.16, 0, 0.79)
    this.feast.scale.setScalar(0.92)
    this.world = [this.train, this.village, this.globe, this.snowman, this.feast, this.deer]

    this.sun = new THREE.DirectionalLight('#fff1dc', 2.4)
    this.sun.position.set(-1.1, 2.6, 1.7)
    this.sun.castShadow = true
    this.sun.shadow.mapSize.set(1024, 1024)
    Object.assign(this.sun.shadow.camera, { left: -1.7, right: 1.7, top: 1.8, bottom: -1.7, near: 0.5, far: 6 })
    this.sun.shadow.radius = 5
    this.sun.shadow.bias = -0.0006
    this.sun.shadow.normalBias = 0.012
    this.glow = new THREE.PointLight('#ffb560', 0.9, 2.4, 1.6)
    this.glow.position.set(0, 0.5, 0.75)

    this.shadow = new THREE.Mesh(new THREE.CircleGeometry(1.13, 48).rotateX(-Math.PI / 2), new THREE.ShadowMaterial({ opacity: 0.34, color: '#10141c' }))
    // Soft edge, so the shadow never ends in a hard line.
    ;(this.shadow.material as THREE.ShadowMaterial).onBeforeCompile = sh => {
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying float vEdge;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvEdge = length(position.xz);')
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vEdge;').replace('#include <tonemapping_fragment>', 'gl_FragColor.a *= smoothstep(0.95, 0.4, vEdge);\n#include <tonemapping_fragment>')
    }
    this.shadow.position.y = 0.0015
    this.shadow.receiveShadow = true
    this.contact = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.5).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({
      transparent: true, depthWrite: false, toneMapped: false,
      map: canvasTexture(256, 256, c => { const g = c.createRadialGradient(128, 128, 6, 128, 128, 128); g.addColorStop(0, 'rgba(10,14,20,.62)'); g.addColorStop(0.3, 'rgba(10,14,20,.3)'); g.addColorStop(1, 'rgba(10,14,20,0)'); c.fillStyle = g; c.fillRect(0, 0, 256, 256) }),
    }))
    this.contact.position.y = 0.001
    this.add(this.sun, this.sun.target, this.glow, this.contact, this.shadow, this.twist, this.star, this.gifts, this.snow, this.fx, this.santa, this.elf, this.tuktuk, this.game, ...this.world)

    this.santa.onTrail = p => { if (Math.random() < 0.75) this.fx.burst(this.worldToLocal(this.santa.localToWorld(p)), 2, { speed: 0.08, life: 1.3, gravity: 0.12, size: 0.034, color: ['#ffd98a', '#fff6dc', '#ff9f8a'] }) }
    this.train.onSmoke = p => this.fx.burst(p, 1, { kind: 2, speed: 0.02, up: 0.16, gravity: -0.05, life: 1.5, size: 0.05, color: '#e9edf2', drag: 0.8 })
    this.tuktuk.onPuff = p => this.fx.burst(p, 1, { kind: 2, speed: 0.03, up: 0.05, gravity: -0.04, life: 0.8, size: 0.035, color: '#dfe4ea' })
    this.game.onCatch = (p, gold) => { this.fx.burst(p, gold ? 34 : 14, { speed: 0.5, up: 0.4, color: gold ? ['#ffd98a', '#fff'] : ['#ffcf6b', '#ff8f7a', '#a8ecc0'] }); audio.chime(gold ? 6 : (this.game.score % 5)); buzz(gold ? 30 : 12) }
    this.game.onMiss = p => { this.fx.burst(p, 8, { kind: 2, speed: 0.15, up: 0.05, life: 0.5, size: 0.05, color: '#eef3f8' }) }
    if (config.theme === 'newyear') this.fireworks = new Fireworks(this.fx, audio)

    const live = () => this.worldOn
    this.hits = [
      ...this.gifts.boxes.map((b, i) => ({ o: b, r: 0.088, y: 0.06, on: () => this.openGift(i) })),
      { o: this.star, r: 0.115, y: 0, on: () => this.tapStar() },
      { o: this.snowman, r: 0.14, y: 0.15, on: () => this.tapSnowman(), when: live },
      { o: this.globe, r: 0.125, y: 0.11, on: () => this.openCinema(), when: live },
      { o: this.feast, r: 0.16, y: 0.05, on: () => this.lightCandles(), when: live },
      { o: this.deer.target, r: 0.12, y: 0.1, on: () => { this.deer.jump(); audio.sleighBells(0.8); buzz(12) }, when: live },
      { o: this.elf.target, r: 0.12, y: 0.14, on: () => { this.elf.run(); audio.pop(); audio.sparkle(5); buzz(15) }, when: () => this.elf.out },
      ...this.train.cars.map(c => ({ o: c, r: 0.075, y: 0.05, on: () => this.horn(), when: live })),
      ...this.village.houses.map(h => ({ o: h, r: 0.1, y: 0.09, on: () => this.toggleVillage(), when: live })),
    ]
  }

  // --- Landing -----------------------------------------------------------

  /** The finished tree, used as the hero on the first screen. */
  showcase() {
    this.decor.auto(undefined, true)
    this.setWorld(false)
    this.snow.set(1, true)
    this.tree.grow = 1
    this.lights.setRun(1)
  }

  private setWorld(on: boolean) {
    this.worldOn = on
    this.world.forEach(o => { o.visible = on })
  }

  // --- Reveal ------------------------------------------------------------

  reveal(done: () => void) {
    const a = this.audio
    this.tl?.kill()
    this.decor.strip()
    this.setWorld(false)
    this.gifts.visible = this.star.visible = false
    this.tree.grow = 0
    this.lights.setRun(0)
    this.snow.set(0, true)
    this.contact.scale.setScalar(0.3)
    this.glow.intensity = 0
    const h = (this.hero = new GiftBox(0.34, 0.3, 0, '#f0c566'))
    h.position.y = 1.7
    this.add(h)
    const g = { v: 0 }, run = { v: 0 }, star = { t: 0 }
    const path = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-1.1, 0.35, 0.7), new THREE.Vector3(0.25, 0.7, 0.95), new THREE.Vector3(0.75, 1.05, 0), new THREE.Vector3(0.1, 1.5, -0.6), new THREE.Vector3(-0.3, 1.62, 0.1), this.star.home.clone(),
    ])
    const tl = (this.tl = gsap.timeline({ onComplete: done }))
    // Drop, bounce, two shakes.
    tl.to(h.position, { y: 0, duration: 0.55, ease: 'power2.in' })
      .call(() => { a.thump(); buzz(25); this.fx.burst({ x: 0, y: 0.02, z: 0 }, 26, { kind: 2, speed: 0.5, up: 0.05, life: 0.7, size: 0.07, color: '#f2f5fa' }) })
      .to(h.scale, { x: 1.16, y: 0.76, z: 1.16, duration: 0.1 })
      .to(h.scale, { x: 1, y: 1, z: 1, duration: 0.55, ease: 'elastic.out(1.1, .45)' })
    for (const at of [1.25, 1.75]) {
      tl.call(() => { a.paper(); buzz(15) }, [], at)
        .to(h.rotation, { z: 0.09, duration: 0.07, yoyo: true, repeat: 3 }, at)
        .to(h.rotation, { z: 0, duration: 0.06 }, at + 0.28)
        .to(h.position, { y: 0.05, duration: 0.12, yoyo: true, repeat: 1, ease: 'power2.out' }, at + 0.05)
    }
    // Anticipation, then the lid goes.
    tl.to(h.scale, { x: 1.1, y: 0.8, z: 1.1, duration: 0.22, ease: 'power2.out' }, 2.15)
      .to(h.scale, { x: 0.96, y: 1.12, z: 0.96, duration: 0.12, ease: 'power2.in' }, 2.37)
      .call(() => { a.pop(0.35); a.sparkle(10, 0.08); a.whoosh(0.2, 1.4); buzz([20, 30, 40]); this.fx.burst({ x: 0, y: 0.3, z: 0 }, 170, { speed: 0.75, up: 1.05, gravity: 0.9, life: 1.9, size: 0.042, color: ['#ffd98a', '#ffb84d', '#fff3cf'] }) }, [], 2.45)
      .to(h.lid.position, { y: 1.75, x: -0.7, duration: 0.8, ease: 'power2.out' }, 2.45)
      .to(h.lid.rotation, { x: 5, z: 3, duration: 0.8, ease: 'power1.out' }, 2.45)
      .to(h.lid.scale, { x: 0.001, y: 0.001, z: 0.001, duration: 0.3, ease: 'power2.in' }, 2.95)
      .to(h.scale, { x: 1, y: 1, z: 1, duration: 0.3 }, 2.5)
      // The tree spirals up out of the box, and the box folds away under it.
      .fromTo(this.twist.rotation, { y: -4.4 }, { y: 0, duration: 3, ease: 'power3.out' }, 2.5)
      .to(g, { v: 1, duration: 2.5, ease: 'power1.inOut', onUpdate: () => { this.tree.grow = g.v } }, 2.5)
      .fromTo(this.twist.scale, { x: 0.55, y: 0.25, z: 0.55 }, { x: 1, y: 1, z: 1, duration: 2.4, ease: 'back.out(1.35)' }, 2.5)
      .to(this.contact.scale, { x: 1, y: 1, z: 1, duration: 2.2, ease: 'power2.out' }, 2.5)
      .to(h.body.scale, { x: 1.5, y: 0.001, z: 1.5, duration: 0.7, ease: 'power2.inOut' }, 3.05)
      .call(() => { h.visible = false; this.tree.kick() }, [], 3.76)
      .call(() => a.run(true), [], 3)
      // Star flies in on a curve.
      .set(this.star, { visible: true }, 4.7)
      .call(() => a.whoosh(0.14, 1.2), [], 4.7)
      .fromTo(this.star.scale, { x: 0.3, y: 0.3, z: 0.3 }, { x: 1, y: 1, z: 1, duration: 1.3, ease: 'power2.out' }, 4.7)
      .to(star, {
        t: 1, duration: 1.35, ease: 'power1.inOut',
        onUpdate: () => {
          path.getPoint(star.t, this.star.position)
          this.fx.burst(this.star.position, 3, { speed: 0.09, life: 0.9, gravity: 0.15, size: 0.036, color: ['#ffd98a', '#fff6dc'] })
        },
      }, 4.7)
      .call(() => { a.bell(91, 0.22, 0, 2.6); a.bell(96, 0.12, 0.08, 2.6); buzz(30); this.fx.burst(this.star.home, 50, { speed: 0.5, life: 1.2, gravity: 0.3, size: 0.04 }) }, [], 6.05)
      .fromTo(this.star.scale, { x: 1.7, y: 1.7, z: 1.7 }, { x: 1, y: 1, z: 1, duration: 0.8, ease: 'elastic.out(1, .45)' }, 6.05)
      // Lights climb from base to top.
      .to(run, { v: 1, duration: 1.7, ease: 'power1.inOut', onUpdate: () => this.lights.setRun(run.v) }, 5.7)
      .to(this.glow, { intensity: 0.9, duration: 1.5 }, 5.8)
      .call(() => a.run(true), [], 5.8)
      .set(this.gifts, { visible: true }, 6.7)
      .call(() => { this.gifts.slideOut(); a.paper() }, [], 6.7)
      .call(() => { this.snow.set(1); bus.emit('greeting', undefined); a.carol(config.theme === 'newyear' ? 'deck' : 'jingle') }, [], 7.4)
      .to({}, { duration: 0.6 })
    if (reducedMotion) tl.progress(1)
  }

  skipReveal() { this.tl?.progress(1) }

  /** Friends arrive one after another once the tree is up. */
  populate() {
    this.hero?.removeFromParent()
    this.hero = null
    this.worldOn = true
    const f = config.flags
    const on = new Map<THREE.Object3D, boolean>([[this.train, f.train], [this.village, f.village], [this.globe, f.cinema], [this.snowman, f.snowman], [this.feast, f.feast], [this.deer, f.reindeer]])
    let k = 0
    for (const o of this.world) {
      if (!on.get(o)) continue
      const s = o.scale.x > 0.01 ? o.scale.x : 1, d = 0.25 + k++ * 0.42
      if (o === this.village) {
        gsap.set(o, { visible: true, delay: d })
        this.village.houses.forEach((h, i) => gsap.fromTo(h.scale, { x: 0.001, y: 0.001, z: 0.001 }, { x: 1, y: 1, z: 1, duration: 0.7, delay: d + i * 0.12, ease: 'back.out(1.8)' }))
        continue
      }
      gsap.fromTo(o.scale, { x: 0.001, y: 0.001, z: 0.001 }, { x: s, y: s, z: s, duration: 0.85, delay: d, ease: 'back.out(1.7)', onStart: () => { o.visible = true; this.audio.pop(0.12) } })
    }
    this.decor.restore()
  }

  // --- Things to do ------------------------------------------------------

  cycleLights() {
    const m = this.lights.next()
    this.tree.kick(0.7)
    this.decor.shake(1.6)
    this.audio.chime(m + 2)
    this.audio.sparkle(4, 0.04)
    buzz(12)
    bus.emit('lights', m)
  }
  setLights(m: number) { this.lights.mode.value = m; this.audio.chime(m + 2); this.tree.kick(0.4); bus.emit('lights', m) }

  place(slot: number, type: OrnamentType) {
    this.decor.put(slot, type)
    const s = this.decor.slots[slot]!
    this.fx.burst({ x: s.p.x * 1.08, y: s.p.y - 0.05, z: s.p.z * 1.08 }, 12, { speed: 0.28, life: 0.7, size: 0.026 })
    this.audio.chime((Math.random() * 6) | 0)
    buzz(15)
  }
  decorateAll() { this.decor.auto(i => { if (i % 3 === 0) this.audio.chime((i / 3) % 8, 0.09) }) }
  undo() { if (this.decor.undo()) this.audio.pop(0.14) }

  private tapStar() {
    const now = performance.now()
    this.starTaps = [...this.starTaps.filter(t => now - t < 2600), now]
    this.audio.bell(88 + this.starTaps.length * 3, 0.16)
    gsap.fromTo(this.star.scale, { x: 1.4, y: 1.4, z: 1.4 }, { x: 1, y: 1, z: 1, duration: 0.8, ease: 'elastic.out(1, .4)' })
    this.fx.burst(this.star.position, 24, { speed: 0.45, life: 1, gravity: 0.3 })
    buzz(15)
    if (this.starTaps.length >= 3) { this.starTaps = []; this.callTukTuk() }
  }
  callTukTuk() {
    if (!config.flags.tuktuk) return
    this.tuktuk.ride(() => { this.audio.beep(); buzz(20) }, () => {})
    this.audio.whoosh(0.12, 1.6)
  }
  tapSnowman() { this.snowman.tap(); this.audio.pop(0.16); this.audio.chime(3); buzz(12) }
  lightCandles() { if (this.feast.light()) { this.audio.strike(); this.audio.bell(79, 0.1, 0.25) } else this.audio.whoosh(0.08, 0.4) }
  horn() { this.train.horn(); this.audio.horn([62, 65, 69], 0.35); this.audio.horn([62, 65, 69], 0.7, 0.5); buzz(20) }
  toggleVillage() { this.village.light(!this.village.lit, i => this.audio.bell(76 + i * 2, 0.07, 0, 0.7)) }
  setSnow(l: number) { this.snow.set(l); this.audio.sparkle(4, 0.04) }
  flurry() {
    this.snow.flurry()
    this.globe.shake()
    this.tree.kick(1.6)
    this.decor.shake(7)
    this.audio.whoosh(0.16, 2)
    this.audio.sleighBells(1.2)
    buzz([15, 40, 15])
  }

  fireworksNow() { this.fireworks?.launch() }

  callSanta() {
    const ok = this.santa.fly({
      onNear: () => { this.audio.sleighBells(2) },
      onLand: p => { this.fx.confetti({ x: p.x, y: 0.08, z: p.z }, 70); this.audio.pop(0.3); this.audio.sparkle(8); buzz(25) },
      onDone: () => {},
    })
    if (ok) { this.audio.whoosh(0.2, 2); this.audio.sleighBells(7) }
    return ok
  }

  openGift(i: number) {
    const b = this.gifts.boxes[i]!
    if (b.opened) { gsap.fromTo(b.scale, { y: 0.85 }, { y: 1, duration: 0.5, ease: 'elastic.out(1, .4)' }); this.audio.tick(); return }
    b.open()
    this.audio.paper()
    this.audio.pop(0.28)
    buzz([12, 40, 25])
    const p = b.position.clone().setY(b.h)
    gsap.delayedCall(0.3, () => this.surprise(i, p))
    if (this.gifts.boxes.every(x => x.opened)) gsap.delayedCall(4.5, () => { this.callSanta(); gsap.delayedCall(14, () => this.rewrap()) })
  }
  rewrap() { for (const b of this.gifts.boxes) if (b.opened) { b.close(); gsap.fromTo(b.scale, { x: 0.6, y: 0.6, z: 0.6 }, { x: 1, y: 1, z: 1, duration: 0.7, ease: 'back.out(2)' }) } }

  private rise(o: THREE.Object3D, p: THREE.Vector3, y: number, stay: number, size = 1) {
    o.position.copy(p).setY(p.y - 0.05)
    o.rotation.y = Math.atan2(this.camLocal.x - p.x, this.camLocal.z - p.z)
    this.add(o)
    this.prizes.push(o)
    gsap.timeline({ onComplete: () => { o.removeFromParent(); this.prizes = this.prizes.filter(x => x !== o); o.traverse(n => (n as THREE.Mesh).geometry?.dispose()) } })
      .fromTo(o.scale, { x: 0.01, y: 0.01, z: 0.01 }, { x: size, y: size, z: size, duration: 0.7, ease: 'back.out(1.8)' })
      .to(o.position, { y: p.y + y, duration: 0.9, ease: 'back.out(1.4)' }, 0)
      .to(o.scale, { x: 0.001, y: 0.001, z: 0.001, duration: 0.4, ease: 'back.in(2)' }, stay)
  }

  private surprise(i: number, p: THREE.Vector3) {
    const a = this.audio
    switch (i) {
      case 0:
        this.fx.confetti(p, 130); a.fanfare(); break
      case 1: {
        const m = musicBox()
        this.rise(m, p, 0.03, 7, 1.15)
        gsap.to(m.rotation, { y: '+=20', duration: 7.5, ease: 'none' })
        ;[72, 76, 79, 84, 79, 76, 77, 81, 84, 81, 79, 76, 74, 79, 83, 79, 72].forEach((n, k) => a.bell(n + 12, 0.12, 0.4 + k * 0.32, 1))
        break
      }
      case 2: {
        a.whoosh(0.16, 2.4); a.sparkle(8)
        const s = { t: 0 }
        gsap.to(s, { t: 1, duration: 3.4, ease: 'none', onUpdate: () => {
          for (let k = 0; k < 4; k++) {
            const y = Math.random(), an = s.t * 26 + y * 7 + k * 1.57, r = 0.03 + y * 0.12
            this.fx.burst({ x: p.x + Math.cos(an) * r, y: p.y + y * 0.42, z: p.z + Math.sin(an) * r }, 1, { kind: 2, speed: 0.03, up: 0.08, gravity: 0.03, life: 0.7, size: 0.021, color: ['#ffffff', '#d9efff'] })
          }
        } })
        break
      }
      case 3: {
        const g = new THREE.Group()
        g.add(toy([gingerbread(1.7).translate(0, 0.17, 0)]))
        this.rise(g, p, 0.0, 6.5)
        const y = g.rotation.y
        gsap.timeline({ delay: 0.8 })
          .to(g.rotation, { z: 0.3, duration: 0.24, yoyo: true, repeat: 19, ease: 'sine.inOut' }, 0)
          .to(g.children[0]!.position, { y: 0.05, duration: 0.12, yoyo: true, repeat: 39, ease: 'power1.out' }, 0)
          .to(g.rotation, { y: y + Math.PI * 2, duration: 1, ease: 'power1.inOut' }, 2)
        ;[76, 79, 84, 79, 76, 79, 84, 88, 86, 83, 79, 83, 84].forEach((n, k) => a.bell(n, 0.1, 0.7 + k * 0.24, 0.5))
        break
      }
      case 4:
        this.rise(greetingCard(), p, 0.17, 5, 1.2)
        a.chime(4); a.chime(6)
        gsap.delayedCall(0.9, () => bus.emit('card', undefined))
        break
      case 5: {
        const s = goldenStar()
        this.rise(s, p, 0.32, 5.5, 1.35)
        gsap.to(s.rotation, { y: '+=12', duration: 6, ease: 'power1.out' })
        gsap.to({}, { duration: 5, onUpdate: () => { if (Math.random() < 0.6) this.fx.burst(s.position, 1, { speed: 0.12, life: 1.1, gravity: 0.2 }) } })
        a.fanfare()
      }
    }
  }

  openCinema() {
    if (this.globe.open || getState() !== 'play' || !config.flags.cinema) return
    const a = Math.atan2(this.camLocal.x, this.camLocal.z)
    const at = new THREE.Vector3(Math.sin(a) * 0.82, 0.32, Math.cos(a) * 0.82)
    this.globe.play(at, a, 3.15, n => {
      if (n === 'train') this.audio.horn([74, 77, 81], 0.3)
      if (n === 'window') this.audio.bell(84, 0.07)
      if (n === 'sleigh') this.audio.sleighBells(3)
      if (n === 'tree') this.audio.sparkle(8)
      if (n === 'star') this.audio.bell(96, 0.14, 0, 2)
    })
    this.audio.whoosh(0.14, 1.2)
    this.audio.sparkle(6)
    setState('cinema')
  }
  closeCinema() { this.globe.close(); this.audio.whoosh(0.1, 0.9); setState('play') }

  startGame() { setState('game'); this.game.start(); this.audio.fanfare() }
  stopGame() { this.game.stop(); setState('play') }

  // --- Picking -----------------------------------------------------------

  /** Returns true when the ray touched something that reacts. */
  tap(ray: THREE.Ray, ndc: THREE.Vector2, cam: THREE.Camera, aspect: number) {
    const s = this.getWorldScale(vC).x
    const orn = this.decor.nearest(ndc.x, ndc.y, cam, aspect, 'used', 0.045)
    let best: Hit | null = null, bd = Infinity
    for (const h of this.hits) {
      if (h.when && !h.when()) continue
      h.o.getWorldPosition(vA)
      vA.y += h.y * s
      if (ray.distanceSqToPoint(vA) > (h.r * s) ** 2) continue
      const d = vB.copy(vA).sub(ray.origin).dot(ray.direction)
      if (d > 0 && d < bd) { bd = d; best = h }
    }
    const td = this.rayTree(ray, s)
    if (best && (td === null || bd < td + 0.05 * s)) { best.on(); return true }
    if (orn) {
      orn.v += 9
      this.audio.bell(76 + (orn.index % 6) * 3, 0.15)
      this.fx.burst({ x: orn.p.x, y: orn.p.y - 0.05, z: orn.p.z }, 6, { speed: 0.2, life: 0.6, size: 0.022 })
      buzz(10)
      return true
    }
    if (td !== null) { this.cycleLights(); return true }
    return false
  }
  /** Distance to the tree, treated as a stack of spheres. */
  private rayTree(ray: THREE.Ray, s: number) {
    for (let i = 0; i < 9; i++) {
      const f = i / 8
      this.localToWorld(vA.set(0, THREE.MathUtils.lerp(TREE.base + 0.1, TREE.top, f), 0))
      if (ray.distanceSqToPoint(vA) < ((TREE.radius * (1 - f) + 0.05) * s) ** 2) return vB.copy(vA).sub(ray.origin).dot(ray.direction)
    }
    return null
  }
  removeAt(ndc: THREE.Vector2, cam: THREE.Camera, aspect: number) {
    const o = this.decor.nearest(ndc.x, ndc.y, cam, aspect, 'used', 0.06)
    if (!o) return false
    this.decor.put(o.index, null)
    this.audio.pop(0.16)
    buzz(20)
    return true
  }

  update(dt: number, t: number, cam: THREE.Camera) {
    U.time.value = t
    cam.getWorldPosition(this.camLocal)
    this.worldToLocal(this.camLocal)
    this.star.update(t)
    this.decor.update(dt, t)
    this.fx.update(dt)
    this.santa.update(t, cam.getWorldPosition(vA))
    if (this.worldOn) {
      this.train.update(dt, t)
      this.snowman.update(dt, t)
      this.deer.update(dt, t, cam.getWorldPosition(vA))
      if (config.flags.elf && getState() === 'play') this.elf.update(dt, Math.atan2(this.camLocal.x, this.camLocal.z))
    }
    this.tuktuk.update(dt, t, cam.getWorldPosition(vA))
    this.game.update(dt, this.camLocal)
    if (this.worldOn) this.fireworks?.update(dt)
  }
}


