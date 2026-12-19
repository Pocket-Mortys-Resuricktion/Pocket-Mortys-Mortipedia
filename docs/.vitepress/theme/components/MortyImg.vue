<script setup>
import { computed } from 'vue'
import { withBase } from 'vitepress'
import { cropStyle } from '../lib/crop.js'

const props = defineProps({
  image: String,
  imageBox: Object, // where the Morty sits in the picture; when known, the empty edges are cropped off
  number: Number,
  name: String,
  size: { type: Number, default: 48 },
})
const style = computed(() => (props.imageBox ? cropStyle(props.imageBox, props.size) : null))
</script>

<template>
  <span v-if="image && imageBox" class="pm-img pm-crop" :style="{ width: size + 'px', height: size + 'px' }">
    <img :src="withBase(image)" :alt="name" :style="style" loading="lazy" />
  </span>
  <img v-else-if="image" class="pm-img" :src="withBase(image)" :alt="name" :width="size" :height="size" loading="lazy" />
  <span
    v-else
    class="pm-img pm-img-empty"
    :style="{ width: size + 'px', height: size + 'px', fontSize: Math.round(size * 0.28) + 'px' }"
    aria-hidden="true"
  >{{ number }}</span>
</template>
