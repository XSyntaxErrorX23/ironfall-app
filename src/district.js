import { Vector3 as V, Box3, Ray, MathUtils } from 'three'

export const contracts = [
  {
    title: 'Dust Breach',
    summary: 'Defend the refinery against three waves of drones and their leader, Vesper.',
    waves: [3, 4, 5],
    radius: 88,
  },
  {
    title: 'Neon Siege',
    summary: 'Clear the factory district and take down the Colossus walker. Jump over its shockwaves.',
    waves: [3, 1],
    radius: 144,
  },
  {
    title: 'Sky Break',
    summary: 'Destroy Seraph and its two escorts above the shipyard. Escape the marked strike zones.',
    waves: [3],
    radius: 166,
  },
]

export function structures(id) {
  const sites = []
  const add = (x, z, w, d, h, kind) => {
    const pos = new V(x, h * 0.5, z),
      bounds = new Box3().setFromCenterAndSize(pos, new V(w, h, d))
    const hp = kind === 'tower' ? 110 : kind === 'silo' ? 70 : 50
    sites.push({ pos, bounds, w, d, h, kind, hp, max: hp })
  }
  if (id === 1) {
    for (const s of [-1, 1]) {
      for (const x of [34, 81, 117])
        for (const z of [-96, -48, 0, 48, 96]) {
          if (Math.hypot(x, z) > 134) continue
          const tower = (x > 40 && z !== 0) || (z === -48 && x === 34)
          if (tower) add(x * s, z, 22, 25, 25 + (Math.abs(x * 7 + z * s * 3) % 36), 'tower')
          else add(x * s, z, 16, 16, 15, 'silo')
        }
      for (const z of [-70, 24, 77]) add(18 * s, z, 13, 8, 8, 'depot')
      add(s * 59, 26, 12, 13, 9, 'depot')
    }
  } else if (id === 2) {
    for (const s of [-1, 1]) {
      for (let i = -3; i <= 3; i++) {
        add(s * (i % 2 === 0 ? 37 : 58), i * 36, 22, 13, 9, 'depot')
        if (Math.abs(i) < 3) add(s * 101, i * 48, 21, 21, 17, 'silo')
      }
      add(19 * s, 4, 13, 10, 8, 'depot')
      add(16 * s, 98, 14, 12, 11, 'depot')
    }
  }
  return sites
}

// Combat and camera occlusion use the same finite segment query.
const ray = new Ray(),
  point = new V()
export function obstruction(sites, a, b) {
  if (!sites.length) return null
  ray.origin.copy(a)
  ray.direction.subVectors(b, a)
  let distance = ray.direction.lengthSq(),
    result = null
  if (distance < 1e-8) return null
  ray.direction.normalize()
  for (const site of sites) {
    if (site.hp <= 0) continue
    if (site.bounds.containsPoint(a)) return { site, point: a.clone() }
    if (!ray.intersectBox(site.bounds, point)) continue
    const d = point.distanceToSquared(a)
    if (d <= distance) {
      result = { site, point: point.clone() }
      distance = d
    }
  }
  return result
}
export function damageSite(game, site, damage, at) {
  if (site.hp <= 0) return
  site.hp = Math.max(0, site.hp - damage)
  if (!site.hp) {
    game.demolished++
    game.effect('burst', site.pos)
    game.effect('shatter', new V(site.pos.x, 2, site.pos.z))
  } else game.effect('impact', at)
}

export function collide(game, pos, vel, feet, padding, ram) {
  for (const site of game.sites) {
    if (site.hp <= 0 || feet >= site.h) continue
    const dx = pos.x - site.pos.x,
      dz = pos.z - site.pos.z
    const x = site.w / 2 + padding - Math.abs(dx),
      z = site.d / 2 + padding - Math.abs(dz)
    if (x <= 0 || z <= 0) continue
    if (ram) {
      damageSite(game, site, site.max, pos)
    } else if (x < z) {
      pos.x += x * (Math.sign(dx) || 1)
      vel.x = 0
    } else {
      pos.z += z * (Math.sign(dz) || 1)
      vel.z = 0
    }
  }
}

function unit(kind, x, y, z, hp, side) {
  const boss = kind === 'Colossus' || kind === 'Seraph'
  return {
    kind,
    pos: new V(x, y, z),
    vel: new V(),
    hp,
    max: hp,
    side,
    boss,
    threshold: boss ? 310 : 118,
    hit: 0,
    stun: 0,
    strain: 0,
    fire: 1.7 + side * 0.36,
    cycle: 0,
    phase: 'advance',
    timer: 2.3,
    marks: [],
  }
}

export function districtWave(game) {
  if (game.contract === 2) {
    game.enemies.push(
      unit('Seraph', 0, 21, -24, 2020, 0),
      unit('Skimmer', -26, 10, 26, 162, -1),
      unit('Skimmer', 26, 10, 26, 162, 1),
    )
  } else if (game.wave === 1) {
    game.enemies.push(
      unit('Warden', 0, 4.3, 1, 288, 0),
      unit('Skimmer', -29, 11, 23, 172, -1),
      unit('Skimmer', 29, 11, 23, 172, 1),
    )
  } else {
    const p = game.player.pos
    const boss = unit('Colossus', 0, 9, p.z > 0 ? -26 : 26, 1850, 0)
    game.enemies.push(boss)
    collide(game, boss.pos, boss.vel, 0, 12, true)
    const pArmor = game.player.hp
    game.player.hp = Math.min(game.frame.armor, pArmor + 30)
    game.repaired = game.player.hp - pArmor
  }
  game.tracking = true
  game.target = game.enemies[0]
  const delta = game.target.pos.clone().sub(game.player.pos)
  game.player.yaw = Math.atan2(delta.x, -delta.z)
  game.player.pitch = Math.atan2(delta.y - 4.3, Math.hypot(delta.x, delta.z))
}

