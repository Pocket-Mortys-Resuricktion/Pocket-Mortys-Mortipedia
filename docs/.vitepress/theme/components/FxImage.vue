<script setup>
// A picture that can show the Shiny and Pulsing effects (switched on in MortySprite.vue).
// With a box (see lib/crop.js) the empty edges are cropped off; without one the whole picture fits the square.
import { ref, computed, watch, onMounted, onBeforeUnmount } from 'vue'
import { withBase } from 'vitepress'
import { cropStyle, cropScale } from '../lib/crop.js'
import { fxActive, frameAt, onFxFrame, getFx } from '../lib/fxState.js'

const props = defineProps({
  src: { type: String, required: true },
  box: Object,
  size: { type: Number, default: 64 },
  alt: { type: String, default: '' },
  kind: { type: String, default: 'battle' }, // battle, icon or overworld (see lib/fxState.js)
  seed: { type: Number, default: 1 },         // which overworld sparkles, so side-by-side sprites differ
})

const canvas = ref(null)
const ready = ref(false)
const canvasStyle = ref({})
const imgStyle = computed(() => (props.box ? cropStyle(props.box, props.size) : null))
let fx = null
let loadedFor = ''
let stop = null
let lastT = 0

async function prepare() {
  const url = withBase(props.src)
  if (fx && loadedFor === url + props.kind) return
  // While the next walking frame is prepared the previous effect frame stays on screen, so the
  // animation doesn't flash between the plain and the shiny picture.
  try {
    const f = await getFx(url, withBase('/assets/effects/PulseTexture.png'), props.kind, withBase('/assets/effects/Sparkle.png'), props.seed)
    if (withBase(props.src) !== url) return // the picture changed while it was loading
    fx = f
    loadedFor = url + props.kind
    // Line the effect canvas up exactly with the plain picture underneath it
    const natW = fx.w / fx.scale, natH = fx.h / fx.scale
    const box = props.box || { w: natW, h: natH, x: 0, y: 0, cw: natW, ch: natH }
    const k = cropScale(box, props.size) / fx.scale
    const img = cropStyle(box, props.size)
    canvas.value.width = fx.W
    canvas.value.height = fx.H
    canvasStyle.value = {
      width: fx.W * k + 'px', height: fx.H * k + 'px',
      left: parseFloat(img.left) - fx.pad * k + 'px', top: parseFloat(img.top) - fx.pad * k + 'px',
    }
    ready.value = true
    draw(lastT)
  } catch (e) {
    console.error(e)
    ready.value = false
  }
}

function draw(t) {
  lastT = t
  if (!fx || !ready.value || !canvas.value || loadedFor !== withBase(props.src) + props.kind) return
  fx.draw({ ...frameAt(t), sparkleT: t })
  const ctx = canvas.value.getContext('2d')
  ctx.clearRect(0, 0, fx.W, fx.H)
  ctx.drawImage(fx.canvas, 0, 0)
}

async function update() {
  if (!fxActive.value) { stop?.(); stop = null; return }
  await prepare()
  if (fxActive.value && !stop) stop = onFxFrame(draw)
}
watch(fxActive, update)
watch(() => props.src, update)
onMounted(update)
onBeforeUnmount(() => stop?.())
</script>

<template>
  <span class="pm-fx-img" :style="{ width: size + 'px', height: size + 'px' }">
    <img
      :src="withBase(src)"
      :alt="alt"
      :class="[box ? 'pm-fx-crop' : 'pm-fx-fit', { 'pm-sprite-hidden': fxActive && ready }]"
      :style="imgStyle"
    />
    <canvas v-show="fxActive && ready" ref="canvas" class="pm-fx-canvas" :style="canvasStyle" aria-hidden="true"></canvas>
  </span>
</template>
