import { Vector3 as V, MathUtils } from 'three'

export function createRival(pos, duel) {
  const hp = duel ? 1940 : 720
  return {
    pos: pos.setY(4.3),
    vel: new V(),
    rival: true,
    hp,
    max: hp,
    hit: 0,
    strain: 0,
    threshold: duel ? 228 : 180,
    stun: 0,
    phase: 'approach',
    timer: 1.1,
    cycle: 0,
    side: 1,
    fire: 0,
    aim: new V(),
    swing: 0,
    contact: false,
  }
}
export function changePhase(e, phase, time) {
  e.phase = phase
  e.timer = time
}

// Windups store a position, allowing the player to evade the committed attack.
// The same timers drive both the HUD warning and the animated pose.
export function updateRival(e, game, eye, dt, radius) {
  const { rank, tempo } = game.difficulty
  e.timer -= dt * (['rush', 'charge', 'windup'].includes(e.phase) ? 1 : tempo)
  e.fire = Math.max(0, e.fire - dt)
  e.swing = Math.max(0, e.swing - dt)
  const toward = eye.clone().sub(e.pos).setY(0)
  const range = toward.length()
  toward.normalize()
  const side = new V(-toward.z, 0, toward.x).multiplyScalar(e.side)
  const angry = e.hp < e.max * 0.45
  const speed = (angry ? 1.24 : 1) * (1 + rank * 0.09)
  const desired = new V()
  let height = 4.3
  if (e.stun) {
    changePhase(e, 'recover', 0.28)
    e.swing = 0
  } else if (e.phase === 'approach') {
    desired
      .copy(toward)
      .multiplyScalar(MathUtils.clamp(range - 24, -12, 20))
      .addScaledVector(side, 6)
    if (e.timer <= 0) changePhase(e, 'strafe', 1.5 / speed)
  } else if (e.phase === 'strafe') {
    desired
      .copy(side)
      .multiplyScalar(15 * speed)
      .addScaledVector(toward, MathUtils.clamp(range - 29, -13, 18))
    if (!e.fire) {
      game.suppress(e.pos, eye, 42, 6)
      e.fire = 0.5 / speed
    }
    if (e.timer <= 0) {
      if (e.cycle % 2 === 0 || range > 44) changePhase(e, 'rise', 0.84)
      else {
        changePhase(e, 'windup', 0.74 - rank * 0.08)
        e.aim.copy(eye)
        if (rank) e.aim.addScaledVector(game.player.vel.clone().clampLength(0, 25), 0.72)
        game.effect('warning', e.pos)
      }
      e.cycle++
    }
  } else if (e.phase === 'rise') {
    height = 16
    desired.copy(side).multiplyScalar(-13)
    if (e.timer <= 0) {
      changePhase(e, 'charge', 0.94 - rank * 0.12)
      e.aim.copy(eye)
      game.effect('warning', e.pos)
    }
  } else if (e.phase === 'charge') {
    height = 16
    if (e.timer <= 0) {
      for (const angle of [-0.18, 0, 0.18]) game.launch(e.pos, e.aim, 57, 14, angle)
      if (rank) game.suppress(e.pos, eye, 49, 9, rank === 2 ? [-0.1, 0, 0.1] : [0])
      changePhase(e, 'recover', 0.68)
      game.effect('volley', e.pos)
    }
  } else if (e.phase === 'windup') {
    if (e.timer <= 0) {
      e.contact = false
      changePhase(e, 'rush', MathUtils.clamp((e.aim.distanceTo(e.pos) - 4) / 79, 0.02, 0.6))
      e.vel.copy(e.aim).sub(e.pos).normalize().multiplyScalar(79)
      game.effect('dash', e.pos)
    }
  } else if (e.phase === 'rush') {
    if (e.pos.distanceTo(eye) < 7 && !e.contact) {
      e.contact = true
      if (!game.player.boost) game.hurt(16)
    }
    if (e.timer < 0.23 && !e.swing) e.swing = 0.36
    if (e.timer <= 0) {
      e.vel.multiplyScalar(0.13)
      changePhase(e, 'recover', 0.85)
    }
  } else if (e.timer <= 0) {
    e.side *= -1
    changePhase(e, 'approach', 0.73)
  }
  if (e.phase !== 'rush') {
    desired.y = MathUtils.clamp((height - e.pos.y) * 6, -22, 19)
    e.vel.lerp(desired, 1 - Math.exp(-dt * 10))
  }
  e.pos.addScaledVector(e.vel, dt)
  const y = MathUtils.clamp(e.pos.y, 4.3, 20)
  e.pos.y = 0
  e.pos.clampLength(0, radius - 3)
  e.pos.y = y
}
