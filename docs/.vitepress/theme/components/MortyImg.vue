<script setup>
import { withBase } from 'vitepress'
defineProps({
  image: String,
  number: Number,
  name: String,
  size: { type: Number, default: 48 },
})
</script>

<template>
  <img v-if="image" class="pm-img" :src="withBase(image)" :alt="name" :width="size" :height="size" loading="lazy" />
  <span
    v-else
    class="pm-img pm-img-empty"
    :style="{ width: size + 'px', height: size + 'px', fontSize: Math.round(size * 0.28) + 'px' }"
    aria-hidden="true"
  >{{ number }}</span>
</template>
