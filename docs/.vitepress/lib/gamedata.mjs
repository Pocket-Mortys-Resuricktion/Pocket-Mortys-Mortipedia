// Reads the raw game JSON files in /game-data and turns them into clean,
// readable objects. Nothing here is edited by hand: replace the JSON files
// after a game update and the whole site updates.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..')
const readJson = (file) => JSON.parse(fs.readFileSync(path.join(root, 'game-data', file), 'utf8'))

const RARITY = { 1: 'Common', 2: 'Rare', 3: 'Epic', 4: 'Exotic' }
const STAT_NAMES = {
  Defence: 'Defense', Attack: 'Attack', Speed: 'Speed', Evade: 'Evasion', Accuracy: 'Accuracy',
  Crit: 'Crit chance', Current_move_crit: "this move's crit chance", Next_attack: 'next attack',
}

// ---- Morty images -------------------------------------------------------
// A Morty's image is expected at docs/public/assets/MortyFront/<assetid>Front.png.
// Matching ignores capital letters and the file type (.png/.webp), because GitHub's servers care about
// capitals but Windows does not. game-data/image-overrides.json can map an asset ID to any file name.
export const imageDir = path.join(root, 'docs/public/assets/MortyFront')
export const normalizeName = (s) => s.toLowerCase().replace(/\.[a-z0-9]+$/, '').replace(/[^a-z0-9]/g, '')
export const listImageFiles = () => (fs.existsSync(imageDir) ? fs.readdirSync(imageDir).filter((f) => /\.(png|webp|gif)$/i.test(f)) : [])
const overridesFile = path.join(root, 'game-data/image-overrides.json')
const loadOverrides = () => (fs.existsSync(overridesFile) ? JSON.parse(fs.readFileSync(overridesFile, 'utf8')) : {})

export function findImageFile(assetId, files, overrides = {}) {
  const wanted = overrides[assetId] ? normalizeName(overrides[assetId]) : normalizeName(`${assetId}Front`)
  return files.find((f) => normalizeName(f) === wanted) || null
}

