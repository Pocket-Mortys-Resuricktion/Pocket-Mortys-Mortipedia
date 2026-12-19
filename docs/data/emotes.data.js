// The site's own emotes (gender, rarity, types, stats...) for Vue pages: { lower-case name: path }.
// Morty icons (names starting with a 3-digit number) are left out to keep this small; the Morty data
// already holds each Morty's icon.
import { readEmotes } from '../.vitepress/lib/emotes.mjs'

export default {
  watch: ['../public/assets/emotes/*'],
  load() {
    const out = {}
    for (const [name, file] of readEmotes()) if (!/^\d{3}/.test(name)) out[name] = `/assets/emotes/${encodeURIComponent(file)}`
    return out
  },
}
