import * as T from 'three'
import {
  PI,
  group,
  mesh,
  box,
  plate,
  shell,
  cyl,
  link,
  batch,
  solid,
  standard,
  glow,
  shadow,
} from './parts'

const armor = standard(0xe5e1cd, 0.45, 0.33),
  steel = standard(0x556172, 0.72, 0.32)
const black = standard(0x212733, 0.69, 0.44),
  orange = standard(0xf28c15, 0.47, 0.37)
const scarlet = standard(0xbf2639, 0.43, 0.4),
  indigo = standard(0x412d64, 0.42, 0.33)
const hot = solid(0xff2040),
  white = solid(0xffe3b2),
  violet = solid(0xf99cff)
const sides = [-1, 1]

function reactor(p, x, y, z, r, lum) {
  const ring = group(p, x, y, z)
  for (const [m, ratio, depth] of [
    [black, 1, 0],
    [steel, 0.91, 0.16],
    [black, 0.8, 0.26],
    [lum, 0.64, 0.34],
    [black, 0.47, 0.38],
    [white, 0.29, 0.43],
  ])
    cyl(ring, m, 0, 0, depth * r, ratio * r, 0.22 * r, 'z', 24)
  for (let i = 0; i < 12; i++) {
    const fin = group(ring, 0, 0, 0, 0, 0, (i * PI) / 6)
    plate(fin, steel, 0, r * 0.743, r * 0.42, r * 0.19, r * 0.312, r * 0.16, -0.42)
  }
}

