import type { Particles } from '../systems/Particles'
import type { AudioEngine } from '../systems/Audio'

/** Fireworks above the tree for the New Year theme. */
export class Fireworks {
  private next = 1.5
  private shells: { x: number; y: number; z: number; vy: number; top: number; c: string[] }[] = []
  constructor(private fx: Particles, private audio: AudioEngine) {}
  launch() {
    const sets = [['#ffd98a', '#fff3cf'], ['#ff6f7d', '#ffd98a'], ['#8fd3ff', '#ffffff'], ['#b8f0b0', '#fff3cf']]
    this.shells.push({ x: (Math.random() - 0.5) * 1.1, y: 0.2, z: (Math.random() - 0.5) * 0.5 - 0.2, vy: 1.5, top: 1.55 + Math.random() * 0.4, c: sets[(Math.random() * sets.length) | 0]! })
    this.audio.whoosh(0.05, 0.5)
  }
  update(dt: number) {
    this.next -= dt
    if (this.next < 0) { this.next = 1 + Math.random() * 1.8; this.launch() }
    this.shells = this.shells.filter(s => {
      s.y += s.vy * dt
      this.fx.burst(s, 1, { color: '#ffe2a0', speed: 0.05, life: 0.4, size: 0.03, gravity: 0.2 })
      if (s.y < s.top) return true
      this.fx.burst(s, 70, { color: s.c, speed: 0.75, life: 1.5, size: 0.034, gravity: 0.28, drag: 1.7 })
      this.audio.thump()
      return false
    })
  }
}

/** Time left until midnight on 1 January 2027 in Asia/Colombo (UTC+5:30, no daylight saving). */
export function countdown() {
  const ms = Date.parse('2027-01-01T00:00:00+05:30') - Date.now()
  if (ms <= 0) return null
  const s = Math.floor(ms / 1000), p = (n: number) => String(n).padStart(2, '0')
  return { d: Math.floor(s / 86400), text: `${p(Math.floor(s / 3600) % 24)}:${p(Math.floor(s / 60) % 60)}:${p(s % 60)}` }
}
