// Gives every page access to the short list of all Mortys (table + search boxes).
import { loadMortys, toRow } from '../.vitepress/lib/gamedata.mjs'

export default {
  watch: ['../../game-data/**/*', '../public/assets/MortyFront/*', '../public/assets/MortyBack/*', '../public/assets/OverworldSprites/**/*', '../public/assets/emotes/*'],
  async load() {
    return (await loadMortys()).map(toRow)
  },
}
