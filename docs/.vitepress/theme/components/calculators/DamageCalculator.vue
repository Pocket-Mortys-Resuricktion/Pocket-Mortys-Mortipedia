<script setup>
// Damage calculator. Maths: lib/calc.js (attackDamage), from the game's MortyDefs.ApplyDamage.
import { ref, computed, watch } from 'vue'
import { data as calc } from '../../../../data/calc.data.js'
import CalcMorty from './CalcMorty.vue'
import Emote from '../Emote.vue'
import InfoTip from '../InfoTip.vue'
import { typeEmote } from '../../lib/emoteNames.js'
import { attackDamage, NA_MULTIPLIERS, doesDamage, RAID_BOSS } from '../../lib/calc.js'
import { num, dec } from './num.js'

const attacker = ref(null)
const defender = ref(null)
const att = ref({ level: '', atk: '', def: '', hp: '' })
const dfd = ref({ level: '', def: '', hp: '' })
const buffs = ref({ atkStep: 0, crit: '', cmc: '', na: 0 })
const defStep = ref(0)
const defType = ref('Normal') // used when no defending Morty is picked
const TYPES = ['Normal', 'Rock', 'Paper', 'Scissors']
const raid = ref(false)
let beforeRaid = null
watch(raid, (on) => {
  if (on) { beforeRaid = { ...dfd.value }; dfd.value = { level: String(RAID_BOSS.level), def: String(RAID_BOSS.def), hp: String(RAID_BOSS.hp) } }
  else if (beforeRaid) { dfd.value = beforeRaid; beforeRaid = null }
})
const attackId = ref('')
const STEPS = [-6, -5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5, 6]
const stepLabel = (s) => (s > 0 ? `+${s}` : String(s))

// The attacker's own attacks first (by unlock level), then every attack
// Only attacks that do damage (including poison) are listed
const allAttacks = Object.entries(calc.attacks).map(([id, a]) => ({ id, ...a })).filter((a) => a.name && doesDamage(a)).sort((a, b) => a.name.localeCompare(b.name))
const ownAttacks = computed(() => (attacker.value ? (calc.mortyAttacks[attacker.value.number] || []).map(([id, lvl]) => ({ id, lvl, ...calc.attacks[id] })).filter((a) => a.name && doesDamage(a)) : []))
watch(attacker, () => { if (ownAttacks.value.length && !ownAttacks.value.some((a) => a.id === attackId.value)) attackId.value = ownAttacks.value[0].id })
const attack = computed(() => calc.attacks[attackId.value] || null)

// Attack search: the attacker's own attacks first, then the rest, filtered by name as you type
const attackQuery = ref('')
const attackOpen = ref(false)
const attackMatches = computed(() => {
  const q = attackQuery.value.trim().toLowerCase()
  const own = ownAttacks.value.map((a) => ({ ...a, own: true }))
  const ownIds = new Set(own.map((a) => a.id))
  const list = [...own, ...allAttacks.filter((a) => !ownIds.has(a.id))]
  return (q ? list.filter((a) => a.name.toLowerCase().includes(q)) : list).slice(0, 40)
})
function pickAttack(a) { attackId.value = a.id; attackQuery.value = ''; attackOpen.value = false }
function closeAttacks(e) { if (!e.relatedTarget?.closest?.('.pm-attack-list')) attackOpen.value = false }
const hitsSelf = computed(() => attack.value?.effects.some((e) => e.self && (e.kind === 'hit' || e.kind === 'absorb')))

const STAT_NAMES = { Attack: 'Attack', Defence: 'Defense', Speed: 'Speed', Accuracy: 'Accuracy', Evade: 'Evasion', Crit: 'Crit chance', Current_move_crit: 'Next attack crit', Next_attack: 'Next attack' }
// Share of the target's max HP, shown only when the HP box is filled in
const pctText = (p) => (p >= 1 ? p.toFixed(1) : p >= 0.01 ? p.toFixed(2) : p > 0 ? Number(p.toPrecision(2)).toString() : '0')
const pctOf = (n, hp) => (hp > 0 ? `(${pctText((n / hp) * 100)}% of HP)` : '')
function effectTitle(x) {
  if (x.kind === 'hit') return 'Hit'
  if (x.kind === 'absorb') return 'Absorb'
  if (x.kind === 'poison') return 'Poison'
  if (x.kind === 'paralyse') return 'Paralyze'
  if (x.kind === 'stat') return `${STAT_NAMES[x.stat] || x.stat} ${x.power > 0 ? '+' : ''}${x.power}`
  return x.kind
}

