// Copies the 8th Wall engine, byte for byte, into public/external/xr.
// Only the files world tracking needs are shipped; nothing is modified or bundled.
import { cpSync, mkdirSync, rmSync } from 'node:fs'
const from = 'node_modules/@8thwall/engine-binary/dist/', to = 'public/external/xr/'
rmSync(to, { recursive: true, force: true })
mkdirSync(to + 'resources', { recursive: true })
for (const f of ['LICENSE', 'xr.js', 'xr-slam.js', 'resources/powered-by.svg']) cpSync(from + f, to + f)
