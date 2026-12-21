<script setup>
// EV training calculator. Maths: lib/calc.js (evPlan, trainLevels, bestDazeLevel).
import { ref, computed } from 'vue'
import { data as calc } from '../../../../data/calc.data.js'
import CalcMorty from './CalcMorty.vue'
import Emote from '../Emote.vue'
import InfoTip from '../InfoTip.vue'
import { dimensionEmote, STAT_EMOTES } from '../../lib/emoteNames.js'
import { evPlan, trainLevels, bestDazeLevel, SEED_EV, MAX_EV } from '../../lib/calc.js'
import { num } from './num.js'

const morty = ref(null)
const world = ref(calc.dimensions.find((d) => d.avgXp != null)?.world ?? 1)
const seedsUsed = ref({ atk: '', def: '', spd: '' })
const useSeeds = ref(false)
const startLevel = ref('')
const targetLevel = ref('')
const dazeLevel = ref('')
const same = ref(false)
const dim = computed(() => calc.dimensions.find((d) => d.world === world.value))
const fmt = (x) => x.toLocaleString('en-US')
const SEED_EMOTE = { atk: 'MegaSeedAttack', def: 'MegaSeedDefence', spd: 'MegaSeedSpeed' }
const STATS = [['hp', 'HP'], ['atk', 'Attack'], ['def', 'Defense'], ['spd', 'Speed']]

// With "Use seeds" on, the seed boxes are locked and show how many seeds to use (counted from none used)
const plan = computed(() => {
  if (!morty.value) return null
  const used = useSeeds.value ? { atk: 0, def: 0, spd: 0 } : { atk: num(seedsUsed.value.atk) ?? 0, def: num(seedsUsed.value.def) ?? 0, spd: num(seedsUsed.value.spd) ?? 0 }
  return evPlan(morty.value, used, useSeeds.value)
})
const seedBox = (k) => (useSeeds.value ? (plan.value ? plan.value.extraSeeds[k] : '') : seedsUsed.value[k])

// What the levels work out to. Always the soonest finish; when the target and daze level can't both
// work, it shows the smallest change to either one that would.
const levels = computed(() => {
  if (!plan.value || !dim.value?.avgXp) return null
  const s = num(startLevel.value)
  if (s == null || s < 1 || s > 100) return { error: 'Enter your starting level (1 to 100).' }
  const N = plan.value.total, xp = dim.value.avgXp
  if (same.value) return { kind: 'same', ...trainLevels(s, N, xp, 0, true) }
  const t = num(targetLevel.value), d = num(dazeLevel.value)
  if (t != null && (t < s || t > 100)) return { error: `The target level has to be between your starting level (${s}) and 100.` }
  if (d != null && (d < 1 || d > 100)) return { error: 'The daze level has to be between 1 and 100.' }
  if (d != null) {
    const r = trainLevels(s, N, xp, d, false)
    if (t == null || r.level <= t) return { kind: 'daze', daze: d, target: t, ...r }
    const betterDaze = bestDazeLevel(s, N, xp, t)
    return { kind: 'adjust', daze: d, target: t, ...r, betterDaze, lowest: betterDaze == null ? trainLevels(s, N, xp, 1, false).level : null }
  }
  if (t != null) {
    const best = bestDazeLevel(s, N, xp, t)
    if (best == null) return { kind: 'impossible', target: t, ...trainLevels(s, N, xp, 1, false) }
    return { kind: 'target', target: t, daze: best, ...trainLevels(s, N, xp, best, false) }
  }
  // Nothing entered: the lowest finish level, and the highest daze level that still gets it
  const lowest = trainLevels(s, N, xp, 1, false)
  const daze = bestDazeLevel(s, N, xp, lowest.level) ?? 1
  return { kind: 'fastest', daze, ...trainLevels(s, N, xp, daze, false) }
})
const dazeText = computed(() => {
  const l = levels.value
  if (!l || l.error) return ''
  if (l.kind === 'same') return 'Your level'
  if (l.kind === 'impossible') return 'Level 1'
  return `Level ${l.daze}${(l.kind === 'target' || l.kind === 'fastest') && l.daze > 1 ? ' or lower' : ''}`
})
</script>

