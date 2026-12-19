<script setup>
// Shows an emote from docs/public/assets/emotes/ by name (capitals don't matter).
// When no file has that name, nothing is shown, so the text next to it stands on its own.
import { computed } from 'vue'
import { withBase } from 'vitepress'
import { emoteSrc } from '../lib/emoteNames.js'

const props = defineProps({ name: String, alt: { type: String, default: '' } })
const src = computed(() => emoteSrc(props.name))
</script>

<template>
  <img v-if="src" class="pm-emote" :src="withBase(src)" :alt="alt" />
</template>
