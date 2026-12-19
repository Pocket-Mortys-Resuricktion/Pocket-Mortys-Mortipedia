<script setup>
// Rarity with its emote (CommonStar, RareStar, EpicStar, ExoticStar); a coloured dot when the emote is missing.
import Emote from './Emote.vue'
import { hasEmote, rarityEmote } from '../lib/emoteNames.js'
defineProps({ rarity: String })
</script>

<template>
  <span class="pm-rarity" :class="[`r-${rarity}`, { 'has-emote': hasEmote(rarityEmote(rarity)) }]"><Emote :name="rarityEmote(rarity)" />{{ rarity }}</span>
</template>
