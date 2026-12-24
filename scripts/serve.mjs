// Serves dist/ with the exact headers from vercel.json, so tests run under the real security policy.
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { extname, join, normalize } from 'node:path'
const root = new URL('../dist/', import.meta.url).pathname
const conf = JSON.parse(await readFile(new URL('../vercel.json', import.meta.url), 'utf8'))
const rules = conf.headers.map(h => [new RegExp(`^${h.source}$`), h.headers])
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.jpg': 'image/jpeg', '.png': 'image/png', '.mp4': 'video/mp4' }
const port = Number(process.env.PORT ?? 4173)
createServer(async (q, r) => {
  const path = decodeURIComponent(new URL(q.url, 'http://x').pathname)
  for (const [re, hs] of rules) if (re.test(path)) for (const h of hs) r.setHeader(h.key, h.value)
  try {
    const f = normalize(path === '/' ? '/index.html' : path)
    const b = await readFile(join(root, f))
    r.setHeader('Content-Type', types[extname(f)] ?? 'text/plain')
    r.setHeader('Content-Length', b.length)
    r.end(b)
  } catch { r.statusCode = 404; r.end('Not found') }
}).listen(port, () => console.log(`http://localhost:${port}`))
