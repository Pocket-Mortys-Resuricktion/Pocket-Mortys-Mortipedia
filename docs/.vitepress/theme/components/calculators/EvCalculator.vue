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
const SEEDS = [['atk', 'Attack', 'MegaSeedAttack'], ['def', 'Defense', 'MegaSeedDefence'], ['spd', 'Speed', 'MegaSeedSpeed']]
const STATS = [['hp', 'HP'], ['atk', 'Attack'], ['def', 'Defense'], ['spd', 'Speed']]

const plan = computed(() => (morty.value
  ? evPlan(morty.value, { atk: num(seedsUsed.value.atk) ?? 0, def: num(seedsUsed.value.def) ?? 0, spd: num(seedsUsed.value.spd) ?? 0 }, useSeeds.value)
  : null))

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
  return { error: 'Enter a target level, a daze level or both, or tick Same.' }
})
</script>

<template>
  <div class="pm-calc">
    <div class="pm-calc-split">
      <div class="pm-calc-box">
        <CalcMorty v-model="morty" />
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
            <InfoTip :text="`Yes adds just enough Mega Seeds (${SEED_EV} EV each) that Attack, Defense and Speed need no more dazes than HP. There is no HP seed, so HP decides the dazes.`"><span class="pm-calc-info" aria-hidden="true">ℹ</span><span class="pm-sr">About seeds</span></InfoTip>
          </div>
        </div>
        <p class="pm-muted pm-calc-msg">Seeds already used on this Morty:</p>
        <div v-for="[k, l, e] in SEEDS" :key="k" class="pm-calc-row">
          <label class="pm-calc-label pm-with-emote" :for="`ev-s-${k}`"><Emote :name="e" />{{ l }}:</label>
          <input :id="`ev-s-${k}`" v-model="seedsUsed[k]" class="pm-input pm-calc-num" type="number" inputmode="numeric" min="0" placeholder="0" />
        </div>
        <div class="pm-calc-row"><label class="pm-calc-label" for="ev-start">Starting level:</label><input id="ev-start" v-model="startLevel" class="pm-input pm-calc-num" type="number" inputmode="numeric" min="1" max="100" /></div>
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
          <h3>To fully EV train {{ morty.name }}, defeat:</h3>
          <ul class="pm-calc-evlist">
            <li v-for="[k, l] in STATS" :key="k" class="pm-with-emote"><Emote :name="STAT_EMOTES[k]" /><strong>{{ fmt(plan.dazes[k]) }}</strong>&nbsp;wild Mortys (any level) for max {{ l }} EV</li>
          </ul>
          <p v-if="useSeeds">Use <strong>{{ plan.extraSeeds.atk }}</strong> Attack, <strong>{{ plan.extraSeeds.def }}</strong> Defense and <strong>{{ plan.extraSeeds.spd }}</strong> Speed seeds<template v-if="num(seedsUsed.atk) || num(seedsUsed.def) || num(seedsUsed.spd)"> on top of the ones already used</template>.</p>
          <p>That's <strong>{{ fmt(plan.total) }}</strong> dazes in all. Each one adds {{ morty.name }}'s base stats as EVs, up to {{ fmt(MAX_EV) }}.</p>
          <p class="pm-with-emote"><Emote :name="dimensionEmote(dim.name)" />Average Base XP in {{ dim.name }}: <strong>&nbsp;{{ dim.avgXp.toFixed(1) }}</strong></p>

          <p v-if="levels?.error" class="pm-muted">{{ levels.error }}</p>
          <template v-else-if="levels">
            <h3>Levels</h3>
            <p v-if="levels.kind === 'same'">Fighting Mortys at your own level, you'll finish at <strong>level {{ levels.level }}</strong>.</p>
            <p v-else-if="levels.kind === 'daze'">Fighting level {{ levels.daze }} Mortys, you'll finish at <strong>level {{ levels.level }}</strong><template v-if="levels.target != null">, at or under your target of {{ levels.target }}</template>.</p>
            <p v-else-if="levels.kind === 'target'">To finish at or under level {{ levels.target }}, fight Mortys up to <strong>level {{ levels.daze }}</strong>. You'll finish at level {{ levels.level }}.</p>
            <p v-else-if="levels.kind === 'impossible'">Even level 1 Mortys give too much XP to stay at level {{ levels.target }}. The lowest you can finish at is <strong>level {{ levels.level }}</strong>.</p>
            <template v-else-if="levels.kind === 'adjust'">
              <p>Fighting level {{ levels.daze }} Mortys, you'd reach level {{ levels.level }}, past your target of {{ levels.target }}.</p>
              <ul v-if="levels.betterDaze != null">
                <li>Fight Mortys up to <strong>level {{ levels.betterDaze }}</strong> to stay at level {{ levels.target }}, or</li>
                <li>aim for <strong>level {{ levels.level }}</strong> instead.</li>
              </ul>
              <p v-else>Even level 1 Mortys give too much XP to stay at level {{ levels.target }}. The lowest you can finish at is <strong>level {{ levels.lowest }}</strong>, or aim for <strong>level {{ levels.level }}</strong> with level {{ levels.daze }} Mortys.</p>
            </template>
            <p class="pm-muted">This will take {{ fmt(levels.xpGained) }} XP.</p>
          </template>
          <p class="pm-muted pm-calc-note">XP uses the average multiplayer Base XP of the Mortys that spawn in this dimension, weighted by how often each one spawns. Pocket Sized Morty is left out, since its spawn rate is unknown. It counts every win as one Morty taking all the XP.</p>
        </template>
      </section>
    </div>
  </div>
</template>
