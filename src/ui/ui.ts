import { bus, getState, setState } from '../app/state'
import { config } from '../app/config'
import { GREETINGS, applyLang, t, type Key, type Lang } from '../i18n'
import { ORNAMENTS, type OrnamentType } from '../scene/Ornaments'
import { LIGHT_MODES } from '../scene/Lights'
import type { TreeStyle } from '../scene/Tree'
import { icons } from './icons'
import './style.css'

export type Actions = {
  start(): void
  start3d(): void
  skip(): void
  light(m: number): void
  style(s: TreeStyle): void
  snow(l: number): void
  hang(o: OrnamentType): void
  dragOrnament(o: OrnamentType, x: number, y: number, done: boolean): void
  decorAll(): void
  undo(): void
  magic(k: string): void
  view(k: 'bigger' | 'smaller' | 'left' | 'right'): void
  again(): void
  replay(): void
  home(): void
  photo(wait: number, card: boolean): void
  clip(wait: number): void
  stopClip(): void
  save(): Promise<boolean>
  share(): Promise<boolean>
  mute(): boolean
  sound(): void
  sheet(px: number): void
  closeCinema(): void
  unmuteClip(): void
  music(l: number): void
  step(n: number): void
  retry(): void
  game(): void
  stopGame(): void
  nudge(d: number): void
}

const $ = <T extends HTMLElement = HTMLElement>(s: string) => document.querySelector<T>(s)!
const T = (k: Key, tag = 'span') => `<${tag} data-t="${k}"></${tag}>`
const f = config.flags

const magicTiles: [string, keyof typeof icons, Key, boolean][] = [
  ['gift', 'gift', 'gift', true], ['cinema', 'globe', 'cinema', f.cinema], ['shake', 'shake', 'shake', true], ['tuktuk', 'tuktuk', 'tuktuk', f.tuktuk],
  ['candles', 'candle', 'candles', f.feast], ['train', 'train', 'train', f.train], ['village', 'village', 'village', f.village],
  config.theme === 'newyear' ? ['fireworks', 'firework', 'fireworks', true] : ['snowman', 'sparkle', 'snowman', f.snowman],
]

/** The animated picture for each step of the guide. */
const demos = {
  motion: `<div class="ph"><i class="wave"></i><i class="wave w2"></i><div class="ask">${icons.shake}<b data-t="askMotion"></b><span data-t="allow"></span></div></div><i class="finger"></i>`,
  camera: `<div class="ph"><i class="lens"></i><div class="ask">${icons.video}<b data-t="askCamera"></b><span data-t="allow"></span></div></div><i class="finger"></i>`,
  scan: `<i class="desk"></i><div class="ph move"><i class="ring"></i></div>`,
  place: `<i class="desk"></i><div class="ph"><i class="ring on"></i><svg class="mini" viewBox="0 0 64 80"><path d="M32 12 50 34h-8l12 17H10l12-17h-8z" fill="#3f9a5b"/><rect x="28" y="51" width="8" height="10" fill="#a8733f"/><circle cx="25" cy="42" r="3" fill="#d3232f"/><circle cx="38" cy="36" r="3" fill="#ffcf5c"/><circle cx="34" cy="25" r="2.500" fill="#d3232f"/><path d="m32 3 2.300 4.800 5.200.7-3.800 3.600.9 5.200-4.600-2.500-4.600 2.500.9-5.200-3.800-3.600 5.200-.7z" fill="#ffcf5c"/></svg></div><i class="finger tap"></i>`,
}

