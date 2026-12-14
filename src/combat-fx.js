import * as T from 'three'
import { mesh, solid, glow, group, shadow, plate, standard, PI } from './parts'
import { createKestrel } from './kestrel'

// Sweep the off-hand through the target. The arc follows the hand during
// the active part of the attack and fades through the follow-through.
export function combatRig(mech, rival = false) {
  const color = rival ? 0xff344e : 0x16eaff
  const { mount, elbow } = mech.rig.arms[1]
  const blade = group(elbow, 0, -1.67, 0.34, Math.PI * 0.55)
  mesh(blade, new T.ConeGeometry(0.168, 5.9, 6), solid(0xf2ffff), 0, 0, 2.95, PI / 2)
  mesh(
    blade,
    new T.ConeGeometry(0.38, 6.3, 8),
    new T.MeshBasicMaterial({
      color,
      depthWrite: false,
      transparent: true,
      opacity: 0.54,
      blending: T.AdditiveBlending,
    }),
    0,
    0,
    3.15,
    PI / 2,
  )
  const glowLine = glow(blade, 0, 0, 2.3, 3, 3, color)
  const charge = glow(mech.muzzle, 0, 0, 0.24, 2, 2, color)
  const orb = mesh(mech.muzzle, new T.SphereGeometry(0.47, 12, 8), solid(0xeeffff))
  const arc = mesh(
    mech.root,
    new T.RingGeometry(4.5, 7.4, 36, 1, -1.4, 2.33),
    new T.MeshBasicMaterial({
      color,
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      blending: T.AdditiveBlending,
    }),
    0,
    4.1,
    0,
    PI / 2 - 0.14,
  )
  const rim = mesh(
    arc,
    new T.RingGeometry(7.34, 7.47, 48, 1, -1.4, 2.33),
    new T.MeshBasicMaterial({
      color: 0xffffff,
      side: T.DoubleSide,
      depthWrite: false,
      transparent: true,
      blending: T.AdditiveBlending,
    }),
  )
  function hide() {
    blade.visible = charge.visible = orb.visible = arc.visible = false
    mount.rotation.y = 0
  }
  function animate(swing, power) {
    blade.visible = arc.visible = swing > 0
    if (swing) {
      const t = 1 - swing / 0.38
      const sweep = T.MathUtils.smoothstep(t, 0.09, 0.81)
      mech.rig.torso.rotation.y += (0.51 - sweep * 1.03) * Math.sin(PI * t)
      mech.rig.torso.rotation.x += Math.sin(PI * t) * 0.16
      mount.rotation.x = -0.71 - 0.63 * Math.sin(t * PI)
      mount.rotation.z = 0.5 - 0.73 * sweep
      mount.rotation.y = 1.18 - 2.35 * sweep
      elbow.rotation.x = -0.31
      blade.rotation.x = 1.3 + 0.22 * Math.sin(t * PI)
      blade.scale.z = Math.min(1, swing * 16, t * 15)
      glowLine.material.opacity = Math.sin(PI * t)
      arc.rotation.z = sweep * 1.73 + 0.68
      rim.material.opacity = Math.sin(t * PI) ** 3
      arc.material.opacity = 0.63 * Math.sin(t * PI) ** 3
    } else mount.rotation.y = 0
    charge.visible = orb.visible = power > 0
    charge.scale.setScalar(1 + power * 4)
    charge.material.opacity = power
    orb.scale.setScalar(power)
  }
  hide()
  return { animate, hide }
}

