import * as T from 'three'
import { PI, mesh, group, box, plate, shell, cyl, batch, texture, standard, link } from './parts'

const sides = [-1, 1]
const chrome = standard(0xabb4bf, 0.92, 0.24)
const graphite = standard(0x181e27, 0.74, 0.44)
const nickel = standard(0x7b838a, 0.88, 0.35)
const copper = standard(0xc37942, 0.76, 0.31)
const metals = [graphite, nickel, chrome, copper]
const engraved = standard(0xffffff, 0.8, 0.36, { vertexColors: true })
// Consolidate the small mixed-metal fittings into one draw per moving pivot.
function bake(part) {
  part.traverse((o) => {
    if (!o.isMesh || !metals.includes(o.material)) return
    const rgb = o.material.color
    const count = o.geometry.attributes.position.count
    const colors = new T.BufferAttribute(new Float32Array(count * 3), 3)
    for (let i = 0; i < count; i++) colors.setXYZ(i, rgb.r, rgb.g, rgb.b)
    o.geometry.setAttribute('color', colors)
    o.material = engraved
  })
  batch(part)
}
function wire(p, mat, r, ...points) {
  const line = new T.CatmullRomCurve3(points.map((v) => new T.Vector3(...v)))
  mesh(p, new T.TubeGeometry(line, 20, r, 8, false), mat)
}
// All surface hardware is built facing the local positive Z axis.
function bolt(p, x, y, z, r = 0.031) {
  cyl(p, graphite, x, y, z, r * 1.35, r * 0.44, 'z', 12)
  cyl(p, nickel, x, y, z + r * 0.31, r, r * 0.36, 'z', 6)
  cyl(p, graphite, x, y, z + r * 0.52, r * 0.48, r * 0.09, 'z', 6)
}
function bearing(p, x, y, z, r) {
  const be = group(p, x, y, z)
  for (const [m, rad, d] of [
    [graphite, 1, 0],
    [nickel, 0.85, 0.085],
    [graphite, 0.72, 0.14],
    [chrome, 0.49, 0.195],
    [graphite, 0.32, 0.24],
  ]) {
    cyl(be, m, 0, 0, r * d, r * rad, r * 0.12, 'z', 32)
  }
  for (let i = 0; i < 8; i++) {
    const a = (i * PI) / 4
    cyl(
      be,
      graphite,
      Math.cos(a) * r * 0.79,
      Math.sin(a) * r * 0.79,
      r * 0.147,
      r * 0.045,
      r * 0.05,
      'z',
      6,
    )
  }
}
function nozzle(p, x, y, z, r) {
  const mount = group(p, x, y, z, -0.34)
  const rim = group(mount, 0, 0, -r, 0, PI)
  for (const [scale, d, material] of [
    [1.03, 0, nickel],
    [0.87, 0.035, graphite],
    [0.71, 0.049, chrome],
  ]) {
    mesh(rim, new T.TorusGeometry(scale * r, r * 0.046, 6, 36), material, 0, 0, r * d)
  }
  for (let i = 0; i < 16; i++) {
    const fin = group(rim, 0, 0, 0, 0, 0, (i * PI) / 8)
    plate(
      fin,
      i % 4 === 0 ? copper : graphite,
      0,
      0.932 * r,
      0.033 * r,
      0.27 * r,
      0.162 * r,
      0.23 * r,
      -0.27,
    )
    box(fin, nickel, 0, 0.934 * r, 0.14 * r, 0.175 * r, 0.06 * r, 0.025 * r)
  }
  bearing(rim, 0, 0, 0.103 * r, 0.4 * r)
}
function serialMaterial() {
  const map = texture(512, 192, (c) => {
    c.fillStyle = '#242c32'
    c.font = '900 74px Arial'
    c.fillText('IF  /  01', 4, 70)
    c.fillStyle = '#d27624'
    c.fillRect(377, 15, 126, 54)
    c.fillStyle = '#212327'
    c.font = 'bold 29px monospace'
    c.fillText('SERVICE    •    KEEP CLEAR', 4, 117)
    for (let j = 0; j < 60; j++) c.fillRect(6 + j * 8, 132, 2 + (j % 5), 44)
  })
  return standard(0xffffff, 0.18, 0.53, { map, alphaTest: 0.45 })
}

