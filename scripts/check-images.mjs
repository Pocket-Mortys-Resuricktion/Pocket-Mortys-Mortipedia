// Run with:  npm run check-images
// Lists Mortys that have no image, image files that match no Morty, and the closest guess for each.
import { loadMortys, listImageFiles, normalizeName, findImageFile } from '../docs/.vitepress/lib/gamedata.mjs'

const mortys = await loadMortys()
const files = listImageFiles()
const used = new Set(mortys.filter((m) => m.image).map((m) => normalizeName(decodeURIComponent(m.image.split('/').pop()))))
const unmatched = files.filter((f) => !used.has(normalizeName(f)))
const missing = mortys.filter((m) => !m.image)

function distance(a, b) {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)])
  for (let j = 0; j <= b.length; j++) d[0][j] = j
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++)
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1))
  return d[a.length][b.length]
}

console.log(`${mortys.length - missing.length} of ${mortys.length} Mortys have an image (${files.length} image files found).\n`)
if (missing.length) {
  console.log(`Mortys with NO image (${missing.length}):`)
  for (const m of missing) {
    const want = normalizeName(`${m.assetId}Front`)
    const best = unmatched.map((f) => ({ f, d: distance(want, normalizeName(f)) })).sort((a, b) => a.d - b.d)[0]
    const guess = best && best.d <= 6 ? `   closest unused file: ${best.f}` : ''
    console.log(`  #${m.number} ${m.name}: looking for ${m.assetId}Front.png${guess}`)
  }
}
if (unmatched.length) {
  console.log(`\nImage files that match no Morty (${unmatched.length}):`)
  for (const f of unmatched) console.log(`  ${f}`)
}
if (!missing.length && !unmatched.length) console.log('Everything matches.')
console.log('\nTo link a file the wiki cannot guess, add a line to game-data/image-overrides.json, e.g.  { "MortyBirdperson": "SomeOtherName.png" }')
