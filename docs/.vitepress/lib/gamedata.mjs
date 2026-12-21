// Reads the raw game files in /game-data and turns them into clean, readable objects.
// The game's multiplayer shut down in April 2026, so this data is a finished archive:
// fix a value in game-data/ and every page that shows it is fixed on the next build.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { readEmotes, emotePath, findIcon } from './emotes.mjs'
import { loadImageBounds } from './imagebounds.mjs'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..')
const readJson = (file) => JSON.parse(fs.readFileSync(path.join(root, 'game-data', file), 'utf8'))
const readText = (file) => {
  const p = path.join(root, 'game-data', file)
  return fs.existsSync(p) ? fs.readFileSync(p, 'utf8') : ''
}

// Multiplayer worlds, as numbered in AllSpawnsMP.txt ("WORLD 1" = W1 = Mortyland)
export const WORLDS = {
  1: 'Mortyland', 2: 'Plumbubo Prime 51b', 3: 'Mortopia', 4: 'GF Mortanic',
  5: 'Anime Dimension', 6: 'Anatomy Park', 7: 'Froopyland',
}

const RARITY = { 1: 'Common', 2: 'Rare', 3: 'Epic', 4: 'Exotic' }
// Stat names as shown on the site. "tip" is the explanation shown when someone taps or hovers the name.
const STATS = {
  Defence: { label: 'Defense' },
  Attack: { label: 'Attack' },
  Speed: { label: 'Speed' },
  Evade: { label: 'Evasion' },
  Accuracy: { label: 'Accuracy' },
  Crit: { label: 'Crit chance', tip: 'Raises the chance of a critical hit. It lasts like other stat changes. Each point of power adds 1% to the crit chance, so a power of 10 adds 10%. This is a best guess.' },
  Current_move_crit: { label: 'Next attack crit', tip: "Only for the next attack. The power is added to the crit chance, so a power of 0.7 adds 70% to the base 10%." },
  Next_attack: { label: 'Next attack', tip: 'Multiplies the damage of the next attack. Each point of power is one stack: 1 stack 2x, 2 stacks 3x, 3 stacks 4x, 4 stacks 5x, 5 stacks 5.5x, 6 stacks 6x. This is a best guess.' },
}

// ---- Morty images -------------------------------------------------------
// A Morty's image is expected at docs/public/assets/MortyFront/<assetid>Front.png.
// Matching ignores capital letters and the file type (.png/.webp), because GitHub's servers care about
// capitals but Windows does not. game-data/image-overrides.json can map an asset ID to any file name.
export const imageDir = path.join(root, 'docs/public/assets/MortyFront')
const boundsCache = path.join(root, 'docs/.vitepress/cache/image-bounds.json')
// Back pictures, named like the fronts: MortyAcidRainBack.png (asset name + Back)
export const backDir = path.join(root, 'docs/public/assets/MortyBack')
const backBoundsCache = path.join(root, 'docs/.vitepress/cache/image-bounds-back.json')
// Walking sprites: OverworldSprites/Down, /Side and /Up, named like MortyAcePilotDown_1.png
export const overworldDir = path.join(root, 'docs/public/assets/OverworldSprites')
const listImagesIn = (dir) => (fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => /\.(png|webp|gif)$/i.test(f)) : [])

// { normalised asset name: { down: [urls], side: [urls], up: [urls] } }, frames in number order
function loadOverworld() {
  const found = {}
  if (!fs.existsSync(overworldDir)) return {}
  for (const sub of fs.readdirSync(overworldDir, { withFileTypes: true })) {
    if (!sub.isDirectory()) continue
    for (const f of listImagesIn(path.join(overworldDir, sub.name))) {
      const m = f.match(/^(.+?)(down|up|side)_(\d+)\.[a-z0-9]+$/i)
      if (!m) continue
      const dirs = (found[normalizeName(m[1])] ??= {})
      ;(dirs[m[2].toLowerCase()] ??= []).push({
        n: toInt(m[3]),
        url: `/assets/OverworldSprites/${encodeURIComponent(sub.name)}/${encodeURIComponent(f)}`,
      })
    }
  }
  const out = {}
  for (const [key, dirs] of Object.entries(found)) {
    out[key] = {}
    for (const [d, frames] of Object.entries(dirs)) out[key][d] = frames.sort((a, b) => a.n - b.n).map((x) => x.url)
  }
  return out
}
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

// Morty icon emote name: 3-digit number + English name without a final " Morty",
// spaces and punctuation removed. "Mr. Stabby Morty" #475 -> "475MrStabby", "Morty" #1 -> "001Morty".
export const iconName = (number, name) =>
  String(number).padStart(3, '0') + name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ Morty$/, '').replace(/[^A-Za-z0-9]/g, '')

