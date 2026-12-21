<script setup>
import { ref, computed } from 'vue'
import { useRouter, withBase } from 'vitepress'
import { data as mortys } from '../../../data/mortys.data.js'
import MortyImg from './MortyImg.vue'

// select: pick a Morty for a calculator instead of opening its page (sends a "pick" event)
const props = defineProps({ large: Boolean, select: Boolean, placeholder: { type: String, default: 'Search by name or number' } })
const emit = defineEmits(['pick'])

const router = useRouter()
const q = ref('')
const open = ref(false)
const active = ref(0)

const results = computed(() => {
  const s = q.value.trim().toLowerCase().replace(/^#/, '')
  if (!s) return []
  const starts = [], contains = []
  for (const m of mortys) {
    const name = m.name.toLowerCase()
    if (String(m.number) === s || String(m.number).padStart(3, '0') === s || name.startsWith(s)) starts.push(m)
    else if (name.includes(s) || String(m.number).startsWith(s)) contains.push(m)
  }
  return [...starts, ...contains].slice(0, 8)
})

function go(m) {
  if (!m) return
  open.value = false
  q.value = ''
  if (props.select) emit('pick', m)
  else router.go(withBase(`/mortys/${m.slug}`))
}
function onKey(e) {
  if (e.key === 'ArrowDown') { active.value = Math.min(active.value + 1, results.value.length - 1); e.preventDefault() }
  else if (e.key === 'ArrowUp') { active.value = Math.max(active.value - 1, 0); e.preventDefault() }
  else if (e.key === 'Enter') go(results.value[active.value])
  else if (e.key === 'Escape') open.value = false
}
</script>

<template>
  <div class="pm-search" :class="{ large }">
    <input
      v-model="q"
      type="search"
      role="combobox"
      aria-label="Search Mortys"
      aria-autocomplete="list"
      :aria-expanded="open && results.length > 0"
      :placeholder="placeholder"
      autocomplete="off"
      @input="open = true; active = 0"
      @focus="open = true"
      @blur="open = false"
      @keydown="onKey"
    />
    <ul v-if="open && results.length" class="pm-search-list" role="listbox">
      <li
        v-for="(m, i) in results"
        :key="m.number"
        role="option"
        :aria-selected="i === active"
        :class="{ on: i === active }"
        @mousedown.prevent="go(m)"
        @mousemove="active = i"
      >
        <MortyImg :image="m.image" :image-box="m.imageBox" :number="m.number" :name="m.name" :size="32" />
        <span class="pm-search-name">{{ m.name }}</span>
        <span class="pm-muted">#{{ String(m.number).padStart(3, '0') }}</span>
      </li>
    </ul>
    <p v-else-if="open && q.trim() && !results.length" class="pm-search-list pm-search-none">No Morty matches "{{ q }}".</p>
  </div>
</template>
