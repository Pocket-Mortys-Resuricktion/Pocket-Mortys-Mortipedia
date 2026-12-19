<script setup>
// Something you can tap, or point the mouse at, to see a short explanation.
// The box is placed with position: fixed so tables that scroll sideways can't cut it off.
import { ref, onBeforeUnmount, useId } from 'vue'

const props = defineProps({ text: { type: String, required: true } })
const open = ref(false)
const id = useId()
const btn = ref(null)
const pos = ref({})
let byClick = false

function place() {
  const r = btn.value.getBoundingClientRect()
  const width = Math.min(260, window.innerWidth - 16)
  pos.value = {
    width: width + 'px',
    left: Math.max(8, Math.min(r.left, window.innerWidth - width - 8)) + 'px',
    top: r.bottom + 6 + 'px',
  }
}
function show(fromClick) {
  place()
  open.value = true
  window.addEventListener('scroll', hide, { passive: true, capture: true })
  window.addEventListener('resize', hide)
  if (fromClick) byClick = true
}
function hide() {
  open.value = false
  byClick = false
  window.removeEventListener('scroll', hide, { capture: true })
  window.removeEventListener('resize', hide)
}
function toggle() { open.value && byClick ? hide() : show(true) }
onBeforeUnmount(hide)
</script>

<template>
  <span class="pm-tip" @mouseenter="show(false)" @mouseleave="!byClick && hide()">
    <button ref="btn" type="button" class="pm-tip-btn" :aria-expanded="open" :aria-describedby="open ? id : undefined"
      @click.stop="toggle" @blur="hide" @keydown.esc="hide"><slot /></button>
    <span v-if="open" :id="id" class="pm-tip-box" role="tooltip" :style="pos">{{ props.text }}</span>
  </span>
</template>
