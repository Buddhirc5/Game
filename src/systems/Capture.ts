import type { Stage } from '../stage/Stage'
import type { AudioEngine } from './Audio'
import { config } from '../app/config'
import { getLang, t } from '../i18n'

const FONT = "'Google Sans Flex Variable', 'Noto Sans Sinhala Variable', 'Noto Sans Tamil Variable', sans-serif"
const img = (src: string) => new Promise<HTMLImageElement | null>(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src })

/** Camera feed and scene are already one canvas, so a photo is that canvas inside a frame. */
export async function takePhoto(stage: Stage): Promise<Blob> {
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

export function clipType() {
  if (!('MediaRecorder' in window) || !HTMLCanvasElement.prototype.captureStream) return null
  return ['video/mp4;codecs=avc1.42E01E,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm'].find(m => MediaRecorder.isTypeSupported(m)) ?? null
}

/** Records up to ten seconds of the canvas with its sound. Nothing leaves the phone. */
export function recordClip(stage: Stage, audio: AudioEngine, tick: (f: number) => void) {
  const type = clipType()!, s = stage.canvas.captureStream(30)
  audio.stream()?.getAudioTracks().forEach(a => s.addTrack(a.clone()))
  const rec = new MediaRecorder(s, { mimeType: type, videoBitsPerSecond: 6_000_000 }), parts: Blob[] = []
  const t0 = performance.now()
  const iv = setInterval(() => { const f = (performance.now() - t0) / 10000; tick(Math.min(1, f)); if (f >= 1) stop() }, 80)
  const stop = () => { clearInterval(iv); if (rec.state !== 'inactive') rec.stop() }
  const done = new Promise<Blob>((ok, no) => {
    rec.ondataavailable = e => { if (e.data.size) parts.push(e.data) }
    rec.onstop = () => { s.getTracks().forEach(x => x.stop()); ok(new Blob(parts, { type: type.split(';')[0] })) }
    rec.onerror = () => { clearInterval(iv); no(new Error('clip')) }
  })
  rec.start(500)
  return { stop, done }
}

const nameOf = (b: Blob) => `christmas-on-my-table.${b.type.includes('mp4') ? 'mp4' : b.type.includes('webm') ? 'webm' : 'jpg'}`
export function saveFile(b: Blob) {
  const u = URL.createObjectURL(b), a = document.createElement('a')
  a.href = u
  a.download = nameOf(b)
  a.click()
  setTimeout(() => URL.revokeObjectURL(u), 20000)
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
