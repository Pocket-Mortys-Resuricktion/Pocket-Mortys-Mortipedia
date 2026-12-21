<script setup>
// EV training calculator. Maths: lib/calc.js (evPlan, evSim, highestDaze, nearestWorkingDaze).
import { ref, computed } from 'vue'
import { data as calc } from '../../../../data/calc.data.js'
import CalcMorty from './CalcMorty.vue'
import Emote from '../Emote.vue'
import InfoTip from '../InfoTip.vue'
import { dimensionEmote, STAT_EMOTES } from '../../lib/emoteNames.js'
import { evPlan, evSim, highestDaze, nearestWorkingDaze, MIN_SUGGESTED_DAZE, SEED_EV, MAX_EV } from '../../lib/calc.js'
import { num, dec } from './num.js'

const morty = ref(null)
const world = ref(calc.dimensions.find((d) => d.avgXp != null)?.world ?? 1)
const seedsUsed = ref({ atk: '', def: '', spd: '' })
const useSeeds = ref(false)
const startLevel = ref('')
const targetLevel = ref('')
const dazeLevel = ref('')
const same = ref(false)
const customXp = ref('')
const dim = computed(() => (world.value === 'custom' ? { name: 'Custom', avgXp: dec(customXp.value), custom: true } : calc.dimensions.find((d) => d.world === world.value)))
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

