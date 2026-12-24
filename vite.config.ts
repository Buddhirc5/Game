import { existsSync, statSync } from 'node:fs'
import { networkInterfaces } from 'node:os'
import { defineConfig, type Plugin } from 'vite'
import ssl from '@vitejs/plugin-basic-ssl'
import QR from 'qrcode'

const logo = ['logo.svg', 'logo.png'].find(f => existsSync(`public/brand/${f}`))
const clips = [1, 2, 3, 4].map(n => `clip-${n}.mp4`).filter(f => existsSync(`public/video/${f}`))
const size = (f: string) => { try { return statSync(`public/external/xr/${f}`).size } catch { return 0 } }

const phoneQr = (): Plugin => ({
  name: 'phone-qr',
  configureServer(s) {
    s.httpServer?.once('listening', async () => {
      const ip = Object.values(networkInterfaces()).flat().find(i => i && i.family === 'IPv4' && !i.internal)?.address
      if (!ip) return
      const url = `https://${ip}:${s.config.server.port}/`
      console.log(`\n  Test on your phone: ${url}\n` + await QR.toString(url, { type: 'terminal', small: true }))
    })
  },
})

export default defineConfig(({ command }) => ({
  plugins: command === 'serve' && !process.env.NO_SSL ? [ssl(), phoneQr()] : [],
  define: {
    __LOGO__: JSON.stringify(logo ? `/brand/${logo}` : ''),
    __CLIPS__: JSON.stringify(clips.map(c => `/video/${c}`)),
    __ENGINE_BYTES__: size('xr.js') + size('xr-slam.js'),
  },
  build: { target: 'es2022', assetsInlineLimit: 0, chunkSizeWarningLimit: 900 },
}))
