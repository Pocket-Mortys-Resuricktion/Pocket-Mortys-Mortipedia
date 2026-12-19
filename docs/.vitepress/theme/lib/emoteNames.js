// Emote names the site looks for. Add an image with one of these names to
// docs/public/assets/emotes/ and it appears; capitals don't matter.
import { data as emotes } from '../../../data/emotes.data.js'

export const emoteSrc = (name) => (name ? emotes[String(name).toLowerCase()] || null : null)
export const hasEmote = (name) => !!emoteSrc(name)

export const rarityEmote = (rarity) => `${rarity}star`          // CommonStar, RareStar, EpicStar, ExoticStar
export const typeEmote = (type) => `${type}type`                 // normaltype, rocktype, papertype, scissorstype
export const dimensionEmote = (name) => name.toLowerCase().replace(/[^a-z0-9]/g, '') // mortyland, plumbuboprime51b...
export const STAT_EMOTES = { hp: 'hpstat', atk: 'attackstat', def: 'defensestat', spd: 'speedstat' }
