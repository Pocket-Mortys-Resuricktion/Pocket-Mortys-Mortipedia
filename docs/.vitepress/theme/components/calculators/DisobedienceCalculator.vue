<script setup>
// Disobedience calculator, from mortyBot.py's obedience_calculator_beta
import { ref, computed } from 'vue'
import { maxMortyLevel, trainerLevelNeeded } from '../../lib/calc.js'
import { dec } from './num.js'

const mode = ref('trainer') // 'trainer': what can I control? 'morty': what level do I need?
const trainer = ref('')
const fill = ref('')
const mortyLevel = ref('')

const answer = computed(() => {
  if (mode.value === 'trainer') {
    const t = dec(trainer.value), f = dec(fill.value) ?? 0
    if (t == null || !Number.isInteger(t) || t < 1 || t > 50) return { error: 'Please provide a Trainer Level between 1 and 50.' }
    if (f < 0 || f > 100) return { error: 'XP fill must be between 0 and 100.' }
    if (t === 50) return { text: 'With Trainer Level 50, you can control any Morty up to', strong: 'Level 100', after: ' (regardless of XP fill).' }
    return { text: `With Trainer Level ${t} and ${f.toFixed(1)}% XP filled, the highest level Morty you can control is`, strong: `Level ${maxMortyLevel(t, f)}`, after: '.' }
  }
  const m = dec(mortyLevel.value)
  if (m == null || !Number.isInteger(m) || m < 1 || m > 100) return { error: 'Please provide a Morty Level between 1 and 100.' }
  const r = trainerLevelNeeded(m)
  const text = `To control a Level ${m} Morty, you need to be`
  if (r.max) return { text, strong: 'Trainer Level 50', after: ' (max).' }
  if (r.orLevel == null) return { text, strong: `Trainer Level ${r.level}`, after: '.' }
  return { text, strong: `Trainer Level ${r.level}`, after: ` (or Level ${r.orLevel} with ${r.xp}% XP bar filled).` }
})
</script>

<template>
  <div class="pm-calc">
    <div class="pm-mode-switch pm-calc-mode" role="group" aria-label="Disobedience calculator mode">
      <button type="button" :aria-pressed="mode === 'trainer'" @click="mode = 'trainer'">Trainer</button>
      <button type="button" :aria-pressed="mode === 'morty'" @click="mode = 'morty'">Morty</button>
    </div>
    <div class="pm-calc-split">
      <div class="pm-calc-box">
        <p class="pm-muted pm-calc-msg">{{ mode === 'trainer' ? 'The highest level Morty you can control before it starts to disobey.' : 'The Trainer Level you need to control a Morty of a certain level.' }}</p>
        <template v-if="mode === 'trainer'">
          <div class="pm-calc-row">
            <label class="pm-calc-label" for="ob-t">Trainer level:</label>
            <input id="ob-t" v-model="trainer" class="pm-input pm-calc-num" type="number" inputmode="numeric" min="1" max="50" />
          </div>
          <div class="pm-calc-row">
            <label class="pm-calc-label" for="ob-f">XP bar filled (%):</label>
            <input id="ob-f" v-model="fill" class="pm-input pm-calc-num" type="number" inputmode="decimal" min="0" max="100" step="any" placeholder="0" />
          </div>
        </template>
        <div v-else class="pm-calc-row">
          <label class="pm-calc-label" for="ob-m">Morty level:</label>
          <input id="ob-m" v-model="mortyLevel" class="pm-input pm-calc-num" type="number" inputmode="numeric" min="1" max="100" />
        </div>
      </div>
      <section class="pm-calc-box pm-calc-embed" aria-live="polite">
        <p v-if="answer.error" class="pm-muted">{{ answer.error }}</p>
        <p v-else class="pm-calc-answer">{{ answer.text }} <strong>{{ answer.strong }}</strong>{{ answer.after }}</p>
      </section>
    </div>
  </div>
</template>
