import test from 'node:test'
import assert from 'node:assert/strict'
import { Mission, origin } from '../src/mission.js'
import { restorePilot, assemble, purchase, settle, frames } from '../src/frames.js'

const idle = { x: 0, z: 0, turn: 0, look: 0 }
test('legacy hangars retain their loadout, invalid purchases and settings are ignored', () => {
  const pilot = restorePilot({
    frame: 'swift',
    parts: { arms: 'atlas', core: 'missing' },
    credits: -3,
    levels: { shell: 99, cell: -2 },
    difficulty: 'unknown',
  })
  assert.equal(pilot.difficulty, 'Veteran')
  assert.deepEqual(pilot.parts, { arms: 'swift', legs: 'swift', core: 'swift' })
  assert.equal(pilot.credits, 0)
  assert.equal(pilot.levels.shell, 3)
  assert.equal(pilot.levels.cell, 0)
  assert.ok(!purchase(pilot, 'atlas'))
  assert.ok(!purchase(pilot, 'bogus'))
})
test('a new frame unlocks its slots and a single active module modifies the deployed rig', () => {
  const p = restorePilot({ credits: 2000 })
  assert.ok(purchase(p, 'strix'))
  assert.ok(!purchase(p, 'strix'))
  assert.equal(p.credits, 1350)
  p.parts.arms = 'bastion'
  assert.ok(purchase(p, 'edge'))
  assert.equal(assemble(p).blade, 128)
  assert.ok(purchase(p, 'shell'))
  const restored = restorePilot(JSON.parse(JSON.stringify(p)))
  const g = new Mission(undefined, restored.frame, false, 0, restored)
  assert.equal(g.player.hp, 108)
  assert.equal(g.frame.blade, 116)
  assert.equal(g.frame.speed, 18)
  assert.equal(g.frame.boost, 89)
  assert.equal(g.difficulty.rank, 1)
  for (const k of Object.keys(frames)) assert.equal(assemble({ frame: k }).armor, frames[k].armor)
})
test('module upgrades stop at level three without charging again', () => {
  const p = restorePilot({ credits: 1200 })
  for (let i = 0; i < 3; i++) assert.ok(purchase(p, 'cell'))
  assert.equal(assemble(p).regen, 37)
  assert.ok(!purchase(p, 'cell'))
  assert.equal(p.credits, 150)
})
test('settlement credits completed sorties once, including salvage on a loss', () => {
  const p = restorePilot()
  const g = new Mission(undefined, 'kestrel', true, 0, p)
  assert.equal(settle(p, g), 0)
  g.damage(g.target, 5000)
  assert.equal(settle(p, g), 469)
  assert.equal(settle(p, g), 0)
  assert.equal(p.wins, 1)
  const loss = new Mission()
  loss.damage(loss.enemies[0], 1000)
  loss.hurt(200)
  assert.equal(settle(p, loss), 15)
  assert.equal(p.credits, 484)
  assert.equal(p.wins, 1)
})
test('predictable lateral movement draws leading shots and Ace also covers the current location', () => {
  for (const [difficulty, count] of [
    ['Standard', 1],
    ['Veteran', 1],
    ['Ace', 2],
  ]) {
    const g = new Mission(undefined, 'kestrel', true, 0, { difficulty })
    g.player.vel.x = 19
    g.suppress(g.target.pos, origin(g.player), 42, 6)
    assert.equal(g.projectiles.length, count)
    assert.equal(g.projectiles[0].vel.x > 0, difficulty !== 'Standard')
    if (count === 2) assert.equal(g.projectiles[1].vel.x, 0)
  }
})
test('Veteran punishes a constant circle in the duel and remains beatable with timed boosts', () => {
  for (const dodge of [true, false]) {
    const g = new Mission(undefined, 'kestrel', true, 0, { difficulty: 'Veteran' })
    for (let i = 0; i < 3600 && !g.result; i++) {
      const danger = g.projectiles.some(
        (b) =>
          !b.target &&
          b.pos.distanceTo(g.player.pos) < 14 &&
          b.vel.dot(g.player.pos.clone().sub(b.pos)) > 0,
      )
      const rush = g.target.phase === 'windup' && g.target.timer < 0.23
      g.tick(1 / 90, {
        ...idle,
        x: dodge && Math.floor(i / 85) % 2 === 0 ? -1 : 1,
        fire: true,
        salvo: true,
        dash: dodge && (danger || rush),
      })
    }
    assert.equal(g.result, dodge ? 'Duel won' : 'Unit lost')
  }
})
test('the blade freezes on confirmed contact once per swing and never on a miss', () => {
  for (const hit of [true, false]) {
    const events = []
    const g = new Mission((type) => events.push(type), 'kestrel', true)
    if (hit) g.target.pos.z = g.player.pos.z - 10
    for (let i = 0; i < 21; i++) g.tick(1 / 90, { ...idle, blade: i === 0 })
    assert.equal(events.filter((t) => t === 'blade').length, 1)
    assert.equal(events.filter((t) => t === 'cut').length, hit ? 1 : 0)
    assert.equal(g.hitStop > 0, hit)
    const time = g.time
    g.tick(1 / 90, idle)
    assert.equal(g.time === time, hit)
    for (let i = 0; i < 80; i++) g.tick(1 / 90, idle)
    assert.equal(g.cut, 0)
    assert.equal(g.target.max - g.target.hp, hit ? 116 : 0)
  }
})
