import * as T from 'three'
import { texture, standard } from './parts'

// The same wear mask drives the pigment, exposed metal and normal maps.
// A repeatable pattern keeps the in-game machine and exported model aligned.
function surfaceMaps() {
  let seed = 1849
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
  const size = 768
  const paint = texture(size, size, (c, w, h) => {
    c.fillStyle = '#fafafa'
    c.fillRect(0, 0, w, h)
    for (let i = 0; i < 750; i++) {
      const r = random() * 65 + 4
      const x = random() * w,
        y = random() * h
      const shade = c.createRadialGradient(x, y, 0, x, y, r)
      shade.addColorStop(0, '#493e330e')
      shade.addColorStop(1, '#493e3300')
      c.fillStyle = shade
      c.fillRect(x - r, y - r, r * 2, r * 2)
    }
    for (let i = 0; i < 1250; i++) {
      const x = random() * w,
        y = random() * h
      const n = random() ** 5 * 40 + 2
      c.lineWidth = 0.4 + random() * 1.7
      c.strokeStyle = 'rgba(33,27,20,' + (0.1 + random() ** 2 * 0.77) + ')'
      c.beginPath()
      c.moveTo(x, y)
      c.lineTo(x + n, y + n * (random() * 3 - 1.5))
      c.stroke()
      if (i % 5 === 0)
        for (let j = 0; j < 7; j++) {
          c.fillStyle = 'rgba(55,49,40,' + random() * 0.8 + ')'
          c.fillRect(x + random() * 17, y + random() * 6, random() * 5, random() * 2)
        }
    }
  })
  const c = paint.image.getContext('2d'),
    pixels = c.getImageData(0, 0, size, size)
  const data = pixels.data
  const height = new Float32Array(size * size)
  const metal = texture(size, size, (ctx, w, h) => {
    const mask = ctx.createImageData(w, h)
    for (let j = 0; j < height.length; j++) {
      const i = j * 4
      const grain = (random() - 0.5) * 9
      const chip = Math.min(1, Math.max(0, (211 - data[i]) / 82))
      height[j] = grain * 0.008 - chip * 0.54
      mask.data.set([255, 211 + grain * 3 - chip * 105, 57 + chip * 188, 255], i)
      for (let k = 0; k < 3; k++) data[i + k] = Math.max(80, data[i + k] + grain)
    }
    ctx.putImageData(mask, 0, 0)
    c.putImageData(pixels, 0, 0)
  })
  const normal = texture(size, size, (ctx, w, h) => {
    const normals = ctx.createImageData(w, h)
    const vec = new T.Vector3()
    for (let j = 0; j < height.length; j++) {
      const dx = height[j] - height[j % w === w - 1 ? j - w + 1 : j + 1]
      const dy = height[(j + w) % height.length] - height[j]
      vec.set(dx, dy, 1).normalize()
      normals.data.set([128 + 127 * vec.x, 128 + 127 * vec.y, 128 + 127 * vec.z, 255], 4 * j)
    }
    ctx.putImageData(normals, 0, 0)
  })
  normal.colorSpace = metal.colorSpace = T.NoColorSpace
  for (const t of [paint, normal, metal]) t.wrapS = t.wrapT = T.RepeatWrapping
  return { map: paint, normalMap: normal, roughnessMap: metal, metalnessMap: metal }
}
const maps = surfaceMaps()
export function enamel(color) {
  return standard(color, 1, 0.53, maps)
}
export const finishes = {
  Satin: [0.53, 1, 0.77],
  Matte: [0.94, 0.68, 0.95],
  Alloy: [0.35, 1, 0.54],
}
export function finish(mat, key, fast) {
  const [roughness, metalness, strength] = finishes[key]
  mat.roughness = roughness
  mat.metalness = metalness
  mat.normalScale.setScalar(strength)
  if (!!mat.normalMap === fast) {
    mat.normalMap = fast ? null : maps.normalMap
    mat.needsUpdate = true
  }
  // Brushed alloy uses a continuous metal base below the scratches.
  const mask = key === 'Alloy' ? null : maps.metalnessMap
  if (mat.metalnessMap !== mask) {
    mat.metalnessMap = mask
    mat.needsUpdate = true
  }
}
