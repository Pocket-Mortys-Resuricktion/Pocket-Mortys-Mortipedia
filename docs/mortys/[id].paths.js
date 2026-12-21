// Creates one page per Morty from the game data.
// If a notes file exists at /notes/mortys/<slug>.md it is shown on the page.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { loadMortys } from '../.vitepress/lib/gamedata.mjs'
import { readText } from '../.vitepress/lib/readtext.mjs'

const notesDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../notes/mortys')

export default {
  watch: ['../../game-data/**/*', '../../notes/mortys/*.md', '../public/assets/MortyFront/*', '../public/assets/MortyBack/*', '../public/assets/OverworldSprites/**/*', '../public/assets/emotes/*'],
  async paths() {
    const all = await loadMortys()
    return all.map((m, i) => {
      const file = path.join(notesDir, `${m.slug}.md`)
      const notesFileExists = fs.existsSync(file)
      const notes = notesFileExists ? readText(file) : '' // also reads Windows-1252 files (see readtext.mjs)
      const hasNotes = notes.trim() !== '' // an empty notes file shows nothing
      const prev = all[i - 1], next = all[i + 1]
      const neighbour = (o) => o && { slug: o.slug, name: o.name, number: o.number, icon: o.icon, image: o.image, imageBox: o.imageBox }
      return {
        params: {
          ...m,
          id: m.slug, // must come after ...m, which has the game's own id
          hasNotes,
          notesFileExists,
          prev: neighbour(prev),
          next: neighbour(next),
        },
        content: hasNotes ? `## Notes and tips\n\n${notes}` : '',
      }
    })
  },
}
