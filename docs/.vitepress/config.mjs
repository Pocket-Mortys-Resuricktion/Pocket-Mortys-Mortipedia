import { defineConfig } from 'vitepress'
import emotes from './lib/emotes.mjs'
import { readGuides, guideEmotePlugin, guideFilesPlugin, copyGuideFiles } from './lib/guides.mjs'
import { searchSections } from './lib/search.mjs'
import { textEncodingPlugin, readText } from './lib/readtext.mjs'

// On GitHub the Action fills this in automatically. Locally it uses the placeholder.
const repo = process.env.GITHUB_REPOSITORY || 'YOUR-NAME/pm-wiki'
const branch = 'main'
const base = process.env.BASE || '/'
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

// Knowledge & Guides menu, built from the .md files in docs/guides/ (see lib/guides.mjs).
// Menu text can hold HTML, so an emote from a page's first line is shown as a small picture.
// That picture is not resolved by Vite, so its path needs the base written in.
const guides = readGuides()
const guideItems = guides.map((g) => ({
  text: (g.emote ? `<img class="pm-emote pm-nav-emote" src="${base}assets/emotes/${encodeURIComponent(g.emote)}" alt="">` : '') + esc(g.name),
  link: `/guides/${encodeURIComponent(g.base)}`,
}))
// The FAQ guide the home page links to: docs/guides/FAQ.md (capitals don't matter). Until it exists,
// the home page shows the FAQ card as "coming soon".
const faq = guides.find((g) => g.name.toLowerCase() === 'faq')
// The calculators, used by the top-bar menu and the home page
const calculators = [
  { text: 'IV calculator', link: '/calculators/iv' },
  { text: 'Stat calculator', link: '/calculators/stats' },
  { text: 'XP calculator', link: '/calculators/xp' },
  { text: 'Disobedience calculator', link: '/calculators/disobedience' },
  { text: 'EV calculator', link: '/calculators/ev' },
  { text: 'Damage calculator', link: '/calculators/damage' },
]
// Opens GitHub's "new file" page inside docs/guides/, with a file name ready to change
const addGuideLink = `https://github.com/${repo}/new/${branch}/docs/guides?filename=New_page.md`

export default defineConfig({
  title: 'Pocket Mortys Wiki',
  titleTemplate: ':title | Pocket Mortys Wiki',
  description: 'An archive of Pocket Mortys game data: stats, attacks, evolutions and spawns for every Morty.',
  // A project site lives at /repo-name/, so the deploy Action sets BASE. Locally it is just "/".
  base,
  cleanUrls: true,

  // Guides and notes saved by Windows editors as Windows-1252 still show ’ “ ” correctly (lib/readtext.mjs)
  vite: { plugins: [textEncodingPlugin(), guideFilesPlugin()] },
  // pictures, videos and files kept in docs/guides/ next to the guides
  buildEnd: (site) => copyGuideFiles(site.outDir),

  markdown: {
    // :name: becomes an emote image from docs/public/assets/emotes/
    config(md) { md.use(guideEmotePlugin); md.use(emotes) },
  },

  appearance: true,

  themeConfig: {
    repo,
    branch,
    // The top-bar dropdown menus. Add new sections here when new pages exist.
    nav: [
      {
        text: 'Database',
        items: [{ text: 'Mortys', link: '/mortys/' }],
      },
      {
        text: 'Calculators',
        items: calculators,
      },
      {
        text: 'Knowledge &amp; Guides',
        items: [
          ...guideItems,
          // The small "Add new page" button at the bottom of the menu
          { items: [{ text: '<span class="pm-nav-add">+ Add new page</span>', link: addGuideLink }] },
        ],
      },
      // Where players can download the game's pictures and other assets (the Asset Bundle Viewer)
      { text: 'Download the official assets', link: 'https://pocket-mortys-resuricktion.github.io/AssetBundleViewer/' },
    ],
    // Search box in the top bar. It finds every page (guides, calculators...) and every Morty
    // by name, number, type or rarity. Morty pages are made from the game data, so lib/search.mjs
    // adds them to the search itself.
    search: {
      provider: 'local',
      options: {
        translations: { button: { buttonText: 'Search', buttonAriaLabel: 'Search pages and Mortys' } },
        miniSearch: { _splitIntoSections: searchSections },
        // Same as the default, but reads the page file the way lib/readtext.mjs does
        _render(src, env, md) {
          const text = env.path ? readText(env.path) : src
          const html = md.render(text, env)
          return env.frontmatter?.search === false ? '' : html
        },
      },
    },
    calculators,
    faqLink: faq ? `/guides/${encodeURIComponent(faq.base)}` : null,
    socialLinks: [
      { icon: 'github', link: `https://github.com/${repo}` },
      { icon: 'discord', link: 'https://discord.gg/tNHZ2fAFFm', ariaLabel: 'Discord' },
    ],
    // Set to true once the attack database pages (/attacks/<name>) exist; until then the button
    // in each attack's description box shows "coming soon" and can't be pressed.
    attackPages: false,
    // Shown at the bottom of every page
    footer: { message: 'An archive of Pocket Mortys game data. Multiplayer shut down in April 2026.' },
  },

  // Gives every generated Morty page its own browser-tab title.
  transformPageData(pageData) {
    // A guide's browser-tab title is its file name, with underscores as spaces
    if (pageData.relativePath.startsWith('guides/')) {
      pageData.title = pageData.relativePath.slice(7).replace(/\.md$/i, '').replace(/_/g, ' ')
    }
    if (pageData.params?.name) {
      pageData.title = `#${String(pageData.params.number).padStart(3, '0')} ${pageData.params.name}`
    }
  },
})
