<script setup>
// Stat calculator: the IV calculator backwards (IVs in, stats out).
// Maths from mortyBot.py's stats_calculator_beta, see lib/calc.js.
import { ref, computed } from 'vue'
import CalcMorty from './CalcMorty.vue'
import EvChoice from './EvChoice.vue'
import Emote from '../Emote.vue'
import { STAT_EMOTES } from '../../lib/emoteNames.js'
import { statCalculator } from '../../lib/calc.js'
import { num, STAT_ROWS, evsFor, blank } from './num.js'

const morty = ref(null)
const evChoice = ref('min')
const level = ref('')
const ivs = ref(blank())
const customEvs = ref(blank())

const ivNums = computed(() => Object.fromEntries(STAT_ROWS.map(([k]) => [k, num(ivs.value[k])])))
const hint = computed(() => {
  if (!morty.value) return 'Pick a Morty, then enter its level and IVs.'
  if (num(level.value) == null) return "Enter the Morty's level."
  const given = Object.values(ivNums.value).filter((v) => v != null)
  if (!given.length) return 'Please provide at least one IV value.'
  if (given.some((v) => v < 0 || v > 16)) return 'All IVs must be between 0 and 16.'
  if (evChoice.value === 'custom' && STAT_ROWS.some(([k]) => { const e = num(customEvs.value[k]); return e != null && (e < 0 || e > 65535) })) return 'All EVs must be between 0 and 65535.'
  return ''
})
// The bot's 'partial' training is Custom here; its maths uses the EV of each stat either way
const result = computed(() => (morty.value && num(level.value) != null && !hint.value.startsWith('All')
  ? statCalculator(morty.value, num(level.value), 'partial', ivNums.value, evsFor(evChoice.value, customEvs.value))
  : null))
function clear() { level.value = ''; ivs.value = blank(); customEvs.value = blank() }
</script>

<template>
  <div class="pm-calc">
    <div class="pm-calc-box">
      <CalcMorty v-model="morty" />
      <EvChoice v-model="evChoice" />
      <div class="pm-calc-row">
        <label class="pm-calc-label" for="st-level">Level:</label>
        <input id="st-level" v-model="level" class="pm-input pm-calc-num" type="number" inputmode="numeric" min="1" max="100" />
      </div>

      <div class="pm-calc-table" :class="{ 'has-ev': evChoice === 'custom' }">
        <span></span><span class="pm-calc-head">IV</span><span v-if="evChoice === 'custom'" class="pm-calc-head">EV</span><span class="pm-calc-head">Stat</span>
        <template v-for="([k, l], i) in STAT_ROWS" :key="k">
          <label class="pm-calc-label pm-with-emote" :for="`st-${k}`"><Emote :name="STAT_EMOTES[k]" />{{ l }}:</label>
          <input :id="`st-${k}`" v-model="ivs[k]" class="pm-input pm-calc-num" type="number" inputmode="numeric" min="0" max="16" placeholder="0-16" />
          <input v-if="evChoice === 'custom'" v-model="customEvs[k]" class="pm-input pm-calc-num" type="number" inputmode="numeric" min="0" max="65535" :aria-label="`${l} EV`" placeholder="0" />
          <output class="pm-calc-out" :aria-label="`${l} stat`" :title="result?.[i].range || undefined">
            {{ result?.[i].value ?? '' }}<small v-if="result?.[i].range" class="pm-calc-range">{{ result[i].range.replace('IV shows as ', 'IV ') }}</small>
          </output>
        </template>
      </div>

      <div class="pm-calc-actions">
        <button type="button" class="pm-btn" @click="clear">Clear</button>
      </div>
      <p v-if="hint" class="pm-muted pm-calc-msg">{{ hint }}</p>
      <p v-else-if="result?.some((r) => r.range)" class="pm-muted pm-calc-msg">Below level 50 several IVs can give the same stat, so the IV calculator will show a range, like "IV 7-8".</p>
    </div>
  </div>
</template>
