// Calculator maths, copied from mortyBot.py (beta) so the wiki gives the same answers as the bot.
// Python's math.floor(a / b) and JavaScript's Math.floor(a / b) give the same result for these numbers.

// The most EV a stat can hold. Battles cap EVs at 65536 (MortyData.ApplyHPEV and the rest), one over the
// game's own kEVMax of 65535, and that last EV adds a point: floor(sqrt(65536) / 4) = 64, 65535 gives 63.
export const MAX_EV = 65536
const evBonus = (ev) => Math.floor(Math.sqrt(ev) / 4)

// calculate_hp / calculate_stat
export const calcHp = (base, iv, level, ev) => Math.floor(((base + iv + evBonus(ev) + 50) * level) / 50) + 10
export const calcStat = (base, iv, level, ev) => Math.floor(((base + iv + evBonus(ev)) * level) / 50) + 5

// calculate_hp_iv / calculate_stat_iv: a single IV, [min, max] when several fit, or null
function ivFor(calc, stat, base, level, ev) {
  const fits = []
  for (let iv = 0; iv <= 16; iv++) if (calc(base, iv, level, ev) === stat) fits.push(iv)
  if (fits.length === 1) return fits[0]
  if (fits.length > 1) return [fits[0], fits[fits.length - 1]]
  return null
}

// min_max_stat: lowest and highest a stat can be at this level (IV 1-16, EV 0 or max).
// Written exactly like the bot, which multiplies by (level / 50) here.
function minMaxStat(base, level, isHp) {
  let min = null, max = null
  const lo = Math.floor(Math.sqrt(0) / 4), hi = Math.floor(Math.sqrt(MAX_EV) / 4)
  for (let iv = 1; iv <= 16; iv++) {
    const a = isHp ? Math.floor((base + iv + lo + 50) * (level / 50)) + 10 : Math.floor((base + iv + lo) * (level / 50)) + 5
    const b = isHp ? Math.floor((base + iv + hi + 50) * (level / 50)) + 10 : Math.floor((base + iv + hi) * (level / 50)) + 5
    if (min === null || a < min) min = a
    if (max === null || b > max) max = b
  }
  return [min, max]
}

// is_partially_trained: some stat is strictly between its min and max and none is impossible
export function isPartiallyTrained(m, level, stats) {
  let ambiguous = false
  const list = [[stats.hp, m.hp, true], [stats.atk, m.atk, false], [stats.def, m.def, false], [stats.spd, m.spd, false]]
  for (const [v, base, isHp] of list) {
    if (v == null) continue
    const [min, max] = minMaxStat(base, level, isHp)
    if (v < min || v > max) return false
    if (min < v && v < max) ambiguous = true
  }
  return ambiguous
}

const KEYS = ['hp', 'atk', 'def', 'spd']
const bases = (m) => [m.hp, m.atk, m.def, m.spd]
const calcs = [calcHp, calcStat, calcStat, calcStat]

function parseRange(s) {
  if (s == null || s === '?') return [null, null]
  if (s.includes('-')) { const [a, b] = s.split('-', 2).map(Number); return Number.isInteger(a) && Number.isInteger(b) ? [a, b] : [null, null] }
  const v = Number(s)
  return Number.isInteger(v) ? [v, v] : [null, null]
}
const overlaps = ([a0, a1], [b0, b1]) => a0 != null && a1 != null && b0 != null && b1 != null && a1 >= b0 && b1 >= a0

// HP's IV should match the average of the other three IVs; if it can't, the stats were typed wrong
function invalidIvs(strs, statsGiven) {
  if (!statsGiven) return false
  const [hp, atk, def, spd] = strs.map(parseRange)
  if ([hp, atk, def, spd].flat().includes(null)) return true
  const avgMin = Math.floor((atk[0] + def[0] + spd[0]) / 3)
  const avgMax = Math.floor((atk[1] + def[1] + spd[1]) / 3)
  return !overlaps(hp, [avgMin, avgMax])
}

/**
 * ivs_calculator_beta.
 * stats: { hp, atk, def, spd } (null = not given). evs: { hp, atk, def, spd } (null = not given).
 * Returns { label, ivs: ['5', '1-3', '?', ...] in HP/ATK/DEF/SPD order, found, invalid, canFind, evHeader }
 */
