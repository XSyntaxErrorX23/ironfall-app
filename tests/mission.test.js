import test from 'node:test'
import assert from 'node:assert/strict'
import { Mission, radius } from '../src/mission.js'

const idle = { x: 0, z: 0, turn: 0, look: 0 }
function run(game, seconds, keys = {}) {
  for (let i = 0; i < seconds * 90; i++) game.tick(1 / 90, { ...idle, ...keys })
}
test('boost spends energy once, respects cooldown and recharges', () => {
  const g = new Mission()
  run(g, 0.2, { dash: true, z: 1 })
  assert.equal(g.player.energy, 76)
  assert.ok(g.player.pos.z < 17)
  run(g, 2)
  assert.equal(g.player.energy, 100)
})
test('lift and travel stay bounded, releasing thrust lands the unit', () => {
  const g = new Mission()
  run(g, 3.2, { lift: true, x: 1, z: -1 })
  assert.equal(g.player.pos.y, 19)
  run(g, 3, { z: -1 })
  assert.equal(g.player.pos.y, 0)
  assert.ok(Math.hypot(g.player.pos.x, g.player.pos.z) <= radius + 0.001)
})
test('turning away releases a lock, cycling recovers it, missiles track', () => {
  const g = new Mission()
  run(g, 0.1)
  assert.equal(g.target, g.enemies[1])
  g.player.yaw = Math.PI
  run(g, 0.1, { salvo: true })
  assert.equal(g.target, null)
  assert.equal(g.projectiles.length, 0)
  run(g, 0.01, { cycle: true, salvo: true })
  assert.equal(g.projectiles.length, 3)
  run(g, 1.5, { salvo: true })
  assert.equal(g.kills, 1)
  assert.ok(g.player.reload > 0)
})
test('stationary player takes damage and defeat stops the simulation', () => {
  const g = new Mission()
  run(g, 40)
  assert.equal(g.result, 'Unit lost')
  const t = g.time
  run(g, 2, { fire: true })
  assert.equal(g.time, t)
})
test('a player can win all waves using regular inputs', () => {
  const g = new Mission()
  for (let i = 0; i < 90 * 80 && !g.result; i++) {
    g.tick(1 / 90, { ...idle, x: 1, fire: true, salvo: true, cycle: !g.target })
  }
  assert.equal(g.result, 'Mission clear')
  assert.equal(g.kills, 12)
  assert.equal(g.wave, 3)
  assert.equal(g.projectiles.length, 0)
})

test('each workshop frame applies its armor, speed and quick boost', () => {
  for (const [name, hp, speed, boost] of [
    ['swift', 76, 25, 87],
    ['kestrel', 100, 19, 72],
    ['bastion', 144, 14, 58],
  ]) {
    const g = new Mission(undefined, name)
    assert.equal(g.player.hp, hp)
    run(g, 1, { x: 1 })
    assert.ok(Math.abs(g.player.vel.x - speed) < 0.01)
    run(g, 0.01, { dash: true, z: 1 })
    assert.equal(g.player.vel.z, -boost)
  }
})

function duel(effect) {
  return new Mission(effect, 'kestrel', true)
}

test('diagonal boost spends once and dive brakes against the ground', () => {
  const events = []
  const g = duel((t) => events.push(t))
  run(g, 0.19, { lift: true, dash: true, x: 1 })
  assert.ok(g.player.pos.y > 8 && g.player.pos.x > 8)
  assert.equal(g.player.energy, 76)
  run(g, 0.01, { dive: true })
  assert.ok(g.player.vel.y < 0)
  run(g, 0.26)
  assert.equal(g.player.pos.y, 0)
  assert.equal(g.player.dive, false)
  assert.ok(g.player.landing > 0)
  assert.equal(events.filter((t) => t === 'slam').length, 1)
})

test('blade closes the gap, strikes once and brakes before crossing the target', () => {
  for (const distance of [6, 12, 24, 37]) {
    const g = duel(),
      e = g.target
    e.pos.z = g.player.pos.z - distance
    run(g, 0.41, { blade: true })
    assert.equal(e.max - e.hp, distance <= 24 ? 116 : 0)
    assert.ok(g.player.pos.z > e.pos.z)
    assert.equal(g.player.energy, 84)
    assert.ok(g.player.blade > 0)
  }
})

test('charge releases once, respects cooldown and interrupts a rival windup', () => {
  const events = []
  const g = duel((t) => events.push(t)),
    e = g.target
  run(g, 1.1, { charge: true })
  assert.equal(e.hp, e.max)
  run(g, 0.01)
  assert.equal(e.max - e.hp, 158)
  run(g, 0.33, { charge: true })
  assert.equal(g.player.charge, 0)
  e.phase = 'charge'
  e.timer = 0.15
  g.damage(e, 12, 90)
  assert.ok(e.stun > 0)
  const before = e.hp
  g.damage(e, 100)
  assert.equal(before - e.hp, 165)
  run(g, 0.25)
  assert.ok(!events.includes('volley'))
  assert.equal(events.filter((t) => t === 'break').length, 1)
  run(g, 1.2)
  assert.equal(e.stun, 0)
  assert.equal(e.strain, 0)
})

test('the duel includes both rival attack patterns under sustained fire', () => {
  const g = duel(),
    phases = new Set()
  for (let i = 0; i < 90 * 40 && !g.result; i++) {
    phases.add(g.enemies[0].phase)
    g.tick(1 / 90, { ...idle, x: 1, fire: true, salvo: true })
  }
  for (const phase of ['charge', 'windup', 'rush']) assert.ok(phases.has(phase))
  assert.equal(g.result, 'Duel won')
  assert.equal(g.total, 1)
  assert.equal(g.kills, 1)
})

test('a committed rush can be dodged and only connects once', () => {
  for (const dodge of [true, false]) {
    const g = duel(),
      e = g.target
    e.phase = 'windup'
    e.timer = 0.18
    e.aim.copy(g.player.pos).setY(4.3)
    run(g, 0.01, { dash: dodge, x: 1 })
    run(g, 0.82)
    assert.equal(g.player.hp, dodge ? 100 : 84)
  }
})

test('a stationary pilot loses the duel without combat inputs', () => {
  const g = duel()
  run(g, 35)
  assert.equal(g.result, 'Unit lost')
})
