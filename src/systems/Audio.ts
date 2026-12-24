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
const KEY = 'cotyt.mute.v1'

/** Every sound is made in the browser, so there are no recordings to license. */
export class AudioEngine {
  private ctx: AudioContext | null = null
  private out!: GainNode
  private music!: GainNode
  private wet!: ConvolverNode
  private noise!: AudioBuffer
  private tap: MediaStreamAudioDestinationNode | null = null
  private timer = 0
  private queue: { t: number; i: number; tune: [number, number][]; beat: number } | null = null
  muted = (() => { try { return localStorage.getItem(KEY) === '1' } catch { return false } })()

  /** Must be called from a tap. */
  unlock() {
    if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return
    if (this.ctx) { void this.ctx.resume(); return }
    const C = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
    if (!C) return
    const c = (this.ctx = new C())
    this.out = c.createGain()
    this.out.gain.value = this.muted ? 0 : 0.85
    const comp = c.createDynamicsCompressor()
    this.out.connect(comp).connect(c.destination)
    this.music = c.createGain()
    this.music.gain.value = 0.32
    this.music.connect(this.out)
    const n = c.sampleRate * 2.2, ir = c.createBuffer(2, n, c.sampleRate)
    for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3.2) }
    this.wet = c.createConvolver()
    this.wet.buffer = ir
    const wg = c.createGain()
    wg.gain.value = 0.3
    this.wet.connect(wg).connect(this.out)
    this.noise = c.createBuffer(1, c.sampleRate, c.sampleRate)
    const nd = this.noise.getChannelData(0)
    for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1
    void c.resume()
  }

  setMuted(m: boolean) {
    this.muted = m
    try { localStorage.setItem(KEY, m ? '1' : '0') } catch { /* private mode */ }
    if (this.ctx) this.out.gain.setTargetAtTime(m ? 0 : 0.85, this.ctx.currentTime, 0.05)
  }
  pause() { void this.ctx?.suspend() }
  resume() { void this.ctx?.resume() }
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
      g.connect(this.wet)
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

  /** Soft music-box carol that loops under everything. */
  carol(which: 'jingle' | 'silent' = 'jingle') {
    if (!this.ctx) return
    this.queue = { t: this.ctx.currentTime + 0.2, i: 0, tune: which === 'jingle' ? JINGLE : SILENT, beat: which === 'jingle' ? 0.3 : 0.52 }
    clearInterval(this.timer)
    this.timer = window.setInterval(() => this.pump(), 120)
    this.pump()
  }
  stopCarol() { clearInterval(this.timer); this.queue = null }
  private pump() {
    const q = this.queue, c = this.ctx
    if (!q || !c || c.state !== 'running') return
    if (q.t < c.currentTime) q.t = c.currentTime + 0.05
    while (q.t < c.currentTime + 0.4) {
      const [n, b] = q.tune[q.i]!
      const d = q.t - c.currentTime
      if (n) { this.bell(n + 12, 0.15, d, 1.3, this.music); if (b >= 1) this.bell(n - 12, 0.08, d, 1.5, this.music) }
      q.t += b * q.beat
      if (++q.i >= q.tune.length) { q.i = 0; q.tune = q.tune === JINGLE ? SILENT : JINGLE; q.beat = q.tune === JINGLE ? 0.3 : 0.52 }
    }
  }
}
