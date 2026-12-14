import * as T from 'three'
import {
  PI,
  mesh,
  group,
  box,
  plate,
  shell,
  link,
  cyl,
  batch,
  texture,
  standard,
  solid,
  glow,
} from './parts'

import { frames } from './frames'
import { installArmor } from './armor'
import { suspension } from './suspension'
import { enamel, finish } from './surface'
const white = enamel(0xe2e1d8),
  trim = enamel(0x949ea2),
  red = enamel(0xe13820)
const steel = standard(0x606976, 0.8, 0.36),
  iron = standard(0x303841, 0.74, 0.39),
  black = standard(0x11171d, 0.5, 0.49)
const brass = standard(0xf7ac27, 0.55, 0.39),
  light = solid(0x83ffff),
  amber = solid(0xff9216)
export const paints = ['#e13820', '#f7af1b', '#2d7baf', '#41464a']
function stamp(p, text, x, y, z, w, h, angle = 0) {
  const map = texture(512, 256, (c) => {
    c.fillStyle = '#ffffff'
    c.font = 'italic 1000 240px Arial'
    c.textAlign = 'center'
    c.fillText(text, 256, 205, 505)
    c.clearRect(0, 116, 512, 8)
  })
  const decal = mesh(
    p,
    new T.PlaneGeometry(w, h),
    standard(0xffffff, 0.21, 0.53, { map, alphaTest: 0.4 }),
    x,
    y,
    z,
    0,
    angle,
  )
  decal.material.name = 'Marking ' + text
}
function grill(p, x, y, z, w, h, n) {
  box(p, black, x, y, z, w, h, 0.05)
  for (let i = 0; i < n; i++)
    box(p, steel, x, y + h * ((i + 0.5) / n - 0.5), z + 0.026, w * 0.94, (h / n) * 0.38, 0.055, -0.4)
}
function axle(p, x, y, z, r, width) {
  cyl(p, black, x, y, z, r, width, 'x')
  for (const s of [-1, 1]) {
    for (const [offset, ratio, mat] of [
      [0, 0.93, steel],
      [0.032, 0.76, iron],
      [0.062, 0.56, black],
      [0.09, 0.39, steel],
      [0.12, 0.24, iron],
    ]) {
      cyl(p, mat, x + s * (width * 0.5 + offset), y, z, r * ratio, 0.05, 'x', 12)
    }
    for (let i = 0; i < 6; i++)
      cyl(
        p,
        black,
        x + s * (width / 2 + 0.036),
        y + Math.cos((i * PI) / 3) * r * 0.82,
        z + Math.sin((i * PI) / 3) * r * 0.82,
        r * 0.064,
        0.04,
        'x',
        6,
      )
  }
}
function danger(p, x, y, z, w) {
  box(p, black, x, y, z, w, 0.088, 0.016)
  for (let i = -2; i <= 2; i++)
    box(p, brass, x + i * w * 0.18, y, z + 0.012, w * 0.085, 0.091, 0.01, 0, 0, -0.44)
}
function thruster(p, x, y, z, r) {
  const a = group(p, x, y, z, -0.34)
  for (const [dz, rad, len, m] of [
    [0, 1.18, 0.45, iron],
    [-0.22, 1.09, 0.1, steel],
    [-0.34, 1, 0.18, black],
    [-0.42, 1.03, 0.075, steel],
    [-0.46, 0.86, 0.04, black],
    [-0.49, 0.65, 0.03, light],
    [-0.52, 0.44, 0.05, iron],
  ]) {
    cyl(a, m, 0, 0, dz * r * 2, rad * r, len * r * 2, 'z', 20)
  }
}
function leg(root, s) {
  const hip = group(root, 0.62 * s, 3.41, 0, 0, s * 0.15, s * 0.25)
  const thigh = group(hip)
  plate(thigh, iron, 0, -0.7, 0, 0.69, 1.4, 0.73)
  axle(thigh, 0, -0.13, 0, 0.34, 0.86)
  for (const i of [-1, 1]) {
    cyl(thigh, steel, 0.32 * i, -0.85, -0.32, 0.105, 1.02)
    cyl(thigh, black, 0.32 * i, -0.62, -0.32, 0.14, 0.66)
    plate(thigh, trim, 0.38 * i, -0.74, 0.12, 0.115, 0.64, 0.57, -0.16)
  }
  shell(thigh, white, 0, 0, 0, [
    [-1.23, 0.56, 0.54, 0.18],
    [-0.93, 0.85, 0.86, 0.12],
    [-0.46, 0.95, 0.93, 0.08],
    [-0.35, 0.84, 0.84, 0.04],
  ])
  plate(thigh, iron, 0, -1.02, 0.51, 0.38, 0.36, 0.13, 0.3)
  batch(thigh)
  const knee = group(hip, 0, -1.36, 0, 0, 0, -s * 0.14)
  const shin = group(knee)
  axle(shin, 0, 0, 0, 0.38, 0.93)
  plate(shin, black, 0, -0.77, 0, 0.71, 1.42, 0.74)
  for (const i of [-1, 1]) {
    cyl(shin, steel, i * 0.32, -0.89, -0.34, 0.095, 1.03)
    cyl(shin, iron, i * 0.32, -0.62, -0.34, 0.14, 0.71)
    cyl(shin, brass, i * 0.32, -0.99, -0.34, 0.123, 0.07)
  }
  shell(shin, trim, 0, 0, 0, [
    [-1.44, 0.88, 0.86],
    [-1.26, 1.03, 1.06],
    [-0.54, 0.82, 0.95],
    [-0.32, 0.72, 0.82],
  ])
  shell(shin, white, 0, 0, 0, [
    [-1.49, 0.78, 0.55, 0.29],
    [-1.3, 0.99, 0.75, 0.26],
    [-0.66, 0.81, 0.59, 0.26],
    [-0.42, 0.68, 0.58, 0.26],
  ])
  shell(shin, white, 0, 0, 0.49, [
    [-0.69, 0.55, 0.31],
    [-0.18, 0.79, 0.49, 0.01],
    [0.2, 0.7, 0.52, 0.06],
    [0.33, 0.52, 0.36, 0.03],
  ])
  plate(shin, iron, 0, 0.02, 0.79, 0.49, 0.27, 0.085, 0.06)
  box(shin, amber, 0, 0.02, 0.837, 0.24, 0.046, 0.012)
  for (const i of [-1, 1]) {
    link(shin, iron, [i * 0.225, -0.72, 0.567], [i * 0.29, -1.36, 0.64], 0.014)
    for (const y of [-0.23, 0.136]) cyl(shin, steel, i * 0.261, y, 0.766, 0.031, 0.047, 'z', 6)
    plate(shin, iron, i * 0.42, -1.32, 0.41, 0.127, 0.294, 0.2, -0.15)
  }
  box(shin, iron, 0, -0.68, 0.665, 0.45, 0.045, 0.04)
  danger(shin, 0, -0.309, 0.748, 0.347)
  grill(shin, 0, -1.16, 0.63, 0.48, 0.245, 4)
  plate(shin, s > 0 ? red : white, s * 0.5, -0.98, -0.045, 0.24, 0.92, 0.7, 0.18)
  for (let i = 0; i < 3; i++)
    box(shin, iron, s * 0.628, -1.21 + i * 0.115, -0.1, 0.027, 0.056, 0.36, 0.18)
  thruster(shin, 0, -0.78, -0.52, 0.31)
  axle(shin, 0, -1.55, 0, 0.25, 0.83)
  batch(shin)
  const foot = group(knee, 0, -1.61, 0, 0, 0, -s * 0.11)
  plate(foot, black, 0, -0.25, 0.17, 1.12, 0.23, 1.88)
  plate(foot, iron, 0, -0.13, 0.18, 1.18, 0.17, 1.88)
  shell(foot, white, 0, 0, 0, [
    [-0.08, 1.09, 1.78, 0.18],
    [0.04, 1.1, 1.69, 0.19],
    [0.32, 0.78, 0.93, 0.04],
  ])
  plate(foot, iron, 0, 0.015, 0.99, 0.85, 0.22, 0.33)
  for (const i of [-1, 1]) plate(foot, black, 0.38 * i, -0.21, 1.06, 0.24, 0.3, 0.2)
  for (let i = 0; i < 3; i++)
    box(foot, steel, 0, 0.19 + i * 0.043, 0.83 - i * 0.094, 0.62, 0.048, 0.075, 0.43)
  batch(foot)
  return { hip, knee, foot, s }
}

