// Gives every page access to the short list of all Mortys (table + search boxes).
import { loadMortys, toRow } from '../.vitepress/lib/gamedata.mjs'

export default {
  watch: ['../../game-data/*.json', '../public/assets/MortyFront/*'],
  load() {
    return loadMortys().map(toRow)
  },
}
