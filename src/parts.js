import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

export const PI = Math.PI
export function group(p, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
  const g = new T.Group()
  p?.add(g)
  g.position.set(x, y, z)
  g.rotation.set(rx, ry, rz)
  return g
}
export function mesh(p, geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
  const m = new T.Mesh(geo, mat)
  m.position.set(x, y, z)
  m.rotation.set(rx, ry, rz)
  p.add(m)
  return m
}
export function texture(w, h, draw) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  draw(c.getContext('2d'), w, h)
  const t = new T.CanvasTexture(c)
  t.colorSpace = T.SRGBColorSpace
  t.anisotropy = 4
  return t
}
export const standard = (color, metalness = 0.55, roughness = 0.52, opts = {}) =>
  new T.MeshStandardMaterial({ color, metalness, roughness, ...opts })
export const solid = (color) => new T.MeshBasicMaterial({ color })
export const box = (p, m, x, y, z, w, h, d, ...a) =>
  mesh(p, new T.BoxGeometry(w, h, d), m, x, y, z, ...a)
export const cyl = (p, m, x, y, z, r, h, axis = 'y', n = 16, r2 = r) =>
  mesh(
    p,
    new T.CylinderGeometry(r, r2, h, n),
    m,
    x,
    y,
    z,
    axis === 'z' ? PI / 2 : 0,
    0,
    axis === 'x' ? PI / 2 : 0,
  )
export function link(p, m, start, end, r, n = 10) {
  const a = new T.Vector3(...start),
    b = new T.Vector3(...end),
    v = b.clone().sub(a)
  const rod = cyl(p, m, ...a.lerp(b, 0.5).toArray(), r, v.length(), 'y', n)
  rod.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), v.normalize())
  return rod
}

// Loft octagonal cross-sections. Each row gives height, width, depth,
// then optional fore/aft offset, lateral offset and chamfer fraction.
export function shell(parent, mat, x, y, z, rows, ...angles) {
  const pos = [],
    uv = []
  const rings = rows.map(([level, w, d, dz = 0, dx = 0, k = 0.19]) => {
    const a = w / 2,
      b = d / 2,
      c = Math.min(w, d) * k
    return [
      [a - c, b],
      [a, b - c],
      [a, -b + c],
      [a - c, -b],
      [-a + c, -b],
      [-a, -b + c],
      [-a, b - c],
      [-a + c, b],
    ].map(([i, j]) => [i + dx, level, j + dz])
  })
  function face(a, b, c) {
    pos.push(...a, ...b, ...c)
    const u = new T.Vector3(...b).sub(new T.Vector3(...a))
    const v = new T.Vector3(...c).sub(new T.Vector3(...a))
    const n = u.cross(v)
    const axis = Math.abs(n.x) > Math.abs(n.z) ? 2 : 0
    const top = Math.abs(n.y) > Math.max(Math.abs(n.x), Math.abs(n.z))
    for (const pt of [a, b, c]) uv.push(pt[top ? 0 : axis] * 0.72, pt[top ? 2 : 1] * 0.72)
  }
  const lo = rings[0],
    hi = rings.at(-1)
  for (let i = 1; i < 7; i++) {
    face(lo[0], lo[i + 1], lo[i])
    face(hi[0], hi[i], hi[i + 1])
  }
  for (let r = 1; r < rings.length; r++) {
    const l = rings[r - 1],
      h = rings[r]
    for (let i = 0; i < 8; i++) {
      const j = (i + 1) % 8
      face(l[i], l[j], h[j])
      face(l[i], h[j], h[i])
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.computeVertexNormals()
  return mesh(parent, g, mat, x, y, z, ...angles)
}
export function plate(p, m, x, y, z, w, h, d, ...a) {
  const b = Math.min(0.055, w * 0.1, h * 0.14, d * 0.1)
  return shell(
    p,
    m,
    x,
    y,
    z,
    [
      [-h / 2, w - b * 2, d - b * 2],
      [-h / 2 + b, w, d],
      [h / 2 - b, w, d],
      [h / 2, w - b * 2, d - b * 2],
    ],
    ...a,
  )
}

// Bake each rigid assembly in the coordinate system of its pivot.
export function batch(p, shadows = true) {
  p.updateWorldMatrix(true, true)
  const inv = p.matrixWorld.clone().invert(),
    buckets = new Map()
  p.traverse((o) => {
    if (!o.isMesh) return
    const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()
    g.applyMatrix4(new T.Matrix4().multiplyMatrices(inv, o.matrixWorld))
    if (!buckets.has(o.material)) buckets.set(o.material, [])
    buckets.get(o.material).push(g)
    o.geometry.dispose()
  })
  p.clear()
  for (const [mat, all] of buckets) {
    const m = mesh(p, mergeGeometries(all), mat)
    m.castShadow = shadows && !mat.isMeshBasicMaterial
    m.receiveShadow = shadows
  }
  return p
}
const halo = texture(128, 128, (c) => {
  const g = c.createRadialGradient(64, 64, 0, 64, 64, 64)
  g.addColorStop(0, 'white')
  g.addColorStop(0.23, '#ffffff66')
  g.addColorStop(1, '#ffffff00')
  c.fillStyle = g
  c.fillRect(0, 0, 128, 128)
})
export function glow(p, x, y, z, w, h, color, opacity = 0.65) {
  const m = new T.Sprite(
    new T.SpriteMaterial({ color, map: halo, opacity, blending: T.AdditiveBlending, depthWrite: false }),
  )
  m.scale.set(w, h, 1)
  m.position.set(x, y, z)
  p.add(m)
  return m
}
export function shadow(p, w, d) {
  return mesh(
    p,
    new T.PlaneGeometry(w, d),
    new T.MeshBasicMaterial({
      color: 0x000000,
      map: halo,
      transparent: true,
      depthWrite: false,
    }),
    0,
    0.018,
    0,
    -PI / 2,
  )
}
