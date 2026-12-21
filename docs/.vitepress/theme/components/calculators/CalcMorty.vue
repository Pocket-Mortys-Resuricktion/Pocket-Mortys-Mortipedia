<script setup>
// Morty picker for the calculators: search by name or number, then shows the chosen Morty and its base stats.
import { withBase } from 'vitepress'
import MortySearch from '../MortySearch.vue'
import MortyImg from '../MortyImg.vue'
import TypeChip from '../TypeChip.vue'
import RarityTag from '../RarityTag.vue'
import Emote from '../Emote.vue'
import { STAT_EMOTES } from '../../lib/emoteNames.js'

const morty = defineModel({ type: Object, default: null })
const STATS = [['hp', 'HP'], ['atk', 'ATK'], ['def', 'DEF'], ['spd', 'SPD']]
</script>

<template>
  <div class="pm-calc-morty">
    <span class="pm-calc-label">Morty</span>
    <MortySearch select placeholder="Search a Morty by name or number" @pick="morty = $event" />
    <div v-if="morty" class="pm-calc-picked">
      <img v-if="morty.icon" class="pm-icon" :src="withBase(morty.icon)" alt="" width="40" height="40" />
      <MortyImg v-else :image="morty.image" :image-box="morty.imageBox" :number="morty.number" :name="morty.name" :size="40" />
      <div>
        <a :href="withBase(`/mortys/${morty.slug}`)"><strong>#{{ String(morty.number).padStart(3, '0') }} {{ morty.name }}</strong></a>
        <div class="pm-calc-chips"><TypeChip :type="morty.type" /><RarityTag :rarity="morty.rarity" /></div>
        <div class="pm-muted pm-calc-bases">
          Base stats:
          <span v-for="[k, l] in STATS" :key="k" class="pm-with-emote"><Emote :name="STAT_EMOTES[k]" />{{ l }} {{ morty[k] }}</span>
        </div>
      </div>
    </div>
  </div>
</template>