export function ivCalculator(m, level, stats, evs) {
  const values = KEYS.map((k) => stats[k])
  const evInputs = KEYS.map((k) => evs[k])
  const partialEv = evInputs.some((e) => e != null)
  const all4 = values.every((v) => v != null)
  let ivs, label, found

  if (!partialEv) {
    let mode = null
    found = false
    ivs = values.map((v, i) => {
      if (v == null) return '?'
      const untrained = ivFor(calcs[i], v, bases(m)[i], level, 0)
      const trained = ivFor(calcs[i], v, bases(m)[i], level, MAX_EV)
      const show = (iv) => {
        if (Array.isArray(iv)) {
          let [a, b] = iv
          if (a === 0 && b > 0) a = 1
          return a === b ? String(a) : `${a}-${b}`
        }
        return String(iv)
      }
      if (untrained != null && trained == null) { found = true; mode ??= 'Untrained'; return show(untrained) }
      if (trained != null && untrained == null) { found = true; mode ??= 'Trained'; return show(trained) }
      return '?'
    })
    label = !found ? 'Partially Trained Stats' : mode === 'Untrained' ? 'Untrained Stats' : mode === 'Trained' ? 'Trained Stats' : 'Partially Trained Stats'
  } else {
    const evVals = evInputs.map((e) => e ?? 0)
    ivs = values.map((v, i) => {
      if (v == null) return '?'
      const iv = ivFor(calcs[i], v, bases(m)[i], level, evVals[i])
      if (Array.isArray(iv)) return iv[0] === 0 && iv[1] > 0 ? `1-${iv[1]}` : `${iv[0]}-${iv[1]}`
      return iv != null ? String(iv) : '?'
    })
    found = !ivs.every((x) => x === '?')
    label = 'Partially Trained Stats'
  }

  const invalid = found && invalidIvs(ivs, all4)
  // The bot offers "Try to Predict IVs" when all 4 stats were given, no EVs, some IV is unknown,
  // and the stats look partly trained
  const canFind = all4 && !partialEv && ivs.includes('?') &&
    isPartiallyTrained(m, level, { hp: stats.hp, atk: stats.atk, def: stats.def, spd: stats.spd })
  return { label, ivs, found, invalid, canFind, partialEv }
}

/**
 * ivs_predictor_calculator_beta (the IV finder): needs all 4 stats; seeds are Mega Seeds used.
 * Returns { message } for impossible / min EV / max EV, otherwise { ivs: [...] } in HP/ATK/DEF/SPD order.
 */
export function ivFinder(m, level, stats, seeds) {
  const entered = KEYS.map((k) => stats[k])
  const flags = [true, false, false, false]
  const mins = [], maxs = []
  for (let i = 0; i < 4; i++) {
    const [min, max] = minMaxStat(bases(m)[i], level, flags[i])
    mins.push(min); maxs.push(max)
    if (entered[i] < min || entered[i] > max) return { message: 'Given stats are impossible.' }
  }
  if (entered.every((v, i) => v === mins[i])) return { message: 'This morty has min ev.' }
  if (entered.every((v, i) => v === maxs[i])) return { message: 'This morty has max ev.' }

  const [baseHp, baseAtk, baseDef, baseSpd] = bases(m)
  const [hp, atk, def, spd] = entered
  // Each "daze" (battle) adds the Morty's own base stat to that stat's EV
  const hpIvs = [], hpDazes = []
  const maxDazes = Math.ceil(MAX_EV / baseHp)
  for (let hpIv = 1; hpIv <= 16; hpIv++) {
    const dazes = []
    for (let d = 0; d <= maxDazes; d++) {
      const ev = Math.min(d * baseHp, MAX_EV)
      const v = Math.floor(((baseHp + hpIv + evBonus(ev) + 50) * level) / 50) + 10
      if (v === hp) dazes.push(d)
      else if (v > hp) break
    }
    hpDazes.push(dazes)
    if (dazes.length) hpIvs.push(hpIv)
  }
  const sets = [new Set(), new Set(), new Set(), new Set()]
  for (let a = 1; a <= 16; a++) for (let b = 1; b <= 16; b++) for (let c = 1; c <= 16; c++) {
    const hpIv = Math.floor((a + b + c) / 3)
    if (!hpIvs.includes(hpIv)) continue
    for (const d of hpDazes[hpIv - 1]) {
      const aEv = Math.min(d * baseAtk + 2560 * seeds.atk, MAX_EV)
      const bEv = Math.min(d * baseDef + 2560 * seeds.def, MAX_EV)
      const cEv = Math.min(d * baseSpd + 2560 * seeds.spd, MAX_EV)
      if (Math.floor(((baseAtk + a + evBonus(aEv)) * level) / 50) + 5 === atk &&
          Math.floor(((baseDef + b + evBonus(bEv)) * level) / 50) + 5 === def &&
          Math.floor(((baseSpd + c + evBonus(cEv)) * level) / 50) + 5 === spd) {
        sets[0].add(hpIv); sets[1].add(a); sets[2].add(b); sets[3].add(c)
      }
    }
  }
  const range = (set) => {
    const l = [...set].sort((x, y) => x - y)
    return !l.length ? '?' : l.length === 1 ? String(l[0]) : `${l[0]}-${l[l.length - 1]}`
  }
  return { ivs: sets.map(range) }
}