// ---- Multiplayer data (measured by the wiki's author; the game files do not have it) ----
// AllSpawnsMP.txt: one "WORLD n STATISTICS" block per world, each with a "Morty spawn rates:" list like
//   (#561) Pizza Box Morty has a spawn chance of 4.17% (307 found)
// Only that list is read; the item and crate lists below it are skipped.
function loadMpSpawns() {
  const byNumber = {}
  let world = null
  let inMortyList = false
  for (const raw of readText('multiplayer/AllSpawnsMP.txt').split(/\r?\n/)) {
    const line = raw.trim()
    const head = line.match(/^=+ WORLD (\d+) STATISTICS =+$/)
    if (head) { world = toInt(head[1]); inMortyList = false; continue }
    if (/^Morty spawn rates:$/i.test(line)) { inMortyList = true; continue }
    if (!line || /:$/.test(line)) { inMortyList = false; continue }
    if (!inMortyList || !world) continue
    const m = line.match(/^\(#(\d+)\) .+ has a spawn chance of ([\d.]+)% \((\d+) found\)$/)
    if (m) (byNumber[toInt(m[1])] ??= []).push({ world, chance: `${m[2]}%` })
  }
  // Hand-written entries for Mortys whose spawn rate was never measured (Pocket Sized Morty)
  const overrides = fs.existsSync(path.join(root, 'game-data/multiplayer/spawn-overrides.json'))
    ? readJson('multiplayer/spawn-overrides.json') : {}
  for (const [num, o] of Object.entries(overrides)) {
    if (num.startsWith('_') || !Array.isArray(o.worlds)) continue
    byNumber[toInt(num)] = o.worlds.map((w) => ({ world: toInt(w), chance: o.chance ?? null }))
  }
  for (const list of Object.values(byNumber)) list.sort((a, b) => a.world - b.world)
  return byNumber
}

// MortyStatsMP.csv: only the "Where Found" column is used (e.g. "Featured | LvL 15 Capsules").
// Two Mortys (#422 Gotron, #480 Original Grandson) also have a row with a minus number (-422, -480).
// Those rows match the spawn data in AllSpawnsMP.txt, so when one exists it is used instead of the "OG" row.
function parseCsv(text) {
  const rows = []
  let row = [], field = '', quoted = false
  for (let i = 0; i < text.length; i++) {
    const c = text[i]
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') { field += '"'; i++ }
      else if (c === '"') quoted = false
      else field += c
    } else if (c === '"') quoted = true
    else if (c === ',') { row.push(field); field = '' }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++
      row.push(field); rows.push(row); row = []; field = ''
    } else field += c
  }
  if (field || row.length) { row.push(field); rows.push(row) }
  return rows
}
function loadWhereFound() {
  const [head, ...rows] = parseCsv(readText('multiplayer/MortyStatsMP.csv'))
  if (!head) return {}
  const numCol = head.indexOf('Number'), whereCol = head.indexOf('Where Found')
  if (numCol < 0 || whereCol < 0) return {}
  const out = {}, fromMinus = new Set()
  for (const r of rows) {
    const raw = (r[numCol] || '').trim()
    const n = Math.abs(toInt(raw) ?? NaN)
    if (!n) continue
    const minus = raw.startsWith('-')
    if (fromMinus.has(n) && !minus) continue
    out[n] = (r[whereCol] || '').split('|').map((s) => s.trim()).filter(Boolean)
    if (minus) fromMinus.add(n)
  }
  return out
}

