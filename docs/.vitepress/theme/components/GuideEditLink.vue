<script setup>
// "Edit page" section at the bottom of every Knowledge & Guides page.
// It opens the page's .md file in GitHub's editor.
import { computed } from 'vue'
import { useData } from 'vitepress'

const { page, theme } = useData()
const isGuide = computed(() => page.value.relativePath.startsWith('guides/'))
const editLink = computed(() =>
  `https://github.com/${theme.value.repo}/edit/${theme.value.branch}/docs/${page.value.relativePath.split('/').map(encodeURIComponent).join('/')}`)
</script>

<template>
  <section v-if="isGuide" class="pm-guide-edit">
    <h2>Edit page</h2>
    <p><a :href="editLink" target="_blank" rel="noopener">Edit this page on GitHub</a></p>
  </section>
</template>
