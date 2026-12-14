import test from 'node:test'
import assert from 'node:assert/strict'
import { Mission, origin } from '../src/mission.js'
import { obstruction, updatePulses, contracts } from '../src/district.js'

const idle = { x: 0, z: 0, turn: 0, look: 0 }
const city = () => new Mission(undefined, 'kestrel', false, 1)
const dock = () => new Mission(undefined, 'kestrel', false, 2)

test('cover stops movement, a boost levels the depot and a retry rebuilds it', () => {
  const g = city(),
    p = g.player
  const site = g.sites.find((s) => s.pos.x === 18 && s.pos.z === 24)
  p.pos.set(0, 0, 24)
  for (let i = 0; i < 100; i++) g.move(1 / 90, { ...idle, x: 1 })
  assert.ok(p.pos.x <= site.bounds.min.x - 1.79)
  assert.equal(site.hp, site.max)
  for (let i = 0; i < 17; i++) g.move(1 / 90, { ...idle, x: 1, dash: i === 0 })
  assert.equal(site.hp, 0)
  assert.equal(g.demolished, 1)
  assert.ok(p.pos.x > site.pos.x)
  assert.ok(city().sites.every((s) => s.hp === s.max))
})

test('landing on a roof supports the frame, diving through it removes cover', () => {
  const g = city(),
    site = g.sites.find((s) => s.kind === 'depot')
  g.player.pos.copy(site.pos).setY(site.h + 3)
  for (let i = 0; i < 90; i++) g.move(1 / 90, idle)
  assert.equal(g.player.pos.y, site.h)
  assert.ok(g.player.onRoof)
  for (let i = 0; i < 40; i++) g.move(1 / 90, { ...idle, dive: i === 0 })
  assert.equal(g.player.pos.y, 0)
  assert.equal(site.hp, 0)
})

test('cover intercepts incoming shots and breaks before damage reaches a target behind it', () => {
  const g = city(),
    e = g.target
  g.player.pos.set(0, 0, 24)
  e.pos.set(29, 4.3, 24)
  const blocker = obstruction(g.sites, origin(g.player), e.pos)
  assert.equal(blocker.site.kind, 'depot')
  g.launch(e.pos, origin(g.player), 30, 8)
  for (let i = 0; i < 100; i++) g.advanceProjectiles(1 / 90)
  assert.equal(g.player.hp, 100)
  assert.equal(blocker.site.hp, 26)
  g.trace('pulse', e.pos, e, 158)
  assert.equal(e.hp, e.max)
  assert.equal(blocker.site.hp, 0)
  g.trace('shot', e.pos, e, 10)
  assert.equal(e.hp, e.max - 10)
  assert.equal(obstruction(g.sites, origin(g.player), e.pos), null)
})

test('a shockwave hits once on the ground and can be cleared by ascending', () => {
  for (const y of [0, 7]) {
    const g = city()
    g.player.pos.y = y
    g.pulses = [{ pos: g.player.pos.clone().setZ(35), r: 1, hit: false }]
    for (let i = 0; i < 540; i++) updatePulses(g, 1 / 90)
    assert.equal(g.player.hp, y ? 100 : 83)
    assert.equal(g.pulses.length, 0)
  }
})

test('Seraph fixes the danger zones in advance and exposes its core after impact', () => {
  for (const escape of [true, false]) {
    const g = dock(),
      boss = g.target
    g.enemies = [boss]
    boss.fire = 100
    for (let i = 0; i < 215; i++) g.tick(1 / 90, idle)
    assert.equal(boss.phase, 'strike')
    assert.equal(boss.marks.length, 6)
    const center = boss.marks[0].clone()
    if (escape) g.player.pos.z += 40
    assert.equal(boss.marks[0].z, center.z)
    for (let i = 0; i < 190; i++) g.tick(1 / 90, idle)
    assert.equal(g.player.hp, escape ? 100 : 78)
    assert.equal(boss.phase, 'exposed')
    g.damage(boss, 100)
    assert.equal(boss.max - boss.hp, 160)
  }
})

for (const id of [1, 2])
  test(contracts[id].title + ' is winnable with all three frames', () => {
    for (const frame of ['swift', 'kestrel', 'bastion']) {
      const g = new Mission(undefined, frame, false, id)
      const kinds = new Set()
      for (let i = 0; i < 5400 && !g.result; i++) {
        for (const e of g.enemies) kinds.add(e.kind)
        g.tick(1 / 90, { ...idle, x: 1, fire: true, salvo: true, cycle: !g.tracking })
      }
      assert.ok(kinds.has(id === 1 ? 'Colossus' : 'Seraph'))
      assert.equal(g.result, 'Mission clear')
      assert.equal(g.kills, g.total)
      assert.equal(g.projectiles.length, 0)
    }
  })
