import * as T from 'three'
import {
  PI,
  group,
  mesh,
  box,
  plate,
  cyl,
  link,
  texture,
  standard,
  solid,
  batch,
  glow,
  shadow,
} from './parts'

export function hangar() {
  const scene = new T.Scene()
  scene.background = new T.Color(0x263643)
  scene.fog = new T.FogExp2(0x445668, 0.017)
  const steel = standard(0x262d36),
    iron = standard(0x1e252a),
    dark = standard(0x0e1319)
  const edge = standard(0x667177),
    yellow = standard(0xf4ad29, 0.3),
    orange = solid(0xffa630),
    tube = solid(0xebfcff)
  const hall = group(scene)
  box(hall, dark, 0, 6, -15, 60, 26, 1)
  for (let i = -7; i <= 7; i++) {
    box(hall, iron, i * 2.6, 6, -14, 2.49, 22, 1)
    box(hall, steel, i * 2.6, 5, -13.4, 0.16, 22, 0.28)
    for (let j = -1; j <= 1; j++) box(hall, dark, i * 2.6, 4 * j + 5, -13.3, 2.14, 3.7, 0.12)
  }
  for (const s of [-1, 1]) {
    for (let i = 0; i < 5; i++) {
      const x = s * (4.8 + i * 4.3),
        z = -10 + i * 3
      box(hall, iron, x, 6, z, 1.5, 23, 1.42)
      box(hall, steel, x, 6, z + 0.78, 1.32, 22, 0.2)
      box(hall, dark, x, 6, z + 0.9, 0.76, 22, 0.1)
      for (const y of [0, 4, 8, 12]) {
        box(hall, steel, x, y, z, 1.85, 0.46, 2.4)
        box(hall, orange, x, y + 0.32, z + 1.22, 0.24, 0.12, 0.04)
        glow(scene, x, y + 0.34, z + 1.34, 1.5, 1.1, 0xff6815)
        if (y === 4 || y === 8) {
          box(hall, tube, x - s * 0.56, y + 2, z + 0.96, 0.119, 2.72, 0.09)
          glow(scene, x - s * 0.56, y + 2, z + 1, 1.52, 5.2, 0xc4eaff, 0.48)
        }
        link(hall, iron, [x, y, z], [x + s * 4.3, y + 4, z + 3], 0.21, 6)
      }
      for (let k = 0; k < 4; k++) cyl(hall, steel, x + s * (1.16 + 0.39 * k), 6, z, 0.15, 22)
    }
    for (let i = 0; i < 4; i++) {
      const y = i * 3.4 - 0.69
      const walk = group(hall, s * 10, y, -6, 0, -s * 0.42)
      box(walk, dark, 0, 0, 0, 12, 0.41, 2)
      box(walk, steel, 0, -0.23, 0.83, 12, 0.14, 0.21)
      for (let k = 0; k < 14; k++) {
        box(walk, iron, -5.95 + k * 0.91, 0.64, 0.91, 0.04, 1, 0.052)
        if (k % 3 === 0) box(walk, yellow, -5.65 + k * 0.91, 0.03, 1.02, 0.55, 0.13, 0.032)
      }
      for (const h of [0.56, 1.1]) box(walk, steel, 0, h, 0.91, 12, 0.047, 0.047)
      for (const x of [-3, 2]) box(walk, tube, x, -0.31, 0.81, 2.52, 0.064, 0.13)
    }
    for (let j = 0; j < 3; j++) {
      const points = [
        new T.Vector3(s * (6 + j), 12, -4),
        new T.Vector3(s * (5 + j), 7 + j, -5),
        new T.Vector3(s * 16, 5 + j, -2),
      ]
      mesh(hall, new T.TubeGeometry(new T.CatmullRomCurve3(points), 32, 0.041, 6, false), dark)
    }
  }
  for (const y of [1.3, 8.9, 10.6]) {
    box(hall, steel, 0, y, -10, 20, 0.48, 0.6)
    box(hall, dark, 0, y - 0.27, -10, 20, 0.097, 1)
    for (let i = -3; i < 4; i++) box(hall, tube, i * 2.3, y - 0.35, -9.68, 1.77, 0.085, 0.09)
  }
  for (let i = 0; i < 8; i++) {
    const x = i * 1.08 - 3.78
    box(hall, edge, x, 5.1, -12, 0.59, 7.1, 0.14)
    box(hall, tube, x, 5.4, -11.9, 0.089, 6, 0.08)
  }
  box(hall, iron, 0, -0.87, 0, 50, 0.23, 50)
  batch(hall, false)

  const floor = group(scene)
  cyl(floor, iron, 0, -0.44, 0, 5.8, 0.74, 'y', 96)
  cyl(floor, steel, 0, -0.071, 0, 4.24, 0.14, 'y', 96)
  for (let i = 0; i < 48; i++) {
    const seg = group(floor, 0, 0, 0, 0, (i * PI) / 24)
    box(seg, steel, 0, -0.054, 4.91, 0.583, 0.099, 1.24)
    box(seg, dark, 0, 0.002, 4.77, 0.46, 0.009, 0.68)
    for (let k = 0; k < 7; k++) box(seg, iron, 0, 0.009, 4.48 + k * 0.096, 0.445, 0.015, 0.05)
    box(seg, yellow, 0, 0.002, 5.3, 0.35, 0.012, 0.18, 0, -0.36)
    box(seg, edge, 0, -0.032, 5.61, 0.67, 0.1, 0.24)
    if (i % 4 === 2) {
      box(seg, orange, 0, 0.013, 5.61, 0.49, 0.023, 0.11)
      glow(
        scene,
        Math.sin((i * PI) / 24) * 5.61,
        0.04,
        Math.cos((i * PI) / 24) * 5.61,
        1,
        0.34,
        0xff8517,
      )
    }
  }
  for (const [r, w, m] of [
    [2.94, 0.04, iron],
    [3.07, 0.01, dark],
    [4.1, 0.045, yellow],
    [4.21, 0.019, edge],
    [5.46, 0.052, dark],
  ]) {
    mesh(floor, new T.RingGeometry(r, r + w, 128), m, 0, 0.012, 0, -PI / 2)
  }
  batch(floor)
  shadow(scene, 10, 6).material.opacity = 0.94
  for (const s of [-1, 1]) shadow(scene, 3.6, 3.7).position.set(s * 1.18, 0.03, 0.18)
  glow(scene, 0.4, 5, -7, 21, 16, 0xb9dfff, 0.88)
  glow(scene, 3.2, 1.1, -3.2, 11, 3, 0x96bfe4, 0.34)
  const shaft = texture(256, 256, (c, w, h) => {
    for (let i = 0; i < w; i++) {
      c.fillStyle =
        'rgba(200,229,255,' + Math.sin((PI * i) / w) ** 3 * (0.4 + Math.random() * 0.16) + ')'
      c.fillRect(i, 0, 1, h)
    }
    c.globalCompositeOperation = 'destination-in'
    const g = c.createLinearGradient(0, 0, 0, h)
    g.addColorStop(0, 'white')
    g.addColorStop(1, '#ffffff00')
    c.fillStyle = g
    c.fillRect(0, 0, w, h)
  })
  for (const [x, w] of [
    [1.3, 6],
    [4, 2],
    [-1.5, 2],
  ]) {
    mesh(
      scene,
      new T.PlaneGeometry(w, 18),
      new T.MeshBasicMaterial({
        map: shaft,
        blending: T.AdditiveBlending,
        depthWrite: false,
        transparent: true,
        opacity: 0.68,
      }),
      x,
      6,
      -3,
      0,
      0,
      -0.56,
    )
  }
  const dust = new T.BufferGeometry()
  dust.setAttribute(
    'position',
    new T.Float32BufferAttribute(
      Array.from({ length: 1600 }, () => [
        (Math.random() - 0.5) * 25,
        Math.random() * 14,
        Math.random() * 14 - 7,
      ]).flat(),
      3,
    ),
  )
  const specks = new T.Points(
    dust,
    new T.PointsMaterial({ color: 0xffe8c8, size: 0.015, transparent: true, opacity: 0.55 }),
  )
  scene.add(specks)
  scene.add(new T.HemisphereLight(0xdcecff, 0x807465, 0.55))
  const key = new T.DirectionalLight(0xfff3dc, 3.42)
  key.position.set(-6, 10, 4)
  key.castShadow = true
  key.shadow.mapSize.set(2048, 2048)
  Object.assign(key.shadow.camera, { left: -6, right: 6, top: 7, bottom: -6, near: 0.1, far: 29 })
  key.shadow.normalBias = 0.013
  key.shadow.bias = -0.00014
  scene.add(key)
  const rim = new T.DirectionalLight(0xa8dbff, 7.65)
  rim.position.set(3, 6, -5)
  scene.add(rim)
  const warm = new T.PointLight(0xff7935, 37, 9)
  warm.position.set(4, 2, -1.5)
  scene.add(warm)
  const edgeLight = new T.PointLight(0x8fd7ff, 55, 11)
  edgeLight.position.set(-4, 5, -2.4)
  scene.add(edgeLight)
  const strip = new T.PointLight(0xffd7ad, 16, 9)
  strip.position.set(2, 7, 4)
  scene.add(strip)
  return { scene, specks, key }
}
