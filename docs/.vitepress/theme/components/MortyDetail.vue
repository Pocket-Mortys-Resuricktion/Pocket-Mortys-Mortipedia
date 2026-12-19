<script setup>
import { computed } from 'vue'
import { useData, withBase } from 'vitepress'
import { data as mortys } from '../../../data/mortys.data.js'
import MortyImg from './MortyImg.vue'
import MortySearch from './MortySearch.vue'
import MortySprite from './MortySprite.vue'

// "params" holds everything about this one Morty (see docs/mortys/[id].paths.js)
const { params: p, theme } = useData()

const maxStat = Math.max(...mortys.flatMap((m) => [m.hp, m.atk, m.def, m.spd]))
const stats = computed(() => [
  { label: 'HP', value: p.value.hp },
  { label: 'Attack', value: p.value.atk },
  { label: 'Defense', value: p.value.def },
  { label: 'Speed', value: p.value.spd },
])
const pad = (n) => String(n).padStart(3, '0')
const notesLink = computed(() => {
  const { repo, branch } = theme.value
  const base = `https://github.com/${repo}`
  return p.value.hasNotes
    ? `${base}/edit/${branch}/notes/mortys/${p.value.slug}.md`
    : `${base}/new/${branch}/notes/mortys?filename=${p.value.slug}.md`
})
</script>

<template>
  <div class="pm-wrap pm-detail">
    <div class="pm-detail-top">
      <nav class="pm-crumbs" aria-label="Breadcrumb">
        <a :href="withBase('/mortys/')">Mortys</a>
        <span aria-hidden="true">/</span>
        <span>#{{ pad(p.number) }}</span>
      </nav>
      <MortySearch placeholder="Jump to another Morty" />
    </div>

    <header class="pm-detail-head">
      <MortySprite :image="p.image" :number="p.number" :name="p.name" :size="220" />
      <div>
        <p class="pm-muted pm-detail-num">#{{ pad(p.number) }}</p>
        <h1>{{ p.name }}</h1>
        <p class="pm-badges">
          <span class="pm-chip" :class="`t-${p.type}`">{{ p.type }}</span>
          <span class="pm-rarity" :class="`r-${p.rarity}`">{{ p.rarity }}</span>
        </p>
        <p v-if="p.description" class="pm-desc">{{ p.description }}</p>
        <p v-if="p.characteristic" class="pm-muted">Characteristics: {{ p.characteristic }}</p>
      </div>
    </header>

    <div class="pm-grid">
      <section>
        <h2>Information</h2>
        <dl class="pm-dl">
          <dt>Number</dt><dd>{{ p.number }}</dd>
          <dt>Rarity</dt><dd>{{ p.rarity }}</dd>
          <dt>Type</dt><dd>{{ p.type }}</dd>
          <dt>Gender</dt><dd>{{ p.gender }}</dd>
          <dt>Height</dt><dd>{{ p.height }}</dd>
          <dt>Weight</dt><dd>{{ p.weight }}</dd>
          <dt>Evolution tier</dt><dd>{{ p.tier }}</dd>
          <dt>Badges required</dt><dd>{{ p.badges ?? 'N/A' }}</dd>
          <dt>Base XP</dt><dd>{{ p.xp }}</dd>
        </dl>
      </section>

      <section>
        <h2>Base stats</h2>
        <ul class="pm-stats">
          <li v-for="s in stats" :key="s.label">
            <span>{{ s.label }}</span>
            <strong>{{ s.value }}</strong>
            <span class="pm-bar" aria-hidden="true"><span :style="{ width: (s.value / maxStat) * 100 + '%' }"></span></span>
          </li>
          <li class="pm-stats-total"><span>Total</span><strong>{{ p.total }}</strong></li>
        </ul>
      </section>
    </div>

    <section v-if="p.evolvesFrom.length || p.evolvesInto">
      <h2>Evolution</h2>
      <ul class="pm-evo">
        <li v-for="e in p.evolvesFrom" :key="e.slug">
          <span class="pm-muted">Evolves from</span>
          <a :href="withBase(`/mortys/${e.slug}`)"><MortyImg :image="e.image" :number="e.number" :name="e.name" :size="40" />{{ e.name }}</a>
        </li>
        <li v-if="p.evolvesInto">
          <span class="pm-muted">Evolves into</span>
          <a :href="withBase(`/mortys/${p.evolvesInto.slug}`)"><MortyImg :image="p.evolvesInto.image" :number="p.evolvesInto.number" :name="p.evolvesInto.name" :size="40" />{{ p.evolvesInto.name }}</a>
          <span v-if="p.evolveCount" class="pm-muted">Needs {{ p.evolveCount }} to evolve, including this one (multiplayer)</span>
        </li>
      </ul>
    </section>

    <section>
      <h2>Attacks</h2>
      <div class="pm-table-wrap">
        <table class="pm-table pm-attacks">
          <thead>
            <tr><th>Level</th><th>Attack</th><th>Type</th><th>Effect</th><th>Accuracy</th><th>AP</th></tr>
          </thead>
          <tbody>
            <tr v-for="a in p.attacks" :key="a.id + a.level">
              <td class="pm-num">{{ a.level }}</td>
              <td><strong>{{ a.name }}</strong></td>
              <td><span class="pm-chip" :class="`t-${a.type}`">{{ a.type }}</span></td>
              <td>
                <template v-if="a.effects.length === 1">{{ a.effects[0].text }}</template>
                <ul v-else class="pm-effects">
                  <li v-for="(fx, i) in a.effects" :key="i">{{ fx.text }}<span v-if="fx.chance" class="pm-muted"> ({{ fx.chance }})</span></li>
                </ul>
              </td>
              <td class="pm-num">{{ a.accuracy ?? '-' }}</td>
              <td class="pm-num">{{ a.pp ?? 'No limit' }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <nav class="pm-prevnext" aria-label="Neighbouring Mortys">
      <a v-if="p.prev" :href="withBase(`/mortys/${p.prev.slug}`)">Previous: #{{ pad(p.prev.number) }} {{ p.prev.name }}</a>
      <span v-else></span>
      <a v-if="p.next" :href="withBase(`/mortys/${p.next.slug}`)">Next: #{{ pad(p.next.number) }} {{ p.next.name }}</a>
    </nav>

    <p class="pm-muted pm-editnotes"><a :href="notesLink" target="_blank" rel="noopener">{{ p.hasNotes ? 'Edit the notes for this Morty' : 'Add notes or tips for this Morty' }}</a></p>
  </div>
</template>
