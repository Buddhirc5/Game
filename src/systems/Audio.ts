const NOTE = (n: number) => 440 * Math.pow(2, (n - 69) / 12)
// [midi, beats]; 0 is a rest. Both tunes are public domain compositions, synthesised here.
const JINGLE: [number, number][] = [
  [76, 1], [76, 1], [76, 2], [76, 1], [76, 1], [76, 2], [76, 1], [79, 1], [72, 1.5], [74, .5], [76, 4],
  [77, 1], [77, 1], [77, 1.5], [77, .5], [77, 1], [76, 1], [76, 1], [76, .5], [76, .5], [76, 1], [74, 1], [74, 1], [76, 1], [74, 2], [79, 2],
  [76, 1], [76, 1], [76, 2], [76, 1], [76, 1], [76, 2], [76, 1], [79, 1], [72, 1.5], [74, .5], [76, 4],
  [77, 1], [77, 1], [77, 1.5], [77, .5], [77, 1], [76, 1], [76, 1], [76, .5], [76, .5], [79, 1], [79, 1], [77, 1], [74, 1], [72, 4], [0, 4],
]
const SILENT: [number, number][] = [
  [79, 1.5], [81, .5], [79, 1], [76, 3], [79, 1.5], [81, .5], [79, 1], [76, 3], [86, 2], [86, 1], [83, 3], [84, 2], [84, 1], [79, 3],
  [81, 2], [81, 1], [84, 1.5], [83, .5], [81, 1], [79, 1.5], [81, .5], [79, 1], [76, 3], [81, 2], [81, 1], [84, 1.5], [83, .5], [81, 1], [79, 1.5], [81, .5], [79, 1], [76, 3],
  [86, 2], [86, 1], [89, 1.5], [86, .5], [83, 1], [84, 3], [88, 3], [84, 1], [79, 1], [76, 1], [79, 1.5], [77, .5], [74, 1], [72, 5], [0, 4],
]
const DECK_A: [number, number][] = [[79, 1.5], [77, .5], [76, 1], [74, 1], [72, 1], [74, 1], [76, 1], [72, 1], [74, .5], [76, .5], [77, .5], [74, .5], [76, 1.5], [74, .5], [72, 1], [71, 1], [72, 2]]
const DECK: [number, number][] = [
  ...DECK_A, ...DECK_A,
  [74, 1.5], [76, .5], [77, 1], [74, 1], [76, 1.5], [77, .5], [79, 1], [74, 1], [76, .5], [78, .5], [79, 1], [81, .5], [83, .5], [84, 1], [83, 1], [81, 1], [79, 2],
  [79, 1.5], [77, .5], [76, 1], [74, 1], [72, 1], [74, 1], [76, 1], [72, 1], [81, .5], [81, .5], [81, .5], [81, .5], [79, 1.5], [77, .5], [76, 1], [74, 1], [72, 2], [0, 4],
]
type Song = { tune: [number, number][]; bar: number; beat: number; chords: string }
/** One chord per bar. C, F and G as written; D is D major. */
const SONGS: Record<'silent' | 'jingle' | 'deck', Song> = {
  silent: { tune: SILENT, bar: 3, beat: 0.6, chords: 'CCCCGGCCFFCCFFCCGGCCCGCCC' },
  jingle: { tune: JINGLE, bar: 4, beat: 0.36, chords: 'CCCCFCDGCCCCFCGCC' },
  deck: { tune: DECK, bar: 4, beat: 0.4, chords: 'CCGCCCGCGCGGCCFCC' },
}
const ORDER = ['silent', 'deck', 'jingle'] as const
const CHORD: Record<string, number[]> = { C: [48, 55, 60, 64], F: [41, 53, 57, 60], G: [43, 55, 59, 62], D: [50, 54, 57, 62] }
/** Off, low and high. Low is the default: there, but behind everything. */
export const MUSIC = [0, 0.4, 0.8]
const KEY = 'cotyt.mute.v1', MKEY = 'cotyt.music.v1'