export function createOpponent(scene) {
  const mech = createKestrel()
  mech.configure({
    frame: 'bastion',
    colors: ['#411723', '#ac5749', '#e81d36'],
    decals: false,
    quality: 'Performance',
  })
  mech.setDetail(false)
  const body = mech.root
  body.name = 'Vesper'
  const rig = combatRig(mech, true)
  const shade = shadow(scene, 12, 7)
  const { head, torso } = mech.rig
  const crest = standard(0xe92732, 0.45, 0.31)
  for (const s of [-1, 1]) {
    plate(head, crest, 0.55 * s, 0.91, -0.08, 0.126, 1.13, 0.235, -0.37, 0, -0.55 * s)
    plate(torso, crest, s * 1.1, 1.32, -1.57, 0.49, 2.6, 0.41, -0.48, 0, -s * 0.19)
  }
  // Two independently mounted armor covers shear away as Vesper loses armor.
  const covers = mech.rig.arms.map(({ mount, s }) => {
    const cover = group(mount, s * 0.54, 0.99, 0, 0, 0, s * 0.11)
    plate(cover, crest, 0, 0, 0, 2.03, 0.35, 1.76)
    plate(cover, crest, s * 0.93, -0.38, 0, 0.32, 0.98, 1.61, 0, 0, s * 0.19)
    const band = standard(0x29222c)
    for (const z of [-0.44, 0.44]) plate(cover, band, 0, 0.164, z, 1.63, 0.089, 0.17)
    plate(cover, band, s * 0.53, -0.07, 0.89, 0.55, 0.114, 0.081)
    const debris = cover.clone()
    scene.add(debris)
    debris.visible = false
    return { cover, debris, s, vel: new T.Vector3(), life: 0 }
  })
  let active
  function updateCovers(e, dt) {
    if (e && active !== e) {
      for (const part of covers) {
        part.cover.visible = true
        part.debris.visible = false
        part.life = 0
      }
    }
    active = e
    for (const part of covers) {
      const { cover, debris, s, vel } = part
      if (e && cover.visible && e.hp / e.max < (s === 1 ? 0.68 : 0.35)) {
        cover.getWorldPosition(debris.position)
        cover.getWorldQuaternion(debris.quaternion)
        cover.visible = false
        debris.visible = true
        part.life = 2.6
        vel.set(11 * s, 9, -3).applyQuaternion(body.quaternion)
      }
      if (part.life <= 0) continue
      part.life -= dt
      debris.position.addScaledVector(vel, dt)
      vel.y -= 34 * dt
      debris.rotateX(dt * 6)
      debris.rotateY(dt * s * 3)
      if (debris.position.y < 0.71) {
        debris.position.y = 0.71
        vel.y = Math.abs(vel.y) * 0.37
        vel.x *= 0.8
        vel.z *= 0.8
      }
      if (part.life <= 0) debris.visible = false
    }
  }
  function reset() {
    active = null
    for (const part of covers) {
      part.debris.visible = false
      part.life = 0
    }
  }
  const eye = glow(head, 0, 0.415, 0.81, 2.1, 1.3, 0xff2039, 1)
  const tell = glow(torso, 0, 0.18, 1.73, 5, 5, 0xff2200)
  const warning = mesh(
    scene,
    new T.RingGeometry(5.6, 6, 64),
    new T.MeshBasicMaterial({
      color: 0xff293a,
      transparent: true,
      opacity: 0.87,
      depthWrite: false,
      side: T.DoubleSide,
    }),
    0,
    0.17,
    0,
    -PI / 2,
  )
  scene.add(body)
  function update(e, focus, t, dt) {
    updateCovers(e, dt)
    shade.visible = body.visible = !!e
    warning.visible = false
    if (!e) return
    const dash = e.phase === 'rush'
    const charge = e.phase === 'charge'
    const windup = e.phase === 'windup'
    const delta = focus.clone().sub(e.pos)
    const altitude = e.pos.y - 4.3
    const speed = Math.min(1, e.vel.length() / 17)
    body.position.copy(e.pos)
    body.position.y = altitude
    body.rotation.y = Math.atan2(delta.x, delta.z)
    mech.pose(
      t,
      true,
      speed,
      Math.min(1, altitude / 4),
      dash,
      e.fire * 0.5,
      Math.atan2(delta.y, Math.hypot(delta.z, delta.x)),
      e.side * speed * 0.6,
    )
    rig.animate(e.swing, charge ? 1 - e.timer : 0)
    if (e.stun) {
      torso.rotation.x = 0.42
      torso.position.y -= 0.46
      head.rotation.x = 0.28
    } else {
      const recoil = (e.recoil || 0) / 0.26
      head.rotation.x = -recoil * 0.35
      torso.rotation.x -= recoil * 0.45
      torso.rotation.z += recoil * 0.22
    }
    eye.material.opacity = e.stun ? 0.18 : 1
    tell.visible = windup || charge || e.hit > 0
    tell.scale.setScalar(windup || charge ? 6 + Math.sin(t * 28) : 2)
    if (windup || charge) {
      warning.visible = true
      warning.position.copy(e.aim)
      warning.position.y = Math.max(0.17, e.aim.y - 4.12)
      warning.scale.setScalar(0.8 + e.timer * 0.8)
    }
    shade.position.set(e.pos.x, 0.095, e.pos.z)
    shade.material.opacity = 0.8 - altitude * 0.036
  }
  return { update, reset }
}

