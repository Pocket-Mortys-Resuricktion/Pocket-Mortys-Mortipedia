<script setup>
import { withBase, useData } from 'vitepress'
import Emote from './Emote.vue'

// The FAQ page comes from config.mjs: faqLink is empty until docs/guides/FAQ.md exists
const { theme } = useData()
// The three buttons and their emotes (names of files in docs/public/assets/emotes/)
const buttons = [
  { text: 'Morty database', link: '/mortys/', emote: 'BlankMortyIcon' },
  { text: 'IV calculator', link: '/calculators/iv', emote: 'IQEnhancingHelmet' },
  { text: 'FAQ', link: 'faq', emote: 'MrMeeseek' },
]
</script>

<template>
  <div class="pm-wrap pm-home">
    <section class="pm-hero">
      <h1>Pocket Mortys Wiki</h1>
      <p class="pm-lede">Guides, calculators and the full game data for Pocket Mortys.</p>
      <p class="pm-archive-note">Pocket Mortys multiplayer shut down in April 2026. The game will not change again, so this wiki is a finished archive of its data.</p>
      <nav class="pm-home-links" aria-label="Main sections">
        <template v-for="b in buttons" :key="b.text">
          <span v-if="b.link === 'faq' && !theme.faqLink" class="pm-btn pm-home-btn is-disabled" aria-disabled="true"><Emote :name="b.emote" />{{ b.text }} (coming soon)</span>
          <a v-else class="pm-btn pm-home-btn" :href="withBase(b.link === 'faq' ? theme.faqLink : b.link)"><Emote :name="b.emote" />{{ b.text }}</a>
        </template>
      </nav>
    </section>
  </div>
</template>