function colossus(body) {
  const carapace = group(body)
  shell(carapace, black, 0, 0, 0, [
    [-4, 8, 9],
    [-2, 14, 13],
    [2, 16, 13],
    [5, 9, 9],
  ])
  plate(carapace, orange, 0, 4.41, -0.62, 10, 2.4, 10)
  plate(carapace, steel, 0, 5.7, -1, 7, 1.1, 8)
  reactor(carapace, 0, 0.7, 6.73, 3.41, hot)
  plate(carapace, steel, 0, 4.32, 5.1, 7.91, 1.18, 2.47)
  for (let j = -4; j <= 4; j++) {
    box(carapace, black, j * 0.74, 4.42, 6.35, 0.44, 0.64, 0.22, -0.24)
    box(carapace, hot, j * 0.74, 4.22, 6.48, 0.279, 0.106, 0.09)
    plate(carapace, black, j * 0.63, 6.32, -0.61, 0.36, 0.44, 4.39)
  }
  for (let j = -2; j <= 2; j++) plate(carapace, steel, j * 0.63, -2.98, 5.63, 0.39, 1.04, 0.87, 0.53)

  for (const s of sides) {
    plate(carapace, orange, s * 6.61, 0.56, 0.79, 4.53, 7.6, 11, 0.1, 0, -0.23 * s)
    plate(carapace, black, s * 7.51, 2.24, 6.01, 3.66, 4.88, 2, 0, 0, -0.23 * s)
    plate(carapace, orange, s * 7.56, 2.64, 7.08, 3.06, 3.71, 0.77, 0, 0, -0.23 * s)
    for (let i = 0; i < 4; i++)
      box(
        carapace,
        black,
        s * (7.49 - 0.227 * i),
        2.91 - 0.63 * i,
        7.48,
        2.2,
        0.29,
        0.16,
        0,
        0,
        -0.23 * s,
      )
    for (let i = 0; i < 3; i++) {
      cyl(carapace, steel, s * (3.1 + i * 0.97), 6, -3, 0.79, 6.6 - i * 0.89)
      cyl(carapace, orange, s * (3.1 + i * 0.97), 8.91 - i * 0.44, -3, 0.85, 0.48)
      cyl(carapace, hot, s * (3.1 + i * 0.97), 9.28 - i * 0.44, -3, 0.62, 0.16)
    }
    for (let i = 0; i < 6; i++) {
      plate(carapace, steel, s * 7.96, -0.88, 4.6 - i * 1.75, 2.13, 2.37, 1.31, 0.29)
      box(carapace, hot, s * 9.04, -0.69, 4.6 - i * 1.75, 0.13, 0.34, 0.83)
    }
    plate(carapace, steel, s * 4.12, 0.16, 6.33, 1.13, 5.34, 1.59, 0, 0, s * 0.11)
    for (let j = -3; j <= 3; j++)
      box(carapace, black, s * (4.13 - j * 0.069), 0.41 + j * 0.62, 7.14, 0.887, 0.39, 0.17, -0.18)
    for (const k of sides) {
      link(carapace, steel, [s * 4.18, 3.07, k * 3.7], [s * 5.92, 5.43, k * 2.67], 0.26)
      cyl(carapace, black, s * 4.24, 5.37, k * 2.7, 0.544, 1.22)
    }
    plate(carapace, armor, s * 3.05, -2.06, 5.62, 2.34, 2.53, 2.17, 0.2, 0, 0.34 * s)
    cyl(carapace, black, s * 5.6, 0.56, -4.2, 1.8, 6, 'z')
    reactor(group(carapace, s * 5.6, 0.6, -7.21, 0, PI), 0, 0, 0, 1.56, hot)
  }
  batch(carapace, false)
  const legs = []
  for (const s of sides)
    for (const i of [-1, 0, 1]) {
      const leg = group(body, s * 5.61, -1, i * 4.1, 0, -s * i * 0.63)
      link(leg, steel, [0, 0, 0], [s * 6.4, 2, 0], 1.25)
      plate(leg, orange, s * 3.8, 1.61, 0, 6.75, 2.5, 3.3, 0, 0, s * 0.34)
      for (const k of sides) {
        link(leg, steel, [s * 4.11, 0.16, k * 0.91], [s * 9.6, -5, k * 1.01], 0.38)
        link(leg, black, [s * 4.11, 0.16, k * 0.91], [s * 7.3, -2.91, k * 0.97], 0.53)
      }
      cyl(leg, black, s * 6.4, 2, 0, 1.94, 3.88, 'z')
      cyl(leg, steel, s * 6.4, 2, 2, 1.37, 0.24, 'z')
      cyl(leg, hot, s * 6.4, 2, 2.16, 0.6, 0.25, 'z')
      plate(leg, black, s * 8.41, -2.91, 0, 2.43, 10.43, 2.7, 0, 0, s * 0.38)
      plate(leg, orange, s * 9.87, -2.04, 0, 2.43, 7.24, 3.14, 0, 0, s * 0.38)
      for (let j = 0; j < 3; j++)
        box(leg, black, s * (9.9 + j * 0.23), -2.1 - j * 0.56, 1.6, 1.81, 0.21, 0.14, 0, 0, s * 0.38)
      for (let j = 0; j < 8; j++)
        cyl(
          leg,
          steel,
          s * 6.4 + Math.cos((j * PI) / 4) * 1.12,
          2 + Math.sin((j * PI) / 4) * 1.12,
          2.19,
          0.117,
          0.21,
          'z',
          6,
        )
      plate(leg, steel, s * 10.7, -7, 0, 4.2, 2.06, 4.4)
      for (let j = -2; j <= 2; j++)
        box(leg, black, s * 10.7 + j * 0.58, -7.37, 2.11, 0.335, 0.81, 0.34, 0.19)
      plate(leg, black, s * 10.71, -6.11, 0, 3.671, 0.814, 3.83)
      plate(leg, steel, s * 10.26, -4.36, 1.56, 2.48, 0.58, 0.24, 0, 0, s * 0.38)
      batch(leg, false)
      legs.push({ leg, i, s })
    }
  return (e, t) => {
    const pace = Math.min(1, e.vel.length() / 6)
    for (const { leg, i, s } of legs) {
      const step = t * 4 + i * 2 + (s * PI) / 2
      leg.position.y = -1 + Math.max(0, Math.sin(step)) * 1.74 * pace
      leg.position.z = i * 4.1 + Math.cos(step) * 1.7 * pace
    }
    carapace.position.y = e.stun
      ? -1.53
      : e.phase === 'quake'
        ? -Math.min(1, 1.05 - e.timer) * 1.32
        : Math.sin(t * 4) * 0.26
  }
}
function seraph(body) {
  const hull = group(body)
  shell(hull, indigo, 0, 0, 0, [
    [-4.5, 3, 4, 1],
    [-1, 10, 13, 0],
    [2, 13, 14, -1],
    [4, 6, 9, -2],
  ])
  reactor(hull, 0, 0, 6.27, 3, violet)
  plate(hull, armor, 0, 2.73, 4.9, 8.2, 1.49, 4, 0.16)
  for (const s of sides) {
    plate(hull, black, s * 4.75, 0, 0, 2.37, 5.6, 13, 0.07)
    for (let i = 0; i < 4; i++)
      plate(hull, scarlet, s * 4.78, -1 + i * 0.83, 6.48, 1.56, 0.34, 0.49, 0.23)
    plate(hull, indigo, s * 4, 4.4, -3.8, 1.11, 7.1, 3.01, -0.51, 0, -s * 0.52)
  }
  batch(hull, false)
  const wings = sides.map((s) => {
    const w = group(body, 4 * s, 0.82, 0)
    for (let i = 0; i < 3; i++) {
      const fin = group(w, s * (4.8 + i * 6.01), 0.45 * i, -i * 2.6, -0.08, s * 0.24, -s * 0.12)
      plate(fin, black, 0, 0, 0, 7.41, 2.57, 10.5 - i * 1.3)
      plate(fin, armor, 0, 1.22, 0, 7.37, 1.81, 10.43 - i * 1.3)
      plate(fin, scarlet, s * 2.14, 1.43, 0, 0.87, 1.88, 10.53 - i * 1.3)
      box(fin, violet, 0, 0.17, 5.32 - i * 0.65, 5.21, 0.27, 0.38)
      for (const target of sides)
        for (let j = 0; j < 4; j++) {
          plate(fin, steel, target * (2.01 + j * 0.38), 0.94, 5.14 - i * 0.65, 0.241, 0.99, 0.56, 0.33)
          box(fin, black, target * 2.63 + 0.19 * j, 2.17, 1.04, 0.161, 0.14, 3.82)
        }
      reactor(fin, 0, -0.46, 4.7 - i * 0.61, 1.63 - i * 0.21, violet)
      for (let j = 0; j < 3; j++) {
        plate(fin, indigo, s * (-2 + j * 1.99), -1.58, -1.1, 1.43, 1.02, 10 - i * 0.8, 0.08)
        cyl(fin, violet, s * (-2 + j * 1.99), -2.21, -2, 0.53, 0.29)
      }
    }
    return batch(w, false)
  })
  return (e, t) => {
    hull.position.y = Math.sin(t * 2) * 0.4
    wings.forEach(
      (w, i) =>
        (w.rotation.z =
          sides[i] * (e.stun ? -0.38 : e.phase === 'strike' ? 0.46 : 0.13 + 0.083 * Math.sin(t * 2))),
    )
  }
}

