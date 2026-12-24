import * as THREE from 'three'
import gsap from 'gsap'
import { config, debug, forceRoom, skipReveal } from './app/config'
import { bus, getState, setState } from './app/state'
import { AudioEngine } from './systems/Audio'
import { ChristmasScene } from './scene/ChristmasScene'
import { ORNAMENTS, type OrnamentType } from './scene/Ornaments'
import { setDetail, toyMat } from './scene/kit'
import { RoomStage, softEnvironment, warmUp } from './stage/RoomStage'
import type { ArStage } from './stage/ArStage'
import type { Stage } from './stage/Stage'
import { Quality, startTier } from './systems/Quality'
import { gestures, onShake } from './systems/Gestures'
import { buildUI } from './ui/ui'
import { getLang, t } from './i18n'

const ua = navigator.userAgent
const mobile = /iPhone|iPad|Android/i.test(ua) || (/Mac/.test(ua) && navigator.maxTouchPoints > 1)
const inApp = /FBAN|FBAV|Instagram|WhatsApp|Line\/|MicroMessenger|; wv\)/i.test(ua)
const ios = /iPhone|iPad|iPod/.test(ua) || (/Mac/.test(ua) && navigator.maxTouchPoints > 1)
const canCamera = !!navigator.mediaDevices?.getUserMedia
const wantAr = config.flags.ar && mobile && !forceRoom

const audio = new AudioEngine()
const room = new RoomStage(document.querySelector('#room')!)
const tier = startTier(room.renderer, /Android/.test(ua))
audio.dry = tier > 1
setDetail([1, 0.8, 0.6][tier]!)
const xmas = new ChristmasScene(audio, tier > 1 ? 0.42 : tier ? 0.54 : mobile ? 0.66 : 0.78, tier > 0)
if (tier > 1) xmas.glow.removeFromParent()
const quality = new Quality(xmas, tier)
let stage: Stage = room
let ar: ArStage | null = null
let shot: Blob | null = null
let recorder: { stop(): void } | null = null

const cap = () => import('./systems/Capture')
const recordable = 'MediaRecorder' in window && !!HTMLCanvasElement.prototype.captureStream

let guided = false, allowed = false
// Someone who already allowed the camera goes straight in.
if (wantAr) void navigator.permissions?.query({ name: 'camera' as PermissionName }).then(p => { allowed = p.state === 'granted' }).catch(() => {})

const ui = buildUI({
  start: () => {
    // First tap shows what the phone is about to ask; the second one asks.
    if (wantAr && canCamera && !inApp && !allowed && !guided) { guided = true; audio.unlock(); ui.guide() } else void begin(wantAr)
  },
  step: n => audio.chime(n + 1, 0.05),
  retry: () => location.reload(),
  music: l => audio.setMusic(l),
  start3d: () => void begin(false),
  skip: () => xmas.skipReveal(),
  light: m => xmas.setLights(m),
  style: s => { xmas.tree.setStyle(s); audio.sparkle(5) },
  snow: l => xmas.setSnow(l),
  hang: o => {
    // Prefers a gap facing the viewer, around the middle of the tree.
    const s = xmas.decor.nearest((Math.random() - 0.5) * 0.3, ndcOfTree().y + (Math.random() - 0.5) * 0.3, stage.camera, aspect(), 'free', 3)
    if (s) { xmas.place(s.index, o); ui.canUndo(true) } else audio.tick()
  },
  dragOrnament,
  decorAll: () => { xmas.decorateAll(); gsap.delayedCall(2.6, () => ui.canUndo(xmas.decor.canUndo)) },
  undo: () => { xmas.undo(); ui.canUndo(xmas.decor.canUndo) },
  magic,
  view: k => {
    if (stage.kind === 'room') {
      const o = room.orbit
      if (k === 'bigger') o.dist = Math.max(0.55, o.dist * 0.85)
      if (k === 'smaller') o.dist = Math.min(1.35, o.dist / 0.85)
      if (k === 'left') o.yaw += 0.35
      if (k === 'right') o.yaw -= 0.35
    } else {
      const s = stage.anchor.scale.x
      if (k === 'bigger' || k === 'smaller') { const v = THREE.MathUtils.clamp(k === 'bigger' ? s * 1.2 : s / 1.2, 0.4, 3); gsap.to(stage.anchor.scale, { x: v, y: v, z: v, duration: 0.4, ease: 'back.out(1.6)' }) }
      else gsap.to(stage.anchor.rotation, { y: `${k === 'left' ? '-' : '+'}=0.45`, duration: 0.5, ease: 'power2.out' })
    }
    audio.tick()
  },
  again: () => { if (!ar) return; ar.unplace(); ui.setCoach('scan'); setState('scanning'); armTip() },
  replay: () => play(true),
  home: () => location.reload(),
  photo: (wait, card) => void photo(wait, card),
  clip: wait => void clip(wait),
  stopClip: () => recorder?.stop(),
  save: async () => (shot ? (await cap()).keepFile(shot, ios) : false),
  share: async () => (shot ? (await cap()).shareFile(shot) : true),
  mute: () => { audio.unlock(); audio.setMuted(!audio.muted); return audio.muted },
  sound: () => audio.slide(),
  sheet: px => { if (px) thumbs(); room.lift = innerWidth > 859 ? 84 : px },
  closeCinema: () => { xmas.closeCinema(); audio.duck(false); ui.cineSound(false) },
  unmuteClip: () => { if (xmas.globe.video) { xmas.globe.video.muted = false; audio.duck(true) } },
  game: () => { ui.toast('gameHow', 3500); xmas.startGame() },
  stopGame: () => xmas.stopGame(),
  nudge: d => xmas.game.nudge(d),
}, { ar: wantAr, clip: recordable, ios, music: audio.level })
ui.setMute(audio.muted)
ui.canUndo(false)

