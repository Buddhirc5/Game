import type { Stage } from '../stage/Stage'
import type { AudioEngine } from './Audio'
import { config } from '../app/config'
import { getLang, t } from '../i18n'

const FONT = "'Google Sans Flex Variable', 'Noto Sans Sinhala Variable', 'Noto Sans Tamil Variable', sans-serif"
const img = (src: string) => new Promise<HTMLImageElement | null>(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src })

/** Camera feed and scene are already one canvas, so a photo is that canvas inside a frame. */
export async function takePhoto(stage: Stage, card = true): Promise<Blob> {
  if (!card) return plainPhoto(stage)
  const W = 1080, H = 1620, pad = 44, foot = 236
  const cv = document.createElement('canvas')
  cv.width = W
  cv.height = H
  const c = cv.getContext('2d')!
  c.fillStyle = '#fdfcf8'
  c.fillRect(0, 0, W, H)
  const pw = W - pad * 2, ph = H - pad - foot
  await new Promise<void>(ok => stage.afterRender(() => {
    const s = stage.canvas, k = Math.max(pw / s.width, ph / s.height), sw = pw / k, sh = ph / k
    c.save()
    c.beginPath()
    c.roundRect(pad, pad, pw, ph, 36)
    c.clip()
    c.drawImage(s, (s.width - sw) / 2, (s.height - sh) / 2, sw, sh, pad, pad, pw, ph)
    c.restore()
    ok()
  }))
  const hand = getLang() === 'en' ? "'Young Serif'" : FONT
  await document.fonts.load(`64px ${hand}`, t('greetingShort')).catch(() => {})
  const base = H - foot
  c.fillStyle = '#12281f'
  c.textBaseline = 'alphabetic'
  const text = t('greetingShort')
  let size = 74
  do { c.font = `${size}px ${hand}`; size -= 2 } while (c.measureText(text).width > pw - 20 && size > 30)
  c.fillText(text, pad + 6, base + 108)
  c.font = `500 28px ${FONT}`
  c.fillStyle = '#51635a'
  c.fillText(config.brand.department, pad + 6, base + 172)
  c.textAlign = 'right'
  c.fillText(String(config.theme === 'newyear' ? 2027 : config.year), W - pad - 6, base + 172)
  const logo = config.brand.logo ? await img(config.brand.logo) : null
  if (logo) { const h = 54, w = Math.min(280, (logo.width / logo.height) * h); c.drawImage(logo, W / 2 - w / 2, base + 136, w, h) }
  else { c.textAlign = 'center'; c.font = `650 30px ${FONT}`; c.fillStyle = '#12281f'; c.fillText(config.brand.name, W / 2 + 60, base + 172) }
  return new Promise((ok, no) => cv.toBlob(b => (b ? ok(b) : no(new Error('photo'))), 'image/jpeg', 0.92))
}

/** The whole picture, edge to edge, without the card. */
function plainPhoto(stage: Stage) {
  return new Promise<Blob>((ok, no) => stage.afterRender(() => {
    const cv = document.createElement('canvas'), s = stage.canvas
    cv.width = s.width
    cv.height = s.height
    cv.getContext('2d')!.drawImage(s, 0, 0)
    cv.toBlob(b => (b ? ok(b) : no(new Error('photo'))), 'image/jpeg', 0.93)
  }))
}

// H.264 level 4 covers any phone-shaped 720p picture. Phones disagree on what they can encode, so each is tried in turn.
const TYPES = [
  'video/mp4;codecs=avc1.42E028,mp4a.40.2', 'video/mp4;codecs=avc1.4D0028,mp4a.40.2', 'video/mp4;codecs=avc1.42E01F,mp4a.40.2', 'video/mp4',
  'video/webm;codecs=vp8,opus', 'video/webm;codecs=vp9,opus', 'video/webm',
]
export const CLIP_SECONDS = 30

/**
 * Records the scene with its sound. Nothing leaves the phone.
 * Every frame is copied to a small canvas of a fixed size: phone encoders need even sizes no larger than 720p,
 * and stop when the picture changes size, which the live canvas does when quality steps down.
 */