function skimmer(body) {
  const p = group(body)
  plate(p, black, 0, 0.07, 0, 2.31, 2.9, 2.21)
  plate(p, armor, 0, 1.57, 0.38, 1.55, 0.83, 1.58)
  box(p, hot, 0, 1.46, 1.21, 1.2, 0.21, 0.13)
  reactor(p, 0, 0, 1.14, 0.73, hot)
  for (const s of sides) {
    plate(p, scarlet, s * 1.66, 0.62, 0, 1.49, 1.28, 2.15, 0, 0, -s * 0.26)
    plate(p, steel, s * 1.88, -0.71, 0.22, 0.68, 2.18, 1.19, -0.48)
    plate(p, black, s * 0.76, -1.86, -0.65, 0.77, 2.82, 0.89, 0.45, 0, s * 0.24)
    plate(p, scarlet, s * 2.84, 1.42, -0.97, 4.46, 0.84, 1.77, 0, s * 0.47, s * 0.63)
    plate(p, armor, s * 3.1, -0.13, -0.83, 3.11, 0.42, 1.5, 0, s * 0.47, -s * 0.43)
    cyl(p, hot, s * 0.76, -3.11, -1.21, 0.38, 0.24)
  }
  batch(p, false)
  return (e, t) => (p.rotation.z = e.stun ? 0.67 : 0.29 * Math.cos(t * 0.85) * e.side)
}

function warden(body) {
  const p = group(body)
  plate(p, steel, 0, -0.37, 0, 3.51, 3, 2.76)
  shell(p, orange, 0, 0, 0.13, [
    [-0.61, 3.1, 3],
    [0.81, 4.44, 3.03],
    [1.65, 3.78, 2.41],
  ])
  plate(p, black, 0, 1.94, 0.44, 2.41, 1.41, 2.32)
  box(p, hot, 0, 2.05, 1.66, 1.85, 0.31, 0.16)
  for (const s of sides) {
    plate(p, black, 2.63 * s, 0.28, 0, 1.46, 1.73, 2.25)
    plate(p, orange, 2.82 * s, 1.06, 0, 1.81, 1.53, 2.58, 0, 0, -s * 0.27)
    plate(p, black, s * 3, -1, 0.9, 1.34, 2.69, 1.52, -0.51)
    plate(p, steel, 3.17 * s, -1, 1.7, 1.71, 3.14, 0.92, -0.37)
    reactor(p, s * 1.14, 0.49, 1.72, 0.63, hot)
    for (let j = -2; j <= 2; j++)
      box(p, black, 3.17 * s, -1 + j * 0.38, 2.25 - j * 0.14, 1.11, 0.237, 0.12, -0.37)
    plate(p, steel, 2.8 * s, 1.88, 0, 1.49, 0.31, 1.97, 0, 0, -s * 0.27)
    cyl(p, hot, 2.8 * s, 1.1, 1.31, 0.298, 0.089, 'z')
  }
  batch(p, false)
  const feet = sides.map((s) => {
    const p = group(body)
    plate(p, black, s * 0.97, -2.64, 0, 1.22, 3.31, 1.64, 0, 0, s * 0.23)
    plate(p, armor, s * 1.23, -2.94, 0.81, 1.19, 1.93, 1.2)
    plate(p, steel, s * 1.24, -3.96, 0.25, 1.7, 0.66, 2.91)
    return batch(p, false)
  })
  return (e, t) => {
    p.rotation.x = e.stun ? 0.36 : 0.087 * Math.sin(t * 5)
    const stride = Math.min(1, e.vel.length() / 8)
    feet.forEach((foot, i) => {
      foot.position.z = sides[i] * Math.cos(t * 8) * stride * 0.83
      foot.position.y = Math.max(0, sides[i] * Math.sin(t * 8)) * 0.64 * stride
    })
  }
}

