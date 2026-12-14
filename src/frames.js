// Each slot contributes armor, travel speed and boost speed to the assembled rig.
function frame(name, id, type, core, arms, legs, price = 0) {
  const stats = [core, arms, legs].reduce((sum, part) => sum.map((n, i) => n + part[i]), [0, 0, 0])
  return { name, id, type, core, arms, legs, price, armor: stats[0], speed: stats[1], boost: stats[2] }
}
export const frames = {
  swift: frame('Swift', 'LX-03', 'Light', [40, 6, 31], [14, 5, 13], [22, 14, 43]),
  kestrel: frame('Kestrel', 'VX-07', 'Balanced', [50, 4, 25], [20, 4, 11], [30, 11, 36]),
  bastion: frame('Bastion', 'HX-12', 'Heavy', [72, 3, 20], [32, 2, 8], [40, 9, 30]),
  strix: frame('Strix', 'SX-18', 'Interceptor', [44, 4, 34], [17, 4, 15], [24, 12, 47], 650),
  atlas: frame('Atlas', 'AX-24', 'Fortress', [79, 2, 19], [36, 2, 9], [47, 8, 26], 900),
}
export const slots = ['core', 'arms', 'legs']
export const difficulties = {
  Standard: { rank: 0, tempo: 1, power: 1, reward: 1 },
  Veteran: { rank: 1, tempo: 1.25, power: 1.25, reward: 1.4 },
  Ace: { rank: 2, tempo: 1.5, power: 1.55, reward: 1.8 },
}
export const modules = {
  edge: { name: 'Arc edge', bonus: '+12 blade damage' },
  cell: { name: 'Flux cell', bonus: '+4 energy/s' },
  shell: { name: 'Hull weave', bonus: '+8 armor' },
}
export function preset(key) {
  return { core: key, arms: key, legs: key }
}
export function assemble({ frame = 'kestrel', parts = preset(frame), levels = {}, module }) {
  const [armor, speed, boost] = slots.reduce(
    (sum, key) => sum.map((n, i) => n + frames[parts[key]][key][i]),
    [0, 0, 0],
  )
  const rank = (id) => (module === id ? levels[id] || 0 : 0)
  return {
    armor: armor + rank('shell') * 8,
    speed,
    boost,
    blade: 116 + rank('edge') * 12,
    regen: 25 + rank('cell') * 4,
  }
}
export function restorePilot(saved = {}) {
  const valid = (n) => (Number.isSafeInteger(n) && n >= 0 ? n : 0)
  const owned = Object.keys(frames).filter(
    (k) => !frames[k].price || (Array.isArray(saved.owned) && saved.owned.includes(k)),
  )
  const frame = owned.includes(saved.frame) ? saved.frame : 'kestrel'
  const parts = preset(frame)
  for (const k of slots) if (owned.includes(saved.parts?.[k])) parts[k] = saved.parts[k]
  const levels = {}
  for (const k of Object.keys(modules)) levels[k] = Math.min(3, valid(saved.levels?.[k]))
  return {
    frame: parts.core,
    parts,
    owned,
    credits: valid(saved.credits),
    wins: valid(saved.wins),
    levels,
    module: Object.hasOwn(levels, saved.module) && levels[saved.module] ? saved.module : '',
    difficulty: Object.hasOwn(difficulties, saved.difficulty) ? saved.difficulty : 'Veteran',
  }
}
export function price(pilot, id) {
  if (Object.hasOwn(frames, id)) return pilot.owned.includes(id) ? 0 : frames[id].price
  return Object.hasOwn(modules, id) ? [180, 330, 540, 0][pilot.levels[id]] : 0
}
export function purchase(pilot, id) {
  const cost = price(pilot, id)
  if (!cost || pilot.credits < cost) return false
  pilot.credits -= cost
  if (Object.hasOwn(frames, id)) {
    pilot.owned.push(id)
    pilot.frame = id
    pilot.parts = preset(id)
  } else {
    pilot.levels[id]++
    pilot.module = id
  }
  return true
}
export function settle(pilot, game) {
  if (!game.result || game.settled) return 0
  game.settled = true
  const won = game.result !== 'Unit lost'
  if (won) pilot.wins++
  const bounty = game.duel ? 320 : [300, 425, 460][game.contract]
  const credits = Math.round(((won ? bounty : 0) + game.kills * 15) * game.difficulty.reward)
  pilot.credits += credits
  return credits
}
