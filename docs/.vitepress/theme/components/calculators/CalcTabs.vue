<script setup>
// Tabs above every calculator for switching between them, like pocketmortys.net
import { useData, withBase } from 'vitepress'

const { page } = useData()
const TABS = [
  { text: 'IVs', file: 'calculators/iv.md' },
  { text: 'Stats', file: 'calculators/stats.md' },
  { text: 'XP', file: 'calculators/xp.md' },
  { text: 'Disobedience', file: 'calculators/disobedience.md' },
  { text: 'EV training', file: 'calculators/ev.md' },
  { text: 'Damage', file: 'calculators/damage.md' },
]
const link = (f) => withBase('/' + f.replace(/\.md$/, ''))
</script>

<template>
  <nav class="pm-calc-tabs" aria-label="Calculators">
    <a v-for="t in TABS" :key="t.file" :href="link(t.file)" :aria-current="page.relativePath === t.file ? 'page' : undefined">{{ t.text }}</a>
  </nav>
</template>