const toInt = (v) => (v === '' || v == null || Number.isNaN(parseInt(v, 10)) ? null : parseInt(v, 10))
const slugify = (s) => s.toLowerCase().replace(/['’]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
const pct = (n) => `${Math.round((n > 1 ? n / 100 : n) * 100)}%`

// "{Type:Hit, Power:50, Accuracy:0.95},{...}" -> [{Type:'Hit', Power:'50', ...}]
function parseEffects(raw) {
  return (raw.match(/\{[^}]*\}/g) || []).map((group) => {
    const fx = {}
    for (const part of group.slice(1, -1).split(',')) {
      const [k, v] = part.split(':').map((s) => s.trim())
      if (k) fx[k] = v
    }
    return fx
  })
}

function describeEffect(fx) {
  const power = fx.Power !== undefined ? parseFloat(fx.Power) : null
  const self = fx.ToSelf && fx.ToSelf.toLowerCase() === 'true'
  const chance = fx.Accuracy !== undefined ? pct(parseFloat(fx.Accuracy)) : null
  let text
  switch (fx.Type) {
    case 'Hit': text = `Deals ${power} damage${self ? ' to itself' : ''}`; break
    case 'Absorb': text = `Deals ${power} damage and recovers ${pct(parseFloat(fx.Percent))} of it`; break
    case 'Poison': text = 'May poison the enemy'; break
    case 'Paralyse': text = 'May paralyse the enemy'; break
    case 'Stat': {
      const stat = STAT_NAMES[fx.Stat] || fx.Stat
      text = `${power > 0 ? 'Raises' : 'Lowers'} ${self ? 'own' : "the enemy's"} ${stat} by ${Math.abs(power)}`
      break
    }
    default: text = `${fx.Type}`
  }
  return { text, chance }
}

export function loadMortys() {
  const info = readJson('MortyInfo.json')
  const mp = Object.fromEntries(readJson('mpMortyInfo.json').map((m) => [m.morty_id, m]))
  const names = readJson('EN.json')
  const attackDefs = readJson('AttackInfo.json')
  const imageFiles = listImageFiles()
  const overrides = loadOverrides()

  const attackCache = {}
  const attack = (id) => (attackCache[id] ??= (() => {
    const def = attackDefs[id]
    const effects = parseEffects(def.effects).map(describeEffect)
    return {
      id,
      name: names.Attack[id]?.name || id,
      type: def.elementtype || 'Normal',
      pp: def.pp === '-1' ? null : toInt(def.pp),
      accuracy: effects[0]?.chance ?? null,
      effects,
    }
  })())

  const list = Object.values(info).map((m) => {
    const text = names.Morty[m.id] || {}
    const number = toInt(m.number)
    const name = text.name || m.id
    const imageFile = findImageFile(m.assetid, imageFiles, overrides)
    return {
      id: m.id,
      assetId: m.assetid,
      number,
      slug: `${String(number).padStart(3, '0')}-${slugify(name)}`,
      name,
      description: text.description || '',
      characteristic: text.characteristic || '',
      gender: m.gender === 'FEMALE' ? 'Female' : 'Male',
      height: m.height,
      weight: m.weight,
      type: m.elementtype || 'Normal',
      rarity: RARITY[toInt(m.division)] || 'Unknown',
      xp: toInt(m.defeatedxp),
      hp: toInt(m.hpbase),
      atk: toInt(m.attackbase),
      def: toInt(m.defencebase),
      spd: toInt(m.speedbase),
      total: toInt(m.stattotal),
      badges: (toInt(m.badgereq) ?? -1) < 0 ? null : toInt(m.badgereq),
      tier: toInt(m.evolutiontier),
      evolvesIntoId: m.evolution || null,
      // The game file counts the extra Mortys needed; the wiki shows the total including the original.
      evolveCount: mp[m.id]?.evolution_req != null ? mp[m.id].evolution_req + 1 : null,
      image: imageFile ? `/assets/MortyFront/${encodeURIComponent(imageFile)}` : null,
      attacks: m.attacks.split(',').map((s) => s.trim()).filter(Boolean).map((s) => {
        const [id, level] = s.split(':')
        return { level: toInt(level), ...attack(id) }
      }),
    }
  }).sort((a, b) => a.number - b.number)

  // Evolution links (Morty -> the Morty it turns into, and the reverse)
  const byId = Object.fromEntries(list.map((m) => [m.id, m]))
  const ref = (m) => ({ number: m.number, slug: m.slug, name: m.name, image: m.image })
  for (const m of list) {
    m.evolvesInto = m.evolvesIntoId && byId[m.evolvesIntoId] ? ref(byId[m.evolvesIntoId]) : null
    m.evolvesFrom = list.filter((o) => o.evolvesIntoId === m.id).map(ref)
  }

  // Full evolution line for every Morty: first form to last, with how many are needed at each step
  const parentOf = Object.fromEntries(list.filter((o) => o.evolvesIntoId).map((o) => [o.evolvesIntoId, o]))
  for (const m of list) {
    let first = m
    const seen = new Set([m.id])
    while (parentOf[first.id] && !seen.has(parentOf[first.id].id)) { first = parentOf[first.id]; seen.add(first.id) }
    const chain = []
    for (let cur = first, guard = 0; cur && guard < 20; cur = byId[cur.evolvesIntoId], guard++) {
      chain.push({ ...ref(cur), needed: cur.evolveCount })
    }
    m.chain = chain
  }
  return list
}

// Smaller version for the big table and the search boxes
export const toRow = (m) => ({
  number: m.number, slug: m.slug, name: m.name, type: m.type, rarity: m.rarity,
  xp: m.xp, hp: m.hp, atk: m.atk, def: m.def, spd: m.spd, total: m.total,
  evolveCount: m.evolveCount, badges: m.badges, image: m.image,
})
