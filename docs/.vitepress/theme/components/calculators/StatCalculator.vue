<script setup>
// Stat calculator, from mortyBot.py's stats_calculator_beta
import { ref, computed } from 'vue'
import CalcMorty from './CalcMorty.vue'
import Emote from '../Emote.vue'
import { STAT_EMOTES } from '../../lib/emoteNames.js'
import { statCalculator } from '../../lib/calc.js'
import { num, STAT_ROWS } from './num.js'

const morty = ref(null)
const level = ref('')
const training = ref('untrained')
const ivs = ref({ hp: '', atk: '', def: '', spd: '' })
const evs = ref({ hp: '', atk: '', def: '', spd: '' })

const ivNums = computed(() => Object.fromEntries(STAT_ROWS.map(([k]) => [k, num(ivs.value[k])])))
const evNums = computed(() => Object.fromEntries(STAT_ROWS.map(([k]) => [k, num(evs.value[k]) ?? 0])))
const missing = computed(() => {
  if (!morty.value) return 'Pick a Morty to start.'
  if (num(level.value) == null) return "Enter the Morty's level."
  const given = Object.values(ivNums.value).filter((v) => v != null)
  if (!given.length) return 'Please provide at least one IV value.'
  if (given.some((v) => v < 0 || v > 16)) return 'All IVs must be between 0 and 16.'
  if (training.value === 'partial' && Object.values(evNums.value).some((v) => v < 0 || v > 65535)) return 'All EVs must be between 0 and 65535.'
  return null
})
const result = computed(() => (missing.value ? null : statCalculator(morty.value, num(level.value), training.value, ivNums.value, evNums.value)))
const label = Object.fromEntries(STAT_ROWS)
</script>

<template>
  <div class="pm-calc">
    <p class="pm-muted pm-calc-intro">Works out a Morty's stats from its IVs, level and training.</p>
    <div class="pm-card pm-calc-form">
      <CalcMorty v-model="morty" />
      <div class="pm-calc-grid">
        <label><span class="pm-calc-label">Level</span><input v-model="level" class="pm-input" type="number" inputmode="numeric" min="1" max="100" /></label>
        <label>
          <span class="pm-calc-label">Training</span>
          <select v-model="training" class="pm-input">
            <option value="untrained">Untrained (min EV)</option>
            <option value="trained">Trained (max EV)</option>
            <option value="partial">Partly trained (enter EVs)</option>
          </select>
        </label>
      </div>
      <div class="pm-calc-grid">
        <label v-for="[k, l] in STAT_ROWS" :key="k">
          <span class="pm-calc-label pm-with-emote"><Emote :name="STAT_EMOTES[k]" />{{ l }} IV (0 to 16)</span>
          <input v-model="ivs[k]" class="pm-input" type="number" inputmode="numeric" min="0" max="16" />
        </label>
      </div>
      <div v-if="training === 'partial'" class="pm-calc-grid">
        <label v-for="[k, l] in STAT_ROWS" :key="k"><span class="pm-calc-label">{{ l }} EV (0 to 65535)</span><input v-model="evs[k]" class="pm-input" type="number" inputmode="numeric" min="0" max="65535" placeholder="0" /></label>
      </div>
    </div>

    <section class="pm-card pm-calc-result" aria-live="polite">
      <p v-if="missing" class="pm-muted">{{ missing }}</p>
      <template v-else>
        <h2>Calculated stats</h2>
        <dl class="pm-calc-list">
          <template v-for="r in result" :key="r.key">
            <dt class="pm-with-emote"><Emote :name="STAT_EMOTES[r.key]" />{{ label[r.key] }}</dt>
            <dd>{{ r.value ?? '?' }}<span v-if="r.range" class="pm-muted"> ({{ r.range }})</span></dd>
          </template>
        </dl>
      </template>
    </section>
  </div>
</template>
