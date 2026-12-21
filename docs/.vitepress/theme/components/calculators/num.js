// A number box's value as a whole number, or null when it's empty or not a number
export const num = (v) => (v === '' || v == null || Number.isNaN(Number(v)) ? null : Math.trunc(Number(v)))
export const STAT_ROWS = [['hp', 'HP'], ['atk', 'ATK'], ['def', 'DEF'], ['spd', 'SPD']]
