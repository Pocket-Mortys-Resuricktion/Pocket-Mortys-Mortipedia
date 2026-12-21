<script setup>
import { ref, onMounted, computed } from 'vue'
import { useRouter, useData, withBase } from 'vitepress'
import { data as mortys } from '../../../data/mortys.data.js'
import MortySearch from './MortySearch.vue'
import MortyImg from './MortyImg.vue'
import TypeChip from './TypeChip.vue'
import RarityTag from './RarityTag.vue'

const router = useRouter()
// The calculators list and the FAQ page come from config.mjs (faqLink is empty until docs/guides/FAQ.md exists)
const { theme } = useData()
const picks = ref(mortys.slice(0, 8))
const count = (key, value) => mortys.filter((m) => m[key] === value).length
const types = computed(() => ['Rock', 'Paper', 'Scissors', 'Normal'].map((t) => ({ t, n: count('type', t) })))
const rarities = computed(() => ['Common', 'Rare', 'Epic', 'Exotic'].map((r) => ({ r, n: count('rarity', r) })))

function shuffle() {
  picks.value = [...mortys].sort(() => Math.random() - 0.5).slice(0, 8)
}
function randomMorty() {
  const m = mortys[Math.floor(Math.random() * mortys.length)]
  router.go(withBase(`/mortys/${m.slug}`))
}
onMounted(shuffle)
</script>

<template>
  <div class="pm-wrap pm-home">
    <section class="pm-hero">
      <h1>Pocket Mortys Wiki</h1>
      <p class="pm-lede">Stats, attacks and evolutions for all {{ mortys.length }} Mortys, read straight from the game files.</p>
      <p class="pm-archive-note">Pocket Mortys multiplayer shut down in April 2026. The game will not change again, so this wiki is a finished archive of its data.</p>
      <MortySearch large />
      <div class="pm-hero-actions">
        <a class="pm-btn pm-btn-main" :href="withBase('/mortys/')">Browse all Mortys</a>
        <button class="pm-btn" type="button" @click="randomMorty">Random Morty</button>
      </div>
    </section>

    <section class="pm-section pm-explore">
      <a class="pm-explore-card" :href="withBase('/mortys/')">
        <h2>Morty database</h2>
        <p class="pm-muted">Stats, attacks, evolutions and where to find all {{ mortys.length }} Mortys.</p>
      </a>
      <div class="pm-explore-card">
        <h2>Calculators</h2>
        <ul class="pm-explore-list">
          <li v-for="c in theme.calculators" :key="c.link"><a :href="withBase(c.link)">{{ c.text }}</a></li>
        </ul>
      </div>
      <a v-if="theme.faqLink" class="pm-explore-card" :href="withBase(theme.faqLink)">
        <h2>FAQ</h2>
        <p class="pm-muted">Answers to common questions about the game.</p>
      </a>
      <div v-else class="pm-explore-card is-disabled" aria-disabled="true">
        <h2>FAQ</h2>
        <p class="pm-muted">Coming soon.</p>
      </div>
    </section>

    <section class="pm-section">
      <div class="pm-section-head">
        <h2>Random picks</h2>
        <button class="pm-link-btn" type="button" @click="shuffle">Shuffle</button>
      </div>
      <div class="pm-strip">
        <a v-for="m in picks" :key="m.number" class="pm-pick" :href="withBase(`/mortys/${m.slug}`)">
          <MortyImg :image="m.image" :image-box="m.imageBox" :number="m.number" :name="m.name" :size="96" />
          <span class="pm-pick-name">{{ m.name }}</span>
          <span class="pm-muted">#{{ String(m.number).padStart(3, '0') }}</span>
        </a>
      </div>
    </section>

    <section class="pm-section pm-browse">
      <div>
        <h2>Browse by type</h2>
        <ul class="pm-linklist">
          <li v-for="x in types" :key="x.t">
            <a :href="withBase(`/mortys/?type=${x.t}`)"><TypeChip :type="x.t" /></a>
            <span class="pm-muted">{{ x.n }} Mortys</span>
          </li>
        </ul>
      </div>
      <div>
        <h2>Browse by rarity</h2>
        <ul class="pm-linklist">
          <li v-for="x in rarities" :key="x.r">
            <a :href="withBase(`/mortys/?rarity=${x.r}`)"><RarityTag :rarity="x.r" /></a>
            <span class="pm-muted">{{ x.n }} Mortys</span>
          </li>
        </ul>
      </div>
    </section>
  </div>
</template>