/** Every sound is made in the browser, so there are no recordings to license. */
export class AudioEngine {
  private ctx: AudioContext | null = null
  private out!: GainNode
  private music!: GainNode
  private wet!: ConvolverNode
  private noise!: AudioBuffer
  private tap: MediaStreamAudioDestinationNode | null = null
  private timer = 0
  private queue: { t: number; i: number; bar: number; barAt: number; song: (typeof ORDER)[number] } | null = null
  private ducked = false
  /** Set on slower phones to leave out the echo, which is costly to work out. */
  dry = false
  level = (() => { try { const v = localStorage.getItem(MKEY); return v === null ? 1 : Math.min(2, Math.max(0, +v || 0)) } catch { return 1 } })()
  muted = (() => { try { return localStorage.getItem(KEY) === '1' } catch { return false } })()

  /** Must be called from a tap. */
  unlock() {
    if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return
    if (this.ctx) { void this.ctx.resume(); return }
    const C = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
    if (!C) return
    // Lets sound play on an iPhone whose ring switch is on silent.
    const session = (navigator as unknown as { audioSession?: { type: string } }).audioSession
    if (session) try { session.type = 'playback' } catch { /* not supported */ }
    const c = (this.ctx = new C())
    this.out = c.createGain()
    this.out.gain.value = this.muted ? 0 : 0.85
    const comp = c.createDynamicsCompressor()
    this.out.connect(comp).connect(c.destination)
    this.music = c.createGain()
    this.music.gain.value = 0.0001
    this.music.connect(this.out)
    const n = c.sampleRate * (this.dry ? 0.02 : 2.2), ir = c.createBuffer(2, n, c.sampleRate)
    for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3.2) }
    this.wet = c.createConvolver()
    this.wet.buffer = ir
    const wg = c.createGain()
    wg.gain.value = 0.3
    if (!this.dry) this.wet.connect(wg).connect(this.out)
    this.noise = c.createBuffer(1, c.sampleRate, c.sampleRate)
    const nd = this.noise.getChannelData(0)
    for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1
    void c.resume()
    this.setMusic(this.level, 3)
    this.wind()
    this.carol('silent')
  }

  setMusic(level: number, fade = 0.4) {
    this.level = level
    try { localStorage.setItem(MKEY, String(level)) } catch { /* private mode */ }
    if (this.ctx) this.music.gain.setTargetAtTime(this.ducked ? 0 : MUSIC[level]!, this.ctx.currentTime, fade / 2)
  }
  /** Makes way for a video's own sound. */
  duck(on: boolean) { this.ducked = on; this.setMusic(this.level) }

  /** A faint winter wind under everything. */
  private wind() {
    const c = this.ctx!, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), l = c.createOscillator(), a = c.createGain()
    s.buffer = this.noise
    s.loop = true
    f.type = 'bandpass'
    f.frequency.value = 420
    f.Q.value = 0.9
    g.gain.value = 0.014
    l.frequency.value = 0.09
    a.gain.value = 170
    l.connect(a).connect(f.frequency)
    s.connect(f).connect(g).connect(this.out)
    s.start()
    l.start()
  }

  setMuted(m: boolean) {
    this.muted = m
    try { localStorage.setItem(KEY, m ? '1' : '0') } catch { /* private mode */ }
    if (this.ctx) this.out.gain.setTargetAtTime(m ? 0 : 0.85, this.ctx.currentTime, 0.05)
  }
  pause() { void this.ctx?.suspend() }
  resume() { void this.ctx?.resume() }
  /** True when sound is really running, so a recording never waits for silence that does not arrive. */
  async ready() {
    if (!this.ctx) return false
    if (this.ctx.state !== 'running') await Promise.race([this.ctx.resume(), new Promise(r => setTimeout(r, 600))]).catch(() => {})
    return this.ctx.state === 'running'
  }
  stream() {
    if (!this.ctx) return null
    if (!this.tap) { this.tap = this.ctx.createMediaStreamDestination(); this.out.connect(this.tap) }
    return this.tap.stream
  }

  private env(at: number, peak: number, decay: number, to: AudioNode = this.out, attack = 0.004) {
    const g = this.ctx!.createGain()
    g.gain.setValueAtTime(0.0001, at)
    g.gain.exponentialRampToValueAtTime(peak, at + attack)
    g.gain.exponentialRampToValueAtTime(0.0001, at + attack + decay)
    g.connect(to)
    return g
  }

  /** A struck bell: a few inharmonic partials that ring out at different speeds. */
  bell(midi = 84, vol = 0.18, delay = 0, decay = 1.6, to?: AudioNode) {
    const c = this.ctx
    if (!c) return
    const at = c.currentTime + delay, f = NOTE(midi)
    for (const [r, a, d] of [[1, 1, 1], [2.01, 0.45, 0.6], [3.02, 0.22, 0.35], [5.4, 0.12, 0.16]] as const) {
      const o = c.createOscillator(), g = this.env(at, vol * a, decay * d, to ?? this.out)
      if (to !== this.music) g.connect(this.wet)
      o.frequency.value = f * r
      o.connect(g)
      o.start(at)
      o.stop(at + decay * d + 0.05)
    }
  }
  chime(step = 0, vol = 0.14) { this.bell(72 + [0, 4, 7, 12, 16, 19, 24, 28][step % 8]!, vol) }
  sparkle(n = 7, vol = 0.06) { for (let i = 0; i < n; i++) this.bell(88 + [0, 2, 4, 7, 9, 12, 14, 16][(Math.random() * 8) | 0]!, vol, i * 0.055, 0.7) }
  run(up = true) { for (let i = 0; i < 14; i++) this.bell(72 + [0, 2, 4, 7, 9][(up ? i : 13 - i) % 5]! + 12 * Math.floor((up ? i : 13 - i) / 5), 0.07, i * 0.09, 1.1) }
  fanfare() { [72, 76, 79, 84].forEach((n, i) => this.bell(n, 0.16, i * 0.11, 2.2)); [84, 88, 91].forEach(n => this.bell(n, 0.12, 0.5, 2.8)) }

  pop(vol = 0.22) {
    const c = this.ctx
    if (!c) return
    const o = c.createOscillator(), t = c.currentTime
    o.frequency.setValueAtTime(260, t)
    o.frequency.exponentialRampToValueAtTime(880, t + 0.07)
    o.connect(this.env(t, vol, 0.11))
    o.start(t)
    o.stop(t + 0.15)
  }
  tick() { this.bell(96, 0.035, 0, 0.12) }
  thump(vol = 0.4) {
    const c = this.ctx
    if (!c) return
    const o = c.createOscillator(), t = c.currentTime
    o.frequency.setValueAtTime(150, t)
    o.frequency.exponentialRampToValueAtTime(44, t + 0.16)
    o.connect(this.env(t, vol, 0.24))
    o.start(t)
    o.stop(t + 0.3)
    this.hiss(0.08, 500, 200, 0.12, 'lowpass')
  }
  private hiss(vol: number, from: number, to: number, dur: number, type: BiquadFilterType, delay = 0) {
    const c = this.ctx
    if (!c) return
    const t = c.currentTime + delay, s = c.createBufferSource(), f = c.createBiquadFilter()
    s.buffer = this.noise
    s.loop = true
    f.type = type
    f.Q.value = 1.4
    f.frequency.setValueAtTime(from, t)
    f.frequency.exponentialRampToValueAtTime(to, t + dur)
    s.connect(f).connect(this.env(t, vol, dur, this.out, dur * 0.35))
    s.start(t)
    s.stop(t + dur * 1.5)
  }
  whoosh(vol = 0.18, dur = 1.1) { this.hiss(vol, 300, 2400, dur, 'bandpass') }
  /** A soft slide for panels. */
  slide(up = true) { this.hiss(0.035, up ? 500 : 1500, up ? 1700 : 450, 0.22, 'bandpass') }
  shutter() { this.hiss(0.16, 5200, 2600, 0.04, 'highpass'); this.hiss(0.14, 3600, 1800, 0.05, 'highpass', 0.09) }
  paper() { this.hiss(0.14, 3200, 1400, 0.09, 'highpass'); this.hiss(0.12, 4200, 1800, 0.08, 'highpass', 0.12) }
  strike() { this.hiss(0.12, 2500, 5200, 0.3, 'highpass') }
  sleighBells(sec = 6) { for (let t = 0; t < sec; t += 0.24) { this.hiss(0.05, 7200, 6800, 0.05, 'bandpass', t); this.bell(101 + ((t * 10) % 3), 0.02, t, 0.14) } }
  horn(notes = [58, 62, 65], dur = 0.7, delay = 0) {
    const c = this.ctx
    if (!c) return
    const t = c.currentTime + delay, g = c.createGain(), f = c.createBiquadFilter()
    f.type = 'lowpass'
    f.frequency.value = 1500
    g.gain.setValueAtTime(0.0001, t)
    g.gain.linearRampToValueAtTime(0.075, t + 0.05)
    g.gain.setValueAtTime(0.075, t + dur)
    g.gain.linearRampToValueAtTime(0.0001, t + dur + 0.14)
    f.connect(g)
    g.connect(this.out)
    g.connect(this.wet)
    for (const n of notes) { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = NOTE(n); o.connect(f); o.start(t); o.stop(t + dur + 0.2) }
  }
  beep() { this.horn([67, 71], 0.13); this.horn([67, 71], 0.24, 0.22) }

  /** One held chord: two soft voices per note, slow in and slow out. */
  private pad(chord: string, at: number, dur: number) {
    const c = this.ctx!, f = c.createBiquadFilter(), g = c.createGain()
    f.type = 'lowpass'
    f.frequency.value = 760
    g.gain.setValueAtTime(0.0001, at)
    g.gain.linearRampToValueAtTime(0.055, at + dur * 0.4)
    g.gain.setValueAtTime(0.055, at + dur * 0.75)
    g.gain.linearRampToValueAtTime(0.0001, at + dur * 1.3)
    f.connect(g).connect(this.music)
    CHORD[chord]!.forEach((n, i) => {
      for (const d of [-4, 4]) {
        const o = c.createOscillator()
        o.type = i ? 'triangle' : 'sine'
        o.frequency.value = NOTE(n)
        o.detune.value = d
        o.connect(f)
        o.start(at)
        o.stop(at + dur * 1.35)
      }
    })
  }

  /** Quiet music-box carols over warm chords. They play one after another for as long as the app is open. */
  carol(song: (typeof ORDER)[number]) {
    if (!this.ctx) return
    const t = this.ctx.currentTime + 0.4
    this.queue = { t, i: 0, bar: 0, barAt: t, song }
    clearInterval(this.timer)
    this.timer = window.setInterval(() => this.pump(), 150)
    this.pump()
  }
  private pump() {
    const q = this.queue, c = this.ctx
    if (!q || !c || c.state !== 'running') return
    const now = c.currentTime
    if (q.t < now) { const late = now + 0.05 - q.t; q.t += late; q.barAt += late }
    // Well ahead of time, so a busy moment on screen never makes the song stumble.
    while (q.t < now + 1.2) {
      const s = SONGS[q.song], [n, b] = s.tune[q.i]!
      while (q.barAt <= q.t + 0.001 && q.bar < s.chords.length) {
        const len = s.bar * s.beat, ch = s.chords[q.bar]!, at = Math.max(q.barAt, now)
        this.pad(ch, at, len)
        // A light rocking figure keeps it moving.
        for (let k = 1; k < s.bar; k++) this.bell(CHORD[ch]![1 + (k % 3)]! + 12, 0.03, at - now + k * s.beat, 0.9, this.music)
        q.barAt += len
        q.bar++
      }
      if (n) this.bell(n + 12, 0.11, q.t - now, 1.5, this.music)
      q.t += b * s.beat
      if (++q.i >= s.tune.length) { q.i = q.bar = 0; q.barAt = q.t; q.song = ORDER[(ORDER.indexOf(q.song) + 1) % ORDER.length]! }
    }
  }
}