// --- First screen ----------------------------------------------------------

room.anchor.add(xmas)
xmas.showcase()
// The tree fills whatever space the headline and the button leave it.
const layout = () => {
  room.lift = innerWidth > 859 ? 84 : 0
  const wide = innerWidth > 859, box = (s: string) => document.querySelector(s)!.getBoundingClientRect()
  room.heroX = wide ? 0.62 * Math.min(1.25, innerWidth / innerHeight / 1.6) : 0
  room.heroBox = wide ? [80, innerHeight - 50] : [Math.max(box('h1').bottom, box('.sub').bottom) + 4, box('.go').top - 6]
}
layout()
void document.fonts.ready.then(layout)
addEventListener('resize', layout)
quality.apply(room)
hook(room)
room.orbit.yaw = -0.5
if (debug) { room.maxStep = 0.3; gsap.ticker.lagSmoothing(0) }
room.start()
setState('landing')
if (wantAr && canCamera) {
  // Start fetching the AR engine once the first screen has settled, so the tap feels instant.
  setTimeout(() => { if (!(navigator as unknown as { connection?: { saveData?: boolean } }).connection?.saveData) void import('./stage/ArStage').then(m => m.loadEngine()).catch(() => {}) }, 1800)
}
if (!mobile) void import('qrcode').then(q => q.toString(config.shareUrl, { type: 'svg', margin: 0, color: { dark: '#12281f', light: '#0000' } })).then(ui.qr)
if (skipReveal) void begin(false)

function hook(s: Stage) {
  let spin = 0
  s.onFrame((dt, time) => {
    if (s !== stage) return
    if (s === room && getState() === 'landing' && !touching) {
      // A gentle sway that always comes back to the side with the gifts.
      spin = Math.min(1, spin + dt * 0.5)
      const o = room.orbit, home = Math.round(o.yaw / (Math.PI * 2)) * Math.PI * 2 + Math.sin(time * 0.35) * 0.5
      o.yaw += (home - o.yaw) * Math.min(1, dt * 0.8) * spin
    } else spin = 0
    if (s === room || (s as ArStage).placed) xmas.update(dt, time, s.camera)
    quality.frame(s)
    if (debug) showDebug()
  })
  attach(s)
}

// --- Getting into AR or the room -------------------------------------------

