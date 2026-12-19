// Creates one page per Morty from the game data.
// If a notes file exists at /notes/mortys/<slug>.md it is shown on the page.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { loadMortys } from '../.vitepress/lib/gamedata.mjs'

const notesDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../notes/mortys')

export default {
  watch: ['../../game-data/**/*', '../../notes/mortys/*.md', '../public/assets/MortyFront/*', '../public/assets/emotes/*'],
  async paths() {
    const all = await loadMortys()
    return all.map((m, i) => {
      const file = path.join(notesDir, `${m.slug}.md`)
      const hasNotes = fs.existsSync(file)
      const prev = all[i - 1], next = all[i + 1]
      return {
        params: {
          ...m,
          id: m.slug, // must come after ...m, which has the game's own id
          hasNotes,
          prev: prev && { slug: prev.slug, name: prev.name, number: prev.number },
          next: next && { slug: next.slug, name: next.name, number: next.number },
        },
        content: hasNotes ? `## Notes and tips\n\n${fs.readFileSync(file, 'utf8')}` : '',
      }
    })
  },
}