/**
 * stats_calculator_beta. training: 'trained' | 'untrained' | 'partial'. ivs/evs: { hp, atk, def, spd }.
 * Returns [{ key, value, range }] where range is "IV shows as a-b" text or ''.
 */
export function statCalculator(m, level, training, ivs, evs) {
  const evVals = KEYS.map((k) => (training === 'trained' ? MAX_EV : training === 'untrained' ? 0 : evs[k] ?? 0))
  return KEYS.map((k, i) => {
    const iv = ivs[k]
    if (iv == null) return { key: k, value: null, range: '' }
    const value = calcs[i](bases(m)[i], iv, level, evVals[i])
    let range = ''
    if (level < 50) {
      const fits = []
      for (let t = 0; t <= 16; t++) if (calcs[i](bases(m)[i], t, level, evVals[i]) === value) fits.push(t)
      if (fits.length > 1) range = `IV shows as ${fits[0]}-${fits[fits.length - 1]}`
    }
    return { key: k, value, range }
  })
}

// xp_calculator_developer
export function xpCalculator(baseXp, yourLevel, opponentLevel) {
  const diff = yourLevel - opponentLevel
  const modifier = diff <= 0 ? 1.0 : diff === 1 ? 0.75 : diff === 2 ? 0.5 : diff === 3 ? 0.25 : 0.2
  const total = Math.floor((baseXp * opponentLevel * modifier) / 7)
  const split = []
  for (let n = 2; n <= 5; n++) {
    split.push({ switches: n - 1, main: Math.ceil(total * (3 / (2 * n))), switched: Math.ceil(total * ((2 * n - 3) / (2 * n))) })
  }
  return { diff, modifier, total, split }
}

// obedience_calculator_beta, Trainer mode: highest Morty level a trainer can control
export function maxMortyLevel(trainerLevel, xpFill) {
  if (trainerLevel === 50) return 100
  let max = Math.trunc((41 / 24) * (trainerLevel + xpFill / 100) + 199 / 24)
  if (max >= 95) max = 94 // Mortys 95+ need Trainer Level 50
  return max
}

// obedience_calculator_beta, Morty mode: trainer level needed. Returns { level } or { level, orLevel, xp }
export function trainerLevelNeeded(mortyLevel) {
  if (mortyLevel <= 10) return { level: 1 }
  if (mortyLevel >= 94) return { level: 50, max: true }
  const t = (24 / 41) * (mortyLevel - 199 / 24)
  if (t > 50) return { level: 50, max: true }
  const main = Math.trunc(t)
  const xp = (t - main) * 100
  if (xp <= 0) return { level: main }
  return { level: main + 1, orLevel: main, xp: Math.round(xp) }
}

/**
 * IV calculator with the EVs chosen by the player (Min, Max or their own numbers), worked out per stat
 * the way ivs_calculator_beta does when EVs are given. stats/evs: { hp, atk, def, spd } (null = empty).
 * Returns { ivs: ['5', '1-3', '?', ...] in HP/ATK/DEF/SPD order, found, missing, invalid }
 */
