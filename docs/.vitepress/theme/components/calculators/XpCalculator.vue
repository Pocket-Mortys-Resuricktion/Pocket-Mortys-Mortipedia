<script setup>
// XP calculator, from mortyBot.py's xp_calculator_developer
import { ref, computed } from 'vue'
import Emote from '../Emote.vue'
import { xpCalculator } from '../../lib/calc.js'

const baseXp = ref('')
const yourLevel = ref('')
const oppLevel = ref('')
const n = (v) => (v === '' || Number.isNaN(Number(v)) ? null : Number(v))
const missing = computed(() =>
  n(baseXp.value) == null ? "Enter the opponent Morty's Base XP." :
  n(yourLevel.value) == null ? "Enter your Morty's level." :
  n(oppLevel.value) == null ? "Enter the opponent Morty's level." : null)
const r = computed(() => (missing.value ? null : xpCalculator(n(baseXp.value), Math.trunc(n(yourLevel.value)), Math.trunc(n(oppLevel.value)))))
const fmt = (x) => x.toLocaleString('en-US')
</script>

<template>
  <div class="pm-calc">
    <p class="pm-muted pm-calc-intro">Works out how much XP you get from a battle. Each Morty's Base XP is on its page, under Campaign or Multiplayer.</p>
    <div class="pm-card pm-calc-form">
      <div class="pm-calc-grid">
        <label><span class="pm-calc-label pm-with-emote"><Emote name="xp" />Opponent's Base XP</span><input v-model="baseXp" class="pm-input" type="number" inputmode="decimal" min="0" step="any" /></label>
        <label><span class="pm-calc-label">Your Morty's level</span><input v-model="yourLevel" class="pm-input" type="number" inputmode="numeric" min="1" max="100" /></label>
        <label><span class="pm-calc-label">Opponent Morty's level</span><input v-model="oppLevel" class="pm-input" type="number" inputmode="numeric" min="1" max="100" /></label>
      </div>
    </div>
    <section class="pm-card pm-calc-result" aria-live="polite">
      <p v-if="missing" class="pm-muted">{{ missing }}</p>
      <template v-else>
        <h2>Total XP gained: {{ fmt(r.total) }} XP</h2>
        <dl class="pm-calc-list">
          <dt>Level difference</dt><dd>{{ r.diff > 0 ? '+' : '' }}{{ r.diff }}</dd>
          <dt>XP modifier</dt><dd>{{ Math.trunc(r.modifier * 100) }}%</dd>
        </dl>
        <h3>XP split when you switch Mortys</h3>
        <table class="pm-calc-ivs pm-calc-split">
          <thead><tr><th>Switches</th><th>Main Morty</th><th>Each switched Morty</th></tr></thead>
          <tbody><tr v-for="s in r.split" :key="s.switches"><td>{{ s.switches }}</td><td>{{ fmt(s.main) }}</td><td>{{ fmt(s.switched) }}</td></tr></tbody>
        </table>
        <p class="pm-muted pm-calc-note"><code>floor(({{ n(baseXp) }} × {{ Math.trunc(n(oppLevel)) }} × {{ r.modifier }}) / 7) = {{ r.total }}</code></p>
      </template>
    </section>
  </div>
</template>