export function buildUI(a: Actions, o: { ar: boolean; clip: boolean; ios: boolean; music: number }) {
  const langs = `<div class="langs" role="group" data-l="language"><button data-lang="en" lang="en">EN</button><button data-lang="si" lang="si">සිං</button><button data-lang="ta" lang="ta">த</button></div>`
  const brand = `<div class="brand">${config.brand.logo ? `<img src="${config.brand.logo}" alt="${config.brand.name}">` : config.brand.name}</div>`
  const guide: [keyof typeof demos, Key, Key][] = o.ios
    ? [['motion', 'ios1', 'ios1b'], ['camera', 'ios2', 'ios2b'], ['place', 'ios3', 'ios3b']]
    : [['camera', 'and1', 'and1b'], ['scan', 'and2', 'and2b'], ['place', 'and3', 'and3b']]
  const fixes: Key[] = o.ios ? ['iosFix1', 'iosFix2', 'iosFix3'] : ['andFix1', 'andFix2', 'andFix3']
  $('#ui').innerHTML = `
  <main class="landing">
    <div class="copy"><p class="dept" lang="en"><b>${config.brand.department}</b><span>Make Banking simple &amp; joyful</span></p><h1 data-t="headline"></h1><p class="sub" data-t="${o.ar ? 'sub' : 'subDesk'}"></p></div>
    <div class="go">
      <button class="cta" id="start"><span class="load"></span><span id="ctaText" data-t="${o.ar ? 'start' : 'start3d'}"></span><span class="disc">${icons.arrow}</span></button>
      ${o.ar ? `<button class="link" id="start3d" data-t="in3d"></button>` : ''}
      <p class="small">${o.ar ? '<span data-t="privacy"></span><br>' : ''}<span data-t="footer"></span></p>
      <div class="qr"><div id="qr"></div>${T('scanQr')}</div>
    </div>
    <header class="bar">${brand}${langs}</header>
  </main>

  <div class="coach" aria-live="polite">
    <div class="hand"><svg viewBox="0 0 150 120" fill="none" aria-hidden="true"><path d="M18 104h114" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-dasharray="1 9"/><g class="phone"><rect x="55" y="18" width="42" height="74" rx="9" fill="#fff"/><rect x="59" y="23" width="34" height="60" rx="5" fill="#12281f"/><path d="m76 36 9 13h-4l6 10H65l6-10h-4z" fill="#5fae74"/><path d="M97 62c7-3 12 0 13 6 1 9-3 18-12 26l-14 12H62c-5-6-9-15-9-22 0-5 5-6 8-2" fill="#f0c9a5" stroke="#fff" stroke-width="2.500"/></g></svg></div>
    <p class="pill" id="coachText"></p>
  </div>

  <p class="greet" aria-live="polite"></p>
  <button class="btn skip" id="skip" data-t="skip"></button>

  <section class="play">
    <header class="bar">${brand}<div class="group"><button class="round" id="again" data-l="again" hidden>${icons.pin}</button><button class="round" id="mute"></button></div></header>

    <div class="sheet" id="s-decor"><p class="tip" data-t="dragTip"></p>
      <div class="reel">${ORNAMENTS.map(x => `<button data-orn="${x}" data-l="${x}"><img alt="" draggable="false"></button>`).join('')}</div>
      <div class="row"><button class="btn dark" id="decorAll">${icons.sparkle}${T('decorAll')}</button><button class="btn icon" id="undo" data-l="undo">${icons.undo}</button></div>
    </div>

    <div class="sheet" id="s-lights">
      <div class="seg" id="modes">${LIGHT_MODES.map((m, i) => `<button data-mode="${i}" aria-pressed="${!i}">${T(m)}</button>`).join('')}</div>
      <h2 data-t="treeStyle"></h2>
      <div class="seg" id="styles">${([['classic', 'classic', '#2f7a45'], ['snowy', 'snowy', '#bcd9d3'], ['gold', 'goldTree', '#e3ac3f']] as const).map(([s, k, c], i) => `<button data-style="${s}" aria-pressed="${!i}"><i class="dot" style="background:${c}"></i>${T(k)}</button>`).join('')}</div>
      <h2 data-t="snow"></h2>
      <div class="seg" id="snows">${(['off', 'light', 'heavy'] as const).map((k, i) => `<button data-snow="${i}" aria-pressed="${i === 1}">${T(k)}</button>`).join('')}</div>
    </div>

    <div class="sheet" id="s-shoot">
      <div class="shoot"><button class="btn dark" id="snap">${icons.camera}${T('snap')}</button>${o.clip && f.clip ? `<button class="btn berry" id="clip">${icons.video}${T('clip')}</button>` : ''}</div>
      <h2 data-t="timer"></h2>
      <div class="seg" id="waits"><button data-wait="0" aria-pressed="true">${T('off')}</button><button data-wait="3" aria-pressed="false">3 s</button><button data-wait="10" aria-pressed="false">10 s</button></div>
      <h2 data-t="frame"></h2>
      <div class="seg" id="frames"><button data-card="1" aria-pressed="true">${T('framed')}</button><button data-card="0" aria-pressed="false">${T('full')}</button></div>
    </div>

    <div class="sheet" id="s-magic"><div class="grid">
      <button class="wide berry" data-magic="santa">${icons.santa}${T('santa')}</button>
      ${f.game ? `<button class="wide" data-magic="game">${icons.sack}${T('game')}</button>` : ''}
      ${magicTiles.filter(m => m[3]).map(([k, i, l]) => `<button data-magic="${k}">${icons[i]}${T(l)}</button>`).join('')}
    </div></div>

    <div class="sheet" id="s-more">
      <h2 data-t="view"></h2>
      <div class="seg">${(['smaller', 'bigger', 'left', 'right'] as const).map((k, i) => `<button data-view="${k}" data-l="${k}">${[icons.minus, icons.plus, icons.left, icons.right][i]}</button>`).join('')}</div>
      <h2 data-t="music"></h2>
      <div class="seg" id="music">${(['off', 'low', 'high'] as const).map((k, i) => `<button data-music="${i}" aria-pressed="${i === o.music}">${T(k)}</button>`).join('')}</div>
      <h2 data-t="language"></h2>
      <div class="seg" role="group"><button data-lang="en" lang="en">English</button><button data-lang="si" lang="si">සිංහල</button><button data-lang="ta" lang="ta">தமிழ்</button></div>
      <div class="grid three">
        <button id="replay">${icons.replay}${T('restart')}</button>
        <button id="credits">${icons.link}${T('credits')}</button>
      </div>
    </div>

    <nav class="dock">
      <button data-sheet="decor" aria-expanded="false">${icons.ornament}${T('decorate')}</button>
      <button data-sheet="lights" aria-expanded="false">${icons.bulb}${T('lights')}</button>
      <button class="shutter" id="photo" data-sheet="shoot" data-l="shoot" aria-expanded="false"><i></i></button>
      <button data-sheet="magic" aria-expanded="false">${icons.wand}${T('magic')}</button>
      <button data-sheet="more" aria-expanded="false">${icons.more}${T('more')}</button>
    </nav>
  </section>
  ${config.theme === 'newyear' ? '<p class="count" id="count" hidden></p>' : ''}
  <p class="toast" role="status"></p>

  <section class="over cine"><button class="round x" id="cineX" data-l="close">${icons.close}</button><button class="btn" id="cineSound" hidden>${icons.sound}${T('unmute')}</button></section>
  <section class="over game">
    <div class="score"><span class="sr" data-t="score"></span><b id="gScore">0</b><span class="meter" role="timer"><i id="gTime"></i></span></div>
    <button class="round x" id="gameX" data-l="close">${icons.close}</button>
    <div class="pads"><button class="round" data-nudge="-0.22" data-l="left">←</button><button class="round" data-nudge="0.22" data-l="right">→</button></div>
  </section>
  <div class="recbar" hidden><button class="btn" id="recStop"><i></i><span id="recTime">0:00</span>${T('stop')}</button></div>
  <p class="timer" role="timer" hidden></p>
  <div class="flash"></div>
  <p class="maker" lang="en">Made by Buddhi Sandeepa</p>

  <dialog class="shot" id="d-shot"><h2 class="sr" data-t="photoReady"></h2><div id="media"></div>
    <div class="row"><button class="btn dark" id="share">${icons.share}${T('share')}</button><button class="btn" id="save">${icons.save}${T('save')}</button></div>
    <div class="row"><button class="btn" id="retake">${icons.retake}${T('retake')}</button></div></dialog>
  <dialog class="card" id="d-card"><p class="big" lang="en">${GREETINGS.en}</p><p class="line" lang="si">${GREETINGS.si}</p><p class="line" lang="ta">${GREETINGS.ta}</p><p class="from">${config.brand.name}<br>${config.brand.department}</p><div class="stack"><button class="btn dark" data-close data-t="close"></button></div></dialog>
  <dialog id="d-over"><h2 data-t="wellDone"></h2><p class="scorebig" id="oScore">0</p><p><span data-t="best"></span> <b id="oBest">0</b></p><div class="stack"><button class="btn dark" id="gAgain" data-t="playAgain"></button><button class="btn" id="gDone" data-t="done"></button></div></dialog>
  <dialog id="d-inapp"><h2 data-t="inappTitle"></h2><p data-t="inappBody"></p><div class="stack"><button class="btn dark" id="copy">${icons.link}${T('copy')}</button><button class="btn" id="inapp3d" data-t="in3d"></button></div></dialog>
  <dialog class="guide" id="d-guide"><button class="round gx" data-close data-l="close">${icons.close}</button><h2 data-t="steps"></h2>
    <div class="demo" aria-hidden="true"></div>
    <ol>${guide.map(([, a, b], i) => `<li><button data-step="${i}"><i>${i + 1}</i><span><b data-t="${a}"></b><small data-t="${b}"></small></span></button></li>`).join('')}</ol>
    <div class="stack"><button class="btn dark" id="allow" autofocus>${T('allowStart')}${icons.arrow}</button></div></dialog>
  <dialog class="guide" id="d-fix"><h2 data-t="blocked"></h2>
    <ol class="fix">${fixes.map((k, i) => `<li><div><i>${i + 1}</i><b data-t="${k}"></b></div></li>`).join('')}</ol>
    <div class="stack"><button class="btn dark" id="retry">${icons.retake}${T('tryAgain')}</button><button class="btn" id="fix3d" data-t="in3d"></button></div></dialog>
  <dialog class="cred" id="d-cred"><h2 data-t="credits"></h2>
    <p>Created by ${config.brand.department}, ${config.brand.name}.</p>
    <p>AR tracking uses the 8th Wall engine, created by Niantic Spatial. Copyright © 2026 Niantic Spatial, Inc. All rights reserved. Used unmodified under the <a href="/external/xr/LICENSE" target="_blank" rel="noopener">engine licence</a>, which includes a disclaimer of warranties. Niantic Spatial does not sponsor or endorse this app.</p>
    <p>All models, characters, sounds and artwork were made for this app. “Jingle Bells” and “Silent Night” are public domain songs, played here by the app itself.</p>
    <p>Built with three.js and GSAP. Set in Google Sans Flex, Young Serif, Noto Sans Sinhala and Noto Sans Tamil, all under the SIL Open Font License.</p>
    <div class="stack"><button class="btn dark" data-close data-t="close"></button></div></dialog>`

  const on = (sel: string, fn: () => void) => { const e = document.querySelector(sel); e?.addEventListener('click', fn) }
  const each = (sel: string, fn: (e: HTMLElement) => void) => document.querySelectorAll<HTMLElement>(sel).forEach(e => e.addEventListener('click', () => fn(e)))
  const press = (box: string, e: HTMLElement | null) => document.querySelectorAll(`${box} button`).forEach(b => b.setAttribute('aria-pressed', String(b === e)))

  // Sheets
  let open = ''
  const sheet = (n: string) => {
    if (!n && !open) return
    open = open === n ? '' : n
    if (open) $('.toast').classList.remove('on')
    document.querySelectorAll<HTMLElement>('.sheet').forEach(s => { const y = s.id === `s-${open}`; s.classList.toggle('on', y); s.inert = !y })
    a.sheet(open ? $(`#s-${open}`).offsetHeight : 0)
    document.querySelectorAll('[data-sheet]').forEach(b => b.setAttribute('aria-expanded', String((b as HTMLElement).dataset.sheet === open)))
  }
  document.querySelectorAll<HTMLElement>('.sheet').forEach(s => { s.inert = true })

  // Guide: plays through its steps by itself; tapping a step shows that one.
  let walk = 0
  const show = (n: number) => {
    const d = $('.demo')
    d.innerHTML = demos[guide[n]![0]]
    d.querySelectorAll<HTMLElement>('[data-t]').forEach(e => { e.textContent = t(e.dataset.t as Key) })
    document.querySelectorAll('[data-step]').forEach((b, i) => b.setAttribute('aria-current', i === n ? 'step' : 'false'))
    a.step(n)
    clearTimeout(walk)
    walk = window.setTimeout(() => { if ($<HTMLDialogElement>('#d-guide').open) show((n + 1) % guide.length) }, 3000)
  }
  each('[data-step]', e => show(+e.dataset.step!))
  $('#d-guide').addEventListener('close', () => clearTimeout(walk))
  on('#allow', () => { $<HTMLDialogElement>('#d-guide').close(); a.start() })
  on('#retry', a.retry)
  on('#fix3d', () => { $<HTMLDialogElement>('#d-fix').close(); a.start3d() })
  each('[data-music]', e => { press('#music', e); a.music(+e.dataset.music!) })

  on('#start', () => a.start()); on('#start3d', a.start3d); on('#skip', a.skip)
  each('[data-sheet]', e => { if (e.id === 'photo' && document.body.dataset.rec) return a.stopClip(); sheet(e.dataset.sheet!); a.sound() })
  each('[data-lang]', e => { applyLang(e.dataset.lang as Lang); setMute(muted); if (coach) setCoach(coach) })
  each('[data-mode]', e => a.light(+e.dataset.mode!))
  each('[data-style]', e => { press('#styles', e); a.style(e.dataset.style as TreeStyle) })
  each('[data-snow]', e => { press('#snows', e); a.snow(+e.dataset.snow!) })
  each('[data-magic]', e => { sheet(''); a.magic(e.dataset.magic!) })
  each('[data-view]', e => a.view(e.dataset.view as 'bigger'))
  each('[data-close]', e => e.closest('dialog')!.close())
  each('[data-nudge]', e => a.nudge(+e.dataset.nudge!))
  on('#decorAll', () => { sheet(''); a.decorAll() }); on('#undo', a.undo)
  on('#again', () => { sheet(''); a.again() }); on('#replay', () => { sheet(''); a.replay() })
  let wait = 0, card = true
  each('[data-wait]', e => { press('#waits', e); wait = +e.dataset.wait! })
  each('[data-card]', e => { press('#frames', e); card = e.dataset.card === '1' })
  on('#snap', () => { sheet(''); a.photo(wait, card) }); on('#clip', () => { sheet(''); a.clip(wait) }); on('#recStop', a.stopClip)
  on('#save', () => void a.save().then(ok => { if (ok) toast('saved') }))
  on('#share', () => void a.share().then(ok => { if (!ok) toast('saved') }))
  on('#retake', () => $<HTMLDialogElement>('#d-shot').close())
  on('#credits', () => $<HTMLDialogElement>('#d-cred').showModal())
  on('#cineX', a.closeCinema); on('#cineSound', () => { a.unmuteClip(); $('#cineSound').hidden = true })
  on('#gameX', a.stopGame)
  on('#gAgain', () => { $<HTMLDialogElement>('#d-over').close(); a.game() })
  on('#gDone', () => $<HTMLDialogElement>('#d-over').close())
  on('#copy', () => void copy())
  on('#inapp3d', () => { $<HTMLDialogElement>('#d-inapp').close(); a.start3d() })
  $('#d-shot').addEventListener('close', () => { $('#media').replaceChildren(); if (getState() === 'photo') setState('play') })

  async function copy() {
    try { await navigator.clipboard.writeText(location.href) } catch {
      const x = document.createElement('textarea'); x.value = location.href; $('#d-inapp').append(x); x.select(); document.execCommand('copy'); x.remove()
    }
    $('#copy span').textContent = t('copied')
  }

  // Mute
  let muted = false
  const setMute = (m: boolean) => { muted = m; const b = $('#mute'); b.innerHTML = m ? icons.mute : icons.sound; b.setAttribute('aria-label', t(m ? 'unmute' : 'mute')) }
  on('#mute', () => setMute(a.mute()))

  // Ornaments: a tap hangs one, an upward pull drags it onto the tree.
  document.querySelectorAll<HTMLElement>('[data-orn]').forEach(e => {
    const type = e.dataset.orn as OrnamentType
    let sx = 0, sy = 0, id = -1, live = false
    e.addEventListener('pointerdown', p => { sx = p.clientX; sy = p.clientY; id = p.pointerId; live = false })
    e.addEventListener('pointermove', p => {
      if (p.pointerId !== id) return
      if (!live && sy - p.clientY > 10 && sy - p.clientY > Math.abs(p.clientX - sx)) { live = true; e.setPointerCapture(id); $('#s-decor').classList.add('drag') }
      if (live) a.dragOrnament(type, p.clientX, p.clientY - 46, false)
    })
    const end = (p: PointerEvent) => { if (p.pointerId !== id) return; id = -1; if (live) { a.dragOrnament(type, p.clientX, p.clientY - 46, true); setTimeout(() => { live = false }, 0) } }
    e.addEventListener('pointerup', end)
    e.addEventListener('pointercancel', end)
    e.addEventListener('click', () => { if (!live) a.hang(type) })
    // Without this, iOS scrolls the strip instead of starting the drag.
    e.addEventListener('touchmove', v => { if (live) v.preventDefault() }, { passive: false })
  })

  let timer = 0
  const toast = (k: Key, ms = 3200) => {
    if (open) return
    const e = $('.toast')
    e.textContent = t(k)
    e.classList.add('on')
    clearTimeout(timer)
    timer = window.setTimeout(() => e.classList.remove('on'), ms)
  }
  let coach: Key | '' = ''
  const setCoach = (k: Key) => { coach = k; $('#coachText').textContent = t(k) }

  bus.on('lights', m => press('#modes', document.querySelector(`[data-mode="${m}"]`)))
  bus.on('greeting', () => {
    const g = $('.greet')
    g.innerHTML = t('greeting').split(' ').map((w, i) => `<span style="--i:${i}">${w}</span>`).join(' ')
    requestAnimationFrame(() => g.classList.add('on'))
    setTimeout(() => g.classList.remove('on'), 5200)
  })
  bus.on('card', () => { if (getState() === 'play') $<HTMLDialogElement>('#d-card').showModal() })
  bus.on('score', ({ score, left }) => {
    const b = $('#gScore')
    if (b.textContent !== String(score)) { b.textContent = String(score); b.classList.remove('bump'); void b.offsetWidth; b.classList.add('bump') }
    $('#gTime').style.transform = `scaleX(${left / 30})`
  })
  bus.on('state', s => { if (s !== 'play' && open) sheet('') })

  applyLang()
  return {
    toast, setCoach, setMute,
    progress: (p: number) => { $('.cta').style.setProperty('--p', String(p)); $('#ctaText').textContent = `${t('loading')} ${Math.round(p * 100)}%` },
    resetCta: () => { $('#ctaText').textContent = t(o.ar ? 'start' : 'start3d') },
    arMode: (y: boolean) => { $('#again').hidden = !y },
    canUndo: (y: boolean) => { $<HTMLButtonElement>('#undo').disabled = !y },
    thumbs: (m: Record<OrnamentType, string>) => document.querySelectorAll<HTMLElement>('[data-orn]').forEach(e => { e.querySelector('img')!.src = m[e.dataset.orn as OrnamentType] }),
    flash: () => { const e = $('.flash'); e.classList.remove('on'); void e.offsetWidth; e.classList.add('on') },
    /** Seconds recorded so far, or null when it is over. */
    recording: (sec: number | null, max = 1) => {
      $('.recbar').hidden = sec === null
      if (sec === null) { delete document.body.dataset.rec; return }
      document.body.dataset.rec = '1'
      $('#recTime').textContent = `0:${String(Math.min(max, Math.floor(sec))).padStart(2, '0')}`
      $('#recStop').style.setProperty('--p', String(Math.min(1, sec / max)))
    },
    timer: (n: number) => { const e = $('.timer'); e.hidden = !n; e.innerHTML = `<b>${n}</b>` },
    shot: (b: Blob) => {
      const url = URL.createObjectURL(b), video = b.type.startsWith('video')
      const m = document.createElement(video ? 'video' : 'img')
      m.className = 'media'
      m.src = url
      if (m instanceof HTMLVideoElement) Object.assign(m, { controls: true, playsInline: true, loop: true, autoplay: true })
      else m.alt = t('photoReady')
      $('#media').replaceChildren(m)
      $<HTMLDialogElement>('#d-shot').showModal()
      $('#d-shot').addEventListener('close', () => URL.revokeObjectURL(url), { once: true })
    },
    gameOver: (score: number, best: number) => { $('#oScore').textContent = String(score); $('#oBest').textContent = String(best); $<HTMLDialogElement>('#d-over').showModal() },
    guide: () => { $<HTMLDialogElement>('#d-guide').showModal(); show(0) },
    blocked: () => $<HTMLDialogElement>('#d-fix').showModal(),
    inApp: () => $<HTMLDialogElement>('#d-inapp').showModal(),
    cineSound: (y: boolean) => { $('#cineSound').hidden = !y },
    qr: (svg: string) => { $('#qr').innerHTML = svg; $('.landing').classList.add('has-qr') },
    count: (s: string | null) => { const e = document.querySelector<HTMLElement>('#count'); if (e) { e.hidden = !s; if (s) e.textContent = s } },
  }
}
