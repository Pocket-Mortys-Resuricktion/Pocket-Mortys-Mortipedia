// Draws the game's Shiny and Pulsing effects over a Morty front sprite, in the browser.
// The maths and timings come from the Shiny Maker tool (measured from the game):
//  - Shiny: the colours spin round the wheel once every 2.2 s, and a white diagonal band
//    sweeps from the bottom-right to the top-left between 0.18 s and 1.43 s.
//  - Pulsing: a green-tinted, glowing, outlined copy of the sprite fades in and out every 2.0 s.

export const SHINY_LOOP = 2.2
export const PULSE_LOOP = 2.0

const TINT = [0.490, 0.667, 0.341]            // pulse layer colour multiplier
const GLOW = [0.376, 0.725, 0.184]            // glow / outline colour
const GLOW_AMOUNT = 1.5
const OUTLINE_ALPHA = 0.584
const OUTLINE_FRACTION = 0.02                 // outline width as a share of the sprite's height
const BAND_WIDTH = 0.084
const BAND_START = 0.18
const BAND_SWEEP = 1.25
const MAX_SIDE = 420                          // sprites are shrunk to this for speed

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

  async load(spriteUrl, pulseTextureUrl) {
    const [sprite, pulseTex] = await Promise.all([loadImage(spriteUrl), loadImage(pulseTextureUrl)])
    const scale = Math.min(1, MAX_SIDE / Math.max(sprite.naturalWidth, sprite.naturalHeight))
    const w = Math.max(1, Math.round(sprite.naturalWidth * scale))
    const h = Math.max(1, Math.round(sprite.naturalHeight * scale))
    const d = Math.max(1, Math.round(h * OUTLINE_FRACTION))
    const pad = d + 2                                   // room for the pulse outline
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
  }

  // theta: hue turn in degrees (null = no shiny), loc: shine band position (null = none), pulse: 0..1 (0 = no pulsing)
  draw({ theta = null, loc = null, pulse = 0 }) {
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

    for (let p = 0, i = 0; p < n; p++, i += 4) {
      const al = A[p]
      const po = pulse > 0 && outline[p] && al < 1 ? (1 - al) * OUTLINE_ALPHA : 0
      if (al <= 0 && !po) { data[i] = data[i + 1] = data[i + 2] = data[i + 3] = 0; continue }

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
    this.ctx.putImageData(out, 0, 0)
  }
}