async function begin(tryAr: boolean) {
  if (getState() !== 'landing') return
  audio.unlock()
  audio.sparkle(6)
  if (!tryAr) return enterRoom()
  if (!canCamera) { if (inApp) ui.inApp(); else void enterRoom('noAr'); return }
  try {
    // Still inside the tap: iOS insists on that for motion access.
    const { ArStage, askForMotion, loadEngine } = await arModule()
    const motion = askForMotion()
    setState('loading')
    ui.progress(0)
    if (!(await motion)) throw new Error('denied')
    const xr = await loadEngine(p => { if (getState() === 'loading') ui.progress(p) })
    const canvas = document.createElement('canvas')
    canvas.id = 'ar'
    canvas.setAttribute('aria-hidden', 'true')
    canvas.style.opacity = '0'
    room.canvas.after(canvas)
    const s = (ar = new ArStage(canvas))
    // The permission prompt itself does not count towards the ten seconds.
    await Promise.race([s.start(xr), stalled()])
    room.pause()
    stage = s
    s.anchor.add(xmas)
    quality.moved(s)
    // The tree is still hidden; show it for the moment it takes to list what must be prepared.
    s.anchor.visible = true
    warmUp(s)
    s.anchor.visible = false
    hook(s)
    canvas.style.opacity = ''
    room.canvas.style.display = 'none'
    ui.arMode(true)
    ui.setCoach('scan')
    setState('scanning')
    armTip()
    s.onReady = r => {
      const st = getState()
      if (st !== 'scanning' && st !== 'placing') return
      ui.setCoach(r ? 'place' : 'scan')
      setState(r ? 'placing' : 'scanning')
      if (r) audio.chime(4, 0.08)
      else armTip()
    }
  } catch (e) {
    if (debug) lastError = String((e as Error).message)
    ar?.dispose()
    ar?.canvas.remove()
    ar = null
    stage = room
    room.canvas.style.display = ''
    ui.resetCta()
    if (inApp) { setState('landing'); room.resume(); ui.inApp(); return }
    if ((e as Error).message === 'denied') { guided = false; setState('landing'); room.resume(); ui.blocked(); return }
    void enterRoom('noAr')
  }
}
const arReady = wantAr ? import('./stage/ArStage') : null
const arModule = () => arReady ?? import('./stage/ArStage')

/** Fails ten seconds after the camera answer, or after a minute with no answer at all. */
async function stalled(): Promise<never> {
  const t0 = performance.now()
  let granted = 0
  for (;;) {
    await new Promise(r => setTimeout(r, 250))
    const now = performance.now()
    if (!granted) { try { const p = await navigator.permissions.query({ name: 'camera' as PermissionName }); if (p.state === 'granted') granted = now } catch { /* not supported */ } }
    if ((granted && now - granted > 10000) || now - t0 > 60000) throw new Error('timeout')
  }
}

let tip = 0
function armTip() {
  clearTimeout(tip)
  tip = window.setTimeout(() => { if (getState() === 'scanning') ui.setCoach('scanTip') }, 12000)
}

async function enterRoom(why?: 'noCam' | 'noAr') {
  stage = room
  if (xmas.parent !== room.anchor) { room.anchor.add(xmas); quality.moved(room) }
  room.resume()
  ui.arMode(false)
  setState('reveal')
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', '#0d1626')
  xmas.sun.intensity = 1.5
  const moved = room.enterRoom()
  if (why) ui.toast(why, 4200)
  await gsap.to(xmas.scale, { x: 0.001, y: 0.001, z: 0.001, duration: skipReveal ? 0 : 0.55, ease: 'back.in(1.4)' })
  xmas.visible = false
  if (!skipReveal) await moved
  xmas.visible = true
  xmas.scale.setScalar(1)
  play()
}

function play(again = false) {
  setState('reveal')
  xmas.reveal(() => {
    setState('play')
    xmas.populate()
    if (!again) hints()
  })
  if (skipReveal && !again) xmas.skipReveal()
}

function hints() {
  gsap.delayedCall(5.4, () => ui.toast('hint1', 3600))
  gsap.delayedCall(13, () => { if (!xmas.gifts.boxes.some(b => b.opened)) ui.toast('hint2', 3600) })
  gsap.delayedCall(26, () => { if (getState() === 'play') ui.toast('hint3', 4000) })
}

// --- Touch -----------------------------------------------------------------

let touching = false
const ndc = new THREE.Vector2(), caster = new THREE.Raycaster()
function aspect() { return innerWidth / innerHeight }
function at(x: number, y: number) {
  ndc.set((x / innerWidth) * 2 - 1, 1 - (y / innerHeight) * 2)
  caster.setFromCamera(ndc, stage.camera)
  return ndc
}
function ndcOfTree() { return xmas.localToWorld(new THREE.Vector3(0, 0.62, 0)).project(stage.camera) }

