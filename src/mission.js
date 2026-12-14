import {
  contracts,
  structures,
  collide,
  damageSite,
  obstruction,
  districtWave,
  updateUnit,
  updatePulses,
} from './district.js'
import { createRival, updateRival } from './rival.js'
import { assemble, difficulties } from './frames.js'
import { Vector3 as V, MathUtils } from 'three'

const clamp = MathUtils.clamp
export const radius = contracts[0].radius
export const waves = contracts[0].waves
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a))
const forward = (yaw) => new V(Math.sin(yaw), 0, -Math.cos(yaw))
const bearing = (v) => Math.atan2(v.x, -v.z)
export const origin = (player) => player.pos.clone().add(new V(0, 4.3, 0))

export class Mission {
  constructor(effect = () => {}, frame = 'kestrel', duel = false, contract = 0, build = {}) {
    this.duel = duel
    this.contract = duel ? 0 : contract
    this.waves = contracts[this.contract].waves
    this.radius = contracts[this.contract].radius
    this.sites = structures(this.contract)
    this.pulses = []
    this.demolished = 0
    this.total = duel ? 1 : this.waves.reduce((a, b) => a + b, 0)
    this.tracking = false
    this.frame = assemble({ frame, ...build })
    this.difficulty = difficulties[build.difficulty] ?? difficulties.Standard
    this.shake = build.shake === 'Off' ? 0 : build.shake === 'Reduced' ? 0.32 : 1
    this.hitStop = 0
    this.cut = 0
    this.effect = effect
    this.player = {
      pos: new V(0, 0, this.contract ? 67 : 30),
      vel: new V(),
      hp: this.frame.armor,
      energy: 100,
      yaw: 0,
      pitch: 0.04,
      boost: 0,
      cool: 0,
      reload: 0,
      shot: 0,
      delay: 0,
      dive: false,
      landing: 0,
      blade: 0,
      swing: 0,
      charge: 0,
      capacitor: 0,
      lunge: 0,
    }
    this.enemies = []
    this.projectiles = []
    this.wave = 0
    this.kills = 0
    this.time = 0
    this.intermission = 0
    this.flash = 0
    this.hit = 0
    this.result = ''
    this.nextWave()
  }
  nextWave() {
    this.wave++
    this.banner = 1.8
    const p = this.player
    if (this.contract) {
      districtWave(this)
      this.effect('wave')
      return
    }
    const count = this.duel ? 1 : waves[this.wave - 1]
    const center = Math.hypot(p.pos.x, p.pos.z) > 46 ? bearing(p.pos.clone().negate()) : p.yaw
    for (let i = 0; i < count; i++) {
      const a = center + (i - (count - 1) / 2) * 0.52
      const pos = forward(a)
        .multiplyScalar(this.duel ? 37 : 54 + (i % 2) * 9)
        .add(p.pos)
      pos.y = 0
      pos.clampLength(0, radius - 6)
      pos.y = 6 + (i % 3) * 2
      if (this.duel || (this.wave === 3 && i === 2)) {
        this.enemies.push(createRival(pos, this.duel))
        continue
      }
      const heavy = this.wave === 2 && i === 3
      const hp = heavy ? 155 : 64 + this.wave * 16
      this.enemies.push({
        pos,
        heavy,
        hp,
        max: hp,
        strain: 0,
        threshold: heavy ? 85 : 60,
        stun: 0,
        phase: i * 5 + this.wave,
        fire: 2 + i * 0.59,
        hit: 0,
      })
    }
    if (this.duel) {
      this.target = this.enemies[0]
      this.tracking = true
    }
    this.effect('wave')
  }
  lock(cycle, dt, assist = false) {
    const p = this.player,
      eye = origin(p)
    const options = this.enemies.map((e) => {
      const delta = e.pos.clone().sub(eye)
      const h = wrap(bearing(delta) - p.yaw)
      const v = Math.atan2(delta.y, Math.hypot(delta.x, delta.z)) - p.pitch
      return { e, h, v, score: Math.hypot(h, v * 0.68) }
    })
    const best = options.slice().sort((a, b) => a.score - b.score)[0]
    const old = options.find((o) => o.e === this.target)
    if ((cycle || (assist && !this.tracking)) && best) {
      const next =
        old && cycle && (!assist || this.tracking)
          ? options[(options.indexOf(old) + 1) % options.length]
          : best
      p.yaw += next.h
      p.pitch = clamp(p.pitch + next.v, -0.75, 0.7)
      this.target = next.e
      this.tracking = true
    } else if (this.tracking && old) {
      p.yaw += clamp(old.h, -dt * 6, dt * 6)
      p.pitch = clamp(p.pitch + clamp(old.v, -dt * 4, dt * 4), -0.75, 0.7)
    } else {
      this.tracking = false
      this.target =
        old?.score < 0.34 && old.score < best.score + 0.09 ? old.e : best?.score < 0.29 ? best.e : null
    }
  }
  move(dt, input) {
    const p = this.player
    p.yaw += input.turn * dt * 2.2
    p.pitch = clamp(p.pitch + input.look * dt * 1.4, -0.75, 0.7)
    const dir = forward(p.yaw)
      .multiplyScalar(input.z)
      .addScaledVector(forward(p.yaw + Math.PI / 2), input.x)
      .normalize()
    const throttle = Math.min(1, Math.hypot(input.x, input.z))
    const lunging = p.lunge > 0
    for (const key of [
      'boost',
      'cool',
      'delay',
      'reload',
      'shot',
      'landing',
      'blade',
      'swing',
      'capacitor',
      'lunge',
    ])
      p[key] = Math.max(0, p[key] - dt)
    if (lunging && !p.lunge) p.vel.multiplyScalar(0.075)
    if (input.dive && p.pos.y > 0.4 && !p.lunge) {
      p.dive = true
      p.boost = 0
      p.vel.y = -42
    }
    if (input.dash && p.energy >= 24 && !p.cool && !p.lunge) {
      p.dive = false
      p.boost = 0.205
      p.cool = 0.5
      p.delay = 0.68
      p.energy -= 24
      if (input.lift) dir.y = 1
      if (!dir.lengthSq()) dir.copy(forward(p.yaw))
      p.vel.copy(dir.normalize()).multiplyScalar(this.frame.boost)
      this.effect('dash', p.pos)
    }
    if (!p.boost && !p.lunge) {
      const airborne = p.pos.y > 0.01 && !p.onRoof
      const coasting = !dir.lengthSq()
      const response = coasting ? (airborne ? 2.6 : 6.5) : airborne ? 6.8 : 11
      const ease = 1 - Math.exp(-dt * response)
      const speed = this.frame.speed * throttle * (airborne ? 1.23 : 1)
      p.vel.x += (dir.x * speed - p.vel.x) * ease
      p.vel.z += (dir.z * speed - p.vel.z) * ease
      if (p.dive) {
        p.vel.y = -42
      } else if (input.lift && p.energy > 0 && !p.exhausted) {
        p.vel.y = Math.min(17, p.vel.y + 68 * dt)
        p.energy = Math.max(0, p.energy - 26 * dt)
        p.delay = 0.42
        if (!p.energy) p.exhausted = true
      } else {
        p.vel.y = Math.max(-23, p.vel.y - 42 * dt)
        if (!p.delay) p.energy = Math.min(100, p.energy + this.frame.regen * dt)
        if (!input.lift || p.energy > 24) p.exhausted = false
      }
    }
    const previousY = p.pos.y
    const wasAirborne = previousY > 0
    p.pos.addScaledVector(p.vel, dt)
    let floor = 0
    for (const site of this.sites) {
      if (site.hp <= 0 || previousY < site.h || p.dive) continue
      if (
        Math.abs(p.pos.x - site.pos.x) < site.w / 2 + 1.8 &&
        Math.abs(p.pos.z - site.pos.z) < site.d / 2 + 1.8
      )
        floor = site.h
    }
    const altitude = clamp(p.pos.y, floor, this.contract ? 32 : 19)
    p.onRoof = floor > 0 && altitude === floor
    if (wasAirborne && altitude === floor) {
      if (p.vel.y < -9) {
        p.landing = p.dive ? 0.34 : 0.21
        this.effect(p.dive ? 'slam' : 'land', p.pos.clone().setY(floor))
      }
      p.dive = false
    }
    if (altitude !== p.pos.y) p.vel.y = 0
    p.pos.y = 0
    p.pos.clampLength(0, this.radius)
    p.pos.y = altitude
    const beforeRam = this.demolished
    collide(this, p.pos, p.vel, altitude, 1.8, p.boost || p.lunge || p.dive)
    if (p.slashPending && beforeRam < this.demolished) p.ramContact = origin(p)
    if (this.contract) {
      for (const e of this.enemies) {
        if (!e.boss || Math.abs(e.pos.y - altitude - 4) > 10) continue
        const v = p.pos.clone().sub(e.pos).setY(0)
        if (v.length() < 10) {
          if (!v.lengthSq()) v.z = 1
          p.pos.addScaledVector(v.normalize(), 10 - Math.hypot(e.pos.x - p.pos.x, e.pos.z - p.pos.z))
        }
      }
    }
  }
  hurt(amount) {
    const p = this.player
    amount = Math.round(amount * this.difficulty.power)
    this.flash = 0.32
    p.hp = Math.max(0, p.hp - amount)
    this.effect('hurt', origin(p))
    if (!p.hp) this.result = 'Unit lost'
  }
  // Predict sustained motion. The destination is fixed at launch so reversing or boosting beats the shot.
  lead(from, eye, speed) {
    const vel = this.player.vel.clone().clampLength(0, 25)
    vel.y *= 0.45
    const delta = eye.clone().sub(from)
    const along = delta.dot(vel)
    const a = speed * speed - vel.lengthSq()
    const travel = (along + Math.sqrt(along * along + a * delta.lengthSq())) / a
    return eye
      .clone()
      .addScaledVector(vel, Math.min(1.65, travel) * (this.difficulty.rank === 1 ? 0.93 : 1))
  }
  suppress(from, eye, speed, damage, spread = [0]) {
    const rank = this.difficulty.rank
    speed *= 1 + rank * 0.16
    const aim = rank ? this.lead(from, eye, speed) : eye
    for (const angle of spread) this.launch(from, aim, speed, damage, angle)
    if (rank === 2 && spread.length === 1 && aim.distanceTo(eye) > 5)
      this.launch(from, eye, speed, damage)
  }
  launch(from, to, speed, damage, angle = 0) {
    const vel = to
      .clone()
      .sub(from)
      .normalize()
      .applyAxisAngle(new V(0, 1, 0), angle)
      .multiplyScalar(speed)
    this.projectiles.push({ pos: from.clone(), vel, damage, life: 6, age: 0 })
    if (damage < 14) this.effect('enemy', from)
  }
  damage(e, amount, strain = amount * 0.58) {
    if (e.hp <= 0) return
    // A rival's intact plating absorbs light hits. A stagger exposes its core.
    const plating = e.rival && !e.stun && amount <= 37 ? 0.7 : 1
    e.hp -= Math.round(
      amount * (e.stun ? 1.65 : e.boss ? (e.phase === 'exposed' ? 1.6 : 0.84) : plating),
    )
    if (!e.stun && e.hp > 0) {
      e.strain = Math.min(e.threshold, e.strain + strain)
      if (e.strain >= e.threshold) {
        e.stun = (e.boss ? 1.65 : e.rival ? 1.35 : 1) / this.difficulty.tempo
        this.effect('break', e.pos)
      }
    }
    e.hit = 0.09
    this.hit = 0.11
    this.effect('impact', e.pos)
    if (e.hp > 0) return
    this.kills++
    if (e.boss) {
      for (const s of [-1, 1]) this.effect('burst', e.pos.clone().add(new V(s * 8, 2, 1)))
    }
    this.effect(e.rival || e.boss ? 'shatter' : 'burst', e.pos)
    this.enemies.splice(this.enemies.indexOf(e), 1)
    if (this.target === e) {
      this.target = null
      this.tracking = false
    }
    if (!this.enemies.length) {
      this.intermission = 2.4
      this.projectiles = []
      this.pulses = []
      if (this.duel || this.wave === this.waves.length)
        this.result = this.duel ? 'Duel won' : 'Mission clear'
    }
  }
  trace(type, dest, target, amount, strain) {
    const block = obstruction(this.sites, origin(this.player), dest)
    this.effect(type, block?.point ?? dest)
    if (block) damageSite(this, block.site, amount, block.point)
    else if (target) this.damage(target, amount, strain)
  }
  shoot(input, dt) {
    const p = this.player,
      t = this.target
    if (input.blade && !p.blade && !p.boost && p.energy >= 16) {
      p.charge = 0
      p.energy -= 16
      p.delay = 0.45
      p.blade = 1.5
      p.swing = 0.38
      p.dive = false
      const to = t ? t.pos.clone().sub(origin(p)) : forward(p.yaw).multiplyScalar(14)
      const distance = to.length()
      p.lunge = clamp((distance - 5.8) / 88, 0, 0.19)
      p.vel.copy(to.normalize()).multiplyScalar(p.lunge ? 88 : 0)
      p.slashPending = true
      this.effect('blade', origin(p))
    }
    if (p.slashPending && p.swing <= 0.18) {
      p.slashPending = false
      const eye = origin(p)
      let contact = p.ramContact,
        dealt = 0
      p.ramContact = null
      for (const site of this.sites) {
        if (site.hp > 0 && site.bounds.distanceToPoint(eye) < 7.4) {
          contact = site.bounds.clampPoint(eye, new V())
          damageSite(this, site, this.frame.blade, contact)
        }
      }
      for (const enemy of [...this.enemies]) {
        const delta = enemy.pos.clone().sub(eye)
        if (delta.length() < (enemy.boss ? 15 : 10.5) && delta.dot(forward(p.yaw)) > -2) {
          enemy.recoil = 0.26
          const before = enemy.hp
          this.damage(enemy, this.frame.blade, 124)
          if (!dealt || enemy === t)
            contact = enemy.pos.clone().addScaledVector(delta.normalize(), enemy.boss ? -5 : -1)
          dealt += before - Math.max(0, enemy.hp)
        }
      }
      if (contact) {
        this.cut = 0.48
        this.cutDamage = dealt
        this.hitStop = dealt ? 0.078 : 0.045
        this.effect('cut', contact)
      }
    }
    if (p.swing) return
    if (input.charge && !p.capacitor) {
      p.charge = Math.min(1, p.charge + dt / 0.96)
      return
    }
    if (p.charge) {
      if (p.charge >= 0.23) {
        const aim = t ? t.pos : origin(p).addScaledVector(forward(p.yaw).setY(Math.tan(p.pitch)), 140)
        p.capacitor = 2.7
        p.shot = 0.19
        this.trace('pulse', aim, t, Math.round(158 * p.charge), 150 * p.charge)
      }
      p.charge = 0
      return
    }
    if (input.salvo && t && !p.reload) {
      p.reload = 3.6
      for (let i = -1; i <= 1; i++) {
        const pos = origin(p)
          .add(new V(0, 2, 0))
          .addScaledVector(forward(p.yaw + Math.PI / 2), 1.85)
        const vel = forward(p.yaw + i * 0.81).multiplyScalar(29)
        vel.y = 16
        this.projectiles.push({ pos, vel, life: 3, age: 0, target: t })
      }
      this.effect('salvo')
    }
    if (input.fire && !p.shot) {
      p.shot = 0.108
      const dest = t ? t.pos : origin(p).addScaledVector(forward(p.yaw).setY(Math.tan(p.pitch)), 140)
      this.trace('shot', dest, t, 10)
    }
  }
  drones(dt) {
    const eye = origin(this.player)
    for (const e of this.enemies) {
      if (e.recoil) e.recoil = Math.max(0, e.recoil - dt)
      e.hit = Math.max(0, e.hit - dt)
      if (e.stun) {
        e.stun = Math.max(0, e.stun - dt)
        if (!e.stun) e.strain = 0
      } else e.strain = Math.max(0, e.strain - dt * 12)
      if (e.kind) {
        updateUnit(e, this, eye, dt)
        if (this.result) return
        continue
      }
      if (e.rival) {
        updateRival(e, this, eye, dt, radius)
        if (this.result) return
        continue
      }
      if (e.stun) continue
      const delta = eye.clone().sub(e.pos).setY(0)
      const d = delta.length()
      delta.normalize()
      const side = new V(-delta.z, 0, delta.x)
      e.pos.addScaledVector(delta, dt * clamp((d - 32) * 0.75, -12, 8))
      e.pos.addScaledVector(side, dt * 7 * Math.sin(this.time * 0.88 + e.phase))
      e.pos.clampLength(0, radius - 2)
      e.pos.y = 7 + Math.sin(this.time * 1.63 + e.phase) * 2.8 + (e.heavy ? 4 : 0)
      e.fire -= dt * this.difficulty.tempo
      if (e.fire <= 0) {
        e.fire = e.heavy ? 1.22 : 3.05 - 0.28 * this.wave + Math.random() * 0.69
        this.suppress(e.pos, eye, 27 + this.wave * 3, 8)
      }
    }
  }
  advanceProjectiles(dt) {
    const p = this.player
    for (const b of this.projectiles) {
      b.age += dt
      b.life -= dt
      const prev = this.sites.length ? b.pos.clone() : null
      if (b.target) {
        if (b.target.hp <= 0) {
          b.life = 0
          continue
        }
        if (b.age > 0.14) {
          const dir = b.target.pos.clone().sub(b.pos).normalize()
          b.vel.lerp(dir.multiplyScalar(72), 1 - Math.exp(-dt * 14))
        }
        b.pos.addScaledVector(b.vel, dt)
        if (prev && this.hitCover(b, prev)) continue
        if (b.pos.distanceTo(b.target.pos) < (b.target.boss ? 5 : 2.65)) {
          this.damage(b.target, 37)
          b.life = 0
          if (!this.enemies.length) return
        }
      } else {
        b.pos.addScaledVector(b.vel, dt)
        if (prev && this.hitCover(b, prev)) continue
        const near = b.pos.clone().sub(p.pos)
        near.y -= clamp(near.y, 1.8, 5.5)
        if (near.length() < 2.45 && !p.boost) {
          b.life = 0
          this.hurt(b.damage)
          if (this.result) return
        }
      }
    }
    this.projectiles = this.projectiles.filter((b) => b.life > 0)
  }
  hitCover(b, prev) {
    const hit = obstruction(this.sites, prev, b.pos)
    if (!hit) return false
    b.life = 0
    damageSite(this, hit.site, b.target ? 37 : b.damage * 3, hit.point)
    return true
  }
  tick(dt, input) {
    if (this.result) return
    if (this.hitStop > 0) {
      this.hitStop = Math.max(0, this.hitStop - dt)
      return
    }
    this.time += dt
    for (const key of ['banner', 'flash', 'hit', 'cut']) this[key] = Math.max(0, this[key] - dt)
    this.move(dt, input)
    if (this.intermission > 0) {
      this.intermission -= dt
      if (this.intermission <= 0) this.nextWave()
      return
    }
    if (this.pulses.length) updatePulses(this, dt)
    if (this.result) return
    this.drones(dt)
    if (this.result) return
    if (input.turn || input.look) this.tracking = false
    this.lock(input.cycle, dt, input.assist)
    this.shoot(input, dt)
    if (!this.result) this.advanceProjectiles(dt)
  }
}
