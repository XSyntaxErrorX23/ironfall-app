import test from 'node:test'
import assert from 'node:assert/strict'
import { Mission } from '../src/mission.js'

const idle = { x: 0, z: 0, turn: 0, look: 0 }
test('the movement stick preserves partial throttle and caps diagonal speed', () => {
  for (const [x, z, speed] of [
    [0.4, 0, 0.4],
    [0.3, 0.4, 0.5],
    [1, 1, 1],
  ]) {
    const g = new Mission()
    for (let i = 0; i < 90; i++) g.tick(1 / 90, { ...idle, x, z })
    assert.ok(Math.abs(g.player.vel.length() - speed * g.frame.speed) < 0.001)
  }
})
test('touch tracking acquires, cycles, reacquires after a kill and releases on manual aim', () => {
  const g = new Mission()
  const assist = { ...idle, assist: true }
  g.tick(1 / 90, assist)
  assert.equal(g.target, g.enemies[1])
  assert.ok(g.tracking)
  g.tick(1 / 90, { ...assist, cycle: true })
  assert.equal(g.target, g.enemies[2])
  g.damage(g.target, 1000)
  g.tick(1 / 90, assist)
  assert.ok(g.tracking && g.enemies.includes(g.target))
  g.tracking = false
  g.player.yaw = Math.PI
  g.tick(1 / 90, idle)
  assert.equal(g.target, null)
  assert.equal(g.tracking, false)
})
