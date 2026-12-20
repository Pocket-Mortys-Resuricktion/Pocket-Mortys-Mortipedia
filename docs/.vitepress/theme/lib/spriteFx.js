// Draws the game's Shiny and Pulsing effects over a Morty sprite, in the browser.
// The maths and timings come from the Shiny Maker tool (pmshinyeffectcreator.html, measured from the game):
//  - Shiny: the colours spin round the wheel once every 2.2 s, and a white diagonal band
//    sweeps from the bottom-right to the top-left between 0.18 s and 1.43 s.
//  - Pulsing: a green-tinted, glowing, outlined copy of the sprite fades in and out every 2.0 s.
//  - The game treats pictures differently: battle sprites (front/back) get the plain effect, icons use an
//    alpha cutoff of 0.25, and overworld (walking) sprites use a cutoff of 0.1 plus the shiny sparkles.

export const SHINY_LOOP = 2.2
export const PULSE_LOOP = 2.0

const TINT = [0.490, 0.667, 0.341]            // pulse layer colour multiplier
const GLOW = [0.376, 0.725, 0.184]            // glow / outline colour
const GLOW_AMOUNT = 1.5
const OUTLINE_ALPHA = 0.584
const OUTLINE_TEXELS = 9.54                   // pulse outline: _OutlineWidth 0.0477 x 200 texels of the original picture
const BAND_WIDTH = 0.084
const BAND_START = 0.18
const BAND_SWEEP = 1.25
const MAX_SIDE = 420                          // sprites are shrunk to this for speed

// Overworld shiny sparkles (the game's particle system): one at a time, a new one every 1 s that lives 1 s,
// no fade. Measured as a share of the sprite's height: it appears 27% up from the feet, up to 30% left or
// right of the middle, is 28-62% of the height in size, rises 10-20% a second (the game measured 0-6%; raised so the rise shows), keeps one random angle, and is
// tinted somewhere between #FFFCC4 and white.
const SPARK = { every: 1, life: 1, x: 50, spreadX: 30, y: 27, sizeMin: 28, sizeMax: 62, speedMin: 10, speedMax: 20 }
// Seeded random per (seed, sparkle number, channel), so each sparkle keeps its own size and angle
function rnd(seed, i, c) {
  let x = (Math.imul(seed * 7919 + 17, 0x9e3779b1) ^ Math.imul(i + 1, 0x85ebca6b) ^ Math.imul(c + 3, 0xc2b2ae35)) >>> 0
  x ^= x >>> 16; x = Math.imul(x, 0x7feb352d); x ^= x >>> 15; x = Math.imul(x, 0x846ca68b); x ^= x >>> 16
  return (x >>> 0) / 4294967296
}

// What the shiny effect looks like t seconds in: { theta: hue turn in degrees, loc: band position or null }
export function shinyAt(t) {
  const s = ((t % SHINY_LOOP) + SHINY_LOOP) % SHINY_LOOP
  const k = (s - BAND_START) / BAND_SWEEP
  return { theta: (s / SHINY_LOOP) * 360, loc: k >= 0 && k <= 1 ? 1 - k : null }
}
// Pulse strength 0..1 (goes up and down in a straight line)
export function pulseAt(t) {
  const x = (((t / PULSE_LOOP) % 1) + 1) % 1
  return 1 - Math.abs(2 * x - 1)
}

const toFloats = (data) => {
  const f = new Float32Array(data.length)
  for (let i = 0; i < f.length; i++) f[i] = data[i] / 255
  return f
}
const loadImage = (url) => new Promise((resolve, reject) => {
  const img = new Image()
  img.onload = () => resolve(img)
  img.onerror = () => reject(new Error(`Could not load ${url}`))
  img.src = url
})

export class SpriteFx {
  constructor(canvas) {
    this.canvas = canvas
    this.ctx = canvas.getContext('2d')
  }

