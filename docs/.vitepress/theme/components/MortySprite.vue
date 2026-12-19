<script setup>
import { ref, computed, watch, onBeforeUnmount, onMounted } from 'vue'
import { withBase } from 'vitepress'
import { SpriteFx, shinyAt, pulseAt } from '../lib/spriteFx.js'
import { cropStyle, cropScale } from '../lib/crop.js'

const props = defineProps({
  image: String,
  imageBox: Object, // where the Morty sits in the picture; when known, the empty edges are cropped off
  number: Number,
  name: String,
  size: { type: Number, default: 220 },
})

const shiny = ref(false)
const pulsing = ref(false)
const ready = ref(false)
const canvas = ref(null)
const active = computed(() => shiny.value || pulsing.value)
const canvasStyle = ref({})
const imgStyle = computed(() => (props.imageBox ? cropStyle(props.imageBox, props.size) : null))

let fx = null
let raf = 0
let loadedFor = ''
let reduceMotion = false

onMounted(() => {
  reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
})

async function ensureLoaded() {
  if (fx && loadedFor === props.image) return true
  ready.value = false
  try {
    fx = new SpriteFx(canvas.value)
    await fx.load(withBase(props.image), withBase('/assets/effects/PulseTexture.png'))
    loadedFor = props.image
    // Same on-screen size and place as the plain image so nothing jumps when an effect is switched on
    const box = props.imageBox
    if (box) {
      // k = screen pixels per picture pixel; the canvas holds the whole picture shrunk by fx.scale, plus padding
      const k = cropScale(box, props.size) / fx.scale
      const img = cropStyle(box, props.size)
      canvasStyle.value = {
        width: fx.W * k + 'px', height: fx.H * k + 'px',
        left: parseFloat(img.left) - fx.pad * k + 'px', top: parseFloat(img.top) - fx.pad * k + 'px', transform: 'none',
      }
    } else {
      const k = props.size / Math.max(fx.w, fx.h)
      canvasStyle.value = { width: fx.W * k + 'px', height: fx.H * k + 'px' }
    }
    ready.value = true
    return true
  } catch (e) {
    console.error(e)
    fx = null
    return false
  }
}

function frameFor(t) {
  const s = shiny.value ? shinyAt(t) : null
  return { theta: s ? s.theta : null, loc: s ? s.loc : null, pulse: pulsing.value ? pulseAt(t) : 0 }
}
// For people who prefer less motion: a single still picture instead of an animation
function stillFrame() {
  return { theta: shiny.value ? 244.83 : null, loc: null, pulse: pulsing.value ? 0.8 : 0 }
}

async function refresh() {
  cancelAnimationFrame(raf)
  if (!active.value || !props.image) return
  if (!(await ensureLoaded())) return
  if (!active.value) return
  if (reduceMotion) { fx.draw(stillFrame()); return }
  const start = performance.now()
  let last = 0
  const tick = (now) => {
    if (!active.value || !fx) return
    if (now - last >= 30) { last = now; fx.draw(frameFor((now - start) / 1000)) }
    raf = requestAnimationFrame(tick)
  }
  raf = requestAnimationFrame(tick)
}

watch([shiny, pulsing], refresh)
watch(() => [props.image, props.imageBox], () => { fx = null; loadedFor = ''; ready.value = false; refresh() })
onBeforeUnmount(() => cancelAnimationFrame(raf))
</script>

<template>
  <div class="pm-sprite">
    <div class="pm-fx-toggles" role="group" aria-label="Sprite effects">
      <button type="button" class="pm-fx" :aria-pressed="pulsing" :disabled="!image" @click="pulsing = !pulsing">Pulsing</button>
      <button type="button" class="pm-fx" :aria-pressed="shiny" :disabled="!image" @click="shiny = !shiny">Shiny</button>
    </div>
    <div class="pm-sprite-stage" :style="{ width: size + 'px', height: size + 'px' }">
      <img
        v-if="image && imageBox"
        class="pm-crop-img"
        :class="{ 'pm-sprite-hidden': active && ready }"
        :src="withBase(image)"
        :alt="name"
        :style="imgStyle"
      />
      <img
        v-else-if="image"
        class="pm-img"
        :class="{ 'pm-sprite-hidden': active && ready }"
        :src="withBase(image)"
        :alt="name"
        :width="size"
        :height="size"
      />
      <span v-else class="pm-img pm-img-empty" :style="{ width: size + 'px', height: size + 'px', fontSize: Math.round(size * 0.28) + 'px' }" aria-hidden="true">{{ number }}</span>
      <canvas v-show="active && ready" ref="canvas" class="pm-sprite-canvas" :style="canvasStyle" role="img" :aria-label="`${name} with effects`"></canvas>
    </div>
  </div>
</template>
