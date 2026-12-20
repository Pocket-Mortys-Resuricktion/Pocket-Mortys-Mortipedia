<script setup>
import { ref, computed, onMounted, onBeforeUnmount, watch } from 'vue'
import { withBase } from 'vitepress'
import { data as mortys } from '../../../data/mortys.data.js'
import MortyImg from './MortyImg.vue'
import TypeChip from './TypeChip.vue'
import RarityTag from './RarityTag.vue'
import Emote from './Emote.vue'
import { dimensionEmote } from '../lib/emoteNames.js'
import { useGameMode, restoreGameMode } from '../lib/gameMode.js'

const TYPES = ['Normal', 'Rock', 'Paper', 'Scissors']
const RARITIES = ['Common', 'Rare', 'Epic', 'Exotic']
const rank = { Common: 1, Rare: 2, Epic: 3, Exotic: 4 }

// "Where found" filter. Each mode has its own options and its own ticks, so switching modes
// never leaves a hidden filter on. A Morty shows if it matches any ticked option.
const CAMPAIGN_FOUND = ['Spawns in the wild', 'Blips & Chitz capsules', 'Unique']
const DIM_ORDER = ['Mortyland', 'Plumbubo Prime 51b', 'Mortopia', 'GF Mortanic', 'Anime Dimension', 'Anatomy Park', 'Froopyland']
const count = (tags) => { const c = {}; for (const t of tags) c[t] = (c[t] || 0) + 1; return c }
const campaignCounts = count(mortys.flatMap((m) => m.found.campaign))
const dimCounts = count(mortys.flatMap((m) => m.found.dims))
const whereCounts = count(mortys.flatMap((m) => m.found.where))
const opt = (counts) => (t) => ({ value: t, count: counts[t] || 0 })
const foundGroups = computed(() => (isMp.value
  ? [
      { label: 'Dimensions', key: 'dims', options: Object.keys(dimCounts).sort((a, b) => DIM_ORDER.indexOf(a) - DIM_ORDER.indexOf(b)).map(opt(dimCounts)) },
      { label: 'Where found', key: 'where', options: Object.keys(whereCounts).sort((a, b) => a.localeCompare(b, 'en', { numeric: true })).map(opt(whereCounts)) },
    ]
  : [{ label: 'Campaign', key: 'campaign', options: CAMPAIGN_FOUND.map(opt(campaignCounts)) }]))
const found = ref({ campaign: [], dims: [], where: [] })
const foundTicked = computed(() => (isMp.value ? [...found.value.dims, ...found.value.where] : found.value.campaign).length)
function matchesFound(m) {
  if (isMp.value) {
    const { dims, where } = found.value
    if (!dims.length && !where.length) return true
    return dims.some((t) => m.found.dims.includes(t)) || where.some((t) => m.found.where.includes(t))
  }
  const c = found.value.campaign
  return !c.length || c.some((t) => m.found.campaign.includes(t))
}
function clearFound() {
  if (isMp.value) { found.value.dims = []; found.value.where = [] } else found.value.campaign = []
}
// Close the drop-down when clicking or tapping anywhere outside it, or pressing Escape
const foundBox = ref(null)
const closeFound = (e) => {
  const el = foundBox.value
  if (el && el.open && (e.type === 'keydown' ? e.key === 'Escape' : !el.contains(e.target))) el.open = false
}
onMounted(() => { document.addEventListener('click', closeFound); document.addEventListener('keydown', closeFound) })
onBeforeUnmount(() => { document.removeEventListener('click', closeFound); document.removeEventListener('keydown', closeFound) })

const q = ref('')
const type = ref('')
const rarity = ref('')
const sortKey = ref('number')
const sortDir = ref(1)

// Lets other pages link to a pre-filtered table, e.g. /mortys/?type=Rock
// Same Campaign / Multiplayer switch as the Morty pages, sharing the remembered choice
const mode = useGameMode()
const isMp = computed(() => mode.value === 'multiplayer')

onMounted(() => {
  restoreGameMode()
  const p = new URLSearchParams(location.search)
  if (TYPES.includes(p.get('type'))) type.value = p.get('type')
  if (RARITIES.includes(p.get('rarity'))) rarity.value = p.get('rarity')
})

const baseColumns = [
  { k: 'number', label: '#' }, { k: 'name', label: 'Morty' }, { k: 'type', label: 'Type' },
  { k: 'rarity', label: 'Rarity' }, { k: 'hp', label: 'HP' }, { k: 'atk', label: 'ATK' },
  { k: 'def', label: 'DEF' }, { k: 'spd', label: 'SPD' }, { k: 'total', label: 'Total' },
]
// Nothing appears in both modes, like on the Morty pages
const campaignColumns = [{ k: 'xp', label: 'Base XP' }, { k: 'badges', label: 'Badges' }]
const mpColumns = [{ k: 'mpXp', label: 'Base XP' }, { k: 'evolveCount', label: 'To evolve' }, { k: 'spawn', label: 'Spawn chance' }]
const columns = computed(() => [...baseColumns, ...(isMp.value ? mpColumns : campaignColumns)])
// If the sorted column disappears when switching modes, go back to sorting by number
watch(columns, (cols) => { if (!cols.some((c) => c.k === sortKey.value)) { sortKey.value = 'number'; sortDir.value = 1 } })