// MortyXPsMP.txt:  (#001) MortyDefault | Base XP: 75 | XP Gained: 1071   (only Base XP is used)
function loadMpBaseXp() {
  const out = {}
  for (const line of readText('multiplayer/MortyXPsMP.txt').split(/\r?\n/)) {
    const m = line.trim().match(/^\(#(\d+)\) \S+ \| Base XP: ([\d.]+)/)
    if (m) out[toInt(m[1])] = Number(m[2])
  }
  return out
}

// "{Type:Hit, Power:50, Accuracy:0.95:false},{...}" -> [{ Type: 'Hit', Power: '50', Accuracy: '0.95', AccuracyFlag: 'false' }, ...]
// Some actions have a third value after Accuracy (true or false). Like mortyBot.py's ⏹ marker, the site reads
// "false" as: if this action misses, the rest of the move is skipped. (The bot's lookup command also reads that
// value as "targets itself", which contradicts attacks like Poison Spit, so that reading is not used.)
export function parseEffects(raw) {
  return (raw.match(/\{[^}]*\}/g) || []).map((group) => {
    const fx = {}
    for (const part of group.slice(1, -1).split(',')) {
      const [k, v, flag] = part.split(':').map((x) => x.trim())
      if (!k) continue
      // keys in any capitals (ToSelf / toself), stored with the game's usual spelling
      const key = { toself: 'ToSelf', type: 'Type', power: 'Power', accuracy: 'Accuracy', stat: 'Stat', percent: 'Percent' }[k.toLowerCase()] || k
      fx[key] = v
      if (flag !== undefined) fx[`${key}Flag`] = flag
    }
    return fx
  })
}

// One action of an attack, following mortyBot.py's lookup layout:
// Type column (icon + word), Target (Self / Enemy), Power, Accuracy (100% when the game gives none).
function describeAction(fx, attackType, emotes) {
  const type = (fx.Type || '').toLowerCase()
  const power = fx.Power !== undefined ? fx.Power : null
  const powerNum = power !== null ? parseFloat(power) : 0
  // Target: ToSelf decides; without it a stat raise targets the user and a stat drop the enemy
  const self = fx.ToSelf !== undefined ? fx.ToSelf.toLowerCase() === 'true' : type === 'stat' && powerNum > 0
  const acc = fx.Accuracy !== undefined && !Number.isNaN(parseFloat(fx.Accuracy)) ? parseFloat(fx.Accuracy) : 1
  const elem = attackType || 'Normal'
  const typeIcon = emotePath(`${elem.toLowerCase()}type`, emotes)
  const out = {
    kind: type,
    label: fx.Type || elem,
    icons: [],
    tip: null,
    target: self ? 'Self' : 'Enemy',
    power,
    heal: null,
    accuracy: `${Math.round(acc * 100)}%`,
    stops: (fx.AccuracyFlag || '').toLowerCase() === 'false',
  }
  if (type === 'hit') { out.label = elem; out.icons = [typeIcon] }
  else if (type === 'absorb') {
    out.label = 'Absorb'
    // A typed absorb uses its own emote (regenrock, regenpaper, regenscissors) like mortyBot.py's typed absorb
    // emojis; without one it falls back to the type emote plus absorb. An untyped absorb uses absorb.
    const typed = attackType ? emotePath(`regen${attackType.toLowerCase()}`, emotes) : null
    out.icons = typed ? [typed] : [attackType ? typeIcon : null, emotePath('absorb', emotes)]
    // mortyBot.py shows "Heals for 100%" when the game gives no Percent
    out.heal = fx.Percent !== undefined ? `${Math.round(parseFloat(fx.Percent) * 100)}%` : '100%'
  } else if (type === 'poison') { out.label = 'Poison'; out.icons = [emotePath('poisoned', emotes)]; out.power = null }
  else if (type === 'paralyse' || type === 'paralyze') { out.label = 'Paralyze'; out.icons = [emotePath('paralyzed', emotes)]; out.power = null }
  else if (type === 'stat') {
    const st = STATS[fx.Stat] || { label: fx.Stat || 'Stat' }
    out.label = st.label
    out.tip = st.tip || null
    out.icons = [emotePath(powerNum > 0 ? 'buff' : 'debuff', emotes)]
    out.buff = powerNum > 0
  }
  out.icons = out.icons.filter(Boolean)
  return out
}

// async because measuring the pictures (see imagebounds.mjs) takes time
export async function loadMortys() {
  const info = readJson('MortyInfo.json')
  const mp = Object.fromEntries(readJson('mpMortyInfo.json').map((m) => [m.morty_id, m]))
  const names = readJson('EN.json')
  const attackDefs = readJson('AttackInfo.json')
  const imageFiles = listImageFiles()
  const bounds = await loadImageBounds(imageDir, imageFiles, boundsCache)
  const backFiles = listImagesIn(backDir)
  const backBounds = await loadImageBounds(backDir, backFiles, backBoundsCache)
  const overworld = loadOverworld()
  const overrides = loadOverrides()
  const emoteFiles = readEmotes()
  const mpSpawns = loadMpSpawns()
  const mpXp = loadMpBaseXp()
  const whereFound = loadWhereFound()

  const attackCache = {}
  const attack = (id) => (attackCache[id] ??= (() => {
    const def = attackDefs[id]
    const name = names.Attack[id]?.name || id
    return {
      id,
      name,
      slug: slugify(name), // for the attack database pages, when they exist
      description: names.Attack[id]?.description || '',
      type: def.elementtype || 'Normal',
      pp: def.pp === '-1' ? null : toInt(def.pp),
      actions: parseEffects(def.effects).map((fx) => describeAction(fx, def.elementtype, emoteFiles)),
    }
  })())

  const list = Object.values(info).map((m) => {
    const text = names.Morty[m.id] || {}
    const number = toInt(m.number)
    const name = text.name || m.id
    const imageFile = findImageFile(m.assetid, imageFiles, overrides)
    const backFile = backFiles.find((f) => normalizeName(f) === normalizeName(`${m.assetid}Back`)) || null
    const walk = overworld[normalizeName(m.assetid)] || {}
    const badges = (toInt(m.badgereq) ?? -1) < 0 ? null : toInt(m.badgereq)
    const evolveCount = mp[m.id]?.evolution_req != null ? mp[m.id].evolution_req + 1 : null
    return {
      id: m.id,
      assetId: m.assetid,
      number,
      slug: `${String(number).padStart(3, '0')}-${slugify(name)}`,
      name,
      description: text.description || '',
      characteristic: text.characteristic || '',
      gender: m.gender === 'FEMALE' ? 'Female' : 'Male',
      genderIcon: emotePath(m.gender === 'FEMALE' ? 'female' : 'male', emoteFiles),
      icon: findIcon(iconName(number, name), emoteFiles),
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
      badges,
      tier: toInt(m.evolutiontier),
      evolvesIntoId: m.evolution || null,
      // The game file counts the extra Mortys needed; the wiki shows the total including the original.
      evolveCount,
      image: imageFile ? `/assets/MortyFront/${encodeURIComponent(imageFile)}` : null,
      // Where the Morty sits inside its picture, used to crop the empty edges when it is shown
      imageBox: imageFile ? bounds[imageFile] ?? null : null,
      back: backFile ? `/assets/MortyBack/${encodeURIComponent(backFile)}` : null,
      backBox: backFile ? backBounds[backFile] ?? null : null,
      // Walking animation frames, forward (Down), sideways and back (Up)
      walk: { down: walk.down || [], side: walk.side || [], up: walk.up || [] },
      // Shown by the Campaign / Multiplayer switch on the Morty page. Nothing appears in both.
      campaign: {
        spawns: badges !== null,        // a badge requirement of -1 or blank means it never spawns
        badges,
        capsules: String(m.includeingacha).toUpperCase() === 'TRUE', // in Blips & Chitz capsules
        // unique: can't be found by spawning or in capsules
        unique: badges === null && String(m.includeingacha).toUpperCase() !== 'TRUE',
        xp: toInt(m.defeatedxp),
      },
      multiplayer: {
        spawns: (mpSpawns[number] || []).map((s) => ({ ...s, dimension: WORLDS[s.world] || `World ${s.world}` })),
        evolveCount,
        xp: mpXp[number] ?? null,
        whereFound: whereFound[number] || [],
      },
      attacks: m.attacks.split(',').map((s) => s.trim()).filter(Boolean).map((s) => {
        const [id, level] = s.split(':')
        return { level: toInt(level), ...attack(id) }
      }),
    }
  }).sort((a, b) => a.number - b.number)

  // Evolution links (Morty -> the Morty it turns into, and the reverse)
  const byId = Object.fromEntries(list.map((m) => [m.id, m]))
  const ref = (m) => ({ number: m.number, slug: m.slug, name: m.name, image: m.image, imageBox: m.imageBox })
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

// The Morty's highest multiplayer spawn chance, for sorting the Morty list.
// { chance: number or null (null = never measured), dimension } or null when it never spawns in the wild.
const bestSpawn = (m) => {
  const list = m.multiplayer.spawns
  if (!list.length) return null
  if (list.every((s) => s.chance == null)) return { chance: null, dimension: null }
  const top = list.filter((s) => s.chance != null).reduce((a, b) => (parseFloat(b.chance) > parseFloat(a.chance) ? b : a))
  return { chance: parseFloat(top.chance), dimension: top.dimension, more: list.length - 1 }
}

// Smaller version for the big table and the search boxes
export const toRow = (m) => ({
  number: m.number, slug: m.slug, name: m.name, type: m.type, rarity: m.rarity,
  xp: m.xp, hp: m.hp, atk: m.atk, def: m.def, spd: m.spd, total: m.total,
  evolveCount: m.evolveCount, badges: m.badges, image: m.image, imageBox: m.imageBox, icon: m.icon,
  mpXp: m.multiplayer.xp, spawn: bestSpawn(m), found: foundTags(m),
})

// Tags for the list's "Where found" filter, kept apart per mode like everything else.
// Campaign: wild spawns (has a badge requirement), Blips & Chitz capsules, unique.
// Multiplayer: each dimension it spawns in, plus the stats CSV's Where Found entries
// ("LvL5 Capsules" is written without the space in 3 rows, so it is merged with "LvL 5 Capsules").
function foundTags(m) {
  const campaign = []
  if (m.campaign.spawns) campaign.push('Spawns in the wild')
  if (m.campaign.capsules) campaign.push('Blips & Chitz capsules')
  if (m.campaign.unique) campaign.push('Unique')
  const dims = [...new Set(m.multiplayer.spawns.map((s) => s.dimension))]
  const where = [...new Set((m.multiplayer.whereFound || []).map((w) => w.replace(/^LvL(\d)/, 'LvL $1')))]
  return { campaign, dims, where }
}