  // options: cutoff (alpha below it is see-through while an effect shows; null = none),
  // sparkleUrl (draw overworld shiny sparkles with this texture), seed (which sparkles)
  async load(spriteUrl, pulseTextureUrl, { cutoff = null, sparkleUrl = null, seed = 1 } = {}) {
    const [sprite, pulseTex, sparkle] = await Promise.all([
      loadImage(spriteUrl), loadImage(pulseTextureUrl), sparkleUrl ? loadImage(sparkleUrl) : null,
    ])
    const scale = Math.min(1, MAX_SIDE / Math.max(sprite.naturalWidth, sprite.naturalHeight))
    const w = Math.max(1, Math.round(sprite.naturalWidth * scale))
    const h = Math.max(1, Math.round(sprite.naturalHeight * scale))
    const d = Math.max(1, Math.round(OUTLINE_TEXELS * scale))
    let pad = d + 2                                     // room for the pulse outline
    if (sparkle) {
      // room for sparkles that reach past the sprite's edges (same sums as the Shiny Maker's auto padding)
      const u = h / 100, half = SPARK.sizeMax * u * 0.71
      const cx = (SPARK.x / 100) * w, cy = h - (SPARK.y / 100) * h
      pad = Math.max(pad,
        Math.ceil(half - (cx - SPARK.spreadX * u)) + 1, Math.ceil(cx + SPARK.spreadX * u + half - w) + 1,
        Math.ceil(half + SPARK.speedMax * u * SPARK.life - cy) + 1, Math.ceil(cy + half - h) + 1)
    }
    this.cutoff = cutoff
    this.seed = seed
    const W = w + pad * 2, H = h + pad * 2
    this.w = w; this.h = h; this.W = W; this.H = H
    this.scale = scale; this.pad = pad              // used to line the canvas up with a cropped picture
    this.canvas.width = W
    this.canvas.height = H

    const work = document.createElement('canvas')
    work.width = W; work.height = H
    const wctx = work.getContext('2d', { willReadFrequently: true })
    wctx.drawImage(sprite, pad, pad, w, h)
    const px = wctx.getImageData(0, 0, W, H).data
    const n = W * H
    this.R = new Float32Array(n); this.G = new Float32Array(n); this.B = new Float32Array(n); this.A = new Float32Array(n)
    for (let p = 0, i = 0; p < n; p++, i += 4) {
      this.R[p] = px[i] / 255; this.G[p] = px[i + 1] / 255; this.B[p] = px[i + 2] / 255; this.A[p] = px[i + 3] / 255
    }

    // The game's glow texture is stretched over the sprite's rectangle
    wctx.clearRect(0, 0, W, H)
    wctx.drawImage(pulseTex, pad, pad, w, h)
    this.tex = toFloats(wctx.getImageData(0, 0, W, H).data)

    // Outline: a pixel is outlined if the sprite's alpha, sampled d pixels away in 4 directions, adds up to >= 0.05
    const A = this.A
    const at = (x, y) => (x < 0 || y < 0 || x >= W || y >= H ? 0 : A[y * W + x])
    this.outline = new Uint8Array(n)
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        const sum = at(x + d, y) + at(x - d, y) + at(x, y + d) + at(x, y - d)
        this.outline[y * W + x] = Math.min(1, sum) >= 0.05 ? 1 : 0
      }
    }

    // Position of each pixel along the shine's diagonal (0 = top-left, 1 = bottom-right of the sprite)
    this.q = new Float32Array(n)
    for (let y = 0; y < H; y++) {
      const v = (y - pad + 0.5) / h - 0.5
      for (let x = 0; x < W; x++) {
        const u = (x - pad + 0.5) / w - 0.5
        this.q[y * W + x] = 0.5 + (u + v) / 2
      }
    }
    this.out = this.ctx.createImageData(W, H)

    // Sparkle texture as floats, for drawing sparkles pixel by pixel
    this.spark = null
    if (sparkle) {
      const c = document.createElement('canvas')
      c.width = sparkle.naturalWidth; c.height = sparkle.naturalHeight
      const cx2 = c.getContext('2d', { willReadFrequently: true })
      cx2.drawImage(sparkle, 0, 0)
      this.spark = { w: c.width, h: c.height, t: toFloats(cx2.getImageData(0, 0, c.width, c.height).data) }
    }
  }

  // Draws the overworld sparkle that is alive at time t (seconds) onto the output pixels
  drawSparkles(data, t) {
    const { W, H, w, h, pad, spark, seed } = this
    const idx = Math.floor(t / SPARK.every), age = t - idx * SPARK.every
    if (age < 0 || age >= SPARK.life) return
    const u = h / 100
    const size = (SPARK.sizeMin + (SPARK.sizeMax - SPARK.sizeMin) * rnd(seed, idx, 0)) * u
    const speed = (SPARK.speedMin + (SPARK.speedMax - SPARK.speedMin) * rnd(seed, idx, 1)) * u
    const cx = pad + (SPARK.x / 100) * w + (rnd(seed, idx, 2) * 2 - 1) * SPARK.spreadX * u
    const cy = pad + h - (SPARK.y / 100) * h - speed * age
    const rot = rnd(seed, idx, 4) * 2 * Math.PI
    const mix = rnd(seed, idx, 5)                        // 0 = #FFFCC4 (cream), 1 = white
    const col = [1, 1 - (3 / 255) * (1 - mix), 1 - (59 / 255) * (1 - mix)]
    if (size < 0.5) return
    const sx = size * (spark.w / Math.max(spark.w, spark.h)), sy = size * (spark.h / Math.max(spark.w, spark.h))
    const cs = Math.cos(rot), sn = Math.sin(rot), half = size * 0.71
    const x0 = Math.max(0, Math.floor(cx - half)), x1 = Math.min(W - 1, Math.ceil(cx + half))
    const y0 = Math.max(0, Math.floor(cy - half)), y1 = Math.min(H - 1, Math.ceil(cy + half))
    const tw = spark.w, th = spark.h, T = spark.t
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const dx = x + 0.5 - cx, dy = y + 0.5 - cy
      const uu = (dx * cs + dy * sn) / sx + 0.5, vv = (-dx * sn + dy * cs) / sy + 0.5
      if (uu < 0 || vv < 0 || uu >= 1 || vv >= 1) continue
      const fx = uu * tw - 0.5, fy = vv * th - 0.5, ix = Math.floor(fx), iy = Math.floor(fy), ax = fx - ix, ay = fy - iy
      let sr = 0, sg = 0, sb = 0, sa = 0
      for (let k = 0; k < 4; k++) {                      // bilinear sample of the sparkle texture
        const xx = Math.min(tw - 1, Math.max(0, ix + (k & 1))), yy = Math.min(th - 1, Math.max(0, iy + (k >> 1)))
        const wt = ((k & 1) ? ax : 1 - ax) * ((k >> 1) ? ay : 1 - ay), ti = (yy * tw + xx) * 4, ta = T[ti + 3] * wt
        sr += T[ti] * ta; sg += T[ti + 1] * ta; sb += T[ti + 2] * ta; sa += ta
      }
      if (sa <= 0) continue
      const pi = (y * W + x) * 4, da = data[pi + 3] / 255, oa = sa + da * (1 - sa)   // alpha-blended "over"
      const fr = (sr / sa) * col[0] * 255, fg = (sg / sa) * col[1] * 255, fb = (sb / sa) * col[2] * 255
      data[pi] = (fr * sa + data[pi] * da * (1 - sa)) / oa
      data[pi + 1] = (fg * sa + data[pi + 1] * da * (1 - sa)) / oa
      data[pi + 2] = (fb * sa + data[pi + 2] * da * (1 - sa)) / oa
      data[pi + 3] = oa * 255
    }
  }

  // theta: hue turn in degrees (null = no shiny), loc: shine band position (null = none), pulse: 0..1 (0 = no pulsing)
  // sparkleT: seconds on the shared clock, for overworld sparkles (null = no sparkles)
  draw({ theta = null, loc = null, pulse = 0, sparkleT = null }) {
    const { W, H, R, G, B, A, tex, outline, q, out } = this
    const data = out.data
    const n = W * H

    let m = null
    if (theta !== null) {
      const a = (theta * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a)
      m = [.299 + .701 * c + .168 * s, .587 - .587 * c + .330 * s, .114 - .114 * c - .497 * s,
           .299 - .299 * c - .328 * s, .587 + .413 * c + .035 * s, .114 - .114 * c + .292 * s,
           .299 - .300 * c + 1.25 * s, .587 - .588 * c - 1.05 * s, .114 + .886 * c - .203 * s]
    }
    const gcol = [GLOW[0] * GLOW_AMOUNT, GLOW[1] * GLOW_AMOUNT, GLOW[2] * GLOW_AMOUNT]
    // Icons and overworld sprites use an alpha cutoff in the shiny material (shader: clip(a - cutoff - 0.01))
    const cut = theta !== null && this.cutoff != null ? this.cutoff + 0.01 : -1

    for (let p = 0, i = 0; p < n; p++, i += 4) {
      let al = A[p]
      const po = pulse > 0 && outline[p] && al < 1 ? (1 - al) * OUTLINE_ALPHA : 0
      if ((al <= 0 || al < cut) && !po) { data[i] = data[i + 1] = data[i + 2] = data[i + 3] = 0; continue }
      if (al < cut) al = 0

      let r = R[p], g = G[p], b = B[p]
      if (m) {
        const r0 = r, g0 = g, b0 = b
        r = m[0] * r0 + m[1] * g0 + m[2] * b0
        g = m[3] * r0 + m[4] * g0 + m[5] * b0
        b = m[6] * r0 + m[7] * g0 + m[8] * b0
      }

      let outA = al
      if (pulse > 0) {
        let pr = r * TINT[0], pg = g * TINT[1], pb = b * TINT[2]
        const ga = tex[i + 3] * al
        pr += tex[i] * ga * gcol[0]; pg += tex[i + 1] * ga * gcol[1]; pb += tex[i + 2] * ga * gcol[2]
        let pa = al
        if (po) {
          const k = po / Math.max(1e-6, al + po)
          pr += (GLOW[0] - pr) * k; pg += (GLOW[1] - pg) * k; pb += (GLOW[2] - pb) * k
          pa = Math.min(1, al + po)
        }
        const fa = pa * pulse, ba = al * (1 - fa), oa = fa + ba
        if (oa > 0) { r = (pr * fa + r * ba) / oa; g = (pg * fa + g * ba) / oa; b = (pb * fa + b * ba) / oa }
        outA = oa
      }

      if (loc !== null && al > 0) {
        const x = 1 - Math.abs(q[p] - loc) / BAND_WIDTH
        if (x > 0) { const k = x * al; r += k; g += k; b += k }
      }
      data[i] = r * 255; data[i + 1] = g * 255; data[i + 2] = b * 255; data[i + 3] = outA * 255
    }
    if (this.spark && sparkleT !== null && theta !== null) this.drawSparkles(data, sparkleT)
    this.ctx.putImageData(out, 0, 0)
  }
}
