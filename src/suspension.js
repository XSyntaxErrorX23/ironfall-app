import * as T from 'three'
import { group, cyl, batch, standard } from './parts'

// Sleeve stays fixed to one clevis. A polished shaft slides inside it,
// following the other clevis as the joints rotate.
export function suspension({ pelvis, torso, legs, arms }) {
  const metal = standard(0xb7bec3, 0.86, 0.21)
  const dark = standard(0x343945, 0.8, 0.42)
  const brass = standard(0xc28542, 0.68, 0.36)
  const up = new T.Vector3(0, 1, 0),
    struts = []
  function strut(a, start, b, end, r, length) {
    const base = group(a, ...start),
      tip = group(b, ...end)
    const sleeve = group(base)
    cyl(sleeve, dark, 0, length / 2, 0, r, length, 'y', 20)
    for (const t of [0.09, 0.62, 0.82, 1])
      cyl(sleeve, t === 0.82 ? brass : metal, 0, length * t, 0, r * 1.12, 0.041, 'y', 20)
    batch(sleeve)
    const rod = cyl(base, metal, 0, 0, 0, r * 0.67, 1, 'y', 16)
    struts.push({ base, tip, rod, length, delta: new T.Vector3() })
  }
  for (const s of [-1, 1]) {
    strut(pelvis, [s * 0.71, 0.19, 0.429], torso, [s * 1.03, -0.332, 0.529], 0.088, 0.51)
    const { hip, knee } = legs.find((l) => l.s === s)
    strut(hip, [s * 0.42, -0.721, -0.304], knee, [s * 0.456, -0.608, -0.484], 0.088, 0.487)
    const { mount, elbow } = arms.find((a) => a.s === s)
    strut(mount, [s * 0.357, -0.739, -0.262], elbow, [s * 0.394, -0.464, -0.432], 0.072, 0.402)
  }
  return () => {
    for (const { base, tip, rod, length, delta } of struts) {
      tip.getWorldPosition(delta)
      base.parent.worldToLocal(delta).sub(base.position)
      const span = delta.length()
      base.quaternion.setFromUnitVectors(up, delta.normalize())
      rod.scale.y = Math.max(0.01, span - length + 0.035)
      rod.position.y = span - rod.scale.y / 2
    }
  }
}
