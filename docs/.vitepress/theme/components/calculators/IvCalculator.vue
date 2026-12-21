<script setup>
// IV & IV finder, from mortyBot.py's ivs_calculator_beta and ivs_predictor_calculator_beta
import { ref, computed } from 'vue'
import CalcMorty from './CalcMorty.vue'
import Emote from '../Emote.vue'
import { STAT_EMOTES } from '../../lib/emoteNames.js'
import { ivCalculator, ivFinder } from '../../lib/calc.js'
import { num, STAT_ROWS } from './num.js'

const morty = ref(null)
const mode = ref('calc') // 'calc' = IV calculator, 'find' = IV finder
const level = ref('')
const stats = ref({ hp: '', atk: '', def: '', spd: '' })
const evs = ref({ hp: '', atk: '', def: '', spd: '' })
const seeds = ref({ atk: '', def: '', spd: '' })

const lvl = computed(() => num(level.value))
const statNums = computed(() => Object.fromEntries(STAT_ROWS.map(([k]) => [k, num(stats.value[k])])))
const evNums = computed(() => Object.fromEntries(STAT_ROWS.map(([k]) => [k, num(evs.value[k])])))

// What still has to be filled in, worded like the bot's messages
const missing = computed(() => {
  if (!morty.value) return 'Pick a Morty to start.'
  if (lvl.value == null) return "Enter the Morty's level."
  if (mode.value === 'calc' && Object.values(statNums.value).every((v) => !v)) return 'Please provide at least one stat (HP, Attack, Defense, or Speed).'
  if (mode.value === 'find' && Object.values(statNums.value).some((v) => v == null)) return 'The IV finder needs all four stats.'
  if (mode.value === 'calc' && Object.values(evNums.value).some((e) => e != null && (e < 0 || e > 65535))) return 'EVs must be between 0 and 65535.'
  return null
})

const calc = computed(() => (missing.value || mode.value !== 'calc' ? null : ivCalculator(morty.value, lvl.value, statNums.value, evNums.value)))
const find = computed(() => (missing.value || mode.value !== 'find' ? null :
  ivFinder(morty.value, lvl.value, statNums.value, { atk: num(seeds.value.atk) ?? 0, def: num(seeds.value.def) ?? 0, spd: num(seeds.value.spd) ?? 0 })))

const evHeader = computed(() => STAT_ROWS.map(([k]) => evNums.value[k] ?? '?').join(' | '))
</script>

<template>
  <div class="pm-calc">
    <div class="pm-mode-switch pm-calc-mode" role="group" aria-label="Calculator">
      <button type="button" :aria-pressed="mode === 'calc'" @click="mode = 'calc'">IV calculator</button>
      <button type="button" :aria-pressed="mode === 'find'" @click="mode = 'find'">IV finder</button>
    </div>
    <p class="pm-muted pm-calc-intro" v-if="mode === 'calc'">Finds your Morty's IVs from its stats. It works out by itself whether the Morty is untrained (min EV) or fully trained (max EV).</p>
    <p class="pm-muted pm-calc-intro" v-else>Tries to find the IVs of a partly trained Morty whose EVs you don't know.</p>

    <div class="pm-card pm-calc-form">
      <CalcMorty v-model="morty" />
      <div class="pm-calc-grid">
        <label><span class="pm-calc-label">Level</span><input v-model="level" class="pm-input" type="number" inputmode="numeric" min="1" max="100" /></label>
        <label v-for="[k, l] in STAT_ROWS" :key="k">
          <span class="pm-calc-label pm-with-emote"><Emote :name="STAT_EMOTES[k]" />{{ l }}<template v-if="mode === 'find'"> (required)</template></span>
          <input v-model="stats[k]" class="pm-input" type="number" inputmode="numeric" min="0" />
        </label>
      </div>
      <details v-if="mode === 'calc'" class="pm-calc-more">
        <summary>I know this Morty's EVs (optional, 0 to 65535)</summary>
        <div class="pm-calc-grid">
          <label v-for="[k, l] in STAT_ROWS" :key="k"><span class="pm-calc-label">{{ l }} EV</span><input v-model="evs[k]" class="pm-input" type="number" inputmode="numeric" min="0" max="65535" /></label>
        </div>
      </details>
      <div v-else class="pm-calc-grid">
        <label><span class="pm-calc-label">Attack Mega Seeds used</span><input v-model="seeds.atk" class="pm-input" type="number" inputmode="numeric" min="0" placeholder="0" /></label>
        <label><span class="pm-calc-label">Defense Mega Seeds used</span><input v-model="seeds.def" class="pm-input" type="number" inputmode="numeric" min="0" placeholder="0" /></label>
        <label><span class="pm-calc-label">Speed Mega Seeds used</span><input v-model="seeds.spd" class="pm-input" type="number" inputmode="numeric" min="0" placeholder="0" /></label>
      </div>
    </div>

    <section class="pm-card pm-calc-result" aria-live="polite">
      <p v-if="missing" class="pm-muted">{{ missing }}</p>
      <template v-else-if="calc">
        <h2>{{ calc.partialEv ? `Partially Trained Stats ${evHeader}` : calc.label }}</h2>
        <p v-if="!calc.found">IVs not found</p>
        <table v-else class="pm-calc-ivs">
          <thead><tr><th v-for="[k, l] in STAT_ROWS" :key="k"><span class="pm-with-emote"><Emote :name="STAT_EMOTES[k]" />{{ l }}</span></th></tr></thead>
          <tbody><tr><td v-for="(v, i) in calc.ivs" :key="i">{{ v }}</td></tr></tbody>
        </table>
        <p v-if="calc.invalid" class="pm-calc-warn">These IVs are invalid. Make sure you inputted the stats correctly.</p>
        <button v-if="calc.canFind" type="button" class="pm-btn pm-btn-main" @click="mode = 'find'">Try to predict IVs</button>
      </template>
      <template v-else-if="find">
        <h2>Possible IVs</h2>
        <p v-if="find.message">{{ find.message }}</p>
        <table v-else class="pm-calc-ivs">
          <thead><tr><th v-for="[k, l] in STAT_ROWS" :key="k"><span class="pm-with-emote"><Emote :name="STAT_EMOTES[k]" />{{ l }}</span></th></tr></thead>
          <tbody><tr><td v-for="(v, i) in find.ivs" :key="i">{{ v }}</td></tr></tbody>
        </table>
        <p class="pm-muted pm-calc-note">This relies on how many seeds you used being accurate. This can be incorrect so it is best practice to check IVs before using a Morty or after fully training it.</p>
      </template>
    </section>
  </div>
</template>