// Persistent instance buffers bound the cost of concurrent impacts and debris.
export function impacts(scene) {
  const limit = 380,
    particles = [],
    dummy = new T.Object3D()
  const sparks = new T.InstancedMesh(new T.BoxGeometry(), new T.MeshBasicMaterial(), limit)
  sparks.frustumCulled = false
  sparks.count = 0
  sparks.instanceMatrix.setUsage(T.DynamicDrawUsage)
  const rings = Array.from({ length: 10 }, () => {
    const ring = mesh(
      scene,
      new T.RingGeometry(0.93, 1, 48),
      new T.MeshBasicMaterial({
        side: T.DoubleSide,
        depthWrite: false,
        transparent: true,
      }),
    )
    const flash = glow(scene, 0, 0, 0, 1, 1, 0xff9c26)
    return { ring, flash, life: 0 }
  })
  scene.add(sparks)
  // A bright cutting plane and two crossing streaks on confirmed contact.
  const slash = group(scene)
  const flare = glow(slash, 0, 0, 0, 1, 1, 0x54eeff)
  const streaks = [-0.27, 0.93].map((angle, i) => {
    const m = mesh(
      slash,
      new T.OctahedronGeometry(1),
      new T.MeshBasicMaterial({
        color: i ? 0x9cfcff : 0xffffff,
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
      }),
    )
    m.rotation.z = angle
    return m
  })
  let age = 1
  let index = 0,
    shake = 0
  const up = new T.Vector3(0, 1, 0)
  function reset() {
    age = 1
    slash.visible = false
    particles.length = 0
    shake = sparks.count = 0
    for (const r of rings) {
      r.life = 0
      r.flash.visible = r.ring.visible = false
    }
  }
  reset()
  function emit(type, pos) {
    const cut = type === 'cut'
    if (cut) {
      age = 0
      slash.visible = true
      slash.position.copy(pos)
    }
    const large = type === 'shatter' || type === 'burst'
    const ground = ['slam', 'dash', 'land'].includes(type)
    const fracture = type === 'break'
    const force = cut || type === 'quake' || type === 'pulse' || type === 'hurt' || type === 'slam'
    if (!pos || (!large && !ground && !fracture && !force && type !== 'impact')) return
    const epic = type === 'shatter'
    const tone = cut
      ? 0x60faff
      : fracture
        ? 0xffc54e
        : type === 'pulse'
          ? 0x61ffff
          : ground
            ? 0xe5ceb3
            : 0xff9135
    shake = Math.max(
      shake,
      epic ? 0.56 : force ? 0.25 : fracture ? 0.19 : large || type === 'land' ? 0.11 : 0,
    )
    if (large || fracture || ground || force) {
      const r = rings[index++ % rings.length]
      r.total = r.life = epic ? 0.77 : large ? 0.43 : 0.29
      r.size = cut ? 10 : epic ? 14 : large ? 8 : fracture ? 6 : ground ? 5 : 3
      r.ring.visible = true
      r.flash.visible = !ground
      r.flash.position.copy(pos)
      r.flash.material.color.set(tone)
      r.ring.position.copy(pos)
      r.ring.position.y += 0.19
      r.ring.rotation.set(cut ? 1.03 : PI / 2, 0, cut ? -0.35 : 0)
      r.ring.material.color.set(tone)
    }
    const count = cut ? 84 : epic ? 95 : large ? 44 : ground || fracture ? 24 : 8
    for (let j = 0; j < count; j++) {
      const vel = new T.Vector3()
        .randomDirection()
        .multiplyScalar((0.35 + Math.random()) * (cut ? 38 : large ? 22 : 13))
      if (ground) vel.y = Math.abs(vel.y) * 0.25
      if (cut) vel.y = vel.y * 0.42 + 5
      const debris = large && j % 4 === 0
      const duration = (0.55 + Math.random()) * (debris ? 1.2 : large || cut ? 0.49 : 0.25)
      const color = cut && j % 2 ? 0xffae40 : debris ? 0x3a3131 : ground ? tone : j % 3 ? tone : 0xfff7d4
      if (particles.length >= limit) particles.shift()
      particles.push({
        pos: pos.clone(),
        vel,
        life: duration,
        duration,
        debris,
        cut,
        color: new T.Color(color),
      })
    }
  }
  function update(dt, camera) {
    if (slash.visible) {
      const life = Math.max(0, 1 - age / 0.32)
      slash.visible = life > 0
      slash.quaternion.copy(camera.quaternion)
      flare.scale.setScalar(15 * life)
      flare.material.opacity = life ** 2
      streaks.forEach((m, i) => {
        m.scale.set((i ? 8 : 14) * (1.15 - life * 0.5), 0.25 * life, 0.18 * life)
        m.material.opacity = life ** 1.4
      })
    }
    shake *= Math.exp(-dt * 7)
    for (const r of rings) {
      if (!r.life) continue
      r.life = Math.max(0, r.life - dt)
      const u = r.life / r.total
      r.ring.scale.setScalar((1 - u ** 3) * r.size + 0.1)
      r.flash.scale.setScalar((1.6 - u) * r.size * 2)
      r.flash.material.opacity = u ** 2
      r.ring.material.opacity = u * 0.93
      if (!r.life) r.flash.visible = r.ring.visible = false
    }
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i]
      p.life -= dt
      if (p.life <= 0) {
        particles.splice(i, 1)
        continue
      }
      p.pos.addScaledVector(p.vel, dt)
      p.vel.y -= 30 * dt
      if (p.pos.y < 0.1) {
        p.pos.y = 0.1
        p.vel.y = Math.abs(p.vel.y) * 0.42
        p.vel.multiplyScalar(0.77)
      }
    }
    sparks.count = particles.length
    particles.forEach((p, i) => {
      dummy.position.copy(p.pos)
      const size = p.life / p.duration
      if (p.debris) {
        dummy.rotation.set(p.life * 11, p.life * 7, p.life * 9)
        dummy.scale.set(0.61, 0.26, 0.86).multiplyScalar(size)
      } else {
        dummy.quaternion.setFromUnitVectors(up, p.vel.clone().normalize())
        dummy.scale.set(0.09, p.cut ? 2.2 : 0.95, 0.09).multiplyScalar(size)
      }
      dummy.updateMatrix()
      sparks.setMatrixAt(i, dummy.matrix)
      sparks.setColorAt(i, p.color)
    })
    sparks.instanceMatrix.needsUpdate = true
    if (sparks.instanceColor) sparks.instanceColor.needsUpdate = true
    const kick = Math.max(0, 1 - age / 0.32) ** 2
    const motion = { shake, kick, age }
    age += dt
    return motion
  }
  return { emit, reset, update }
}
