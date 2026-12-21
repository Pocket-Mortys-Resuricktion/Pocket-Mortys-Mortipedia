<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { useData, withBase } from 'vitepress'
import { data as mortys } from '../../../data/mortys.data.js'
import MortyImg from './MortyImg.vue'
import MortySearch from './MortySearch.vue'
import MortySprite from './MortySprite.vue'
import InfoTip from './InfoTip.vue'
import FxImage from './FxImage.vue'
import Emote from './Emote.vue'
import TypeChip from './TypeChip.vue'
import RarityTag from './RarityTag.vue'
import { typeEmote, dimensionEmote, STAT_EMOTES } from '../lib/emoteNames.js'
import { useGameMode, restoreGameMode } from '../lib/gameMode.js'

// "params" holds everything about this one Morty (see docs/mortys/[id].paths.js)
const { params: p, theme } = useData()

// Campaign / Multiplayer switch. Campaign is the default; the choice is remembered between pages.
const mode = useGameMode()
onMounted(restoreGameMode)
const isMp = computed(() => mode.value === 'multiplayer')

// Each bar runs from the lowest to the highest value any Morty has for THAT stat:
// the weakest Morty's bar is empty, the strongest is full, halfway between is half full.
const range = (key) => {
  const vals = mortys.map((m) => m[key]).filter((v) => v != null)
  return { min: Math.min(...vals), max: Math.max(...vals) }
}
const ranges = { hp: range('hp'), atk: range('atk'), def: range('def'), spd: range('spd') }
const fill = (key, value) => {
  const { min, max } = ranges[key]
  return max > min ? Math.min(100, Math.max(0, ((value - min) / (max - min)) * 100)) : 100
}
const stats = computed(() => [
  { key: 'hp', label: 'HP', value: p.value.hp },
  { key: 'atk', label: 'Attack', value: p.value.atk },
  { key: 'def', label: 'Defense', value: p.value.def },
  { key: 'spd', label: 'Speed', value: p.value.spd },
])
const pad = (n) => String(n).padStart(3, '0')

// Attacks: which row's description box is open (one at a time), closed again on the next Morty
const openAttack = ref(null)
const toggleAttack = (a) => { openAttack.value = openAttack.value === a.id + a.level ? null : a.id + a.level }
watch(() => p.value.slug, () => { openAttack.value = null })
// Sorting the attacks table. Default: lowest unlock level first. A move with several actions is
// sorted by its first action; "-" and "No limit" go last whichever way the column is sorted.
const ATTACK_COLS = [
  { k: 'name', label: 'Attack' }, { k: 'type', label: 'Type' }, { k: 'target', label: 'Target' },
  { k: 'power', label: 'Power' }, { k: 'accuracy', label: 'Accuracy' },
  { k: 'pp', label: 'AP', num: true }, { k: 'level', label: 'Level', num: true },
]
const attackSort = ref({ key: 'level', dir: 1 })
const attackValue = (a, k) => {
  const x = a.actions[0] || {}
  switch (k) {
    case 'name': return a.name
    case 'type': return x.label ?? null
    case 'target': return x.target ?? null
    case 'power': return x.power != null ? parseFloat(x.power) : null
    case 'accuracy': return x.accuracy != null ? parseFloat(x.accuracy) : null
    case 'pp': return a.pp
    default: return a.level
  }
}
const sortedAttacks = computed(() => {
  const { key, dir } = attackSort.value
  return [...p.value.attacks].sort((a, b) => {
    const x = attackValue(a, key), y = attackValue(b, key)
    if (x == null || y == null) return x == null && y == null ? a.level - b.level : x == null ? 1 : -1
    const c = typeof x === 'string' ? x.localeCompare(y) : x - y
    return c * dir || a.level - b.level || a.name.localeCompare(b.name)
  })
})
function sortAttacks(k) {
  const cur = attackSort.value
  attackSort.value = cur.key === k ? { key: k, dir: -cur.dir } : { key: k, dir: 1 }
}
const attackAriaSort = (k) => (attackSort.value.key === k ? (attackSort.value.dir === 1 ? 'ascending' : 'descending') : 'none')
watch(() => p.value.slug, () => { attackSort.value = { key: 'level', dir: 1 } })

