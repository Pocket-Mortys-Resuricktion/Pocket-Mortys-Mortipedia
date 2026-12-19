// Turns :name: into an emote image in any markdown page.
// The image lives in docs/public/assets/emotes/ (for example male.png is written :male:).
// If no image has that name the text is left exactly as typed.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

export const emoteDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../public/assets/emotes')

// Map of lower-case emote name -> file name, e.g. "male" -> "male.png"
export function readEmotes() {
  const map = new Map()
  if (!fs.existsSync(emoteDir)) return map
  for (const file of fs.readdirSync(emoteDir)) {
    const m = file.match(/^(.+)\.(png|gif|webp|jpg|jpeg|svg)$/i)
    if (m) map.set(m[1].toLowerCase(), file)
  }
  return map
}

// The image path is written WITHOUT the site's base (for example /Pocket-Mortys-Mortipedia/).
// VitePress treats an <img> in a markdown page as a file to look up in docs/public/ and adds the
// base itself; writing the base here made it look for a file that doesn't exist, and the build failed.
export default function emotes(md) {
  md.core.ruler.push('pm_emotes', (state) => {
    let files = null
    for (const block of state.tokens) {
      if (block.type !== 'inline' || !block.children) continue
      const out = []
      for (const token of block.children) {
        if (token.type !== 'text' || !token.content.includes(':')) { out.push(token); continue }
        files ??= readEmotes()
        const text = token.content
        const re = /:([A-Za-z0-9_+-]{1,64}):/g
        let last = 0, match
        while ((match = re.exec(text))) {
          const file = files.get(match[1].toLowerCase())
          if (!file) { re.lastIndex = match.index + 1; continue }   // not an emote: let the next colon start a new try
          if (match.index > last) { const t = new state.Token('text', '', 0); t.content = text.slice(last, match.index); out.push(t) }
          const img = new state.Token('html_inline', '', 0)
          img.content = `<img class="pm-emote" src="/assets/emotes/${encodeURIComponent(file)}" alt=":${match[1]}:" title=":${match[1]}:" loading="lazy">`
          out.push(img)
          last = match.index + match[0].length
        }
        if (last === 0) { out.push(token); continue }
        if (last < text.length) { const t = new state.Token('text', '', 0); t.content = text.slice(last); out.push(t) }
      }
      block.children = out
    }
  })
}

// For Vue pages: the site path of an emote image, or null when no file has that name.
// Used for gender (male / female) and the Morty icons on the Morty list.
export function emotePath(name, files = readEmotes()) {
  const file = files.get(String(name).toLowerCase())
  return file ? `/assets/emotes/${encodeURIComponent(file)}` : null
}

// Finds a Morty's icon emote. The usual name is the 3-digit number plus the English name, with a final
// " Morty" dropped and spaces removed (e.g. 001Morty). Icon files sometimes keep punctuation
// (323MortyJr..png, 366Beth'sPet.png), so names are compared ignoring punctuation and capitals, and as a
// last resort any single emote whose name starts with the Morty's 3-digit number is used.
const alnum = (s) => s.toLowerCase().replace(/[^a-z0-9]/g, '')
export function findIcon(wanted, files = readEmotes()) {
  const exact = emotePath(wanted, files)
  if (exact) return exact
  const want = alnum(wanted)
  for (const [name, file] of files) if (alnum(name) === want) return `/assets/emotes/${encodeURIComponent(file)}`
  const num = wanted.slice(0, 3)
  const byNumber = [...files].filter(([name]) => name.startsWith(num) && !/\d/.test(name[3] || ''))
  return byNumber.length === 1 ? `/assets/emotes/${encodeURIComponent(byNumber[0][1])}` : null
}