export function ivsWithEvs(m, level, stats, evs) {
  const ivs = KEYS.map((k, i) => {
    const v = stats[k]
    if (v == null) return null
    const iv = ivFor(calcs[i], v, bases(m)[i], level, evs[k] ?? 0)
    if (Array.isArray(iv)) return iv[0] === 0 && iv[1] > 0 ? `1-${iv[1]}` : `${iv[0]}-${iv[1]}`
    return iv != null ? String(iv) : '?'
  })
  const entered = ivs.filter((x) => x != null)
  const found = entered.some((x) => x !== '?')
  const all4 = entered.length === 4
  const invalid = all4 && found && invalidIvs(ivs, true)
  return { ivs, found, missing: entered.includes('?'), all4, invalid }
}

// Python's round(): halves go to the even number (2.5 -> 2, 3.5 -> 4), unlike Math.round
const pyRound = (x) => { const f = Math.floor(x), d = x - f; return d > 0.5 ? f + 1 : d < 0.5 ? f : (f % 2 === 0 ? f : f + 1) }

// base_xp_calculator_developer: a Morty's Base XP from the XP a battle gave
export function baseXpCalculator(xpGained, yourLevel, opponentLevel) {
  const diff = yourLevel - opponentLevel
  const modifier = diff <= 0 ? 1.0 : diff === 1 ? 0.75 : diff === 2 ? 0.5 : diff === 3 ? 0.25 : 0.2
  const baseXp = (xpGained * 7) / (opponentLevel * modifier)
  const rounded = pyRound(baseXp * 2) / 2
  const fullXp = pyRound((baseXp * opponentLevel) / 7)
  return { diff, modifier, baseXp: rounded, fullXp }
}

// ---------------------------------------------------------------------------------------------
// Damage calculator. The game's damage maths is MortyDefs.ApplyDamage (version 2.40.2), done in 32-bit
// floats like the game (Math.fround), with the multiplayer rules agreed for the wiki:
//  - no campaign badge boosts (BalanceDefs) and the real base Defense
//  - crit chance: 10%, plus 1% per point of Crit buff (the user's theory: 10 -> +10%), plus the Next attack
//    crit buff's power (0.7 -> +70%), kept between 0% and 100%
//  - Next attack: the user's stack table, not the 2.40.2 client's whole-number cast (multiplayer damage is
//    worked out on the server)
const f = Math.fround

// GetBasicStatStepValue: -6..+6 buff steps to a multiplier (+1 -> 1.25, -1 -> 0.8)
export function stepValue(step) {
  const n = Math.max(-6, Math.min(6, Math.floor(step)))
  return n > 0 ? f((4 + n) / 4) : n < 0 ? f(4 / (4 - n)) : 1
}
// GetElementTypeModifier: the attack's type against the defending Morty's type
export function typeModifier(attackType, defendType) {
  const beats = { Rock: 'Scissors', Paper: 'Rock', Scissors: 'Paper' }
  if (beats[attackType] === defendType) return 1.75
  if (beats[defendType] === attackType) return 0.75
  return 1
}
// Next attack stacks (uses of Next attack moves) to a damage multiplier, from the user's table
export const NA_MULTIPLIERS = [1, 2, 3, 4, 5, 5.5, 6]
export const nextAttackMultiplier = (stacks) => NA_MULTIPLIERS[Math.max(0, Math.min(6, Math.floor(stacks || 0)))]
export const critChanceFor = (critBuff, cmc) => Math.max(0, Math.min(1, 0.1 + (critBuff || 0) / 100 + (cmc || 0)))

// One HIT: ApplyDamage with the random roll at its lowest (0.85) or highest (1)
export function hitDamage({ atkLevel, atkStat, atkStep, defLevel, defStat, defStep, power, typeMod, naStacks, crit, roll }) {
  let num = crit ? f(atkLevel * 1.75) : atkLevel
  if (num < defLevel) num = f(num + f(f(defLevel - num) / f(defLevel - num + 0.5)))
  const r = f(atkStat / defStat)
  const num3 = f(r + f(1 - f(r / 2)))
  const num4 = f(f(f(f(f(2 * num) + 10) / 250) * f(stepValue(atkStep) / stepValue(defStep))) * num3)
  const num5 = f(f(num4 * power) + 2)
  const num6 = f(num5 * f(roll))
  let dmg = Math.max(1, Math.floor(f(num6 * typeMod)))
  return Math.floor(dmg * nextAttackMultiplier(naStacks)) // 5.5x rounds down
}