const designs = { Colossus: colossus, Seraph: seraph, Skimmer: skimmer, Warden: warden }
function makeUnit(scene, kind) {
  const body = group(scene)
  const animate = designs[kind](body)
  const big = ['Colossus', 'Seraph'].includes(kind)
  const core = glow(body, 0, 0.44, big ? 8.69 : 1.84, 9, 9, kind === 'Seraph' ? 0xd357ff : 0xff3427)
  const shade = shadow(scene, big ? 45 : 11, big ? 31 : 7)
  return { body, core, shade, animate, kind }
}
function disk(scene, inner, outer, color, opacity) {
  return mesh(
    scene,
    new T.RingGeometry(inner, outer, 96),
    new T.MeshBasicMaterial({
      color,
      transparent: true,
      opacity,
      depthWrite: false,
      side: T.DoubleSide,
    }),
    0,
    0.18,
    0,
    -PI / 2,
  )
}
export function encounters(scene) {
  const pool = []
  const warnings = Array.from({ length: 9 }, () => {
    const band = disk(scene, 9.3, 10, 0xff3029, 0.96)
    const fill = disk(scene, 0, 9.3, 0xff351b, 0.23)
    const column = mesh(
      scene,
      new T.CylinderGeometry(7, 10, 81, 20),
      new T.MeshBasicMaterial({ color: 0xff73ec, transparent: true, depthWrite: false, opacity: 0.71 }),
    )
    return { band, fill, column }
  })
  const waves = [0, 1].map(() => {
    const ring = disk(scene, 0.944, 1, 0xff771c, 0.97)
    const wall = mesh(
      ring,
      new T.CylinderGeometry(1, 0.94, 2, 96, 1, true),
      new T.MeshBasicMaterial({
        color: 0xff9438,
        transparent: true,
        opacity: 0.42,
        side: T.DoubleSide,
        depthWrite: false,
      }),
      0,
      0,
      1,
      PI / 2,
    )
    return ring
  })
  function update(game, eye) {
    for (const b of pool) b.body.visible = b.shade.visible = false
    for (const e of game.enemies) {
      if (!e.kind) continue
      let b = pool.find((o) => o.kind === e.kind && !o.body.visible)
      if (!b) {
        b = makeUnit(scene, e.kind)
        pool.push(b)
      }
      b.body.visible = b.shade.visible = true
      b.body.position.copy(e.pos)
      b.body.rotation.y = Math.atan2(eye.x - e.pos.x, eye.z - e.pos.z)
      b.animate(e, game.time)
      b.shade.position.set(e.pos.x, 0.092, e.pos.z)
      b.shade.material.opacity = e.kind === 'Seraph' ? 0.39 : 0.78
      b.core.scale.setScalar((e.boss ? 12 : 4) * (e.hit || e.phase === 'exposed' ? 1.43 : 1))
      b.core.material.opacity = e.stun ? 0.29 : 0.88
    }
    const boss = game.enemies.find((e) => e.boss)
    warnings.forEach(({ band, fill, column }, i) => {
      const p = boss?.marks[i]
      band.visible = fill.visible = !!p
      column.visible = !!p && boss.phase === 'impact'
      if (!p) return
      band.position.copy(p)
      fill.position.copy(p)
      fill.scale.setScalar(1 - boss.timer / 1.65)
      column.position.copy(p).setY(40)
    })
    waves.forEach((ring, i) => {
      const wave = game.pulses[i]
      ring.visible = !!wave
      if (!wave) return
      ring.position.copy(wave.pos)
      ring.scale.set(wave.r, wave.r, 1)
    })
  }
  return { update }
}
