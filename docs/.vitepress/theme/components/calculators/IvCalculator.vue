<script setup>
// IV calculator, with "Estimate IVs?" for partly trained Mortys.
// Maths from mortyBot.py (ivs_calculator_beta and ivs_predictor_calculator_beta), see lib/calc.js.
import { ref, computed, watch } from 'vue'
import CalcMorty from './CalcMorty.vue'
import EvChoice from './EvChoice.vue'
import Emote from '../Emote.vue'
import { STAT_EMOTES } from '../../lib/emoteNames.js'
import { ivsWithEvs, ivFinder } from '../../lib/calc.js'
import { num, STAT_ROWS, evsFor, blank } from './num.js'

const morty = ref(null)
const evChoice = ref('min')
const level = ref('')
const stats = ref(blank())
const customEvs = ref(blank())
const seeds = ref({ atk: '', def: '', spd: '' })
const estimating = ref(false)

const lvl = computed(() => num(level.value))
const statNums = computed(() => Object.fromEntries(STAT_ROWS.map(([k]) => [k, num(stats.value[k])])))
const evError = computed(() => evChoice.value === 'custom' && STAT_ROWS.some(([k]) => { const e = num(customEvs.value[k]); return e != null && (e < 0 || e > 65536) }))
const ready = computed(() => morty.value && lvl.value != null && !evError.value)
const result = computed(() => (ready.value ? ivsWithEvs(morty.value, lvl.value, statNums.value, evsFor(evChoice.value, customEvs.value)) : null))
// "Estimate IVs?" shows when some IV wasn't found; estimating needs all four stats
const canEstimate = computed(() => result.value?.missing)
const estimate = computed(() => (estimating.value && canEstimate.value && result.value.all4
  ? ivFinder(morty.value, lvl.value, statNums.value, { atk: num(seeds.value.atk) ?? 0, def: num(seeds.value.def) ?? 0, spd: num(seeds.value.spd) ?? 0 })
  : null))
watch(canEstimate, (v) => { if (!v) estimating.value = false })

const hint = computed(() =>
  !morty.value ? 'Pick a Morty, then enter its level and stats.' :
  lvl.value == null ? "Enter the Morty's level." :
  evError.value ? 'EVs must be between 0 and 65536.' :
  !result.value?.ivs.some((x) => x != null) ? 'Please provide at least one stat (HP, Attack, Defense, or Speed).' : '')

function clear() {
  level.value = ''; stats.value = blank(); customEvs.value = blank(); seeds.value = { atk: '', def: '', spd: '' }; estimating.value = false
}
</script>

<template>
  <div class="pm-calc">
    <div class="pm-calc-box">
      <CalcMorty v-model="morty" />
      <EvChoice v-model="evChoice" />
      <div class="pm-calc-row">
        <label class="pm-calc-label" for="iv-level">Level:</label>
        <input id="iv-level" v-model="level" class="pm-input pm-calc-num" type="number" inputmode="numeric" min="1" max="100" />
      </div>

      <div class="pm-calc-table" :class="{ 'has-ev': evChoice === 'custom' }">
        <span></span><span class="pm-calc-head">Stat</span><span v-if="evChoice === 'custom'" class="pm-calc-head">EV</span><span class="pm-calc-head">IV</span>
        <template v-for="([k, l], i) in STAT_ROWS" :key="k">
          <label class="pm-calc-label pm-with-emote" :for="`iv-${k}`"><Emote :name="STAT_EMOTES[k]" />{{ l }}:</label>
          <input :id="`iv-${k}`" v-model="stats[k]" class="pm-input pm-calc-num" type="number" inputmode="numeric" min="0" />
          <input v-if="evChoice === 'custom'" v-model="customEvs[k]" class="pm-input pm-calc-num" type="number" inputmode="numeric" min="0" max="65536" :aria-label="`${l} EV`" placeholder="0" />
          <output class="pm-calc-out" :aria-label="`${l} IV`">{{ result?.ivs[i] ?? '' }}</output>
        </template>
      </div>

      <div class="pm-calc-actions">
        <button type="button" class="pm-btn" @click="clear">Clear</button>
      </div>
      <p v-if="hint" class="pm-muted pm-calc-msg">{{ hint }}</p>
      <p v-else-if="result?.invalid" class="pm-calc-warn pm-calc-msg">These IVs are invalid. Make sure you inputted the stats correctly.</p>

      <div v-if="canEstimate && !estimating" class="pm-calc-msg">
        <p class="pm-muted">Some IVs weren't found. The Morty may be partly trained.</p>
        <button type="button" class="pm-btn pm-btn-main" @click="estimating = true">Estimate IVs?</button>
      </div>
    </div>

    <!-- The IV finder's result, laid out like the bot's -->
    <section v-if="estimating && canEstimate" class="pm-calc-box pm-calc-estimate" aria-live="polite">
      <h2>Estimate IVs</h2>
      <p class="pm-muted">Enter how many Mega Seeds you used on this Morty (0 if none).</p>
      <div class="pm-calc-row">
        <label class="pm-calc-label pm-with-emote" for="seed-atk"><Emote name="MegaSeedAttack" />Attack seeds:</label>
        <input id="seed-atk" v-model="seeds.atk" class="pm-input pm-calc-num" type="number" inputmode="numeric" min="0" placeholder="0" />
      </div>
      <div class="pm-calc-row">
        <label class="pm-calc-label pm-with-emote" for="seed-def"><Emote name="MegaSeedDefence" />Defense seeds:</label>
        <input id="seed-def" v-model="seeds.def" class="pm-input pm-calc-num" type="number" inputmode="numeric" min="0" placeholder="0" />
      </div>
      <div class="pm-calc-row">
        <label class="pm-calc-label pm-with-emote" for="seed-spd"><Emote name="MegaSeedSpeed" />Speed seeds:</label>
        <input id="seed-spd" v-model="seeds.spd" class="pm-input pm-calc-num" type="number" inputmode="numeric" min="0" placeholder="0" />
      </div>
      <p v-if="!result.all4" class="pm-muted">Enter all four stats to estimate the IVs.</p>
      <template v-else-if="estimate">
        <h3>Entered stats</h3>
        <p><strong>LvL:</strong> {{ lvl }}, <strong>HP:</strong> {{ statNums.hp }}, <strong>ATK:</strong> {{ statNums.atk }}, <strong>DEF:</strong> {{ statNums.def }}, <strong>SPD:</strong> {{ statNums.spd }}<br />
          <strong>Atk Seeds:</strong> {{ num(seeds.atk) ?? 0 }}, <strong>Def Seeds:</strong> {{ num(seeds.def) ?? 0 }}, <strong>Spd Seeds:</strong> {{ num(seeds.spd) ?? 0 }}</p>
        <h3>Possible IVs (HP/ATK/DEF/SPD)</h3>
        <p class="pm-calc-big">{{ estimate.message || estimate.ivs.join('/') }}</p>
        <p class="pm-muted pm-calc-note">This relies on how many seeds you used being accurate. This can be incorrect so it is best practice to check IVs before using a Morty or after fully training it.</p>
      </template>
    </section>
  </div>
</template>
