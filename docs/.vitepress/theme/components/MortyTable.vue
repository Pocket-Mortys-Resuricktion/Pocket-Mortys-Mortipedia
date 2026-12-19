<script setup>
import { ref, computed, onMounted } from 'vue'
import { withBase } from 'vitepress'
import { data as mortys } from '../../../data/mortys.data.js'
import MortyImg from './MortyImg.vue'

const TYPES = ['Normal', 'Rock', 'Paper', 'Scissors']
const RARITIES = ['Common', 'Rare', 'Epic', 'Exotic']
const rank = { Common: 1, Rare: 2, Epic: 3, Exotic: 4 }

const q = ref('')
const type = ref('')
const rarity = ref('')
const sortKey = ref('number')
const sortDir = ref(1)

// Lets other pages link to a pre-filtered table, e.g. /mortys/?type=Rock
onMounted(() => {
  const p = new URLSearchParams(location.search)
  if (TYPES.includes(p.get('type'))) type.value = p.get('type')
  if (RARITIES.includes(p.get('rarity'))) rarity.value = p.get('rarity')
})

const columns = [
  { k: 'number', label: '#' }, { k: 'name', label: 'Morty' }, { k: 'type', label: 'Type' },
  { k: 'rarity', label: 'Rarity' }, { k: 'hp', label: 'HP' }, { k: 'atk', label: 'ATK' },
  { k: 'def', label: 'DEF' }, { k: 'spd', label: 'SPD' }, { k: 'total', label: 'Total' },
  { k: 'xp', label: 'XP' }, { k: 'evolveCount', label: 'To evolve' }, { k: 'badges', label: 'Badges' },
]

const rows = computed(() => {
  const s = q.value.trim().toLowerCase().replace(/^#/, '')
  const list = mortys.filter((m) =>
    (!type.value || m.type === type.value) &&
    (!rarity.value || m.rarity === rarity.value) &&
    (!s || m.name.toLowerCase().includes(s) || String(m.number).startsWith(s)))
  const k = sortKey.value, d = sortDir.value
  const val = (m) => (k === 'rarity' ? rank[m.rarity] : m[k])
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
function reset() { q.value = ''; type.value = ''; rarity.value = '' }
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
            <td><span class="pm-chip" :class="`t-${m.type}`">{{ m.type }}</span></td>
            <td><span class="pm-rarity" :class="`r-${m.rarity}`">{{ m.rarity }}</span></td>
            <td class="pm-num">{{ m.hp }}</td>
            <td class="pm-num">{{ m.atk }}</td>
            <td class="pm-num">{{ m.def }}</td>
            <td class="pm-num">{{ m.spd }}</td>
            <td class="pm-num"><strong>{{ m.total }}</strong></td>
            <td class="pm-num">{{ m.xp }}</td>
            <td class="pm-num">{{ m.evolveCount ?? '-' }}</td>
            <td class="pm-num">{{ m.badges ?? 'N/A' }}</td>
          </tr>
        </tbody>
      </table>
      <p v-if="!rows.length" class="pm-empty">No Mortys match those filters. <button class="pm-link-btn" type="button" @click="reset">Clear filters</button></p>
    </div>
  </div>
</template>
