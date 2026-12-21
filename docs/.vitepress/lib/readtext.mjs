// Reads a text file people write by hand (guides, Morty notes).
// Some Windows editors save files as "Windows-1252" instead of UTF-8. Read as UTF-8, their curly quotes
// and apostrophes (’ “ ”) turn into � diamonds. So: read as UTF-8 when the file is valid UTF-8,
// otherwise read it as Windows-1252, which is what those editors use.
import fs from 'node:fs'

const utf8 = new TextDecoder('utf-8', { fatal: true })
const win1252 = new TextDecoder('windows-1252')

export function decodeText(buf) {
  let text
  try { text = utf8.decode(buf) } catch { text = win1252.decode(buf) }
  return text.replace(/^\uFEFF/, '') // drop a byte-order mark if the editor added one
}
export const readText = (file) => decodeText(fs.readFileSync(file))

// Vite plugin: loads every .md page this way, so a Windows-1252 guide shows the right characters
export function textEncodingPlugin() {
  return {
    name: 'pm-md-encoding',
    enforce: 'pre',
    load(id) {
      const file = id.split('?')[0]
      if (!file.endsWith('.md') || !fs.existsSync(file)) return null
      return readText(file)
    },
  }
}