export function installArmor({ head, torso, pelvis, arms, legs }, { white, trim, red, amber, light }) {
  const parts = [],
    fine = [],
    variants = { swift: [], bastion: [], kestrel: [], strix: [], atlas: [] }
  const serial = serialMaterial()
  function layer(p, collection) {
    const obj = group(p)
    parts.push(obj)
    if (collection && collection !== fine) {
      obj.userData.slot =
        p === head || p === torso ? 'core' : legs.some((leg) => leg.knee === p) ? 'legs' : 'arms'
    }
    collection?.push(obj)
    return obj
  }
  const crown = layer(head),
    face = layer(head, fine)
  const mantle = layer(torso),
    core = layer(torso, fine)
  const waist = layer(pelvis),
    belt = layer(pelvis, fine)
  const breast = group(mantle, 0, -0.025, 1.318)
  plate(breast, graphite, 0, 0.036, 0, 0.492, 0.464, 0.126)
  plate(breast, trim, 0, 0.04, 0.05, 0.39, 0.34, 0.082)
  plate(breast, graphite, 0, 0.04, 0.1, 0.34, 0.254, 0.072)
  box(breast, light, 0, 0.05, 0.14, 0.256, 0.063, 0.014)
  for (const s of sides) {
    // Split brow, cheek rails, comms receivers and a swept sensor blade.
    const visor = group(crown, s * 0.264, 0.537, 0.639, 0, s * 0.12, s * 0.136)
    plate(visor, graphite, 0, 0, 0, 0.514, 0.088, 0.165)
    plate(visor, white, 0, 0.077, -0.027, 0.53, 0.133, 0.2, -0.31)
    plate(crown, trim, s * 0.31, 0.748, 0.185, 0.173, 0.182, 0.6, -0.26, 0, s * 0.24)
    plate(crown, white, s * 0.474, 0.237, 0.507, 0.142, 0.338, 0.435, 0.31, s * 0.21, s * 0.34)
    plate(crown, graphite, s * 0.347, 0.292, 0.627, 0.103, 0.147, 0.105, 0, 0, s * 0.25)
    const ear = group(face, s * 0.633, 0.459, 0.01, 0, (s * PI) / 2)
    bearing(ear, 0, 0, 0, 0.158)
    wire(
      face,
      copper,
      0.026,
      [s * 0.51, 0.46, -0.07],
      [s * 0.54, 0.24, -0.26],
      [s * 0.426, 0.158, -0.456],
      [s * 0.24, 0.245, -0.49],
    )
    for (let j = 0; j < 3; j++)
      box(
        face,
        graphite,
        s * 0.425,
        0.636 + j * 0.045,
        0.444 - j * 0.064,
        0.081,
        0.018,
        0.099,
        -0.63,
        0,
        -0.1 * s,
      )
    const blade = group(crown, s * 0.526, 0.554, -0.088, -0.38, 0, -s * 0.46)
    shell(blade, white, 0, 0, 0, [
      [0.04, 0.135, 0.31],
      [0.36, 0.128, 0.27],
      [0.7, 0.066, 0.091, -0.089],
    ])
    box(blade, red, 0, 0.435, 0.079, 0.087, 0.078, 0.046, -0.58)
    // Laminated chest plates follow the angled intakes.
    const collar = group(mantle, s * 0.81, 0.47, 0.81, -0.52, s * 0.18, s * 0.15)
    plate(collar, graphite, 0, 0, 0, 1.01, 0.281, 0.19)
    plate(collar, white, 0, 0.034, 0.036, 0.916, 0.248, 0.215)
    plate(collar, trim, s * 0.39, -0.012, 0.133, 0.126, 0.218, 0.051)
    const side = group(mantle, s * 0.797, -0.227, 1, 0, s * 0.22, s * 0.23)
    plate(side, graphite, 0, 0, 0, 0.918, 0.133, 0.203)
    plate(side, white, 0, -0.081, 0.031, 0.863, 0.152, 0.206)
    plate(side, trim, s * 0.33, -0.103, 0.091, 0.109, 0.216, 0.134)
    for (const i of sides) {
      bolt(core, s * 0.82 + i * 0.326, -0.248 + i * s * 0.062, 1.149 - i * s * 0.074, 0.023)
      bolt(core, s * 0.197, 0.009 + i * 0.138, 1.388, 0.017)
    }
    const flank = group(mantle, s * 0.486, -0.525, 0.648, 0, s * 0.32, s * 0.28)
    for (let i = 0; i < 3; i++)
      plate(flank, i === 0 ? trim : graphite, 0, -i * 0.119, -i * 0.045, 0.319, 0.097, 0.32, 0.16)
    wire(
      core,
      nickel,
      0.041,
      [s * 0.89, -0.295, 0.421],
      [s * 0.89, -0.55, 0.652],
      [s * 0.701, -0.846, 0.615],
      [s * 0.625, -1.066, 0.312],
    )
    wire(
      core,
      copper,
      0.023,
      [s * 0.75, -0.46, 0.403],
      [s * 0.756, -0.582, 0.576],
      [s * 0.63, -0.82, 0.585],
      [s * 0.552, -0.946, 0.477],
    )
    for (let j = 0; j < 3; j++) box(core, nickel, s * 0.15, -0.86 - j * 0.16, 0.686, 0.185, 0.034, 0.05)
    const flap = group(waist, s * 1.075, -0.144, 0.494, -0.22, s * 0.48, s * 0.21)
    plate(flap, graphite, 0, 0, 0, 0.364, 0.797, 0.334)
    plate(flap, white, s * 0.043, 0.031, 0.089, 0.336, 0.712, 0.301)
    plate(flap, trim, s * 0.047, 0.293, 0.188, 0.354, 0.13, 0.167)
    box(flap, graphite, s * 0.042, -0.119, 0.248, 0.236, 0.022, 0.026)
    const lap = group(belt, s * 0.693, -0.16, 0.914, -0.29, s * 0.21, s * 0.19)
    for (const i of sides) bolt(lap, i * 0.209, 0.224, 0, 0.023)
    mesh(lap, new T.PlaneGeometry(0.364, 0.119), serial, 0, 0.124, 0.028)
    plate(waist, trim, s * 0.203, -0.059, 0.992, 0.128, 0.57, 0.142, -0.195, 0, -s * 0.146)
    // Rear armor, insulated feed lines and machined exhaust vanes.
    plate(mantle, graphite, s * 0.471, 0.137, -1.538, 0.179, 1.279, 0.186)
    for (let j = 0; j < 7; j++)
      plate(core, nickel, s * 0.469, 0.686 - j * 0.108, -1.654, 0.158, 0.065, 0.084, -0.21)
    wire(
      core,
      graphite,
      0.081,
      [s * 0.689, 0.57, -1.48],
      [s * 0.473, 0.742, -1.723],
      [s * 0.296, 0.397, -1.79],
      [s * 0.305, -0.239, -1.44],
      [s * 0.351, -0.67, -1.113],
    )
    wire(
      core,
      copper,
      0.033,
      [s * 0.474, 0.518, -1.59],
      [s * 0.311, 0.596, -1.697],
      [s * 0.209, 0.311, -1.725],
      [s * 0.206, -0.226, -1.371],
      [s * 0.25, -0.64, -1.102],
    )
    nozzle(core, s * 0.86, -0.11, -1.65, 0.43)
    nozzle(core, s * 1.44, 0.04, -1.26, 0.26)
    const backpack = group(mantle, s * 1.19, 0.68, -1.19, -0.38, 0, -s * 0.37)
    plate(backpack, white, s * 0.236, 1.187, -0.014, 0.158, 1.02, 0.609)
    plate(backpack, red, s * 0.238, 1.516, -0.04, 0.164, 0.142, 0.65)
    plate(backpack, graphite, 0, 1.656, 0.194, 0.344, 0.28, 0.159)
    box(backpack, amber, 0, 1.689, 0.278, 0.194, 0.05, 0.029)
  }
  for (const { mount, elbow, s } of arms) {
    const color = s === 1 ? red : white
    const shoulder = layer(mount),
      fasteners = layer(mount, fine)
    const cuff = layer(elbow),
      hand = layer(elbow, fine)
    const lip = group(shoulder, s * 0.27, -0.405, 0.7)
    plate(lip, graphite, 0, 0, 0, 1.23, 0.105, 0.226)
    plate(lip, trim, s * 0.023, -0.067, 0.021, 1.15, 0.067, 0.163)
    for (const i of sides) {
      box(lip, nickel, i * 0.409, 0, 0.112, 0.078, 0.055, 0.039)
      bolt(fasteners, s * 0.262 + 0.445 * i, -0.266, 0.781, 0.029)
      bolt(fasteners, s * 0.211 + 0.449 * i, 0.237, 0.788, 0.029)
      const latch = group(fasteners, s * 0.332 + i * 0.343, 0.627, -0.354)
      plate(latch, graphite, 0, 0.125, 0, 0.125, 0.063, 0.43)
      for (let j = 0; j < 4; j++) box(latch, nickel, 0, 0.162, 0.14 - j * 0.09, 0.108, 0.019, 0.025)
    }
    const cap = group(shoulder, s * 0.276, 0.626, -0.168)
    plate(cap, graphite, 0, 0.04, 0, 1.249, 0.161, 0.95)
    plate(cap, color, 0, 0.119, 0.036, 1.149, 0.129, 0.934)
    const out = group(shoulder, s * 1.123, 0.024, -0.035, 0, (s * PI) / 2, 0.16 * s)
    plate(out, graphite, 0, 0, 0, 1.236, 0.891, 0.335)
    plate(out, color, 0, 0.033, 0.078, 1.224, 0.811, 0.31)
    const socket = group(fasteners, s * 1.123, 0.024, -0.035, 0, (s * PI) / 2, 0.16 * s)
    bearing(socket, 0, 0.055, 0.247, 0.313)
    for (let j = 0; j < 4; j++) box(out, graphite, -0.37 + j * 0.245, -0.313, 0.232, 0.141, 0.075, 0.044)
    const wing = group(shoulder, s * 0.982, -0.313, 0.607, -0.123, 0, -0.235 * s)
    shell(wing, color, 0, 0, 0, [
      [-0.463, 0.265, 0.296, 0.029, s * 0.234],
      [-0.119, 0.446, 0.394, 0.052, s * 0.127],
      [0.486, 0.531, 0.373, 0, 0],
      [0.653, 0.392, 0.328, -0.086, -s * 0.079],
    ])
    for (let j = 0; j < 3; j++)
      box(wing, graphite, s * (0.109 + j * 0.032), 0.068 - j * 0.117, 0.242, 0.289, 0.057, 0.053, 0.04)
    plate(wing, trim, s * 0.009, 0.423, 0.158, 0.391, 0.099, 0.079, 0.15)
    const ring = group(fasteners, s * 0.508, -1.36, 0, 0, (s * PI) / 2)
    bearing(ring, 0, 0, 0, 0.212)
    for (const i of sides) {
      wire(
        fasteners,
        i === 1 ? graphite : copper,
        0.036,
        [s * 0.32, -0.536, i * 0.23],
        [s * 0.451, -0.795, i * 0.281],
        [s * 0.41, -1.09, i * 0.255],
        [s * 0.332, -1.24, i * 0.192],
      )
      plate(cuff, trim, 0.261 * i, -0.799, 0.434, 0.117, 0.64, 0.135, 0.132, 0, -0.134 * i)
      bolt(hand, i * 0.229, -0.961, 0.462, 0.024)
    }
    const guard = group(cuff, s * 0.509, -0.564, -0.024, 0, (s * PI) / 2, -0.038)
    plate(guard, graphite, 0, 0, 0, 1.021, 1.106, 0.26)
    plate(guard, color, 0, 0.009, 0.075, 0.969, 1.034, 0.239)
    plate(guard, trim, 0, 0.298, 0.191, 0.686, 0.222, 0.062)
    for (let j = 0; j < 4; j++)
      box(guard, graphite, 0, 0.074 - j * 0.113, 0.21, 0.481, 0.059, 0.053, 0.14)
    for (let j = 0; j < 4; j++) {
      const finger = group(hand, 0.354 * s, -1.613, 0.267 - j * 0.155, 0, (s * PI) / 2)
      cyl(finger, nickel, 0, 0.114, 0, 0.06, 0.043, 'z', 12)
      cyl(finger, graphite, 0, 0.114, 0.028, 0.04, 0.026, 'z', 6)
      plate(finger, graphite, 0, -0.049, 0, 0.111, 0.131, 0.033)
    }
    for (let j = 0; j < 3; j++)
      cyl(hand, j === 1 ? copper : nickel, 0, -1.17 - j * 0.071, 0, 0.352, 0.036, 'y', 24)
  }
  for (const { hip, knee, foot, s } of legs) {
    const thigh = layer(hip),
      joint = layer(hip, fine),
      calf = layer(knee),
      lower = layer(knee, fine)
    const tread = layer(foot),
      boot = layer(foot, fine)
    plate(thigh, graphite, 0, -0.701, 0.514, 0.754, 0.48, 0.218, -0.13)
    plate(thigh, white, 0, -0.689, 0.557, 0.673, 0.404, 0.203, -0.13)
    for (const i of sides) {
      wire(
        joint,
        graphite,
        0.042,
        [i * 0.227, -0.34, -0.33],
        [i * 0.231, -0.589, -0.568],
        [i * 0.216, -1.03, -0.504],
        [i * 0.216, -1.21, -0.265],
      )
      bolt(joint, 0.233 * i, -0.79, 0.67, 0.031)
      plate(calf, trim, i * 0.31, -0.153, 0.624, 0.15, 0.768, 0.293, 0.18, 0, -i * 0.188)
      plate(calf, graphite, i * 0.29, -0.985, 0.562, 0.119, 0.66, 0.152, 0.135, 0, 0.1 * i)
      for (let j = 0; j < 4; j++)
        box(lower, nickel, 0.29 * i, -0.828 - j * 0.088, 0.636, 0.1, 0.033, 0.04)
      const edge = group(tread, 0.507 * i, -0.163, 0.177)
      plate(edge, graphite, 0, 0, 0, 0.16, 0.243, 1.567)
      for (let k = 0; k < 8; k++)
        box(edge, nickel, i * 0.089, -0.006, -0.65 + k * 0.186, 0.028, 0.145, 0.129, -0.32)
      bolt(boot, 0.384 * i, -0.189, 1.171, 0.049)
    }
    const hub = group(lower, s * 0.613, 0, 0, 0, (s * PI) / 2)
    bearing(hub, 0, 0, 0, 0.274)
    const ankle = group(lower, s * 0.554, -1.55, 0, 0, (s * PI) / 2)
    bearing(ankle, 0, 0, 0, 0.209)
    nozzle(lower, 0, -0.78, -0.52, 0.31)
    const greave = group(calf, s * 0.561, -0.896, -0.098, 0.13, 0, -0.143 * s)
    plate(greave, graphite, 0, 0, 0, 0.285, 1.042, 0.945)
    plate(greave, s > 0 ? red : white, 0.047 * s, 0, 0, 0.259, 1.011, 0.849)
    for (let i = 0; i < 5; i++)
      box(greave, graphite, 0.17 * s, -0.267 + i * 0.109, -0.061, 0.044, 0.052, 0.565, -0.14)
    plate(tread, trim, 0, 0.035, 1.089, 0.676, 0.115, 0.21)
    plate(tread, graphite, 0, 0.041, 1.195, 0.511, 0.067, 0.024)
    for (let j = 0; j < 5; j++) box(boot, nickel, 0.187 - j * 0.094, 0.045, 1.211, 0.034, 0.056, 0.013)
  }
  // Recessed light housings and removable service covers.
  const sockets = group(core, -1.86, 1.25, -0.77, -0.18, 0, 0.08)
  for (let x = -1; x <= 1; x++)
    for (let y = -1; y <= 1; y++) {
      const ring = group(sockets, x * 0.35, y * 0.35, 0.782)
      mesh(ring, new T.TorusGeometry(0.131, 0.012, 6, 24), nickel)
      for (let i = 0; i < 4; i++) {
        const collar = group(ring, 0, 0, 0, 0, 0, (i * PI) / 2)
        box(collar, graphite, 0, 0.131, 0.007, 0.058, 0.026, 0.016)
      }
    }
  for (const s of sides) {
    const upper = group(core, s * 0.83, 0.545, 0.913, -0.52, s * 0.18, s * 0.15)
    for (const i of sides) {
      bolt(upper, i * 0.283, 0.012, 0.061, 0.022)
      bolt(face, s * 0.245, 0.619, 0.757, 0.018)
    }
    const brow = group(face, s * 0.274, 0.422, 0.682, 0, s * 0.072, s * 0.12)
    for (let j = 0; j < 3; j++)
      box(brow, graphite, -s * (0.003 + j * 0.041), 0, 0.005, 0.012, 0.072, 0.029)
    const { mount, elbow } = arms.find((a) => a.s === s)
    const { knee } = legs.find((l) => l.s === s)
    const shoulder = layer(mount, fine),
      wrist = layer(elbow, fine),
      shin = layer(knee, fine)
    const pauldron = group(shoulder, s * 0.982, -0.313, 0.607, -0.123, 0, -0.235 * s)
    for (const i of sides) {
      bolt(pauldron, i * 0.134, 0.296, 0.221, 0.022)
      bolt(pauldron, i * 0.078 + s * 0.21, -0.322, 0.196, 0.019)
      bolt(wrist, i * 0.269 + 0.046 * s, -0.38, 0.531, 0.025)
      bolt(shin, i * 0.162, -0.513, 0.717, 0.021)
      const joint = group(shoulder, i * 0.251, -0.998, 0.323)
      cyl(joint, chrome, 0, 0, 0, 0.07, 0.333, 'y', 18)
      for (let j = 0; j < 6; j++)
        cyl(joint, j === 4 ? copper : graphite, 0, 0.129 - j * 0.039, 0, 0.091, 0.023, 'y', 20)
      const knuckle = group(wrist, i * 0.221, -1.528, 0.327)
      bearing(knuckle, 0, 0, 0, 0.077)
      const brace = group(shin, i * 0.344, -0.984, -0.37)
      for (let j = 0; j < 4; j++) cyl(brace, nickel, 0, -j * 0.076, 0, 0.119, 0.041, 'y', 16)
    }
    // Recessed knee guard and wraparound hydraulic lines.
    const hood = group(shin, 0, 0.167, 0.768)
    plate(hood, graphite, 0, 0.067, 0.016, 0.499, 0.052, 0.099)
    for (let j = 0; j < 5; j++) box(hood, nickel, j * 0.083 - 0.166, 0.065, 0.066, 0.046, 0.038, 0.025)
    wire(
      shin,
      graphite,
      0.042,
      [s * 0.414, -0.41, -0.268],
      [s * 0.574, -0.547, -0.411],
      [s * 0.581, -0.793, -0.591],
      [s * 0.428, -1.154, -0.66],
      [s * 0.32, -1.298, -0.416],
    )
    wire(
      shin,
      copper,
      0.025,
      [s * 0.385, -0.425, -0.309],
      [s * 0.514, -0.536, -0.483],
      [s * 0.512, -0.77, -0.649],
      [s * 0.372, -1.097, -0.686],
      [s * 0.303, -1.224, -0.44],
    )
    const bicep = group(shoulder, 0, -0.688, 0.41)
    plate(bicep, graphite, 0, -0.043, 0, 0.489, 0.232, 0.112)
    for (let i = 0; i < 4; i++) box(bicep, nickel, 0, -0.122 + i * 0.049, 0.061, 0.399, 0.023, 0.031)
    const shield = group(wrist, s * 0.509, -0.564, -0.024, 0, (s * PI) / 2, -0.038)
    for (const i of sides) {
      bolt(shield, i * 0.34, -0.339, 0.195, 0.027)
      bolt(shield, i * 0.338, 0.384, 0.213, 0.025)
    }
    // Looped coolant lines remain rigid relative to the paired engines.
    for (const i of sides) {
      wire(
        core,
        i > 0 ? nickel : graphite,
        0.038,
        [s * (1.21 + i * 0.05), 0.32, -1.54],
        [s * (1.39 + i * 0.053), 0.36, -1.69],
        [s * (1.63 + i * 0.052), 0.14, -1.62],
        [s * (1.69 + i * 0.055), -0.187, -1.486],
        [s * (1.34 + i * 0.043), -0.468, -1.426],
        [s * (1.07 + i * 0.051), -0.397, -1.481],
      )
      // Articulated boot hinge and fittings on both sides.
      const foot = legs.find((l) => l.s === s).foot
      const heel = layer(foot, fine)
      const axle = group(heel, 0.588 * i, -0.091, -0.355, 0, (i * PI) / 2)
      bearing(axle, 0, 0, 0, 0.127)
      const feed = group(shoulder, s * 0.12 + i * 0.387, 0.313, -0.781, 0, PI)
      bearing(feed, 0, 0, 0, 0.108)
      const clasp = group(wrist, i * 0.222, -1.528, -0.326, 0, PI)
      bearing(clasp, 0, 0, 0, 0.067)
    }
    const tail = group(core, s * 0.842, -0.743, -1.398, 0, PI)
    bearing(tail, 0, 0, 0.087, 0.157)
    for (let j = 0; j < 3; j++) {
      const collar = group(core, s * (0.47 + j * 0.129), 0.75, -1.693, -0.4, 0, -0.28 * s)
      cyl(collar, graphite, 0, 0, 0, 0.054, 0.34, 'y', 12)
      for (const i of sides) cyl(collar, nickel, 0, 0.11 * i, 0, 0.061, 0.045, 'y', 16)
    }
  }
  // Distinct external profiles on the same articulated chassis.
  for (const s of sides) {
    const arm = arms.find((a) => a.s === s)
    const leg = legs.find((l) => l.s === s)
    // Strix has paired swept radiators, a split crest and vectored ankle jets.
    const wingRoot = layer(torso, variants.strix)
    const fin = group(wingRoot, s * 1.03, 0.33, -1.61, -0.48, 0, -s * 1.05)
    for (let i = 0; i < 2; i++) {
      const blade = group(fin, s * i * 0.64, 0, 0, 0, 0, -s * i * 0.38)
      const tip = 4.25 - i * 0.68
      shell(blade, graphite, 0, 0, 0, [
        [0, 0.66, 1.17],
        [1.68, 0.8, 1.05],
        [tip, 0.1, 0.19, -0.5],
      ])
      shell(blade, i ? trim : white, 0, 0, 0.09, [
        [0.46, 0.78, 1.05],
        [1.8, 0.79, 0.97],
        [tip - 0.25, 0.15, 0.19, -0.45],
      ])
      plate(blade, red, 0, 1.68, 0, 0.83, 0.35, 1.13)
      for (const z of [-0.56, 0.61]) {
        for (let j = 0; j < 4; j++)
          box(blade, j === 3 ? light : graphite, 0, 0.74 + j * 0.17, z, 0.58, 0.08, 0.09)
      }
      cyl(blade, graphite, 0, 0.28, -0.52, 0.39, 0.45, 'z')
      cyl(blade, trim, 0, 0.28, -0.76, 0.31, 0.08, 'z')
      cyl(blade, light, 0, 0.28, -0.81, 0.22, 0.045, 'z')
    }
    const crest = group(layer(head, variants.strix), s * 0.32, 0.61, 0.41, -0.5, 0, -s * 0.82)
    shell(crest, red, 0, 0, 0, [
      [0, 0.22, 0.29],
      [0.46, 0.26, 0.24],
      [1.38, 0.048, 0.08],
    ])
    box(crest, light, 0, 0.35, 0.14, 0.1, 0.58, 0.03)
    const spur = group(layer(arm.mount, variants.strix), s * 0.55, 0.55, 0.12, -0.55, 0, -s * 0.65)
    shell(spur, trim, 0, 0, 0, [
      [0, 0.91, 1.3],
      [0.67, 0.67, 1],
      [1.84, 0.09, 0.22, -0.23],
    ])
    plate(spur, red, 0, 0.52, 0, 0.81, 0.22, 1.23)
    for (let i = 0; i < 3; i++) box(spur, light, 0, 0.15 + i * 0.1, 0.626, 0.52, 0.04, 0.06)
    const jet = group(layer(leg.knee, variants.strix), s * 0.62, -0.74, -0.18, 0.35, 0, -s * 0.2)
    plate(jet, graphite, 0, 0, 0, 0.52, 1.45, 0.82)
    shell(jet, white, 0, 0, 0, [
      [-0.46, 0.64, 1],
      [0.29, 0.64, 0.87],
      [1.14, 0.25, 0.31, -0.36],
    ])
    plate(jet, red, 0, -0.38, 0, 0.68, 0.21, 1.08)
    for (const z of [-0.26, 0.26]) {
      cyl(jet, trim, 0, -0.74, z, 0.24, 0.36)
      cyl(jet, light, 0, -0.94, z, 0.16, 0.045)
    }
    // Atlas carries a tall heat exchanger and layered forearm and calf guards.
    const radiator = group(layer(torso, variants.atlas), s * 1.22, 0.48, -1.91, -0.17, 0, -s * 0.23)
    plate(radiator, graphite, 0, 0.26, 0, 0.97, 3.05, 1.02)
    for (const x of [-0.48, 0.48]) plate(radiator, white, x, 0.4, 0, 0.16, 2.85, 1.11)
    plate(radiator, red, 0, 1.71, 0, 1.15, 0.42, 1.18)
    for (let j = 0; j < 10; j++) {
      plate(radiator, nickel, 0, 1.34 - j * 0.218, -0.52, 0.82, 0.11, 0.24, -0.46)
      box(radiator, j % 3 === 0 ? light : graphite, 0, 1.34 - j * 0.218, 0.523, 0.67, 0.062, 0.045)
    }
    const mask = layer(head, variants.atlas)
    plate(mask, trim, s * 0.44, 0.74, 0.15, 0.46, 0.4, 1.05, 0.12, 0, -s * 0.18)
    plate(mask, graphite, s * 0.32, 0.45, 0.68, 0.66, 0.31, 0.19, 0, s * 0.16)
    box(mask, amber, s * 0.3, 0.44, 0.79, 0.5, 0.07, 0.07, 0, s * 0.16)
    const pad = group(layer(arm.mount, variants.atlas), s * 0.47, 0.5, 0, 0, 0, s * 0.15)
    plate(pad, graphite, 0, 0, 0, 2.23, 1.12, 1.99)
    plate(pad, white, 0, 0.44, 0, 2.31, 0.62, 2.15)
    for (let j = 0; j < 3; j++) {
      const tile = group(pad, s * (0.92 + j * 0.14), -0.16 - j * 0.44, 0, 0, 0, s * 0.2)
      plate(tile, j === 0 ? red : trim, 0, 0, 0, 0.84, 0.59, 2.11)
      for (const z of [-1.054, 1.054]) box(tile, graphite, 0, 0, z, 0.48, 0.102, 0.06)
    }
    for (let j = 0; j < 5; j++) {
      box(pad, graphite, s * (0.8 - j * 0.27), 0.45, 1.075, 0.158, 0.34, 0.066)
      box(pad, graphite, s * (0.8 - j * 0.27), 0.45, -1.075, 0.158, 0.34, 0.066)
    }
    const cuff = group(layer(arm.elbow, variants.atlas), s * 0.74, -0.63, 0, 0, (s * PI) / 2)
    plate(cuff, graphite, 0, 0, 0, 1.5, 2.06, 0.69)
    plate(cuff, white, 0, 0, 0.33, 1.56, 1.93, 0.28)
    bearing(cuff, 0, 0.13, 0.49, 0.49)
    plate(cuff, red, 0, -0.64, 0.5, 1.44, 0.23, 0.12)
    const shinAtlas = group(layer(leg.knee, variants.atlas), s * 0.63, -0.61, 0.04)
    plate(shinAtlas, graphite, 0, 0, 0, 0.87, 1.81, 1.56)
    for (let j = 0; j < 3; j++) {
      plate(shinAtlas, j === 1 ? red : white, s * 0.1, 0.59 - j * 0.564, 0, 0.98, 0.56, 1.64, -0.13)
      box(shinAtlas, graphite, 0, 0.59 - j * 0.564, 0.817, 0.58, 0.11, 0.04)
    }
    for (const v of [-0.35, 0.35]) cyl(shinAtlas, nickel, s * 0.6, v, 0, 0.29, 0.16, 'x')
    const stabilizer = layer(torso, variants.swift)
    const vane = group(stabilizer, s * 1.36, 0.38, -1.26, -0.57, 0, -s * 0.873)
    for (let j = 0; j < 2; j++) {
      const wing = group(vane, s * 0.37 * j, -j * 0.15, 0, 0, 0, -s * j * 0.172)
      shell(wing, graphite, 0, 0, 0, [
        [0, 0.57, 0.97],
        [1.33, 0.614, 0.8],
        [3 - j * 0.4, 0.117, 0.23, -0.13],
      ])
      shell(wing, j ? trim : white, 0, 0, 0.161, [
        [0.38, 0.68, 0.75],
        [1.28, 0.617, 0.616],
        [2.92 - j * 0.4, 0.069, 0.165, -0.149],
      ])
      plate(wing, red, 0, 1.365, 0.041, 0.631, 0.211, 0.746)
      box(wing, light, 0, 1.128, 0.494, 0.381, 0.041, 0.055)
    }
    const spoiler = layer(leg.knee, variants.swift)
    plate(spoiler, trim, s * 0.63, -0.769, -0.559, 0.136, 0.657, 1.768, -0.45)
    const pauldron = layer(arm.mount, variants.bastion)
    const cap = group(pauldron, s * 0.41, 0.189, 0)
    plate(cap, graphite, 0, 0.529, 0, 2.023, 0.528, 1.71)
    plate(cap, s > 0 ? red : white, 0, 0.688, 0, 2.093, 0.471, 1.761)
    for (let j = 0; j < 5; j++)
      plate(cap, nickel, s * (0.65 - j * 0.22), 0.713, 0.894, 0.108, 0.248, 0.062)
    for (let j = 0; j < 3; j++) {
      const tile = group(cap, s * (1.017 + j * 0.048), 0.237 - j * 0.435, 0, 0, 0, 0.174 * s)
      plate(tile, graphite, 0, 0, 0, 0.497, 0.605, 1.681)
      plate(tile, s > 0 ? red : white, s * 0.065, 0, 0, 0.519, 0.531, 1.798)
      box(tile, graphite, s * 0.037, 0.006, 0.909, 0.245, 0.075, 0.045)
    }
    const shin = layer(leg.knee, variants.bastion)
    plate(shin, graphite, s * 0.643, -0.79, -0.033, 0.563, 1.304, 1.338)
    plate(shin, white, s * 0.734, -0.811, -0.043, 0.537, 1.16, 1.318)
    for (let j = 0; j < 3; j++)
      box(shin, graphite, s * 0.711, -0.611 - j * 0.173, 0.619, 0.302, 0.108, 0.064)
    const shield = layer(arm.elbow, variants.bastion)
    plate(shield, graphite, s * 0.651, -0.67, 0, 0.612, 1.684, 1.33)
    plate(shield, trim, s * 0.753, -0.702, 0, 0.503, 1.581, 1.424)
    for (let j = 0; j < 4; j++)
      box(shield, s > 0 ? red : white, s * 0.721, -0.253 - j * 0.291, 0.717, 0.336, 0.185, 0.053)
    const outer = group(shield, s * 1.012, -0.71, 0, 0, (s * PI) / 2)
    plate(outer, graphite, 0, 0, 0, 1.013, 1.244, 0.095)
    plate(outer, s > 0 ? red : white, 0, 0.11, 0.054, 0.938, 0.906, 0.113)
    for (const i of sides) {
      bolt(outer, i * 0.303, 0.419, 0.122, 0.04)
      bolt(outer, i * 0.303, -0.243, 0.122, 0.04)
    }
    for (let j = 0; j < 5; j++) box(outer, nickel, 0, -0.46 + j * 0.136, 0.118, 0.551, 0.051, 0.049)
    const guard = group(shin, s * 1.004, -0.849, 0, 0, (s * PI) / 2)
    bearing(guard, 0, 0, 0.019, 0.342)
    // The Kestrel carries two short swept shoulder vanes.
    const mid = layer(arm.mount, variants.kestrel)
    shell(mid, graphite, s * 0.737, 0.133, -0.271, [
      [0, 0.53, 0.836],
      [0.636, 0.547, 0.671, 0, s * 0.285],
      [1.001, 0.163, 0.243, -0.089, s * 0.684],
    ])
    plate(mid, s > 0 ? red : white, s * 1.017, 0.792, -0.31, 0.681, 0.207, 0.752, 0, 0, s * 0.5)
  }
  for (const part of parts) bake(part)
  return { fine, variants }
}