function setPhase(e, phase, duration) {
  e.phase = phase
  e.timer = duration
}
function bossAttack(game, e, eye, dt) {
  const airborne = e.kind === 'Seraph',
    critical = e.hp < e.max * 0.5
  const { rank, tempo } = game.difficulty
  e.timer -= dt * (e.phase === 'advance' || e.phase === 'exposed' ? tempo : 1)
  if (e.phase === 'advance') {
    if (e.fire <= 0) {
      game.suppress(e.pos, eye, 44, 8, rank && critical ? [-0.115, 0, 0.115] : [0])
      e.fire = critical ? 0.79 : 1.1
    }
    if (e.timer <= 0) {
      game.effect('warning', e.pos)
      if (e.cycle++ % 2) {
        e.aim = eye.clone()
        setPhase(e, 'barrage', 1)
      } else if (airborne) {
        e.marks = [eye.clone().setY(0.2)]
        const count = critical ? 8 : 5
        for (let j = 0; j < count; j++) {
          const angle = (j * Math.PI * 2) / count + game.time
          e.marks.push(e.marks[0].clone().add(new V(Math.sin(angle) * 22, 0, Math.cos(angle) * 22)))
        }
        setPhase(e, 'strike', 1.65 - rank * 0.23)
      } else setPhase(e, 'quake', 1.05)
    }
    return
  }
  if (e.timer > 0) return
  if (e.phase === 'barrage') {
    for (let i = -3; i <= 3; i++) game.launch(e.pos, e.aim, 59, 14, i * 0.122)
    game.effect('volley', e.pos)
    if (rank) game.suppress(e.pos, eye, 53, 10, [-0.14, 0, 0.14])
    setPhase(e, 'exposed', 1.9)
  } else if (e.phase === 'quake') {
    game.pulses.push({ pos: e.pos.clone().setY(0.34), r: 1, hit: false })
    game.effect('quake', e.pos)
    if (rank === 2) game.suppress(e.pos, eye, 40, 8)
    setPhase(e, 'exposed', 2.1)
  } else if (e.phase === 'strike') {
    game.effect('skyfall', e.pos)
    const hits = e.marks.some((p) => Math.hypot(p.x - eye.x, p.z - eye.z) < 10)
    if (hits && !game.player.boost) game.hurt(22)
    for (const mark of e.marks) {
      game.effect('burst', mark)
      for (const site of game.sites) {
        if (site.hp > 0 && site.bounds.distanceToPoint(mark) < 10) damageSite(game, site, site.max, mark)
      }
    }
    setPhase(e, 'impact', 0.34)
  } else if (e.phase === 'impact') {
    e.marks = []
    setPhase(e, 'exposed', 1.7)
  } else {
    e.fire = 0.2
    setPhase(e, 'advance', critical ? 1.55 : 2.5)
  }
}
export function updatePulses(game, dt) {
  const p = game.player
  for (const pulse of game.pulses) {
    const start = pulse.r
    pulse.r += dt * 43
    const d = Math.hypot(p.pos.x - pulse.pos.x, p.pos.z - pulse.pos.z)
    if (!pulse.hit && d >= start - 1.4 && d < pulse.r + 1.4) {
      pulse.hit = true
      if (p.pos.y < 3.6 && !p.boost) game.hurt(17)
    }
    for (const site of game.sites) {
      const range = site.bounds.distanceToPoint(pulse.pos)
      if (site.hp > 0 && range >= start && range < pulse.r) damageSite(game, site, 38, site.pos)
    }
  }
  game.pulses = game.pulses.filter((w) => w.r < 210)
}
export function updateUnit(e, game, eye, dt) {
  const flyer = e.kind === 'Skimmer',
    carrier = e.kind === 'Seraph'
  if (e.stun) {
    e.vel.setScalar(0)
    if (e.boss) {
      e.marks = []
      setPhase(e, 'exposed', 1.1)
    }
    return
  }
  e.fire -= dt * game.difficulty.tempo
  const dir = eye.clone().sub(e.pos).setY(0)
  const range = dir.length()
  dir.normalize()
  const side = new V(-dir.z, 0, dir.x)
  if (e.boss) bossAttack(game, e, eye, dt)
  else if (e.fire <= 0) {
    game.suppress(e.pos, eye, flyer ? 38 : 31, flyer ? 6 : 8, flyer ? [0] : [-0.12, 0, 0.12])
    e.fire = flyer ? 2.21 : 3.25
  }
  const desired = carrier ? 50 : flyer ? 31 : 24
  const speed = carrier ? 15 : flyer ? 23 : e.boss ? 7 : 11
  const strafe = carrier ? 9 : flyer ? 16 * e.side : e.boss ? 0 : 6
  const v = dir.multiplyScalar(MathUtils.clamp(range - desired, -speed, speed))
  v.addScaledVector(side, strafe * Math.cos(game.time * (flyer ? 0.85 : 0.46)))
  if (e.boss && e.phase !== 'advance') v.multiplyScalar(0)
  e.vel.lerp(v, 1 - Math.exp(-6 * dt))
  e.pos.addScaledVector(e.vel, dt)
  const y = carrier
    ? 21 + Math.sin(game.time * 1.7) * 1.6
    : flyer
      ? 12 + Math.sin(game.time * 2 + e.side) * 3
      : e.boss
        ? 9
        : 4.3
  e.pos.y = 0
  e.pos.clampLength(0, game.radius - 14)
  e.pos.y = y
  collide(game, e.pos, e.vel, carrier ? y - 5 : flyer ? y - 3 : 0, e.boss ? 10 : 2, e.boss)
}