function attach(s: Stage) {
  let moving = false
  const arPlaced = () => s === ar && ar!.placed
  gestures(s.canvas, {
    tap(x, y) {
      at(x, y)
      const st = getState()
      if (st === 'placing' && s === ar) {
        ar!.place()
        audio.unlock()
        navigator.vibrate?.(20)
        gsap.fromTo(xmas.scale, { x: 1, y: 1, z: 1 }, { x: 1, y: 1, z: 1, duration: 0.01 })
        play()
      } else if (st === 'landing') { audio.unlock(); if (xmas.tap(caster.ray, ndc, s.camera, aspect())) return }
      else if (st === 'play') xmas.tap(caster.ray, ndc, s.camera, aspect())
      else if (st === 'cinema') { xmas.closeCinema(); ui.cineSound(false) }
    },
    longPress(x, y) {
      if (getState() !== 'play') return false
      at(x, y)
      const ok = xmas.removeAt(ndc, s.camera, aspect())
      if (ok) ui.canUndo(true)
      return ok
    },
    dragStart(x, y) {
      touching = true
      moving = false
      if (arPlaced() && getState() === 'play') {
        // In AR a drag that starts near the base slides the scene across the table.
        at(x, y)
        const p = ar!.groundAt(ndc.x, ndc.y)
        moving = !!p && p.distanceTo(ar!.anchor.position) < 1.1 * ar!.anchor.scale.x
      }
    },
    drag(dx, dy, x, y) {
      if (getState() === 'game') { at(x, y); xmas.game.steer(ndc.x * 1.25); return }
      if (s === room) {
        room.orbit.yaw -= dx * 0.0062
        if (getState() !== 'landing') room.orbit.pitch = THREE.MathUtils.clamp(room.orbit.pitch + dy * 0.004, 0.06, 0.95)
      } else if (moving) {
        const a = ar!, now = a.groundAt(...at(x, y).toArray() as [number, number]), was = a.groundAt(...at(x - dx, y - dy).toArray() as [number, number])
        if (now && was) { const d = now.sub(was); if (d.length() < 0.6) a.anchor.position.add(d.setY(0)) }
      }
    },
    dragEnd(v) { touching = false; if (s === room && getState() !== 'game') room.orbit.vYaw = THREE.MathUtils.clamp(-v * 0.0045, -4, 4) },
    pinch(r) {
      if (getState() === 'landing') return
      if (s === room) room.orbit.dist = THREE.MathUtils.clamp(room.orbit.dist / r, 0.5, 1.35)
      else if (arPlaced()) s.anchor.scale.setScalar(THREE.MathUtils.clamp(s.anchor.scale.x * r, 0.4, 3))
    },
    twist(a) { if (s === room) room.orbit.yaw += a; else if (arPlaced()) s.anchor.rotation.y -= a },
  })
}

function dragOrnament(type: OrnamentType, x: number, y: number, done: boolean) {
  at(x, y)
  const cam = stage.camera, d = xmas.decor
  const slot = d.nearest(ndc.x, ndc.y, cam, aspect(), 'free', 0.24)
  if (done) {
    d.hideGhost()
    if (slot) { xmas.place(slot.index, type); ui.canUndo(true) } else audio.tick()
    return
  }
  const depth = cam.position.distanceTo(xmas.getWorldPosition(new THREE.Vector3())) - 0.55 * xmas.getWorldScale(new THREE.Vector3()).x
  const p = caster.ray.at(Math.max(0.3, depth), new THREE.Vector3())
  if (!d.ghost.visible) d.ghost.position.copy(d.worldToLocal(p.clone()))
  d.showGhost(type, p, slot, cam)
}

function magic(k: string) {
  const g = xmas.gifts.boxes
  if (k === 'santa') { if (!xmas.callSanta()) audio.tick() }
  if (k === 'game') { ui.toast('gameHow', 3500); xmas.startGame() }
  if (k === 'gift') {
    const c = [1, 2, 0, 3, 5, 4].find(i => !g[i]!.opened)
    if (c === undefined) xmas.rewrap()
    else xmas.openGift(c)
  }
  if (k === 'cinema') xmas.openCinema()
  if (k === 'tuktuk') xmas.callTukTuk()
  if (k === 'shake') xmas.flurry()
  if (k === 'candles') xmas.lightCandles()
  if (k === 'train') xmas.horn()
  if (k === 'village') xmas.toggleVillage()
  if (k === 'snowman') xmas.tapSnowman()
  if (k === 'fireworks') for (let i = 0; i < 4; i++) gsap.delayedCall(i * 0.35, () => xmas.fireworksNow())
}
bus.on('state', s => { if (s === 'cinema') ui.cineSound(!!config.clips.length) })
bus.on('gameover', n => { setState('play'); ui.gameOver(n, xmas.game.best); audio.fanfare(); xmas.fx.confetti({ x: 0, y: 1.1, z: 0.4 }, 140) })
onShake(() => { if (getState() === 'play') xmas.flurry() })

// --- Photo and clip --------------------------------------------------------

/** Counts down on screen, so everyone can get into the picture. */
async function countIn(sec: number) {
  for (let n = sec; n > 0; n--) { ui.timer(n); audio.tick(); await new Promise(r => setTimeout(r, 1000)) }
  ui.timer(0)
}