const hint = computed(() => {
  if (!attack.value) return 'Pick the attack to use.'
  if (num(att.value.level) == null || num(att.value.atk) == null) return "Enter the attacker's level and Attack stat."
  if (num(dfd.value.level) == null || !(num(dfd.value.def) > 0)) return "Enter the defender's level and Defense stat."
  return ''
})
const result = computed(() => {
  if (hint.value) return null
  const a = { level: num(att.value.level), atk: num(att.value.atk), def: num(att.value.def), hp: num(att.value.hp), type: attacker.value?.type || 'Normal', defStep: 0 }
  const dType = defender.value?.type || defType.value
  const d = { level: num(dfd.value.level), def: num(dfd.value.def), hp: num(dfd.value.hp), type: dType, defStep: defStep.value }
  return attackDamage(attack.value, a, d, { atkStep: buffs.value.atkStep, crit: dec(buffs.value.crit) || 0, cmc: dec(buffs.value.cmc) || 0, na: buffs.value.na })
})
const range = (a, b) => (a === b ? String(a) : `${a}-${b}`)
const fmt = (n) => n.toLocaleString('en-US')
function clear() {
  att.value = { level: '', atk: '', def: '', hp: '' }; dfd.value = { level: '', def: '', hp: '' }
  buffs.value = { atkStep: 0, crit: '', cmc: '', na: 0 }; defStep.value = 0
  attacker.value = null; defender.value = null; defType.value = 'Normal'; beforeRaid = null; raid.value = false
}
</script>