function arm(torso, s) {
  const mount = group(torso, 1.84 * s, 0.3, 0)
  const shoulder = group(mount)
  const paint = s === 1 ? red : white
  axle(shoulder, -s * 0.36, 0, 0, 0.48, 1.55)
  plate(shoulder, iron, 0.22 * s, 0.02, 0, 1.39, 0.89, 1.32)
  shell(shoulder, paint, 0, 0, 0, [
    [-0.4, 1.48, 1.38, 0, s * 0.31],
    [-0.32, 1.62, 1.52, 0, s * 0.29],
    [0.34, 1.57, 1.55, 0, s * 0.19],
    [0.63, 1.13, 1.19, -0.07, s * 0.11],
    [0.67, 1.02, 1.11, -0.07, s * 0.11],
  ])
  for (const i of [-1, 1]) {
    box(shoulder, iron, s * 0.24 + i * 0.465, -0.097, 0.769, 0.015, 0.394, 0.024, 0, 0, -0.138 * s)
    box(shoulder, iron, s * 0.184 + i * 0.39, 0.445, 0.632, 0.053, 0.346, 0.083, -0.627, 0, 0.17 * s)
  }
  box(shoulder, iron, 0.213 * s, 0.34, 0.775, 0.73, 0.03, 0.024)
  for (let k = 0; k < 5; k++)
    box(shoulder, black, s * (0.48 + k * 0.08), 0.507, 0.605, 0.041, 0.165, 0.09, -0.64)
  plate(shoulder, paint, s * 0.06, 0.64, -0.16, 1.06, 0.14, 0.92)
  plate(shoulder, iron, s * 0.28, -0.43, 0, 1.64, 0.13, 1.46)
  plate(shoulder, trim, s * 0.93, -0.2, -0.04, 0.36, 0.81, 1.14, 0, 0, 0.22 * s)
  plate(shoulder, paint, s * 1.08, -0.33, 0, 0.2, 0.9, 1.06, 0, 0, 0.22 * s)
  for (let i = 0; i < 4; i++) box(shoulder, black, 1.22 * s, -0.39 - i * 0.087, 0.04, 0.047, 0.048, 0.58)
  for (const label of s > 0 ? ['03', '07', '12', '18', '24'] : ['IF'])
    stamp(shoulder, label, s * 0.22, 0.034, 0.782, 0.72, 0.46)
  danger(shoulder, s * 0.22, -0.265, 0.774, 0.44)
  for (const i of [-1, 1]) {
    cyl(shoulder, iron, s * 0.23 + i * 0.45, 0.239, 0.769, 0.039, 0.03, 'z', 8)
    box(shoulder, iron, s * 0.21 + i * 0.31, 0.716, -0.19, 0.093, 0.022, 0.44)
  }
  grill(shoulder, s * 0.23, 0.01, -0.79, 0.64, 0.38, 5)
  batch(shoulder)
  const upper = group(mount)
  plate(upper, iron, 0, -0.87, 0, 0.64, 1.25, 0.73)
  for (const i of [-1, 1]) {
    cyl(upper, steel, i * 0.28, -0.99, 0.26, 0.093, 0.85)
    cyl(upper, black, i * 0.28, -0.74, 0.26, 0.124, 0.48)
  }
  plate(upper, trim, 0, -0.77, 0, 0.79, 0.34, 0.86)
  axle(upper, 0, -1.36, 0, 0.31, 0.77)
  batch(upper)
  const elbow = group(mount, 0, -1.36, 0)
  const fore = group(elbow)
  plate(fore, iron, 0, -0.73, 0.02, 0.62, 1.31, 0.69)
  shell(fore, white, 0, 0, 0, [
    [-1.19, 0.67, 0.77, 0.03],
    [-0.88, 0.89, 0.98, 0, 0.04 * s],
    [-0.24, 0.97, 1.08, 0, 0.09 * s],
    [-0.12, 0.79, 0.9, 0, 0.07 * s],
  ])
  plate(fore, iron, 0, -0.67, 0.49, 0.36, 0.78, 0.14, 0.085)
  grill(fore, 0, -0.48, 0.574, 0.26, 0.33, 5)
  for (const i of [-1, 1]) {
    box(fore, trim, 0.29 * i + 0.048 * s, -0.596, 0.502, 0.054, 0.477, 0.038, 0.077)
    cyl(fore, iron, 0.29 * i + 0.048 * s, -0.336, 0.547, 0.032, 0.034, 'z', 6)
  }
  plate(fore, paint, 0.48 * s, -0.64, -0.04, 0.19, 0.85, 0.78, -0.14, 0, -0.12 * s)
  danger(fore, 0, -0.87, 0.56, 0.31)
  cyl(fore, steel, 0, -1.26, 0, 0.32, 0.21)
  plate(fore, black, 0, -1.57, 0.025, 0.61, 0.51, 0.64)
  for (let i = 0; i < 4; i++) {
    plate(fore, steel, 0.23 * s, -1.57, 0.27 - 0.155 * i, 0.26, 0.39, 0.135)
    plate(fore, iron, 0.18 * s, -1.78, 0.27 - 0.155 * i, 0.27, 0.18, 0.135)
  }
  plate(fore, iron, -0.24 * s, -1.54, 0.28, 0.23, 0.38, 0.22, 0.44)
  batch(fore)
  return { mount, elbow, s }
}

