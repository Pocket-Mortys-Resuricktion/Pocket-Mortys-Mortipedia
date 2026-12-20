<script setup>
// The big Morty picture with its Pulsing / Shiny switches.
// Tapping the picture flips between the front and the back (when there is a back picture).
// Under it: the three walking animations (forward, sideways, back).
// The switches apply to every picture that uses FxImage on the page, including the icon by the name.
import { ref, computed, watch } from 'vue'
import FxImage from './FxImage.vue'
import WalkCycle from './WalkCycle.vue'
import { shiny, pulsing } from '../lib/fxState.js'
import Emote from './Emote.vue'

const props = defineProps({
  image: String,
  imageBox: Object,
  back: String,
  backBox: Object,
  walk: { type: Object, default: () => ({ down: [], side: [], up: [] }) },
  number: Number,
  name: String,
  size: { type: Number, default: 220 },
})

const showBack = ref(false)
watch(() => props.image, () => { showBack.value = false }) // a new Morty starts on its front
const current = computed(() => (showBack.value && props.back
  ? { src: props.back, box: props.backBox, alt: `${props.name}, back` }
  : { src: props.image, box: props.imageBox, alt: props.name }))
const walks = computed(() => [
  { key: 'down', label: `${props.name} walking forward`, frames: props.walk.down || [] },
  { key: 'side', label: `${props.name} walking sideways`, frames: props.walk.side || [] },
  { key: 'up', label: `${props.name} walking away`, frames: props.walk.up || [] },
].filter((w) => w.frames.length))
</script>

<template>
  <div class="pm-sprite">
    <div class="pm-fx-toggles" role="group" aria-label="Sprite effects">
      <button type="button" class="pm-fx" :aria-pressed="pulsing" :disabled="!image && !walks.length" @click="pulsing = !pulsing"><Emote name="pulsing" />Pulsing</button>
      <button type="button" class="pm-fx" :aria-pressed="shiny" :disabled="!image && !walks.length" @click="shiny = !shiny"><Emote name="shiny" />Shiny</button>
    </div>

    <button
      v-if="image && back"
      type="button"
      class="pm-sprite-stage pm-sprite-flip"
      :style="{ width: size + 'px', height: size + 'px' }"
      :aria-label="showBack ? 'Show the front' : 'Show the back'"
      @click="showBack = !showBack"
    >
      <FxImage :key="current.src" :src="current.src" :box="current.box" :size="size" :alt="current.alt" />
    </button>
    <div v-else-if="image" class="pm-sprite-stage" :style="{ width: size + 'px', height: size + 'px' }">
      <FxImage :src="image" :box="imageBox" :size="size" :alt="name" />
    </div>
    <span v-else class="pm-img pm-img-empty" :style="{ width: size + 'px', height: size + 'px', fontSize: Math.round(size * 0.28) + 'px' }" aria-hidden="true">{{ number }}</span>

    <p v-if="image && back" class="pm-muted pm-flip-hint">{{ showBack ? 'Back' : 'Front' }}. Tap the picture to see the {{ showBack ? 'front' : 'back' }}.</p>

    <div v-if="walks.length" class="pm-walks">
      <WalkCycle v-for="(w, i) in walks" :key="w.key" :frames="w.frames" :label="w.label" :size="64" :seed="i + 1" />
    </div>

    <p class="pm-fx-link"><a href="https://pocket-mortys-resuricktion.github.io/PmShinyEffect/" target="_blank" rel="noopener">Create your own shiny pulsing images here</a></p>

  </div>
</template>
