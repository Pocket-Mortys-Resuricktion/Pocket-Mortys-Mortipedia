// What the top-bar search finds on each page.
// VitePress's built-in search reads each page's markdown file. Morty pages are made from the game data
// by mortys/[id].paths.js, so they have no file of their own; for those this adds the Morty's number,
// name, type and rarity (and its notes) itself. Pages whose only heading comes from a Vue part (like
// All Mortys) are found by the title in their front matter.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { loadMortys } from './gamedata.mjs'
import { readText } from './readtext.mjs'

const docsDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const root = path.resolve(docsDir, '..')
let mortysBySlug = null
async function mortyFor(slug) {
  mortysBySlug ??= loadMortys().then((list) => new Map(list.map((m) => [m.slug, m])))
  return (await mortysBySlug).get(slug)
}

const clearHtml = (s) => s.replace(/<[^>]*>/g, '').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>')

// The same sections VitePress makes by default: one per heading that has an anchor link
const headingRegex = /<h(\d*).*?>(.*?<a.*? href="#.*?".*?>.*?<\/a>)<\/h\1>/gi
const headingContentRegex = /(.*?)<a.*? href="#(.*?)".*?>.*?<\/a>/i
function defaultSections(html) {
  const out = []
  const parts = html.split(headingRegex)
  parts.shift()
  let parents = []
  for (let i = 0; i < parts.length; i += 3) {
    const level = parseInt(parts[i]) - 1
    const h = headingContentRegex.exec(parts[i + 1])
    const title = clearHtml(h?.[1] ?? '').trim()
    const anchor = h?.[2] ?? ''
    const content = parts[i + 2]
    if (!title || !content) continue
    let titles = parents.slice(0, level)
    titles[level] = title
    titles = titles.filter(Boolean)
    out.push({ anchor, titles, text: clearHtml(content) })
    if (level === 0) parents = [title]
    else parents[level] = title
  }
  return out
}

export async function searchSections(file, html) {
  const rel = path.relative(docsDir, file).split(path.sep).join('/')
  const m = rel.match(/^mortys\/(.+)\.md$/)
  if (m && !fs.existsSync(file)) {
    const morty = await mortyFor(m[1])
    if (!morty) return []
    const num = String(morty.number)
    const notesFile = path.join(root, 'notes/mortys', `${morty.slug}.md`)
    const notes = fs.existsSync(notesFile) ? readText(notesFile).replace(/[#*_`>[\]()]/g, ' ') : ''
    return [{
      anchor: '',
      titles: ['Mortys', `#${num.padStart(3, '0')} ${morty.name}`],
      text: `${morty.name} ${num} ${num.padStart(3, '0')} ${morty.type} ${morty.rarity} ${notes}`,
    }]
  }
  const sections = defaultSections(html)
  if (sections.length || !fs.existsSync(file)) return sections
  // No heading in the markdown: use the front matter title, if the page has one
  const front = readText(file).match(/^---\r?\n([\s\S]*?)\r?\n---/)
  const title = front?.[1].match(/^title:\s*(.+)$/m)?.[1].trim().replace(/^['"]|['"]$/g, '')
  if (!title || /^layout:\s*home/m.test(front[1]) || rel === 'index.md') return []
  return [{ anchor: '', titles: [title], text: clearHtml(html) }]
}