const rows = computed(() => {
  const s = q.value.trim().toLowerCase().replace(/^#/, '')
  const list = mortys.filter((m) =>
    (!type.value || m.type === type.value) &&
    (!rarity.value || m.rarity === rarity.value) &&
    matchesFound(m) &&
    (!s || m.name.toLowerCase().includes(s) || String(m.number).startsWith(s)))
  const k = sortKey.value, d = sortDir.value
  // Spawn chance sorts by the Morty's highest chance; never measured or never spawns go last
  const val = (m) => (k === 'rarity' ? rank[m.rarity] : k === 'spawn' ? m.spawn?.chance ?? null : m[k])
  return list.sort((a, b) => {
    const x = val(a), y = val(b)
    if (x == null && y == null) return a.number - b.number
    if (x == null) return 1
    if (y == null) return -1
    const c = typeof x === 'string' ? x.localeCompare(y) : x - y
    return c * d || a.number - b.number
  })
})

function sortBy(k) {
  if (sortKey.value === k) sortDir.value *= -1
  else { sortKey.value = k; sortDir.value = ['number', 'name', 'type'].includes(k) ? 1 : -1 }
}
const ariaSort = (k) => (sortKey.value === k ? (sortDir.value === 1 ? 'ascending' : 'descending') : 'none')
function reset() { q.value = ''; type.value = ''; rarity.value = ''; clearFound() }
</script>

<template>
  <div class="pm-wrap">
    <h1>All Mortys</h1>
    <div class="pm-filters">
      <input v-model="q" type="search" class="pm-input" placeholder="Filter by name or number" aria-label="Filter by name or number" />
      <select v-model="type" class="pm-input" aria-label="Type">
        <option value="">Any type</option>
        <option v-for="t in TYPES" :key="t">{{ t }}</option>
      </select>
      <select v-model="rarity" class="pm-input" aria-label="Rarity">
        <option value="">Any rarity</option>
        <option v-for="r in RARITIES" :key="r">{{ r }}</option>
      </select>
      <details ref="foundBox" class="pm-found">
        <summary class="pm-input">Where found<template v-if="foundTicked"> ({{ foundTicked }})</template></summary>
        <div class="pm-found-menu">
          <fieldset v-for="g in foundGroups" :key="g.key">
            <legend>{{ g.label }}</legend>
            <label v-for="o in g.options" :key="o.value">
              <input type="checkbox" :value="o.value" v-model="found[g.key]" />
              <Emote v-if="g.key === 'dims'" :name="dimensionEmote(o.value)" />
              <span>{{ o.value }}</span> <span class="pm-muted">{{ o.count }}</span>
            </label>
          </fieldset>
          <button v-if="foundTicked" type="button" class="pm-link-btn" @click="clearFound">Clear</button>
        </div>
      </details>
      <div class="pm-mode-switch pm-mode-inline" role="group" aria-label="Game mode">
        <button type="button" :aria-pressed="!isMp" @click="mode = 'campaign'">Campaign</button>
        <button type="button" :aria-pressed="isMp" @click="mode = 'multiplayer'">Multiplayer</button>
      </div>
      <span class="pm-muted pm-count">{{ rows.length }} of {{ mortys.length }}</span>
    </div>

    <div class="pm-table-wrap">
      <table class="pm-table">
        <thead>
          <tr>
            <th v-for="c in columns" :key="c.k" :aria-sort="ariaSort(c.k)" :class="{ 'is-name': c.k === 'name' }">
              <button type="button" @click="sortBy(c.k)">{{ c.label }}</button>
            </th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="m in rows" :key="m.number">
            <td class="pm-num">{{ m.number }}</td>
            <td class="is-name">
              <a :href="withBase(`/mortys/${m.slug}`)" class="pm-namecell">
                <!-- The Morty's icon emote (e.g. 001Morty.png); without one, its front picture or number -->
                <img v-if="m.icon" class="pm-icon" :src="withBase(m.icon)" alt="" width="36" height="36" loading="lazy" />
                <MortyImg v-else :image="m.image" :image-box="m.imageBox" :number="m.number" :name="m.name" :size="36" />
                <span>{{ m.name }}</span>
              </a>
            </td>
            <td><TypeChip :type="m.type" /></td>
            <td><RarityTag :rarity="m.rarity" /></td>
            <td class="pm-num">{{ m.hp }}</td>
            <td class="pm-num">{{ m.atk }}</td>
            <td class="pm-num">{{ m.def }}</td>
            <td class="pm-num">{{ m.spd }}</td>
            <td class="pm-num"><strong>{{ m.total }}</strong></td>
            <template v-if="!isMp">
              <td class="pm-num">{{ m.xp }}</td>
              <td class="pm-num" :title="m.badges == null ? 'Does not spawn in campaign' : undefined">{{ m.badges ?? 'N/A' }}</td>
            </template>
            <template v-else>
              <td class="pm-num">{{ m.mpXp ?? '-' }}</td>
              <td class="pm-num">{{ m.evolveCount ?? '-' }}</td>
              <td class="pm-spawncell">
                <template v-if="!m.spawn"><span class="pm-muted">Does not spawn</span></template>
                <template v-else-if="m.spawn.chance == null">Unknown</template>
                <template v-else>
                  <strong>{{ m.spawn.chance.toFixed(2) }}%</strong>
                  <Emote :name="dimensionEmote(m.spawn.dimension)" /><span class="pm-muted"> {{ m.spawn.dimension }}<template v-if="m.spawn.more"> +{{ m.spawn.more }} more</template></span>
                </template>
              </td>
            </template>
          </tr>
        </tbody>
      </table>
      <p v-if="!rows.length" class="pm-empty">No Mortys match those filters. <button class="pm-link-btn" type="button" @click="reset">Clear filters</button></p>
    </div>
  </div>
</template>