async function photo(wait: number, card: boolean) {
  setState('photo')
  try {
    const c = await cap()
    await countIn(wait)
    audio.shutter()
    const p = c.takePhoto(stage, card)
    ui.flash()
    navigator.vibrate?.(15)
    shot = await p
    ui.shot(shot)
  } catch { setState('play') }
}

/** The scene stays playable while it records. */
async function clip(wait: number) {
  if (recorder) return
  setState('photo')
  try {
    const c = await cap()
    await countIn(wait)
    setState('play')
    ui.toast('clipOn', 2600)
    audio.chime(4, 0.08)
    const r = c.recordClip(stage, audio, quality.tier > 1, s => ui.recording(s, c.CLIP_SECONDS))
    recorder = r
    shot = await r.done
    ui.recording(null)
    audio.duck(true)
    document.querySelector('#d-shot')!.addEventListener('close', () => audio.duck(false), { once: true })
    ui.shot(shot)
  } catch { ui.recording(null); setState('play'); ui.toast('clipFail', 5000) }
  recorder = null
}

// --- Housekeeping ----------------------------------------------------------

document.addEventListener('visibilitychange', () => {
  const v = xmas.globe.video
  if (document.hidden) { recorder?.stop(); audio.pause(); stage.pause(); gsap.globalTimeline.pause(); v?.pause() }
  else { audio.resume(); stage.resume(); gsap.globalTimeline.resume(); void v?.play() }
})
addEventListener('pointerup', () => audio.unlock(), { passive: true })
document.addEventListener('click', e => { if ((e.target as HTMLElement).closest('button:not([data-sheet], [data-orn], [data-step], #photo, #snap)')) audio.tick() })
document.addEventListener('contextmenu', e => { if (!(e.target as HTMLElement).closest('.media')) e.preventDefault() })
document.addEventListener('gesturestart', e => e.preventDefault())

/** Tray pictures are drawn from the real models, so they always match. */
let drawn = false
function thumbs() {
  if (drawn) return
  drawn = true
  const r = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true })
  r.setSize(198, 240)
  r.toneMapping = THREE.NeutralToneMapping
  const s = new THREE.Scene(), c = new THREE.OrthographicCamera(-0.066, 0.066, 0.08, -0.08, 0.01, 2)
  s.environment = softEnvironment(r)
  const l = new THREE.DirectionalLight('#fff4e4', 2.6)
  l.position.set(-1, 2, 2)
  s.add(l)
  const m = new THREE.Mesh(new THREE.BufferGeometry(), toyMat)
  m.rotation.y = 0.35
  s.add(m)
  c.position.set(0, 0, 1)
  const out = {} as Record<OrnamentType, string>
  for (const o of ORNAMENTS) {
    m.geometry = xmas.decor.geometries[o]
    m.geometry.computeBoundingBox()
    m.position.y = -(m.geometry.boundingBox!.max.y + m.geometry.boundingBox!.min.y) / 2
    r.render(s, c)
    out[o] = r.domElement.toDataURL()
  }
  s.environment.dispose()
  r.dispose()
  r.forceContextLoss()
  ui.thumbs(out)
}
const idle = (f: () => void) => ('requestIdleCallback' in window ? requestIdleCallback(f, { timeout: 3000 }) : setTimeout(f, 200))
setTimeout(() => idle(() => { room.prepare(); idle(() => { thumbs(); void cap() }) }), 1000)

if (config.theme === 'newyear') {
  void import('./themes/newyear').then(({ countdown }) => {
    const tick = () => {
      const c = countdown(), s = getState()
      ui.count(c && s === 'play' ? `${c.d ? `${c.d} ${t('days')} ` : ''}${c.text} ${getLang() === 'en' ? t('countdown') : ''}` : null)
    }
    setInterval(tick, 1000)
  })
}

let box: HTMLElement | null = null
function showDebug() {
  if (!box) { box = document.createElement('div'); box.className = 'debug'; document.querySelector('#ui')!.append(box) }
  const i = stage.renderer.info.render
  box.textContent = `${stage.kind}  ${getState()}\nfps ${quality.fps.toFixed(0)}  tier ${quality.tier}\ncalls ${i.calls}\ntris ${(i.triangles / 1000).toFixed(0)}k\ntrack ${ar?.tracking ?? '-'}\nerr ${lastError}`
}
let lastError = '-'
if (debug) addEventListener('error', e => { lastError = e.message })
if (debug || import.meta.env.DEV) Object.assign(window, { audio, xmas, room, gsap })