// What the levels work out to. Training only counts as finished at the first level up after the last
// daze, so every answer has at least one level up. Suggestions never use Mortys below level 4, but any
// daze level from 1 to 100 can be entered. When the entry can't work, it says so and suggests the
// closest one that does.
const levels = computed(() => {
  if (!plan.value) return null
  const xp = dim.value?.avgXp
  if (!(xp > 0)) return { error: 'Enter the Base XP of the Mortys you will fight.' }
  const s = num(startLevel.value)
  if (s == null || s < 1 || s > 100) return { error: 'Enter your starting level (1 to 100).' }
  const N = plan.value.total
  const t = num(targetLevel.value), d = num(dazeLevel.value)
  const lowest = () => { const r = evSim(s, N, xp, MIN_SUGGESTED_DAZE, false); return r.possible ? highestDaze(s, N, xp, r.level) : null }
  if (s === 100) return { impossible: "A level 100 Morty can't level up, so its new EVs never show in its stats.", suggestion: null }
  if (same.value) {
    const r = evSim(s, N, xp, 0, true)
    if (r.possible) return { daze: 'same', ...r }
    return { impossible: 'Fighting Mortys at your own level, you reach level 100 before the training is done.', suggestion: lowest() }
  }
  if (t != null && (t <= s || t > 100)) return { error: `The target level has to be above your starting level (${s}) and at most 100.` }
  if (d != null && (d < 1 || d > 100)) return { error: 'The daze level has to be between 1 and 100.' }
  if (d != null) {
    const r = evSim(s, N, xp, d, false)
    if (!r.possible) return { impossible: `Fighting level ${d} Mortys, you reach level 100 before the training is done.`, suggestion: (t != null && highestDaze(s, N, xp, t)) || nearestWorkingDaze(s, N, xp, d) }
    if (t == null || r.level <= t) return { daze: d, target: t, ...r }
    const better = highestDaze(s, N, xp, t)
    if (!better) return { impossible: `There's no way to finish by level ${t}, even fighting level ${MIN_SUGGESTED_DAZE} Mortys.`, suggestion: lowest() }
    return { daze: d, target: t, ...r, pastTarget: true, better }
  }
  if (t != null) {
    const r = highestDaze(s, N, xp, t)
    if (r) return { target: t, ...r, picked: true }
    return { impossible: `There's no way to finish by level ${t}, even fighting level ${MIN_SUGGESTED_DAZE} Mortys.`, suggestion: lowest() }
  }
  // Nothing entered: the lowest finish level, and the highest daze level that still gets it
  const r = lowest()
  if (r) return { ...r, picked: true, fastest: true }
  return { impossible: `Even fighting level ${MIN_SUGGESTED_DAZE} Mortys, you reach level 100 before the training is done.`, suggestion: null }
})
const dazeText = (r) => (r.daze === 'same' ? 'Your level' : `Level ${r.daze}`)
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
            <option value="custom">Custom</option>
          </select>
        </div>
        <div v-if="world === 'custom'" class="pm-calc-row"><label class="pm-calc-label" for="ev-xp">Base XP:</label><input id="ev-xp" v-model="customXp" class="pm-input pm-calc-num" type="number" inputmode="decimal" min="1" step="any" /></div>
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
          <template v-else-if="levels?.impossible">
            <div class="pm-calc-inline">
              <div><h3>Finish level</h3><p class="pm-calc-big pm-calc-warn" id="ev-finish">Not possible</p></div>
              <div><h3>EV dazes</h3><p class="pm-calc-big">{{ fmt(plan.total) }}</p></div>
            </div>
            <p>{{ levels.impossible }}</p>
            <template v-if="levels.suggestion">
              <h3>Closest that works</h3>
              <div class="pm-calc-inline">
                <div><h3>Finish level</h3><p class="pm-calc-big" id="ev-suggest">{{ levels.suggestion.level }}</p></div>
                <div><h3>Daze Mortys at</h3><p class="pm-calc-big">{{ dazeText(levels.suggestion) }}</p></div>
                <div><h3>Mortys to defeat</h3><p class="pm-calc-big">{{ fmt(levels.suggestion.fought) }}</p></div>
              </div>
            </template>
            <p v-else class="pm-muted">There's no daze level from {{ MIN_SUGGESTED_DAZE }} up that works from this starting level.</p>
          </template>
          <template v-else-if="levels">
            <div class="pm-calc-inline">
              <div><h3>Finish level</h3><p class="pm-calc-big" id="ev-finish">{{ levels.level }}</p></div>
              <div><h3>Daze Mortys at</h3><p class="pm-calc-big">{{ dazeText(levels) }}</p></div>
              <div><h3>Mortys to defeat</h3><p class="pm-calc-big">{{ fmt(levels.fought) }}</p></div>
            </div>
            <p v-if="levels.fastest">This is the lowest level you can finish EV training at. Enter a target or daze level to plan around a different one.</p>
            <p v-else-if="levels.picked">The highest daze level that finishes at or under your target of level {{ levels.target }}.</p>
            <p v-else-if="levels.daze === 'same'">Fighting Mortys at your own level the whole time.</p>
            <p v-else-if="levels.target != null && !levels.pastTarget">That's at or under your target of level {{ levels.target }}.</p>
            <template v-if="levels.pastTarget">
              <p>Level {{ levels.daze }} Mortys take you past your target of level {{ levels.target }}. Either:</p>
              <ul>
                <li>fight Mortys at <strong>level {{ levels.better.daze }}</strong> to finish at level {{ levels.better.level }}, or</li>
                <li>aim for <strong>level {{ levels.level }}</strong> instead.</li>
              </ul>
            </template>
            <p>Your stats only show the new EVs when your Morty levels up, so keep going after the {{ fmt(plan.total) }} EV dazes until it reaches level {{ levels.level }}.</p>
            <p v-if="useSeeds">Use <strong>{{ plan.extraSeeds.atk }}</strong> Attack, <strong>{{ plan.extraSeeds.def }}</strong> Defense and <strong>{{ plan.extraSeeds.spd }}</strong> Speed seeds.</p>
            <p class="pm-muted">Training gains {{ fmt(levels.xpGained) }} XP. Each daze adds {{ morty.name }}'s base stats as EVs, up to {{ fmt(MAX_EV) }}.</p>
          </template>
          <p v-if="!dim.custom" class="pm-with-emote pm-muted"><Emote :name="dimensionEmote(dim.name)" />Average Base XP in {{ dim.name }}:&nbsp;<strong>{{ dim.avgXp.toFixed(1) }}</strong></p>
          <p class="pm-muted pm-calc-note">XP uses the average multiplayer Base XP of the Mortys that spawn in this dimension (or the Base XP you enter for Custom), weighted by how often each one spawns. Pocket Sized Morty is left out, since its spawn rate is unknown. It counts every win as one Morty taking all the XP.</p>
        </template>
      </section>
    </div>
  </div>
</template>
