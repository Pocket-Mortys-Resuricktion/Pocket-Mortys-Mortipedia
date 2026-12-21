<script setup>
// The EVs row: Min (0), Max (65536) or Custom. Custom adds an EV box to each stat row.
import InfoTip from '../InfoTip.vue'
const ev = defineModel({ type: String, default: 'min' })
const TIP = "EVs are what training adds to a stat. Min (0) is an untrained Morty, Max (65536) is a fully trained one. Custom lets you enter each stat's EVs yourself."
</script>

<template>
  <div class="pm-calc-row">
    <span class="pm-calc-label">EVs:</span>
    <div class="pm-calc-radios" role="radiogroup" aria-label="EVs">
      <label><input v-model="ev" type="radio" value="min" /> Min (0)</label>
      <label><input v-model="ev" type="radio" value="max" /> Max (65536)</label>
      <label><input v-model="ev" type="radio" value="custom" /> Custom</label>
      <InfoTip :text="TIP"><span class="pm-calc-info" aria-hidden="true">ℹ</span><span class="pm-sr">What are EVs?</span></InfoTip>
    </div>
  </div>
</template>