// Explanations for mortyBot.py's markers, shown on tap or hover
const GO_TIP = 'Keeps going: the move carries on to its next action even if this one misses.'
const STOP_TIP = 'Stops if it misses: when this action misses, the rest of the move does not happen.'
const evolveText = computed(() => {
  if (!p.value.evolvesInto) return 'Does not evolve'
  return p.value.multiplayer.evolveCount ?? 'Unknown'
})
const notesLink = computed(() => {
  const { repo, branch } = theme.value
  const base = `https://github.com/${repo}`
  return p.value.notesFileExists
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

    <!-- Wide screens: sidebar on the left, then the heading with Information to its right, then the page.
         Phones: one column, in the order heading, sidebar, Information, page (grid-template-areas in style.css). -->
    <div class="pm-morty">
      <header class="pm-morty-head">
        <p class="pm-muted pm-detail-num">#{{ pad(p.number) }}</p>
        <h1 class="pm-morty-title">
          <!-- The Morty's icon emote; Shiny and Pulsing apply to it too -->
          <FxImage v-if="p.icon" :src="p.icon" :size="44" kind="icon" class="pm-name-icon" />
          <span>{{ p.name }}</span>
        </h1>
        <p class="pm-badges">
          <TypeChip :type="p.type" />
          <RarityTag :rarity="p.rarity" />
        </p>
        <p v-if="p.description" class="pm-desc">{{ p.description }}</p>
        <p v-if="p.characteristic" class="pm-muted">Characteristics: {{ p.characteristic }}</p>
      </header>

      <!-- Information sits to the right of the description on wide screens -->
      <section class="pm-card pm-info-card">
        <h2>Information</h2>
        <dl class="pm-dl">
          <dt>Number</dt><dd>{{ p.number }}</dd>
          <dt>Rarity</dt><dd><RarityTag :rarity="p.rarity" /></dd>
          <dt>Type</dt><dd class="pm-with-emote"><Emote :name="typeEmote(p.type)" />{{ p.type }}</dd>
          <dt>Gender</dt>
          <dd class="pm-gender">
            <img v-if="p.genderIcon" class="pm-emote" :src="withBase(p.genderIcon)" alt="" />
            {{ p.gender }}
          </dd>
          <dt>Height</dt><dd>{{ p.height }}</dd>
          <dt>Weight</dt><dd>{{ p.weight }}</dd>
          <template v-if="p.chain.length > 1">
            <dt>Evolution tier</dt><dd>{{ p.tier }}</dd>
          </template>
        </dl>
      </section>

      <aside class="pm-side" aria-label="Morty info and base stats">
        <section class="pm-card pm-sprite-panel" :class="`panel-${p.type}`">
          <MortySprite :image="p.image" :image-box="p.imageBox" :back="p.back" :back-box="p.backBox" :walk="p.walk" :number="p.number" :name="p.name" :size="240" />
        </section>

        <section class="pm-card pm-mode-card">
          <div class="pm-mode-switch" role="group" aria-label="Game mode">
            <button type="button" :aria-pressed="!isMp" @click="mode = 'campaign'">Campaign</button>
            <button type="button" :aria-pressed="isMp" @click="mode = 'multiplayer'">Multiplayer</button>
          </div>

          <dl v-if="!isMp" class="pm-dl">
            <!-- A badge requirement of -1 or blank in MortyInfo.json means the Morty never spawns -->
            <template v-if="p.campaign.spawns">
              <dt>Badge requirement</dt><dd class="pm-with-emote"><Emote name="badge" />{{ p.campaign.badges }}</dd>
            </template>
            <template v-else>
              <dt>Does spawn</dt><dd>No</dd>
            </template>
            <dt>In Blips &amp; Chitz capsules</dt><dd>{{ p.campaign.capsules ? 'Yes' : 'No' }}</dd>
            <dt>Unique</dt><dd>{{ p.campaign.unique ? 'Yes' : 'No' }}</dd>
            <dt>Base XP</dt><dd class="pm-with-emote"><Emote name="xp" />{{ p.campaign.xp ?? 'Unknown' }}</dd>
          </dl>

          <template v-else>
            <dl class="pm-dl">
              <dt>Number to evolve</dt><dd class="pm-with-emote"><Emote name="evolve" />{{ evolveText }}</dd>
              <dt>Base XP</dt><dd class="pm-with-emote"><Emote name="xp" />{{ p.multiplayer.xp ?? 'Unknown' }}</dd>
            </dl>
            <h3 class="pm-side-h3">Where it spawns</h3>
            <table v-if="p.multiplayer.spawns.length" class="pm-spawns">
              <thead><tr><th>Dimension</th><th>Spawn chance</th></tr></thead>
              <tbody>
                <tr v-for="s in p.multiplayer.spawns" :key="s.world">
                  <td class="pm-with-emote"><Emote :name="dimensionEmote(s.dimension)" />{{ s.dimension }}</td>
                  <td class="pm-num">{{ s.chance ?? 'Unknown' }}</td>
                </tr>
              </tbody>
            </table>
            <p v-else class="pm-muted">Does not spawn in the wild.</p>
            <template v-if="p.multiplayer.whereFound.length">
              <h3 class="pm-side-h3">Where found</h3>
              <ul class="pm-where">
                <li v-for="w in p.multiplayer.whereFound" :key="w">{{ w }}</li>
              </ul>
            </template>
            <p class="pm-muted pm-mode-note">Multiplayer shut down in April 2026. These numbers are kept as a record.</p>
          </template>
        </section>


        <section class="pm-card">
          <h2>Base stats</h2>
          <ul class="pm-stats">
            <li v-for="s in stats" :key="s.label">
              <span class="pm-with-emote"><Emote :name="STAT_EMOTES[s.key]" />{{ s.label }}</span>
              <strong>{{ s.value }}</strong>
              <span class="pm-bar" aria-hidden="true" :title="`Lowest ${ranges[s.key].min}, highest ${ranges[s.key].max}`"><span :style="{ width: fill(s.key, s.value) + '%' }"></span></span>
            </li>
            <li class="pm-stats-total"><span>Total</span><strong>{{ p.total }}</strong></li>
          </ul>
        </section>
      </aside>

      <div class="pm-morty-main">
        <!-- Notes written in notes/mortys/<page>.md appear here; the card hides itself when there are none -->
        <section class="pm-card pm-notes"><slot /></section>

        <section class="pm-card">
          <h2>Attacks</h2>
          <div class="pm-table-wrap">
            <table class="pm-table pm-attacks">
              <thead>
                <tr>
                  <!-- Tap a heading to sort by it; tap again to flip the order -->
                  <th v-for="c in ATTACK_COLS" :key="c.k" :aria-sort="attackAriaSort(c.k)" :class="{ 'pm-num': c.num }">
                    <button type="button" @click="sortAttacks(c.k)">{{ c.label }}</button>
                  </th>
                </tr>
              </thead>
              <tbody>
                <template v-for="a in sortedAttacks" :key="a.id + a.level">
                  <!-- Tapping anywhere on the row opens the description box under it -->
                  <tr class="pm-attack-row" :class="{ open: openAttack === a.id + a.level }" @click="toggleAttack(a)">
                    <td class="pm-attack-name">
                      <button type="button" :aria-expanded="openAttack === a.id + a.level" :aria-controls="`atk-${a.id}-${a.level}`" @click.stop="toggleAttack(a)">{{ a.name }}</button>
                    </td>
                    <!-- One line per action, so a move with several actions keeps them lined up across the columns -->
                    <td>
                      <div v-for="(x, i) in a.actions" :key="i" class="pm-act">
                        <InfoTip v-if="a.actions.length > 1" :text="x.stops ? STOP_TIP : GO_TIP">
                          <span class="pm-marker" aria-hidden="true">{{ x.stops ? '⏹️' : '▶️' }}</span><span class="pm-sr">{{ x.stops ? 'Stops if it misses' : 'Keeps going' }}</span>
                        </InfoTip>
                        <img v-for="ic in x.icons" :key="ic" class="pm-emote" :src="withBase(ic)" alt="" />
                        <InfoTip v-if="x.tip" :text="x.tip"><span class="pm-tip-word">{{ x.label }}</span></InfoTip>
                        <span v-else>{{ x.label }}</span>
                      </div>
                    </td>
                    <td><div v-for="(x, i) in a.actions" :key="i" class="pm-act">{{ x.target }}</div></td>
                    <td>
                      <div v-for="(x, i) in a.actions" :key="i" class="pm-act">
                        {{ x.power ?? '-' }}<span v-if="x.heal" class="pm-muted">, heals {{ x.heal }}</span>
                      </div>
                    </td>
                    <td><div v-for="(x, i) in a.actions" :key="i" class="pm-act">{{ x.accuracy }}</div></td>
                    <td class="pm-num">{{ a.pp ?? 'No limit' }}</td>
                    <td class="pm-num">{{ a.level }}</td>
                  </tr>
                  <tr v-if="openAttack === a.id + a.level" :id="`atk-${a.id}-${a.level}`" class="pm-attack-detail">
                    <td colspan="7">
                      <p v-if="a.description" class="pm-attack-desc">{{ a.description }}</p>
                      <p v-else class="pm-muted pm-attack-nodesc">This attack has no description in the game files.</p>
                      <a v-if="theme.attackPages" class="pm-btn pm-attack-db" :href="withBase(`/attacks/${a.slug}`)">Open in the attack database</a>
                      <span v-else class="pm-btn pm-attack-db is-disabled" aria-disabled="true">Attack database (coming soon)</span>
                    </td>
                  </tr>
                </template>
              </tbody>
            </table>
          </div>
        </section>

        <section v-if="p.chain.length > 1" class="pm-card">
          <h2>Evolution</h2>
          <ol class="pm-chain">
            <template v-for="(s, i) in p.chain" :key="s.slug">
              <li class="pm-chain-step" :class="{ current: s.slug === p.slug }">
                <a :href="withBase(`/mortys/${s.slug}`)" :aria-current="s.slug === p.slug ? 'page' : undefined">
                  <MortyImg class="pm-chain-big" :image="s.image" :image-box="s.imageBox" :number="s.number" :name="s.name" :size="72" />
                  <MortyImg class="pm-chain-small" :image="s.image" :image-box="s.imageBox" :number="s.number" :name="s.name" :size="44" />
                  <strong>{{ s.name }}</strong>
                  <span class="pm-muted">#{{ pad(s.number) }}</span>
                </a>
              </li>
              <li v-if="i < p.chain.length - 1" class="pm-chain-link">
                <!-- The number needed is multiplayer data, so it only shows in Multiplayer mode -->
                <span v-if="isMp" class="pm-chain-need">Needs {{ s.needed ?? '?' }}</span>
                <span class="pm-chain-arrow" aria-hidden="true"></span>
              </li>
            </template>
          </ol>
          <p v-if="isMp" class="pm-muted pm-chain-note">Each number is how many of that Morty were needed to evolve it in multiplayer, including the one being evolved.</p>
        </section>

        <nav class="pm-prevnext" aria-label="Neighbouring Mortys">
          <a v-if="p.prev" class="pm-navbtn" :href="withBase(`/mortys/${p.prev.slug}`)">
            <span class="pm-navbtn-arrow" aria-hidden="true">&lsaquo;</span>
            <img v-if="p.prev.icon" class="pm-icon" :src="withBase(p.prev.icon)" alt="" width="36" height="36" loading="lazy" />
            <MortyImg v-else :image="p.prev.image" :image-box="p.prev.imageBox" :number="p.prev.number" :name="p.prev.name" :size="36" />
            <span class="pm-navbtn-text"><span class="pm-muted">Previous</span><strong>#{{ pad(p.prev.number) }} {{ p.prev.name }}</strong></span>
          </a>
          <span v-else></span>
          <a v-if="p.next" class="pm-navbtn pm-navbtn-next" :href="withBase(`/mortys/${p.next.slug}`)">
            <span class="pm-navbtn-text"><span class="pm-muted">Next</span><strong>#{{ pad(p.next.number) }} {{ p.next.name }}</strong></span>
            <img v-if="p.next.icon" class="pm-icon" :src="withBase(p.next.icon)" alt="" width="36" height="36" loading="lazy" />
            <MortyImg v-else :image="p.next.image" :image-box="p.next.imageBox" :number="p.next.number" :name="p.next.name" :size="36" />
            <span class="pm-navbtn-arrow" aria-hidden="true">&rsaquo;</span>
          </a>
        </nav>

        <p class="pm-muted pm-editnotes"><a :href="notesLink" target="_blank" rel="noopener">{{ p.notesFileExists ? 'Edit the notes for this Morty' : 'Add notes or tips for this Morty' }}</a></p>
      </div>
    </div>
  </div>
</template>
