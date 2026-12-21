// A number box's value as a whole number, or null when it's empty or not a number
export const num = (v) => (v === '' || v == null || Number.isNaN(Number(v)) ? null : Math.trunc(Number(v)))
// Same, keeping decimals
export const dec = (v) => (v === '' || v == null || Number.isNaN(Number(v)) ? null : Number(v))
export const STAT_ROWS = [['hp', 'HP'], ['atk', 'Attack'], ['def', 'Defense'], ['spd', 'Speed']]
// The EV each stat uses for the Min / Max / Custom choice
export const evsFor = (choice, custom) => Object.fromEntries(STAT_ROWS.map(([k]) => [k, choice === 'min' ? 0 : choice === 'max' ? 65535 : num(custom[k]) ?? 0]))
export const blank = () => ({ hp: '', atk: '', def: '', spd: '' })