<template>
  <div class="pm-calc">
    <div class="pm-calc-split pm-calc-pair">
      <section class="pm-calc-box">
        <h2>Attacking Morty</h2>
        <CalcMorty v-model="attacker" />
        <p class="pm-muted pm-calc-msg">Picking a Morty is optional. It puts its own attacks at the top of the list.</p>
        <div class="pm-calc-row"><label class="pm-calc-label" for="dm-al">Level:</label><input id="dm-al" v-model="att.level" class="pm-input pm-calc-num" type="number" inputmode="numeric" min="1" max="100" /></div>
        <div class="pm-calc-row"><label class="pm-calc-label pm-with-emote" for="dm-aa"><Emote name="attackstat" />Attack:</label><input id="dm-aa" v-model="att.atk" class="pm-input pm-calc-num" type="number" inputmode="numeric" min="1" /></div>
        <div class="pm-calc-row">
          <label class="pm-calc-label pm-with-emote" for="dm-ab"><Emote name="buff" />Attack buff:</label>
          <select id="dm-ab" v-model.number="buffs.atkStep" class="pm-input pm-calc-num"><option v-for="s in STEPS" :key="s" :value="s">{{ stepLabel(s) }}</option></select>
        </div>
        <div class="pm-calc-row">
          <span class="pm-calc-label">Crit buff:</span>
          <span class="pm-calc-inputtip"><input v-model="buffs.crit" class="pm-input pm-calc-num" type="number" inputmode="decimal" step="any" aria-label="Crit buff" placeholder="0" />
            <InfoTip text="The total power of Crit buffs. Each point adds 1% to the crit chance, so a power of 10 adds 10%. This is a best guess: multiplayer crits are decided on the server, and its code isn't known."><span class="pm-calc-info" aria-hidden="true">ℹ</span><span class="pm-sr">About the Crit buff</span></InfoTip></span>
        </div>
        <div class="pm-calc-row">
          <span class="pm-calc-label">Next attack crit:</span>
          <span class="pm-calc-inputtip"><input v-model="buffs.cmc" class="pm-input pm-calc-num" type="number" inputmode="decimal" step="0.01" min="0" aria-label="Next attack crit buff" placeholder="0" />
            <InfoTip text="Added to the crit chance for the next attack only, so a power of 0.7 adds 70%."><span class="pm-calc-info" aria-hidden="true">ℹ</span><span class="pm-sr">About Next attack crit</span></InfoTip></span>
        </div>
        <div class="pm-calc-row">
          <span class="pm-calc-label">Next attack:</span>
          <span class="pm-calc-inputtip"><select v-model.number="buffs.na" class="pm-input" aria-label="Next attack stacks">
              <option v-for="(m, n) in NA_MULTIPLIERS" :key="n" :value="n">{{ n === 0 ? 'None' : `${n} stack${n > 1 ? 's' : ''}` }} (×{{ m }})</option>
            </select>
            <InfoTip text="How many stacks of Next attack the attacker has. Each point of a move's power is one stack, so a power 2 move adds 2. 1 stack doubles the next attack's damage, then 3x, 4x, 5x, 5.5x and 6x at 6 stacks. The buff is used up by that attack. This is a best guess."><span class="pm-calc-info" aria-hidden="true">ℹ</span><span class="pm-sr">About Next attack</span></InfoTip></span>
        </div>
        <template v-if="hitsSelf">
          <p class="pm-muted pm-calc-msg">This attack also hits the attacker, so that part uses the attacker's own Defense.</p>
          <div class="pm-calc-row"><label class="pm-calc-label pm-with-emote" for="dm-ad"><Emote name="defensestat" />Defense:</label><input id="dm-ad" v-model="att.def" class="pm-input pm-calc-num" type="number" inputmode="numeric" min="1" /></div>
          <div class="pm-calc-row"><label class="pm-calc-label pm-with-emote" for="dm-ah"><Emote name="hpstat" />HP:</label><input id="dm-ah" v-model="att.hp" class="pm-input pm-calc-num" type="number" inputmode="numeric" min="1" placeholder="optional" /></div>
        </template>
      </section>

      <section class="pm-calc-box">
        <h2>Defending Morty</h2>
        <label class="pm-calc-check"><input id="dm-raid" v-model="raid" type="checkbox" /> Raid boss
          <InfoTip :text="`Fills in a raid boss's HP (${RAID_BOSS.hp.toLocaleString('en-US')}) and Defense (${RAID_BOSS.def}) and locks them. The level starts at ${RAID_BOSS.level}, and you can change it.`"><span class="pm-calc-info" aria-hidden="true">ℹ</span><span class="pm-sr">About Raid boss</span></InfoTip></label>
        <CalcMorty v-model="defender" />
        <div v-if="!defender" class="pm-calc-row">
          <label class="pm-calc-label" for="dm-dt">Type:</label>
          <select id="dm-dt" v-model="defType" class="pm-input pm-calc-num"><option v-for="t in TYPES" :key="t" :value="t">{{ t }}</option></select>
        </div>
        <div class="pm-calc-row"><label class="pm-calc-label" for="dm-dl">Level:</label><input id="dm-dl" v-model="dfd.level" class="pm-input pm-calc-num" type="number" inputmode="numeric" min="1" max="100" /></div>
        <div class="pm-calc-row"><label class="pm-calc-label pm-with-emote" for="dm-dd"><Emote name="defensestat" />Defense:</label><input id="dm-dd" v-model="dfd.def" class="pm-input pm-calc-num" type="number" inputmode="numeric" min="1" :disabled="raid" /></div>
        <div class="pm-calc-row">
          <label class="pm-calc-label pm-with-emote" for="dm-db"><Emote name="buff" />Defense buff:</label>
          <select id="dm-db" v-model.number="defStep" class="pm-input pm-calc-num"><option v-for="s in STEPS" :key="s" :value="s">{{ stepLabel(s) }}</option></select>
        </div>
        <div class="pm-calc-row"><label class="pm-calc-label pm-with-emote" for="dm-dh"><Emote name="hpstat" />HP:</label><input id="dm-dh" v-model="dfd.hp" class="pm-input pm-calc-num" type="number" inputmode="numeric" min="1" placeholder="optional" :disabled="raid" /></div>
      </section>
    </div>

    <section class="pm-calc-box pm-calc-attackused">
      <h2>Attack used</h2>
      <div class="pm-calc-row">
        <label class="pm-calc-label" for="dm-atk">Attack:</label>
        <div class="pm-attack-search">
          <input id="dm-atk" v-model="attackQuery" class="pm-input" type="search" autocomplete="off" role="combobox" aria-autocomplete="list" aria-controls="dm-atk-list" :aria-expanded="attackOpen && attackMatches.length > 0" :placeholder="attack ? `${attack.name} (type to search)` : 'Search attacks'"
            @focus="attackOpen = true" @input="attackOpen = true" @blur="closeAttacks" @keydown.escape="attackOpen = false" @keydown.enter.prevent="attackMatches[0] && pickAttack(attackMatches[0])" />
          <ul v-if="attackOpen && attackMatches.length" id="dm-atk-list" class="pm-attack-list" role="listbox" aria-label="Attacks">
            <li v-for="a in attackMatches" :key="a.id" role="option" :aria-selected="a.id === attackId">
              <button type="button" class="pm-with-emote" :data-id="a.id" @mousedown.prevent @click="pickAttack(a)" @blur="closeAttacks"><Emote :name="typeEmote(a.type)" />{{ a.name }}<span v-if="a.own" class="pm-muted">&nbsp;level {{ a.lvl }}</span></button>
            </li>
          </ul>
          <p v-if="attack" class="pm-calc-msg">Using <strong>{{ attack.name }}</strong></p>
        </div>
      </div>
      <p class="pm-muted pm-calc-msg">Only attacks that do damage are listed, including ones that poison.</p>
      <div class="pm-calc-actions"><button type="button" class="pm-btn" @click="clear">Clear</button></div>
    </section>

    <section class="pm-calc-results" aria-live="polite">
      <p v-if="hint" class="pm-calc-box pm-muted">{{ hint }}</p>
      <template v-else>
        <div class="pm-calc-totals">
          <div class="pm-calc-box pm-calc-embed">
            <h3>Total damage to enemy</h3>
            <dl class="pm-calc-kv">
              <dt>Min damage</dt><dd>{{ fmt(result.total.min) }}<span class="pm-muted pm-calc-pct">{{ pctOf(result.total.min, num(dfd.hp)) }}</span></dd>
              <dt>Max damage</dt><dd>{{ fmt(result.total.max) }}<span class="pm-muted pm-calc-pct">{{ pctOf(result.total.max, num(dfd.hp)) }}</span></dd>
              <dt>Min damage (critical)</dt><dd>{{ fmt(result.total.critMin) }}<span class="pm-muted pm-calc-pct">{{ pctOf(result.total.critMin, num(dfd.hp)) }}</span></dd>
              <dt>Max damage (critical)</dt><dd>{{ fmt(result.total.critMax) }}<span class="pm-muted pm-calc-pct">{{ pctOf(result.total.critMax, num(dfd.hp)) }}</span></dd>
              <dt>Crit chance</dt><dd>{{ Math.round(result.critChance * 100) }}%</dd>
            </dl>
          </div>
          <div v-if="hitsSelf || result.totalSelf.max" class="pm-calc-box pm-calc-embed">
            <h3>Total damage to self</h3>
            <dl class="pm-calc-kv">
              <dt>Min damage</dt><dd>{{ fmt(result.totalSelf.min) }}<span class="pm-muted pm-calc-pct">{{ pctOf(result.totalSelf.min, num(att.hp)) }}</span></dd>
              <dt>Max damage</dt><dd>{{ fmt(result.totalSelf.max) }}<span class="pm-muted pm-calc-pct">{{ pctOf(result.totalSelf.max, num(att.hp)) }}</span></dd>
            </dl>
            <p class="pm-muted pm-calc-note">A Morty never lands a critical hit on itself.</p>
          </div>
        </div>
        <div class="pm-calc-effects">
          <div v-for="(x, i) in result.actions" :key="i" class="pm-calc-box pm-calc-effect">
            <h3>Effect {{ i + 1 }}: {{ effectTitle(x) }}</h3>
            <dl class="pm-calc-kv">
              <dt>Type</dt><dd class="pm-with-emote"><Emote :name="typeEmote(attack.type)" />{{ attack.type }}</dd>
              <dt>Target</dt><dd>{{ x.self ? 'Self' : 'Enemy' }}</dd>
              <template v-if="x.kind === 'hit' || x.kind === 'absorb'"><dt>Power</dt><dd>{{ x.power }}</dd></template>
              <dt>Accuracy</dt><dd>{{ Math.round(x.accuracy * 100) }}%</dd>
              <template v-if="x.missing"><dt>Damage</dt><dd class="pm-muted">Enter the attacker's Defense</dd></template>
              <template v-else-if="x.min != null">
                <dt>Min damage</dt><dd>{{ fmt(x.min) }}</dd>
                <dt>Max damage</dt><dd>{{ fmt(x.max) }}</dd>
                <template v-if="x.critMin != null"><dt>Min damage (critical)</dt><dd>{{ fmt(x.critMin) }}</dd><dt>Max damage (critical)</dt><dd>{{ fmt(x.critMax) }}</dd></template>
                <template v-if="x.healMin != null"><dt>Heals</dt><dd>{{ range(x.healMin, x.healMax) }}</dd></template>
              </template>
              <template v-else-if="x.kind === 'poison'"><dt>Damage</dt><dd v-if="x.needHp" class="pm-muted">Enter the {{ x.self ? "attacker's" : "defender's" }} HP</dd><dd v-else>{{ fmt(x.poison) }} at the end of the turn</dd></template>
              <template v-if="i < result.actions.length - 1"><dt>Continue on miss</dt><dd>{{ x.stops ? 'No' : 'Yes' }}</dd></template>
            </dl>
          </div>
        </div>
        <p class="pm-muted pm-calc-note">Damage is a range because each hit is multiplied by a random 0.85 to 1. The totals count every effect as landing, plus one turn of poison. Poison takes a tenth of the target's max HP, rounded up, at the end of each turn. A crit counts the attacker's level as 1.75 times higher. Campaign also gives your own Mortys extra damage and defense based on badges, which this calculator leaves out.</p>
      </template>
    </section>
  </div>
</template>