function rifle(elbow) {
  const gun = group(elbow, 0, -1.6, 0.2)
  plate(gun, iron, 0, -0.22, 1.03, 0.54, 0.69, 2.55)
  plate(gun, steel, 0, 0.01, 1.18, 0.59, 0.25, 2.13)
  plate(gun, black, 0, 0.13, 1.45, 0.34, 0.14, 1.81)
  for (const s of [-1, 1]) {
    plate(gun, trim, s * 0.292, -0.22, 1.57, 0.078, 0.37, 1.25)
    for (let i = 0; i < 7; i++)
      box(gun, black, s * 0.335, -0.22, 1.39 + i * 0.11, 0.022, 0.25, 0.06, -0.3)
  }
  plate(gun, black, 0, -0.68, 0.77, 0.39, 0.75, 0.61, 0.25)
  plate(gun, iron, 0, -1, 0.69, 0.47, 0.17, 0.66, 0.25)
  cyl(gun, black, 0, -0.2, 2.94, 0.173, 1.52, 'z')
  cyl(gun, steel, 0, -0.2, 2.64, 0.229, 0.72, 'z')
  for (let i = 0; i < 6; i++) cyl(gun, iron, 0, -0.2, 2.4 + i * 0.115, 0.255, 0.057, 'z')
  cyl(gun, brass, 0, -0.2, 3.14, 0.18, 0.07, 'z')
  plate(gun, iron, 0, -0.2, 3.69, 0.46, 0.46, 0.58)
  cyl(gun, black, 0, -0.2, 4, 0.18, 0.09, 'z')
  plate(gun, iron, 0, 0.26, 0.84, 0.35, 0.31, 0.62)
  box(gun, light, 0, 0.265, 1.16, 0.21, 0.079, 0.01)
  return batch(gun)
}
function body(torso) {
  const b = group(torso)
  plate(b, black, 0, -0.8, 0, 1.1, 1.05, 0.92)
  for (let i = 0; i < 4; i++) plate(b, steel, 0, -1.17 + i * 0.16, 0.17, 1.14, 0.077, 1)
  shell(b, iron, 0, 0, 0, [
    [-0.81, 1.21, 1.1],
    [-0.2, 2.34, 1.52],
    [0.42, 2.67, 1.65],
    [0.64, 1.72, 1.28],
  ])
  for (const s of [-1, 1]) {
    link(b, steel, [s * 0.57, -1.28, 0.26], [s * 0.92, -0.23, 0.3], 0.131)
    link(b, black, [s * 0.76, -0.86, 0.26], [s * 0.95, -0.23, 0.31], 0.17)
    shell(
      b,
      white,
      s * 0.76,
      0,
      0.41,
      [
        [-0.43, 0.51, 0.7, 0, -s * 0.12],
        [-0.09, 1.05, 1.04, 0.03],
        [0.33, 1.22, 1.16],
        [0.63, 1.02, 0.97, -0.23],
        [0.69, 0.87, 0.85, -0.24],
      ],
      0,
      s * 0.21,
      s * 0.13,
    )
    const vent = group(b, s * 0.815, 0.1, 0.982, 0, s * 0.24, s * 0.14)
    plate(vent, iron, 0, 0, 0, 0.61, 0.48, 0.16)
    grill(vent, 0, 0, 0.09, 0.49, 0.34, 5)
    for (const i of [-1, 1]) {
      plate(vent, steel, i * 0.319, -0.025, 0.034, 0.052, 0.36, 0.08)
      cyl(vent, black, i * 0.298, 0.222, 0.091, 0.023, 0.045, 'z')
      box(vent, iron, i * 0.229, 0.365, -0.027, 0.031, 0.34, 0.036, -0.56)
    }
    box(vent, amber, 0, 0.284, 0, 0.32, 0.046, 0.051)
    plate(b, trim, s * 0.91, 0.58, -0.42, 0.39, 0.31, 1.17, -0.15)
    plate(b, iron, s * 0.83, 0.25, -1, 1, 1.51, 0.92)
    plate(b, trim, s * 0.9, 0.34, -1.41, 0.89, 1.42, 0.37)
    thruster(b, s * 0.86, -0.11, -1.65, 0.43)
    thruster(b, s * 1.44, 0.04, -1.26, 0.26)
    plate(b, white, s * 0.9, 0.79, -1.61, 0.85, 0.42, 0.32)
    const fin = group(b, s * 1.19, 0.68, -1.19, -0.38, 0, -s * 0.37)
    shell(fin, iron, 0, 0, 0, [
      [0, 0.47, 0.79],
      [1.34, 0.36, 0.68],
      [1.91, 0.18, 0.36, -0.12],
    ])
    plate(fin, trim, 0, 1.09, 0, 0.47, 0.93, 0.74)
    box(fin, red, 0, 1.41, 0.38, 0.38, 0.12, 0.04)
    box(fin, amber, 0, 1.73, 0.19, 0.145, 0.05, 0.04)
  }
  shell(b, white, 0, 0, 0.83, [
    [-0.73, 0.36, 0.4],
    [-0.25, 0.69, 0.76, 0.1],
    [0.27, 0.78, 0.82, 0.06],
    [0.48, 0.52, 0.54, -0.05],
  ])
  plate(b, iron, 0, 0.05, 1.29, 0.42, 0.38, 0.12)
  box(b, light, 0, 0.07, 1.355, 0.255, 0.063, 0.021)
  plate(b, red, 0, -0.42, 1.176, 0.33, 0.31, 0.13, 0.38)
  // Three rows of recessed launch cells on the left backpack rail.
  const rack = group(b, -1.86, 1.25, -0.77, -0.18, 0, 0.08)
  plate(rack, iron, 0, 0, 0, 1.28, 1.28, 1.35)
  plate(rack, trim, 0, 0, 0.54, 1.32, 1.32, 0.28)
  plate(rack, black, 0, 0, 0.69, 1.15, 1.15, 0.055)
  for (let i = -1; i <= 1; i++)
    for (let j = -1; j <= 1; j++) {
      cyl(rack, steel, 0.35 * i, 0.35 * j, 0.72, 0.155, 0.06, 'z', 12)
      cyl(rack, black, 0.35 * i, 0.35 * j, 0.76, 0.125, 0.03, 'z', 12)
      cyl(rack, red, 0.35 * i, 0.35 * j, 0.778, 0.071, 0.019, 'z', 10)
    }
  plate(rack, steel, 0, 0, -0.684, 1.13, 1.12, 0.078)
  const back = group(rack, 0, 0, -0.729, 0, PI)
  grill(back, 0, 0.164, 0, 0.883, 0.519, 6)
  danger(back, 0, -0.219, 0.047, 0.647)
  box(back, amber, 0, -0.406, 0.038, 0.31, 0.055, 0.031)
  for (const s of [-1, 1]) {
    const booster = group(b, s * 0.86, 0.78, -1.79, 0, PI)
    grill(booster, 0, 0, 0, 0.52, 0.24, 4)
    plate(b, iron, s * 0.865, -0.85, -1.08, 0.49, 0.52, 0.63, 0.27)
    link(b, steel, [s * 0.19, -1.23, -0.59], [s * 0.58, 0.12, -1.19], 0.074)
    for (let j = 0; j < 4; j++) box(b, steel, s * 0.922, -1.02 + j * 0.086, -1.441, 0.263, 0.036, 0.09)
    const wing = group(b, s * 1.19, 0.68, -1.19, -0.38, 0, -s * 0.37)
    plate(wing, s > 0 ? red : white, 0, 1.16, -0.374, 0.38, 0.74, 0.13)
    for (let j = 0; j < 4; j++) box(wing, iron, 0, 0.98 + j * 0.128, -0.44, 0.27, 0.061, 0.04)
    box(wing, amber, 0, 1.68, -0.35, 0.143, 0.07, 0.069)
  }
  for (let j = 0; j < 5; j++) plate(b, steel, 0, 0.34 - j * 0.24, -0.91, 0.54, 0.17, 0.33, -0.13)
  danger(rack, 0, 0.613, 0.694, 0.72)
  batch(b)
}
function helmet(torso) {
  const head = group(torso, 0, 0.64, 0.14)
  cyl(head, steel, 0, 0.085, 0, 0.36, 0.35)
  plate(head, black, 0, 0.43, 0.02, 0.96, 0.67, 0.93)
  shell(head, white, 0, 0, 0, [
    [0.49, 1.09, 1.17, 0.075],
    [0.66, 1.02, 1.09, 0.048],
    [0.86, 0.71, 0.78, -0.026],
    [0.89, 0.56, 0.67, -0.055],
  ])
  plate(head, iron, 0, 0.66, 0.486, 0.26, 0.32, 0.46, -0.42)
  box(head, light, 0, 0.705, 0.681, 0.116, 0.095, 0.053, -0.42)
  plate(head, black, 0, 0.392, 0.49, 0.95, 0.25, 0.32)
  for (const s of [-1, 1]) {
    box(head, light, s * 0.19, 0.407, 0.668, 0.374, 0.088, 0.027, 0, 0, s * 0.127)
    plate(head, white, s * 0.409, 0.28, 0.38, 0.205, 0.36, 0.49, 0.24, s * 0.21, s * 0.25)
    cyl(head, iron, s * 0.524, 0.457, 0.01, 0.234, 0.125, 'x', 10)
    cyl(head, trim, s * 0.599, 0.457, 0.01, 0.151, 0.04, 'x', 10)
    plate(head, trim, s * 0.494, 0.65, -0.18, 0.11, 0.51, 0.21, -0.26, 0, -s * 0.27)
  }
  link(head, iron, [0.55, 0.66, -0.2], [0.77, 1.54, -0.46], 0.027)
  plate(head, trim, 0, 0.212, 0.584, 0.39, 0.26, 0.23, 0.28)
  grill(head, 0, 0.21, 0.704, 0.23, 0.131, 3)
  batch(head)
  glow(head, 0, 0.415, 0.734, 1.35, 0.53, 0x00eeff, 0.74)
  return head
}
export function createKestrel() {
  const root = group()
  const pelvis = group(root, 0, 3.43, 0)
  plate(pelvis, black, 0, 0.08, 0, 1.92, 0.7, 1.19)
  plate(pelvis, trim, 0, 0.29, 0, 1.63, 0.22, 1.27)
  for (const s of [-1, 1]) {
    plate(pelvis, white, s * 0.69, -0.17, 0.69, 0.67, 0.83, 0.31, -0.3, s * 0.21, s * 0.19)
    plate(pelvis, iron, s * 0.72, -0.23, 0.88, 0.44, 0.21, 0.08, -0.27, s * 0.21, s * 0.19)
    plate(pelvis, trim, s * 1.14, -0.086, 0, 0.34, 0.83, 1.18, 0, 0, s * 0.34)
    plate(pelvis, white, s * 1.2, -0.11, -0.03, 0.29, 0.62, 0.94, 0, 0, s * 0.34)
  }
  plate(pelvis, iron, 0, -0.056, 0.74, 0.62, 0.82, 0.52, -0.21)
  for (const s of [-1, 1]) {
    const panel = group(pelvis, s * 0.714, -0.237, 0.931, -0.27, s * 0.21, s * 0.19)
    for (let i = 0; i < 5; i++) box(panel, steel, i * 0.068 - 0.136, 0, 0, 0.03, 0.12, 0.018)
    box(panel, iron, 0, 0.214, -0.043, 0.34, 0.024, 0.035)
  }
  danger(pelvis, 0, 0.08, 1.01, 0.41)
  batch(pelvis)
  const torso = group(root, 0, 4.99, 0)
  body(torso)
  const head = helmet(torso)
  const legs = [-1, 1].map((s) => leg(root, s))
  const arms = [-1, 1].map((s) => arm(torso, s))
  const gun = rifle(arms[0].elbow)
  const muzzle = group(gun, 0, -0.2, 4.1)
  const rig = { head, torso, pelvis, arms, legs }
  const { fine, variants } = installArmor(rig, { white, trim, red, amber, light })
  const pistons = suspension(rig)
  const paintsByZone = new Map()
  const marks = []
  root.traverse((o) => {
    if (!o.isMesh) return
    if (o.material.name.startsWith('Marking')) marks.push(o)
    if (![white, red, trim].includes(o.material)) return
    if (!paintsByZone.has(o.material)) paintsByZone.set(o.material, o.material.clone())
    o.material = paintsByZone.get(o.material)
  })
  const zones = [white, trim, red].map((m) => paintsByZone.get(m))
  let activeQuality
  function configure({
    frame = 'kestrel',
    parts = { core: frame, arms: frame, legs: frame },
    colors = ['#e2e1d8', '#949ea2', '#e13820'],
    finish: coat = 'Satin',
    decals = true,
    quality = 'High',
  } = {}) {
    activeQuality = quality
    for (const [key, objects] of Object.entries(variants))
      for (const obj of objects) obj.visible = key === parts[obj.userData.slot]
    zones.forEach((m, i) => {
      m.color.set(colors[i])
      finish(m, coat, quality === 'Performance')
    })
    for (const mark of marks) {
      const label = mark.material.name.slice(8)
      mark.visible = decals && (label === 'IF' || frames[parts.arms].id.endsWith(label))
      const color = zones[label === 'IF' ? 0 : 2].color
      mark.material.color.set(color.g * 0.6 + color.r * 0.3 + color.b * 0.1 > 0.43 ? 0x1b2026 : 0xfffaef)
    }
    for (const { mount } of arms)
      mount.scale.set(parts.arms === 'swift' ? 0.8 : 1, 1, parts.arms === 'swift' ? 0.89 : 1)
    for (const { hip } of legs) hip.scale.x = parts.legs === 'swift' ? 0.87 : 1
    torso.scale.x = parts.core === 'swift' ? 0.91 : parts.core === 'bastion' ? 1.08 : 1
    pelvis.scale.x = parts.legs === 'swift' ? 0.92 : 1
    root.name = frames[frame].id + ' ' + frames[frame].name
  }
  function setDetail(high) {
    for (const object of fine) object.visible = high
  }
  const jets = [-1, 1].flatMap((s) => [
    glow(torso, s * 0.86, -0.44, -2.27, 2, 2, 0x2accff),
    glow(legs[s === 1 ? 1 : 0].knee, 0, -0.95, -1.04, 1, 1, 0x2accff),
  ])
  function pose(
    t,
    combat = false,
    speed = 0,
    lift = 0,
    dash = false,
    kick = 0,
    aim = 0,
    strafe = 0,
    landing = 0,
    dive = false,
    travel = 0,
  ) {
    const compress = Math.sin(Math.min(1, landing / 0.34) * PI) * 0.38
    pelvis.position.y = 3.43 - compress
    torso.position.y = 4.99 + Math.sin(t * 1.8) * 0.022 - compress
    torso.rotation.x =
      T.MathUtils.clamp(travel, -1, 1) * 0.14 + compress * 0.39 + (dash ? 0.14 : dive ? 0.29 : 0)
    torso.rotation.y = combat ? 0 : -0.083
    torso.rotation.z = combat ? -strafe * 0.13 : 0
    head.rotation.y = combat ? 0 : -0.21 + Math.sin(t * 0.6) * 0.08
    for (const { hip, knee, foot, s } of legs) {
      const float = lift * Math.sin(t * 3.5 + s * 1.2) * 0.071
      hip.rotation.x =
        -0.14 -
        s * (combat ? 0.27 * speed : 0.12) -
        lift * 0.27 +
        (dash ? 0.24 : 0) -
        compress * 0.65 +
        float
      knee.rotation.x = 0.24 + lift * (dive ? 0.15 : 0.47) + speed * 0.18 + compress * 1.36 - float
      hip.rotation.z = s * (0.25 - speed * 0.06) + strafe * 0.14
      foot.quaternion.copy(hip.quaternion).multiply(knee.quaternion).invert()
      foot.rotateY(s * 0.18)
      foot.rotateX(lift * 0.23)
      const offset = foot.position
        .clone()
        .applyQuaternion(knee.quaternion)
        .add(knee.position)
        .applyQuaternion(hip.quaternion)
      hip.position.y = 0.375 - offset.y + speed * 0.13 - lift * 0.32
    }
    for (const { mount, elbow, s } of arms) {
      mount.rotation.z = s * 0.115
      mount.rotation.x = combat && s < 0 ? -0.79 + kick * 0.09 : 0.14
      elbow.rotation.x = combat && s < 0 ? -0.72 : -0.38
    }
    gun.rotation.x = combat ? 1.51 - torso.rotation.x - aim : 0.91
    gun.rotation.y = combat ? -0.042 : -0.32
    pistons()
    for (const jet of jets) {
      jet.visible = combat
      jet.material.opacity = dash ? 1 : 0.5 + speed * 0.33 + lift * 0.32
      jet.scale.setScalar((dash ? 4 : 1.2 + lift + speed) * (0.96 + Math.sin(t * 71) * 0.04))
    }
  }
  root.name = 'VX-07 Kestrel'
  pelvis.name = 'Pelvis'
  torso.name = 'Core'
  head.name = 'Head'
  gun.name = 'Pulse rifle'
  muzzle.name = 'Muzzle'
  for (const { hip, knee, foot, s } of legs) {
    const side = s > 0 ? 'L' : 'R'
    hip.name = 'Hip.' + side
    knee.name = 'Knee.' + side
    foot.name = 'Foot.' + side
  }
  for (const { mount, elbow, s } of arms) {
    mount.name = 'Shoulder.' + (s > 0 ? 'L' : 'R')
    elbow.name = 'Elbow.' + (s > 0 ? 'L' : 'R')
  }
  configure()
  pose(0)
  return {
    root,
    muzzle,
    pose,
    configure,
    setDetail,
    rig,
    get quality() {
      return activeQuality
    },
  }
}
