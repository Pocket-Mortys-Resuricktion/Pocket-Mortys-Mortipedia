import { defineConfig } from 'vitepress'
import emotes from './lib/emotes.mjs'

// On GitHub the Action fills this in automatically. Locally it uses the placeholder.
const repo = process.env.GITHUB_REPOSITORY || 'YOUR-NAME/pm-wiki'
const branch = 'main'

export default defineConfig({
  title: 'Pocket Mortys Wiki',
  titleTemplate: ':title | Pocket Mortys Wiki',
  description: 'An archive of Pocket Mortys game data: stats, attacks, evolutions and spawns for every Morty.',
  // A project site lives at /repo-name/, so the deploy Action sets BASE. Locally it is just "/".
  base: process.env.BASE || '/',
  cleanUrls: true,

  markdown: {
    // :name: becomes an emote image from docs/public/assets/emotes/
    config(md) { md.use(emotes) },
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
      // Where players can download the game's pictures and other assets (the Asset Bundle Viewer)
      { text: 'Download the official assets', link: 'https://pocket-mortys-resuricktion.github.io/AssetBundleViewer/' },
    ],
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
    if (pageData.params?.name) {
      pageData.title = `#${String(pageData.params.number).padStart(3, '0')} ${pageData.params.name}`
    }
  },
})