export function recordClip(stage: Stage, audio: AudioEngine, light: boolean, tick: (seconds: number) => void) {
  const src = stage.canvas, tall = src.height >= src.width, long = light ? 960 : 1280, short = light ? 544 : 720
  const ratio = Math.min(src.width, src.height) / Math.max(src.width, src.height)
  const a16 = (n: number) => Math.max(16, Math.round(n / 16) * 16)
  const L = a16(Math.min(long, short / ratio)), S = Math.min(short, a16(L * ratio))
  const cv = document.createElement('canvas')
  cv.width = tall ? S : L
  cv.height = tall ? L : S
  const c = cv.getContext('2d', { alpha: false })!
  const foot = signature(cv.width, cv.height)
  let live = true, drawn = 0, frames = 0
  const copy = () => {
    if (!live) return
    stage.afterRender(copy)
    const now = performance.now()
    if (now - drawn < 30) return
    drawn = now
    frames++
    const k = Math.max(cv.width / src.width, cv.height / src.height), w = cv.width / k, h = cv.height / k
    c.drawImage(src, (src.width - w) / 2, (src.height - h) / 2, w, h, 0, 0, cv.width, cv.height)
    c.drawImage(foot, 0, 0)
  }
  stage.afterRender(copy)

  let stopped = false, halt = () => {}
  const attempt = (type: string, sound: boolean, last: boolean) => new Promise<Blob>((ok, no) => {
    const s = cv.captureStream(30)
    if (sound) audio.stream()?.getAudioTracks().forEach(t => s.addTrack(t.clone()))
    const parts: Blob[] = []
    let size = 0, over = false, iv = 0
    const end = () => { clearInterval(iv); s.getTracks().forEach(t => t.stop()) }
    const fail = () => { if (over) return; over = true; end(); try { rec.stop() } catch { /* already stopped */ } no(new Error('clip')) }
    let rec: MediaRecorder
    try { rec = new MediaRecorder(s, { ...(type && { mimeType: type }), videoBitsPerSecond: light ? 2_500_000 : 5_000_000, videoKeyFrameIntervalDuration: 1000 } as MediaRecorderOptions) } catch { end(); no(new Error('clip')); return }
    rec.ondataavailable = e => { if (e.data.size) { parts.push(e.data); size += e.data.size } }
    rec.onerror = fail
    rec.onstop = () => {
      if (over) return
      if (size < 2000) return fail()
      over = true
      end()
      ok(new Blob(parts, { type: (type || rec.mimeType).split(';')[0] }))
    }
    halt = () => { if (rec.state !== 'inactive') rec.stop() }
    try { rec.start(1000) } catch { return fail() }
    const t0 = performance.now(), f0 = frames
    tick(0)
    iv = window.setInterval(() => {
      const t = (performance.now() - t0) / 1000
      // Counted in frames, not seconds: a slow phone may need a while before the first data arrives.
      if (!last && !stopped && frames - f0 > 150 && size < 2000) return fail()
      tick(t)
      if (t >= CLIP_SECONDS) halt()
    }, 100)
  })

  const done = (async () => {
    try {
      const sound = await audio.ready()
      const list = TYPES.filter(t => MediaRecorder.isTypeSupported(t))
      if (!list.length) list.push('')
      const tries = [...list.map(t => [t, sound] as const), ...(sound ? [[list[0]!.replace(/,.*/, ''), false] as const] : [])]
      for (let i = 0; i < tries.length; i++) {
        try { return await attempt(...tries[i]!, i === tries.length - 1) } catch (e) { if (stopped || i === tries.length - 1) throw e }
      }
      throw new Error('clip')
    } finally { live = false }
  })()
  return { stop: () => { stopped = true; halt() }, done }
}

/** A small line along the bottom of the video, drawn once. */
function signature(w: number, h: number) {
  const cv = document.createElement('canvas'), c = cv.getContext('2d')!, u = Math.min(w, h) / 720
  cv.width = w
  cv.height = h
  const g = c.createLinearGradient(0, h - 170 * u, 0, h)
  g.addColorStop(0, 'rgba(8,18,14,0)')
  g.addColorStop(1, 'rgba(8,18,14,.62)')
  c.fillStyle = g
  c.fillRect(0, h - 170 * u, w, 170 * u)
  c.textAlign = 'center'
  c.fillStyle = '#fff'
  c.font = `600 ${32 * u}px ${FONT}`
  c.fillText(t('greeting'), w / 2, h - 66 * u, w - 40 * u)
  c.font = `500 ${21 * u}px ${FONT}`
  c.fillStyle = 'rgba(255,255,255,.86)'
  c.fillText(config.brand.department, w / 2, h - 32 * u, w - 40 * u)
  return cv
}

const nameOf = (b: Blob) => `christmas-on-my-table.${b.type.includes('mp4') ? 'mp4' : b.type.includes('webm') ? 'webm' : 'jpg'}`
export function saveFile(b: Blob) {
  const u = URL.createObjectURL(b), a = document.createElement('a')
  a.href = u
  a.download = nameOf(b)
  a.click()
  setTimeout(() => URL.revokeObjectURL(u), 20000)
}
/** On an iPhone the share sheet is the only way into Photos; elsewhere a download lands in the gallery. */
export async function keepFile(b: Blob, ios: boolean) {
  const f = new File([b], nameOf(b), { type: b.type })
  if (ios && navigator.canShare?.({ files: [f] })) {
    try { await navigator.share({ files: [f] }); return false } catch (e) { if ((e as Error).name === 'AbortError') return false }
  }
  saveFile(b)
  return true
}
/** Native share sheet with the file attached. Returns false when it fell back to a download. */
export async function shareFile(b: Blob) {
  const f = new File([b], nameOf(b), { type: b.type })
  if (navigator.canShare?.({ files: [f] })) {
    try { await navigator.share({ files: [f], text: `${t('shareText')} ${config.shareUrl}` }); return true } catch (e) { if ((e as Error).name === 'AbortError') return true }
  }
  saveFile(b)
  return false
}