<template>
  <div class="pm-calc">
    <div class="pm-calc-split">
      <div class="pm-calc-box">
        <CalcMorty v-model="morty" />
        <div class="pm-calc-row"><label class="pm-calc-label" for="ev-start">Starting level:</label><input id="ev-start" v-model="startLevel" class="pm-input pm-calc-num" type="number" inputmode="numeric" min="1" max="100" /></div>
        <div class="pm-calc-row">
          <label class="pm-calc-label" for="ev-dim">Dimension:</label>
          <select id="ev-dim" v-model.number="world" class="pm-input">
            <option v-for="d in calc.dimensions" :key="d.world" :value="d.world" :disabled="d.avgXp == null">{{ d.name }}</option>
          </select>
        </div>
        <div class="pm-calc-row">
          <span class="pm-calc-label">Use seeds?</span>
          <div class="pm-calc-radios" role="radiogroup" aria-label="Use seeds">
            <label><input v-model="useSeeds" type="radio" :value="false" /> No</label>
            <label><input v-model="useSeeds" type="radio" :value="true" /> Yes</label>
            <InfoTip :text="`Yes fills in just enough Mega Seeds (${SEED_EV} EV each) that Attack, Defense and Speed need no more dazes than HP. There is no HP seed, so HP decides the dazes. No lets you enter the seeds you've already used.`"><span class="pm-calc-info" aria-hidden="true">ℹ</span><span class="pm-sr">About seeds</span></InfoTip>
          </div>
        </div>
        <div class="pm-calc-table" role="group" aria-label="Seeds and dazes per stat">
          <span></span><span class="pm-calc-head">{{ useSeeds ? 'Seeds to use' : 'Seeds used' }}</span><span class="pm-calc-head">Dazes</span>
          <template v-for="[k, l] in STATS" :key="k">
            <span class="pm-calc-label pm-with-emote"><Emote :name="SEED_EMOTE[k] || STAT_EMOTES[k]" />{{ l }}:</span>
            <span v-if="k === 'hp'" class="pm-calc-out pm-muted" title="There is no HP seed">-</span>
            <input v-else :id="`ev-s-${k}`" :value="seedBox(k)" class="pm-input pm-calc-num" type="number" inputmode="numeric" min="0" placeholder="0" :disabled="useSeeds" :aria-label="`${l} seeds`" @input="seedsUsed[k] = $event.target.value" />
            <span class="pm-calc-out" :id="`ev-d-${k}`">{{ plan ? fmt(plan.dazes[k]) : '-' }}</span>
          </template>
        </div>
        <div class="pm-calc-row">
          <span class="pm-calc-label">Same:</span>
          <label class="pm-calc-check"><input v-model="same" type="checkbox" /> Opponents level up with me
            <InfoTip text="You always fight Mortys at your own level: at level 26 they're level 26, and when you reach 27 they become 27 too."><span class="pm-calc-info" aria-hidden="true">ℹ</span><span class="pm-sr">About Same</span></InfoTip></label>
        </div>
        <div class="pm-calc-row"><label class="pm-calc-label" for="ev-target">Target level:</label><input id="ev-target" v-model="targetLevel" class="pm-input pm-calc-num" type="number" inputmode="numeric" min="1" max="100" :disabled="same" placeholder="optional" /></div>
        <div class="pm-calc-row"><label class="pm-calc-label" for="ev-daze">Daze level:</label><input id="ev-daze" v-model="dazeLevel" class="pm-input pm-calc-num" type="number" inputmode="numeric" min="1" max="100" :disabled="same" placeholder="optional" /></div>
      </div>

      <section class="pm-calc-box pm-calc-embed" aria-live="polite">
        <p v-if="!morty" class="pm-muted">Pick a Morty to start.</p>
        <template v-else>
          <p v-if="levels?.error" class="pm-muted">{{ levels.error }}</p>
          <template v-else-if="levels">
            <div class="pm-calc-inline">
              <div><h3>Finish level</h3><p class="pm-calc-big" id="ev-finish">{{ levels.level }}</p></div>
              <div><h3>Daze Mortys at</h3><p class="pm-calc-big">{{ dazeText }}</p></div>
              <div><h3>Dazes</h3><p class="pm-calc-big">{{ fmt(plan.total) }}</p></div>
            </div>
            <p v-if="levels.kind === 'fastest'">This is the lowest level you can finish EV training at. Enter a target or daze level to plan around a different one.</p>
            <p v-else-if="levels.kind === 'same'">Fighting Mortys at your own level the whole time.</p>
            <p v-else-if="levels.kind === 'daze' && levels.target != null">That's at or under your target of level {{ levels.target }}.</p>
            <p v-else-if="levels.kind === 'target'">The highest daze level that keeps you at or under your target of level {{ levels.target }}.</p>
            <p v-else-if="levels.kind === 'impossible'">Even level 1 Mortys give too much XP to stay at level {{ levels.target }}, so the lowest you can finish at is level {{ levels.level }}.</p>
            <template v-else-if="levels.kind === 'adjust'">
              <p>Level {{ levels.daze }} Mortys take you past your target of level {{ levels.target }}.</p>
              <ul v-if="levels.betterDaze != null">
                <li>Fight Mortys up to <strong>level {{ levels.betterDaze }}</strong> to stay at level {{ levels.target }}, or</li>
                <li>aim for <strong>level {{ levels.level }}</strong> instead.</li>
              </ul>
              <p v-else>Even level 1 Mortys give too much XP to stay at level {{ levels.target }}. The lowest you can finish at is <strong>level {{ levels.lowest }}</strong>.</p>
            </template>
            <p v-if="useSeeds">Use <strong>{{ plan.extraSeeds.atk }}</strong> Attack, <strong>{{ plan.extraSeeds.def }}</strong> Defense and <strong>{{ plan.extraSeeds.spd }}</strong> Speed seeds.</p>
            <p class="pm-muted">Training gains {{ fmt(levels.xpGained) }} XP. Each daze adds {{ morty.name }}'s base stats as EVs, up to {{ fmt(MAX_EV) }}.</p>
          </template>
          <p class="pm-with-emote pm-muted"><Emote :name="dimensionEmote(dim.name)" />Average Base XP in {{ dim.name }}:&nbsp;<strong>{{ dim.avgXp.toFixed(1) }}</strong></p>
          <p class="pm-muted pm-calc-note">XP uses the average multiplayer Base XP of the Mortys that spawn in this dimension, weighted by how often each one spawns. Pocket Sized Morty is left out, since its spawn rate is unknown. It counts every win as one Morty taking all the XP.</p>
        </template>
      </section>
    </div>
  </div>
</template>
