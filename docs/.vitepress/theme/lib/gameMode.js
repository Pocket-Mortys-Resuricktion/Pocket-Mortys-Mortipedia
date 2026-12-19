// Which game mode the Morty pages show: 'campaign' (the default) or 'multiplayer'.
// One shared value, so every part of a page switches together, and the choice is
// saved in the browser (localStorage) so the next Morty page opens the same way.
import { ref, watch } from 'vue'

const KEY = 'pm-game-mode'
export const MODES = ['campaign', 'multiplayer']
const mode = ref('campaign')
let restored = false

// Call from onMounted only. The page is first built on the server in Campaign mode;
// switching before the browser has taken over the page would make Vue warn that the
// page does not match.
export function restoreGameMode() {
  if (restored) return
  restored = true
  try {
    const saved = localStorage.getItem(KEY)
    if (MODES.includes(saved)) mode.value = saved   // ignore anything else stored under the key
  } catch { /* storage blocked (private mode): just use the default */ }
  watch(mode, (v) => { try { localStorage.setItem(KEY, v) } catch { /* not saved, still works */ } })
}

export const useGameMode = () => mode
