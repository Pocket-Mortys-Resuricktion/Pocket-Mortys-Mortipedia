<script setup>
// The Morty row of a calculator: search by name or number; the chosen Morty's front picture shows under it
import { withBase } from 'vitepress'
import MortySearch from '../MortySearch.vue'
import MortyImg from '../MortyImg.vue'
import TypeChip from '../TypeChip.vue'
import RarityTag from '../RarityTag.vue'

const morty = defineModel({ type: Object, default: null })
</script>

<template>
  <div class="pm-calc-row">
    <span class="pm-calc-label">Morty:</span>
    <div class="pm-calc-morty">
      <MortySearch select :placeholder="morty ? 'Pick another Morty' : 'Search by name or number'" @pick="morty = $event" />
      <div v-if="morty" class="pm-calc-picked">
        <MortyImg :image="morty.image" :image-box="morty.imageBox" :number="morty.number" :name="morty.name" :size="120" />
        <div>
          <a :href="withBase(`/mortys/${morty.slug}`)"><strong>#{{ String(morty.number).padStart(3, '0') }} {{ morty.name }}</strong></a>
          <div class="pm-calc-chips"><TypeChip :type="morty.type" /><RarityTag :rarity="morty.rarity" /></div>
        </div>
      </div>
    </div>
  </div>
</template>