/**
 * Every action of an attack. a: { type, effects } from calc.data.js. att/def: { level, atk, def, hp, type,
 * atkStep, defStep } (att.def/att.hp only matter for actions that hit the attacker itself).
 * Returns { actions: [...], total, totalSelf, critChance }
 */
export function attackDamage(a, att, def, buffs) {
  const critChance = critChanceFor(buffs.crit, buffs.cmc)
  const total = { min: 0, max: 0, critMin: 0, critMax: 0 }
  const totalSelf = { min: 0, max: 0 }
  const actions = a.effects.map((e) => {
    const self = e.self
    const target = self ? att : def
    const out = { kind: e.kind, self, accuracy: e.accuracy, stops: e.stops, stat: e.stat, power: e.power, percent: e.percent }
    if (e.kind === 'hit' || e.kind === 'absorb') {
      if (!(target.def > 0) || !(target.level > 0)) { out.missing = true; return out }
      const base = {
        atkLevel: att.level, atkStat: att.atk, atkStep: buffs.atkStep, defLevel: target.level, defStat: target.def,
        defStep: self ? (att.defStep || 0) : (def.defStep || 0), power: e.power, typeMod: typeModifier(a.type, target.type), naStacks: buffs.na,
      }
      out.typeMod = base.typeMod
      out.min = hitDamage({ ...base, crit: false, roll: 0.85 })
      out.max = hitDamage({ ...base, crit: false, roll: 1 })
      if (!self) { // a Morty never crits itself
        out.critMin = hitDamage({ ...base, crit: true, roll: 0.85 })
        out.critMax = hitDamage({ ...base, crit: true, roll: 1 })
      }
      if (e.kind === 'absorb') { // heals a share of the damage, rounded up (ApplyAttackAbsorbEffect)
        out.healMin = Math.ceil(f(out.min * f(e.percent)))
        out.healMax = Math.ceil(f(out.max * f(e.percent)))
      }
      if (self) { totalSelf.min += out.min; totalSelf.max += out.max }
      else { total.min += out.min; total.max += out.max; total.critMin += out.critMin; total.critMax += out.critMax }
    } else if (e.kind === 'poison') {
      // The user's multiplayer rule: a tenth of max HP, rounded up, at the end of the turn (campaign's
      // ApplyPoisonDamage rounds down instead). Counted in the totals as one turn's poison.
      if (!(target.hp > 0)) { out.needHp = true; return out }
      out.poison = Math.max(1, Math.ceil(target.hp / 10))
      if (self) { totalSelf.min += out.poison; totalSelf.max += out.poison }
      else { total.min += out.poison; total.max += out.poison; total.critMin += out.poison; total.critMax += out.poison }
    }
    return out
  })
  return { actions, total, totalSelf, critChance }
}

// Attacks the damage calculator lists: ones that do damage (a hit, an absorb or poison)
export const doesDamage = (a) => a.effects.some((e) => e.kind === 'hit' || e.kind === 'absorb' || e.kind === 'poison')
export const RAID_BOSS = { hp: 30860800, def: 433, level: 100 }

// ---------------------------------------------------------------------------------------------
// EV training calculator.
//  - Each daze adds your own Morty's base stats to its EVs (the rule this wiki uses for multiplayer).
//  - EVs stop at MAX_EV. A Mega Seed adds 2560 EV to its stat. There is no HP seed.
//  - XP per daze: GetXPEarned for a wild Morty, with the dimension's average multiplayer Base XP.
//  - XP needed: level L starts at L x L x L total XP (GetXPTarget).
export const SEED_EV = 2560
const dazesNeeded = (base, startEv) => (base > 0 ? Math.ceil(Math.max(0, MAX_EV - startEv) / base) : Infinity)

