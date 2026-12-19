// Finds where the Morty actually is inside each picture (the smallest rectangle around every
// pixel that is not see-through), so the site can crop off the empty edges when it SHOWS the
// picture. The picture files themselves are never changed.
//
// Reading 564 pictures takes a few seconds, so the results are saved in
// docs/.vitepress/cache/image-bounds.json and only re-read when a file changes.
import fs from 'node:fs'
import path from 'node:path'

let sharp = null
try {
  sharp = (await import('sharp')).default
} catch {
  console.warn('[image-bounds] sharp is not installed (run "npm install"). Pictures are shown uncropped.')
}

// Returns { w, h, x, y, cw, ch }: picture size, then the Morty's box inside it. null if it can't tell.
async function measure(file) {
  const { data, info } = await sharp(file).ensureAlpha().raw().toBuffer({ resolveWithObject: true })
  const { width, height, channels } = info
  let left = width, top = height, right = -1, bottom = -1
  for (let y = 0; y < height; y++) {
    const row = y * width * channels
    for (let x = 0; x < width; x++) {
      if (data[row + x * channels + channels - 1] > 0) {
        if (x < left) left = x
        if (x > right) right = x
        if (y < top) top = y
        bottom = y
      }
    }
  }
  if (right < 0) return null // completely see-through
  return { w: width, h: height, x: left, y: top, cw: right - left + 1, ch: bottom - top + 1 }
}

// dir: folder of pictures, files: file names in it, cacheFile: where to keep results.
// Returns { fileName: bounds or null }.
export async function loadImageBounds(dir, files, cacheFile) {
  if (!sharp) return {}
  let cache = {}
  try { cache = JSON.parse(fs.readFileSync(cacheFile, 'utf8')) } catch { /* no cache yet */ }
  const out = {}
  let changed = false
  for (const f of files) {
    const full = path.join(dir, f)
    const st = fs.statSync(full)
    const stamp = `${st.size}:${Math.round(st.mtimeMs)}`
    if (cache[f]?.stamp === stamp) { out[f] = cache[f].box; continue }
    let box = null
    try { box = await measure(full) } catch (e) { console.warn(`[image-bounds] could not read ${f}: ${e.message}`) }
    cache[f] = { stamp, box }
    out[f] = box
    changed = true
  }
  if (changed) {
    try {
      fs.mkdirSync(path.dirname(cacheFile), { recursive: true })
      fs.writeFileSync(cacheFile, JSON.stringify(cache))
    } catch { /* cache is only a speed-up */ }
  }
  return out
}
