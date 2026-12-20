<script setup>
// One walking animation: flips through the frames of one direction (forward, sideways or back).
import { ref, watch, onMounted, onBeforeUnmount } from 'vue'
import { withBase } from 'vitepress'
import FxImage from './FxImage.vue'

const props = defineProps({
  frames: { type: Array, required: true },
  label: String,
  size: { type: Number, default: 64 },
  frameTime: { type: Number, default: 150 }, // milliseconds per frame
  seed: { type: Number, default: 1 },         // which shiny sparkles this walk shows
})
const index = ref(0)
let timer = 0

function start() {
  clearInterval(timer)
  index.value = 0
  // People who prefer less motion see the first frame only
  if (props.frames.length < 2 || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
  for (const f of props.frames) new Image().src = withBase(f) // load every frame first so the walk doesn't flicker
  timer = setInterval(() => { index.value = (index.value + 1) % props.frames.length }, props.frameTime)
}
onMounted(start)
watch(() => props.frames, start)
onBeforeUnmount(() => clearInterval(timer))
</script>

<template>
  <span class="pm-walk" role="img" :aria-label="label" :title="label">
    <FxImage :src="frames[index] || frames[0]" :size="size" kind="overworld" :seed="seed" />
  </span>
</template>