export function evPlan(m, seedsUsed, useSeeds) {
  const startEv = { hp: 0, atk: Math.min(MAX_EV, (seedsUsed.atk || 0) * SEED_EV), def: Math.min(MAX_EV, (seedsUsed.def || 0) * SEED_EV), spd: Math.min(MAX_EV, (seedsUsed.spd || 0) * SEED_EV) }
  const hpDazes = dazesNeeded(m.hp, 0)
  const extraSeeds = { atk: 0, def: 0, spd: 0 }
  if (useSeeds) {
    // just enough seeds that no stat needs more dazes than HP (there is no HP seed)
    for (const k of ['atk', 'def', 'spd']) {
      const short = MAX_EV - startEv[k] - m[k] * hpDazes
      if (short > 0) extraSeeds[k] = Math.ceil(short / SEED_EV)
      startEv[k] = Math.min(MAX_EV, startEv[k] + extraSeeds[k] * SEED_EV)
    }
  }
  const dazes = { hp: hpDazes, atk: dazesNeeded(m.atk, startEv.atk), def: dazesNeeded(m.def, startEv.def), spd: dazesNeeded(m.spd, startEv.spd) }
  return { dazes, total: Math.max(...Object.values(dazes)), extraSeeds }
}

export const xpForLevel = (level) => level * level * level
// XP for beating one wild Morty (GetXPEarned with isWild)
export function xpPerDaze(avgXp, myLevel, oppLevel) {
  const mod = f(Math.max(0.2, Math.min(1, f(1 - f(0.25 * (myLevel - oppLevel))))))
  return Math.floor(f(f(f(f(avgXp) * oppLevel) / 7) * mod))
}

// Levels gained over `dazes` wins, fighting Mortys at oppLevel (or your own level each time when same)
export function trainLevels(startLevel, dazes, avgXp, oppLevel, same) {
  let level = startLevel, xp = xpForLevel(startLevel), gained = 0
  for (let i = 0; i < dazes; i++) {
    if (level >= 100) break
    const g = xpPerDaze(avgXp, level, same ? level : oppLevel)
    xp += g; gained += g
    while (level < 100 && xp >= xpForLevel(level + 1)) level++
  }
  return { level, xpGained: gained }
}

// EV training is only done once the Morty levels up after the last daze: the game applies EVs to the
// stats on a level up (the battle adds EVs before XP, so a level up on the last daze counts).
// Keeps dazing until that level up. possible is false when level 100 comes first.
export const MIN_SUGGESTED_DAZE = 4
export function evSim(startLevel, dazes, avgXp, oppLevel, same) {
  let level = startLevel, xp = xpForLevel(startLevel), gained = 0
  for (let i = 1; ; i++) {
    if (level >= 100) return { possible: false, reason: 'max', level, fought: i - 1, xpGained: gained }
    const g = xpPerDaze(avgXp, level, same ? level : oppLevel)
    if (g <= 0) return { possible: false, reason: 'noXp', level, fought: i - 1, xpGained: gained } // rounds down to 0 XP: never levels up
    xp += g; gained += g
    let up = false
    while (level < 100 && xp >= xpForLevel(level + 1)) { level++; up = true }
    if (up && i >= dazes) return { possible: true, level, fought: i, xpGained: gained }
  }
}
// The highest daze level (4..100) that finishes at or under maxLevel, or null
export function highestDaze(startLevel, dazes, avgXp, maxLevel) {
  for (let d = 100; d >= MIN_SUGGESTED_DAZE; d--) {
    const r = evSim(startLevel, dazes, avgXp, d, false)
    if (r.possible && r.level <= maxLevel) return { daze: d, ...r }
  }
  return null
}
// The lowest finish level any daze level (4..100) can reach, at the highest daze level that reaches it, or null
export function lowestFinish(startLevel, dazes, avgXp) {
  let best = null
  for (let d = MIN_SUGGESTED_DAZE; d <= 100; d++) {
    const r = evSim(startLevel, dazes, avgXp, d, false)
    if (r.possible && (!best || r.level <= best.level)) best = { daze: d, ...r }
  }
  return best
}
// The daze level (4..100) nearest to `wanted` that can finish, or null
export function nearestWorkingDaze(startLevel, dazes, avgXp, wanted) {
  for (let delta = 0; delta <= 100; delta++) {
    for (const d of [wanted - delta, wanted + delta]) {
      if (d < MIN_SUGGESTED_DAZE || d > 100) continue
      const r = evSim(startLevel, dazes, avgXp, d, false)
      if (r.possible) return { daze: d, ...r }
    }
  }
  return null
}
