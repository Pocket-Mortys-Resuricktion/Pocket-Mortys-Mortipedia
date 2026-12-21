// Data for the damage and EV calculators only (kept out of mortys.data.js so other pages stay small):
//  - every attack's effects, with numbers (power, accuracy...)
//  - which attacks each Morty learns
//  - per multiplayer dimension: the average multiplayer Base XP of a wild Morty there, weighted by how
//    likely each Morty is to spawn. Mortys with an unknown spawn rate (Pocket Sized) are left out.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { loadMortys, parseEffects, WORLDS } from '../.vitepress/lib/gamedata.mjs'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const readJson = (f) => JSON.parse(fs.readFileSync(path.join(root, 'game-data', f), 'utf8'))

export default {
  watch: ['../../game-data/**/*'],
  async load() {
    const defs = readJson('AttackInfo.json')
    const names = readJson('EN.json')
    const attacks = {}
    for (const [id, def] of Object.entries(defs)) {
      attacks[id] = {
        name: names.Attack?.[id]?.name || id,
        type: def.elementtype || 'Normal',
        effects: parseEffects(def.effects).map((fx) => {
          const kind = (fx.Type || '').toLowerCase()
          const power = fx.Power !== undefined ? parseFloat(fx.Power) : 0
          return {
            kind, // hit, absorb, stat, poison, paralyse
            power,
            stat: fx.Stat || null,
            percent: fx.Percent !== undefined ? parseFloat(fx.Percent) : 1,
            accuracy: fx.Accuracy !== undefined && !Number.isNaN(parseFloat(fx.Accuracy)) ? parseFloat(fx.Accuracy) : 1,
            self: fx.ToSelf !== undefined ? fx.ToSelf.toLowerCase() === 'true' : kind === 'stat' && power > 0,
            stops: (fx.AccuracyFlag || '').toLowerCase() === 'false',
          }
        }),
      }
    }
    const mortys = await loadMortys()
    const mortyAttacks = Object.fromEntries(mortys.map((m) => [m.number, m.attacks.map((a) => [a.id, a.level])]))
    const dimensions = Object.entries(WORLDS).map(([world, name]) => {
      let weight = 0, sum = 0, count = 0
      for (const m of mortys) {
        const xp = m.multiplayer.xp
        for (const s of m.multiplayer.spawns) {
          if (String(s.world) !== String(world) || s.chance == null || xp == null) continue
          const c = parseFloat(s.chance)
          if (!(c > 0)) continue
          weight += c; sum += c * xp; count++
        }
      }
      return { world: Number(world), name, avgXp: weight ? sum / weight : null, mortys: count }
    })
    return { attacks, mortyAttacks, dimensions }
  },
}
