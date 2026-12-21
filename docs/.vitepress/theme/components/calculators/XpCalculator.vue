<script setup>
// XP calculator with two modes: Calculate XP (xp_calculator_developer) and Find base XP
// (base_xp_calculator_developer). The results are laid out like the bot's.
import { ref, computed } from 'vue'
import Emote from '../Emote.vue'
import { xpCalculator, baseXpCalculator } from '../../lib/calc.js'
import { dec, num } from './num.js'

const mode = ref('calc') // 'calc' = Calculate XP, 'find' = Find base XP
const baseXp = ref('')
const xpGained = ref('')
const yourLevel = ref('')
const oppLevel = ref('')
const fmt = (x) => x.toLocaleString('en-US')

const hint = computed(() => {
  if (mode.value === 'calc' && dec(baseXp.value) == null) return "Enter the opponent Morty's Base XP."
  if (mode.value === 'find' && num(xpGained.value) == null) return 'Enter the XP you received from the battle.'
  if (num(yourLevel.value) == null) return "Enter your Morty's level."
  if (num(oppLevel.value) == null || num(oppLevel.value) <= 0) return "Enter the opponent Morty's level."
  return ''
})
const calc = computed(() => (hint.value || mode.value !== 'calc' ? null : xpCalculator(dec(baseXp.value), num(yourLevel.value), num(oppLevel.value))))
const find = computed(() => (hint.value || mode.value !== 'find' ? null : baseXpCalculator(num(xpGained.value), num(yourLevel.value), num(oppLevel.value))))
const r = computed(() => calc.value || find.value)
function clear() { baseXp.value = ''; xpGained.value = ''; yourLevel.value = ''; oppLevel.value = '' }
</script>

<template>
  <div class="pm-calc">
    <div class="pm-mode-switch pm-calc-mode" role="group" aria-label="XP calculator mode">
      <button type="button" :aria-pressed="mode === 'calc'" @click="mode = 'calc'">Calculate XP</button>
      <button type="button" :aria-pressed="mode === 'find'" @click="mode = 'find'">Find base XP</button>
    </div>
    <div class="pm-calc-split">
      <div class="pm-calc-box">
        <div v-if="mode === 'calc'" class="pm-calc-row">
          <label class="pm-calc-label pm-with-emote" for="xp-base"><Emote name="xp" />Base XP:</label>
          <input id="xp-base" v-model="baseXp" class="pm-input pm-calc-num" type="number" inputmode="decimal" min="0" step="any" />
        </div>
        <div v-else class="pm-calc-row">
          <label class="pm-calc-label pm-with-emote" for="xp-gained"><Emote name="xp" />XP gained:</label>
          <input id="xp-gained" v-model="xpGained" class="pm-input pm-calc-num" type="number" inputmode="numeric" min="0" />
        </div>
        <div class="pm-calc-row">
          <label class="pm-calc-label" for="xp-you">Your level:</label>
          <input id="xp-you" v-model="yourLevel" class="pm-input pm-calc-num" type="number" inputmode="numeric" min="1" max="100" />
        </div>
        <div class="pm-calc-row">
          <label class="pm-calc-label" for="xp-opp">Opponent level:</label>
          <input id="xp-opp" v-model="oppLevel" class="pm-input pm-calc-num" type="number" inputmode="numeric" min="1" max="100" />
        </div>
        <p class="pm-muted pm-calc-msg">{{ mode === 'calc' ? "Each Morty's Base XP is on its page, under Campaign or Multiplayer." : 'This is best done with XP gains from a level 100 Morty.' }}</p>
        <div class="pm-calc-actions"><button type="button" class="pm-btn" @click="clear">Clear</button></div>
      </div>

      <section class="pm-calc-box pm-calc-embed" aria-live="polite">
        <p v-if="hint" class="pm-muted">{{ hint }}</p>
        <template v-else>
          <h3>{{ mode === 'calc' ? 'Battle Setup' : 'Battle Info' }}</h3>
          <p>
            <template v-if="mode === 'calc'"><strong>Base XP:</strong> {{ dec(baseXp) }}<br /></template>
            <template v-else><strong>XP Gained:</strong> {{ fmt(num(xpGained)) }}<br /></template>
            <strong>Your Level:</strong> {{ num(yourLevel) }}<br />
            <strong>Opponent Level:</strong> {{ num(oppLevel) }}
          </p>
          <div class="pm-calc-inline">
            <div><h3>Level Difference</h3><p>{{ r.diff > 0 ? '+' : '' }}{{ r.diff }}</p></div>
            <div><h3>XP Modifier</h3><p>{{ Math.trunc(r.modifier * 100) }}%</p></div>
          </div>
          <template v-if="calc">
            <h3>Total XP Gained</h3>
            <p class="pm-calc-big">{{ fmt(calc.total) }} XP</p>
            <h3>XP Distribution</h3>
            <p>
              <template v-for="s in calc.split" :key="s.switches"><strong>{{ s.switches }} Switch{{ s.switches > 1 ? 'es' : '' }}:</strong> Main <strong>{{ fmt(s.main) }}</strong> | Switched <strong>{{ fmt(s.switched) }}</strong> (Each)<br /></template>
            </p>
            <h3>Calculation</h3>
            <p><code>floor(({{ dec(baseXp) }} * {{ num(oppLevel) }} * {{ calc.modifier }}) / 7) = {{ calc.total }}</code></p>
          </template>
          <template v-else>
            <h3>Calculated Base XP</h3>
            <p class="pm-calc-big">{{ find.baseXp }}</p>
            <h3>Full XP at Same Level</h3>
            <p>{{ fmt(find.fullXp) }} XP</p>
            <h3>Calculation</h3>
            <p><code>({{ num(xpGained) }} × 7) / ({{ num(oppLevel) }} × {{ find.modifier }}) = {{ find.baseXp }}</code></p>
          </template>
        </template>
      </section>
    </div>
  </div>
</template>
