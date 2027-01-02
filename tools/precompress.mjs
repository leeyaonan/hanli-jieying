// Optional static gzip files alongside the ordinary build.
import {gzipSync, gunzipSync} from 'node:zlib'
import {readdirSync, readFileSync, writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'

const dir = new URL('../dist/assets/', import.meta.url)
let before = 0, after = 0
for (const file of readdirSync(dir)) {
  if (!/\.(glb|js|css|json|bin)$/.test(file)) continue
  const data = readFileSync(new URL(file, dir))
  const zipped = gzipSync(data, {level:9})
  if (zipped.length >= data.length) continue
  assert(data.equals(gunzipSync(zipped)),file)
  writeFileSync(new URL(file + '.gz', dir),zipped)
  if (file.endsWith('.glb')) {
    before += data.length
    after += zipped.length
  }
}
console.log('GLB payload with gzip:', before, '→', after, 'bytes')
