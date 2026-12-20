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
// How the game treats each kind of picture (from the Shiny Maker's presets):
//  battle: front and back pictures, plain effect; icon: alpha cutoff 0.25;
//  overworld: walking sprites, alpha cutoff 0.1 and the shiny sparkles.
export const KINDS = {
  battle: { cutoff: null, sparkles: false },
  icon: { cutoff: 0.25, sparkles: false },
  overworld: { cutoff: 0.1, sparkles: true },
}
export function getFx(url, pulseUrl, kind = 'battle', sparkleUrl = null, seed = 1) {
  const key = `${kind}|${seed}|${url}`
  if (cache.has(key)) {
    const p = cache.get(key)
    cache.delete(key); cache.set(key, p) // most recently used goes to the end
    return p
  }
  const k = KINDS[kind] || KINDS.battle
  const p = (async () => {
    const fx = new SpriteFx(document.createElement('canvas'))
    await fx.load(url, pulseUrl, { cutoff: k.cutoff, sparkleUrl: k.sparkles ? sparkleUrl : null, seed })
    return fx
  })()
  p.catch(() => cache.delete(key))
  cache.set(key, p)
  while (cache.size > 40) cache.delete(cache.keys().next().value)
  return p
}
