// Knowledge & Guides pages: every .md file in docs/guides/ is one page.
// The file name is the name in the top-bar menu, with underscores turned into spaces
// (How_to_get_shinies.md -> "How to get shinies").
// If the first line of the file has an emote (:name:, see emotes.mjs), the first one is shown next to the
// name in the menu and is taken out of the page itself.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { readEmotes } from './emotes.mjs'
import { readText } from './readtext.mjs'

export const guidesDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../guides')
const EMOTE_RE = /:([A-Za-z0-9_+-]{1,64}):/g

// The page text after any front matter block (--- ... ---), so "first line" means the first line people wrote
function splitFrontmatter(src) {
  const m = src.match(/^---\r?\n[\s\S]*?\r?\n---[ \t]*(\r?\n|$)/)
  return m ? [m[0], src.slice(m[0].length)] : ['', src]
}

// The first emote on the page's first line that has an image, or null: { name, file, token }
export function firstLineEmote(src, files = readEmotes()) {
  const body = splitFrontmatter(src)[1]
  const first = body.split(/\r?\n/, 1)[0] || ''
  for (const m of first.matchAll(EMOTE_RE)) {
    const file = files.get(m[1].toLowerCase())
    if (file) return { name: m[1], file, token: m[0] }
  }
  return null
}

// The page text with that emote removed from its first line. A first line that held only the emote is
// removed too, so the page doesn't start with an empty line.
export function stripFirstLineEmote(src, files = readEmotes()) {
  const hit = firstLineEmote(src, files)
  if (!hit) return src
  const [front, body] = splitFrontmatter(src)
  const nl = body.search(/\r?\n/)
  const first = nl === -1 ? body : body.slice(0, nl)
  const rest = nl === -1 ? '' : body.slice(nl)
  const cleaned = first.replace(hit.token, '').replace(/\s{2,}/g, ' ').replace(/^(#+)\s*$/, '').trimEnd()
  const fixedFirst = cleaned.replace(/^(#+)(\S)/, '$1 $2') // "# :x: Title" -> "# Title", never "#Title"
  return front + (fixedFirst.trim() ? fixedFirst + rest : rest.replace(/^\r?\n/, ''))
}

export const guideName = (file) => file.replace(/\.md$/i, '').replace(/_/g, ' ').trim()

// All guide pages, sorted by name: { file, base, name, emote }
export function readGuides() {
  if (!fs.existsSync(guidesDir)) return []
  const files = readEmotes()
  return fs.readdirSync(guidesDir)
    .filter((f) => /\.md$/i.test(f) && !f.startsWith('.'))
    .map((f) => {
      const src = readText(path.join(guidesDir, f))
      const hit = firstLineEmote(src, files)
      return { file: f, base: f.replace(/\.md$/i, ''), name: guideName(f), emote: hit ? hit.file : null }
    })
    .sort((a, b) => a.name.localeCompare(b.name, 'en', { numeric: true }))
}

const isGuide = (env) => ((env && env.relativePath) || '').replace(/\\/g, '/').startsWith('guides/')

// Guide pages: takes out the first-line emote, and makes them safe for anyone to edit.
// VitePress turns every page into a Vue template, so in a normal page a stray "<Morty name>" counts as
// an HTML tag that never closes and stops the whole build, and "{{ }}" runs as code. In guides:
//  - HTML written in the page is shown as plain text (so "<Morty name>" shows exactly as typed), and
//  - the page is wrapped in v-pre, so Vue leaves "{{ }}" alone.
// Emotes still work, because they are added after this step.
export function guideEmotePlugin(md) {
  md.core.ruler.before('normalize', 'pm_guide_emote', (state) => {
    if (isGuide(state.env)) state.src = stripFirstLineEmote(state.src)
  })
  md.core.ruler.push('pm_guide_plain_html', (state) => {
    if (!isGuide(state.env)) return
    const asText = (t) => { t.type = 'text'; t.tag = ''; t.content = t.content.replace(/\n$/, '') }
    for (const t of state.tokens) {
      if (t.type === 'html_block') { t.type = 'paragraph_open'; t.tag = 'p'; const txt = new state.Token('inline', '', 0); txt.content = t.content; txt.children = [Object.assign(new state.Token('text', '', 0), { content: t.content.trim() })]; t._pmText = txt }
      if (t.type === 'inline' && t.children) for (const c of t.children) if (c.type === 'html_inline') asText(c)
    }
    // an HTML block becomes a paragraph of plain text
    const out = []
    for (const t of state.tokens) {
      if (t._pmText) { out.push(t, t._pmText, new state.Token('paragraph_close', 'p', -1)); delete t._pmText }
      else out.push(t)
    }
    const open = new state.Token('html_block', '', 0); open.content = '<div v-pre>\n'
    const close = new state.Token('html_block', '', 0); close.content = '</div>\n'
    state.tokens = [open, ...out, close]
  })
}
