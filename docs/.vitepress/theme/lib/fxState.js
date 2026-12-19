// Shared Shiny / Pulsing state for one Morty page. Every picture that can show the effects
// (front, back, icon, walking sprites) reads the same switches and the same clock, so they all
// shimmer and pulse in time with each other.
import { ref, computed, watch } from 'vue'
import { SpriteFx, shinyAt, pulseAt } from './spriteFx.js'

export const shiny = ref(false)
export const pulsing = ref(false)
export const fxActive = computed(() => shiny.value || pulsing.value)

const reduceMotion = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

// What the effects look like t seconds in. People who prefer less motion get one still picture.
export function frameAt(t) {
  if (reduceMotion()) return { theta: shiny.value ? 244.83 : null, loc: null, pulse: pulsing.value ? 0.8 : 0 }
  const s = shiny.value ? shinyAt(t) : null
  return { theta: s ? s.theta : null, loc: s ? s.loc : null, pulse: pulsing.value ? pulseAt(t) : 0 }
}

// One animation loop for the whole page, about 33 frames a second
const listeners = new Set()
let raf = 0, start = 0, last = 0
function tick(now) {
  if (!listeners.size || !fxActive.value) { raf = 0; return }
  if (now - last >= 30) {
    last = now
    const t = (now - start) / 1000
    for (const fn of listeners) fn(t)
  }
  raf = requestAnimationFrame(tick)
}
function run() {
  if (typeof window === 'undefined' || raf || !listeners.size || !fxActive.value) return
  start = performance.now()
  raf = requestAnimationFrame(tick)
}
export function onFxFrame(fn) {
  listeners.add(fn)
  run()
  return () => listeners.delete(fn)
}
watch([shiny, pulsing], run)

// Preparing a picture for the effects takes a moment, so each prepared picture is kept for reuse
// (the walking animation flips between the same few frames). Only the 40 most recent are kept.
const cache = new Map()
export function getFx(url, pulseUrl) {
  if (cache.has(url)) {
    const p = cache.get(url)
    cache.delete(url); cache.set(url, p) // most recently used goes to the end
    return p
  }
  const p = (async () => {
    const fx = new SpriteFx(document.createElement('canvas'))
    await fx.load(url, pulseUrl)
    return fx
  })()
  p.catch(() => cache.delete(url))
  cache.set(url, p)
  while (cache.size > 40) cache.delete(cache.keys().next().value)
  return p
}
