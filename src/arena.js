import * as T from 'three'
import { combatRig, createOpponent, impacts } from './combat-fx'
import { exhaust } from './exhaust'
import {
  PI,
  mesh,
  group,
  box,
  plate,
  cyl,
  link,
  batch,
  texture,
  standard,
  solid,
  glow,
  shadow,
} from './parts'
import { district } from './city'
import { encounters } from './giants'
import { radius, origin } from './mission'

const V = T.Vector3
const coal = standard(0x292935),
  gray = standard(0x73747a),
  rust = standard(0xbc5933),
  sand = standard(0xc4ad8e)
const gold = solid(0xffac37),
  red = solid(0xff4020),
  ice = solid(0x7dfaff),
  white = solid(0xffefbb)
function drone(heavy) {
  const drone = group(),
    p = group(drone)
  const trim = heavy ? rust : sand
  plate(p, coal, 0, 0, 0, 2.5, 1.63, 2.2)
  plate(p, trim, 0, 0.61, 0.14, 2.7, 0.56, 2.17, 0.09)
  box(p, red, 0, 0.04, 1.11, 1.79, 0.28, 0.14)
  box(p, white, 0, 0.04, 1.19, 0.71, 0.135, 0.03)
  for (const s of [-1, 1]) {
    plate(p, gray, s * 1.75, 0, 0, 1.25, 0.54, 1.35, 0, 0, s * 0.22)
    plate(p, trim, s * 2.5, 0.15, 0, 1.04, 1.41, 2.34, 0.16, 0, s * 0.27)
    cyl(p, coal, s * 2.5, 0.13, 1.21, 0.5, 0.34, 'z')
    cyl(p, red, s * 2.5, 0.13, 1.39, 0.28, 0.04, 'z')
    plate(p, coal, s * 2.55, -0.45, -0.28, 0.98, 0.71, 1.4)
    cyl(p, gold, s * 2.55, -0.85, -0.28, 0.41, 0.17)
    plate(p, rust, s * 1.01, 1.06, -0.48, 0.22, 0.98, 0.48, -0.34, 0, -s * 0.22)
    if (heavy) plate(p, coal, s * 1.53, 1, 0, 0.82, 1.6, 1.75, 0.12, 0, s * 0.17)
  }
  batch(p, false)
  const eye = glow(drone, 0, 0.04, 1.34, 6, 3, 0xff2906)
  if (heavy) drone.scale.setScalar(1.57)
  return { drone, eye }
}
function terrain(scene) {
  scene.background = new T.Color(0xf2c99b)
  scene.fog = new T.FogExp2(0xdc986a, 0.0087)
  const sky = mesh(
    scene,
    new T.SphereGeometry(370, 32, 24),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      vertexShader:
        'varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec3 v;
      void main(){
        vec3 d=normalize(v);
        vec3 col=mix(vec3(1.52,.68,.26),vec3(.048,.128,.23),smoothstep(-.06,.54,d.y));
        float s=max(0.,dot(d,normalize(vec3(.55,.36,-1.))));
        col+=vec3(1.,.71,.35)*(pow(s,26.)*.67+pow(s,450.)+12.*smoothstep(.9986,.9989,s));
        gl_FragColor=vec4(col,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    }),
  )
  sky.renderOrder = -1
  const map = texture(1024, 1024, (c, w, h) => {
    c.fillStyle = '#6e6765'
    c.fillRect(0, 0, w, h)
    for (let i = 0; i < 160000; i++) {
      c.fillStyle = i % 2 ? '#3a302914' : '#e3c1991c'
      c.fillRect(Math.random() * w, Math.random() * h, Math.random() * 6, Math.random() * 4)
    }
    c.strokeStyle = '#48423d'
    c.lineWidth = 4
    c.strokeRect(0, 0, w, h)
    c.strokeStyle = '#605752'
    c.lineWidth = 2
    c.strokeRect(19, 19, w - 38, h - 38)
    for (let i = 0; i < 4; i++) {
      c.fillStyle = '#544b43'
      c.fillRect(35, 35, 16, 16)
      c.fillRect(68, 35, 75, 6)
      c.translate(w, 0)
      c.rotate(PI / 2)
    }
  })
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.repeat.set(36, 36)
  const floor = mesh(
    scene,
    new T.PlaneGeometry(360, 360),
    standard(0xffffff, 0.21, 0.84, { map }),
    0,
    0,
    0,
    -PI / 2,
  )
  floor.receiveShadow = true
  const world = group(scene)
  // Two continuous, irregular ridgelines around the industrial district.
  for (let j = 0; j < 2; j++) {
    const g = new T.CylinderGeometry(192 - j * 28, 208 - j * 28, 80, 256, 7, true)
    const attr = g.attributes.position
    for (let i = 0; i < attr.count; i++) {
      const a = ((i % 257) * PI) / 128,
        t = Math.floor(i / 257) / 7
      const noise = 3 * Math.sin(a * 27) + 4 * Math.cos(a * 7 + j) + 2 * Math.sin(a * 53 + j)
      const h = 39 - j * 14 + noise + 12 * Math.sin(a * 4 + j) + 7 * Math.cos(a * 11)
      const scale = 1 + 0.1 * (1 - t) + 0.025 * Math.cos(71 * a + 8 * t)
      attr.setXYZ(i, attr.getX(i) * scale, (1 - t) * h - 3, attr.getZ(i) * scale)
    }
    g.computeVertexNormals()
    mesh(world, g, standard(j ? 0x403637 : 0x70534c, 0.05, 1, { side: T.BackSide, flatShading: true }))
  }
  for (let i = 0; i < 60; i++) {
    const a = (PI * i) / 30
    const sector = group(world, 0, 0, 0, 0, a)
    const h = 12 + Math.random() * 49
    for (let j = 0; j < 3; j++) {
      cyl(sector, j === 2 ? rust : coal, 0, 1 + j * 0.83, 103, 0.35, 11.5, 'x', 8)
    }
    for (const x of [-3, 3]) {
      box(sector, coal, x, 2, 103, 0.41, 4.7, 2.22)
      box(sector, gold, x, 3.95, 101.87, 0.27, 0.18, 0.05)
    }
    if (i % 8 === 3) {
      const crane = group(sector, 0, 0, 113)
      for (const s of [-1, 1]) {
        box(crane, coal, s * 1.56, 16, 0, 0.53, 32, 2)
        box(crane, coal, 6, 31 + s * 1.57, 0, 44, 0.54, 1.9)
        link(crane, coal, [0, 40, 0], [5 + s * 21, 32, 0], 0.16)
      }
      box(crane, coal, 0, 36, 0, 1, 9, 1.5)
      box(crane, red, 0, 40.6, 0, 0.55, 0.43, 0.55)
      box(crane, rust, -12, 30, 0, 6, 6, 4)
      for (let k = 0; k < 13; k++)
        link(
          crane,
          coal,
          [-15 + 3 * k, 29.5 + 3 * (k % 2), 0],
          [-12 + 3 * k, 32.5 - 3 * (k % 2), 0],
          0.22,
        )
      for (let k = 0; k < 10; k++)
        link(crane, coal, [-1.5 + 3 * (k % 2), 3 * k, 0], [1.5 - 3 * (k % 2), 3 * k + 3, 0], 0.21)
      cyl(crane, coal, 21, 22, 0, 0.12, 16)
      box(crane, rust, 21, 14, 0, 1.2, 1.8, 1.3)
    }
    box(sector, gray, 0, 2, 107, 11.25, 4, 4)
    box(sector, coal, 0, 4, 107, 11.25, 0.48, 4.7)
    box(sector, rust, 0, 2, 104.99, 5, 0.7, 0.06)
    const z = 120 + Math.random() * 25
    if (i % 3 && i % 4) {
      box(sector, coal, 0, h * 0.26, z, 12, h * 0.52, 12)
      box(sector, gray, 0, h * 0.26, z - 5, 11, h * 0.47, 3)
      for (let k = 0; k < 4; k++) box(sector, coal, 0, h * 0.45 - k * 2, z - 6.55, 10, 0.62, 0.3)
      cyl(sector, gray, 0, h * 0.51, z, 2.6, h)
      for (let k = 0; k < 3; k++) cyl(sector, rust, 0, h - k * 3, z, 2.69, 1.37)
      cyl(sector, red, 0, h + 1, z, 0.41, 0.86)
    } else {
      for (const s of [-1, 1]) {
        cyl(sector, sand, 4 * s, 6, z, 3.85, 12)
        for (let j = 0; j < 5; j++) cyl(sector, coal, s * 4, 1 + j * 2.6, z, 3.92, 0.18)
        link(sector, coal, [4 * s, 8, z - 4], [11 * s, 8, z - 4], 0.66)
      }
    }
    if (i % 5 === 0) {
      for (let j = 0; j < 8; j++) box(sector, coal, 0, 0.05, 69 + j, 0.84, 0.04, 0.5)
      box(sector, rust, 0, 0.04, 64, 4, 0.04, 1.1)
      for (const s of [-1, 1]) box(sector, coal, s * 2.62, 0.042, 65, 0.22, 0.04, 16)
    }
    if (i % 6 === 0) {
      box(sector, coal, 0, 8, 96, 1, 16, 1)
      box(sector, rust, 0, 14, 96, 2, 4, 2)
      box(sector, gold, 0, 14, 94.9, 0.6, 3, 0.1)
    }
    box(sector, gold, 0, 0.035, radius, 7, 0.04, 0.27)
    for (const r of [30, 60, 85]) box(sector, sand, 0, 0.025, r, 0.36, 0.035, 1.7)
  }
  for (const r of [29, 59, 84])
    mesh(world, new T.RingGeometry(r, r + 0.22, 128), sand, 0, 0.025, 0, -PI / 2)
  batch(world, false)
  scene.add(new T.HemisphereLight(0xd6eaff, 0xe3b088, 1))
  const sun = new T.DirectionalLight(0xffe0bd, 3.08)
  sun.position.set(42, 60, -36)
  scene.add(sun, sun.target)
  Object.assign(sun.shadow.camera, { left: -15, right: 15, top: 15, bottom: -15, near: 10, far: 110 })
  sun.shadow.normalBias = 0.034
  sun.shadow.bias = -0.00024
  sun.shadow.mapSize.set(1024, 1024)
  return { sky, sun }
}
export function makeArena(mech, env) {
  const scene = new T.Scene()
  scene.environment = env
  scene.environmentIntensity = 0.38
  const refinery = new T.Scene()
  const day = terrain(refinery)
  const levels = [{ root: refinery, ...day, lightOffset: day.sun.position.clone() }]
  let level
  const plume = exhaust(mech.rig)
  const pilot = combatRig(mech)
  const effects = impacts(scene)
  const rival = createOpponent(scene)
  const lag = new V()
  const machines = encounters(scene)
  const groundShadow = shadow(scene, 10, 6)
  const bots = new Map(),
    shots = new Map(),
    fx = []
  const pool = Array.from({ length: 5 }, (_, i) => ({ ...drone(i === 4), shade: shadow(scene, 12, 8) }))
  const bead = new T.SphereGeometry(0.42, 8, 6),
    cube = new T.BoxGeometry(1, 1, 1)
  function reset(id = 0) {
    if (level) scene.remove(level.root)
    level = levels[id] ??= district(id)
    scene.add(level.root)
    scene.background = level.root.background
    scene.fog = level.root.fog
    scene.environmentIntensity = id === 1 ? 0.54 : 0.38
    effects.reset()
    rival.reset()
    lag.set(0, 0, 0)
    for (const o of [...shots.values(), ...fx.map((f) => f.obj)]) scene.remove(o)
    for (const b of pool) {
      scene.remove(b.drone)
      b.shade.visible = false
    }
    bots.clear()
    shots.clear()
    fx.length = 0
    scene.add(mech.root)
  }
  function effect(type, pos) {
    effects.emit(type, pos)
    if (type === 'shot' || type === 'pulse') {
      const from = mech.muzzle.getWorldPosition(new V())
      const ray = mesh(scene, cube, ice, ...from.clone().lerp(pos, 0.5).toArray())
      const width = type === 'pulse' ? 0.52 : 0.073
      ray.scale.set(width, width, from.distanceTo(pos))
      ray.lookAt(pos)
      fx.push({ obj: ray, ttl: 0.088, fresh: true })
    }
  }
  function update(game, camera, dt) {
    const p = game.player
    const dir = new V(Math.sin(p.yaw), 0, -Math.cos(p.yaw))
    const right = new V(-dir.z, 0, dir.x)
    const eye = origin(p)
    const focus = eye.clone().addScaledVector(dir, 43)
    focus.y += 43 * Math.tan(p.pitch)
    const close = game.target ? T.MathUtils.clamp(1 - eye.distanceTo(game.target.pos) / 28, 0, 1) : 0
    if (game.tracking && game.target) focus.lerp(game.target.pos, 0.65)
    const motion = effects.update(dt, camera)
    const shake = motion.shake * game.shake
    const kick = motion.kick * game.shake
    const phase = motion.age * 88
    lag.lerp(p.vel, 1 - Math.exp(-dt * 8))
    const bank = T.MathUtils.clamp(lag.dot(right) / game.frame.speed, -1, 1)
    const landing = p.landing * Math.sin(p.landing * 13)
    // Bring the camera over the shoulder on narrow viewports so the pilot stays in frame.
    const narrow = 1 - T.MathUtils.smoothstep(camera.aspect, 0.48, 1.18)
    const distance = 16 + 7.5 * narrow
    camera.position
      .copy(eye)
      .addScaledVector(dir, -distance)
      .addScaledVector(right, 5.35 - 2.45 * narrow)
    camera.position.y = Math.max(2.3, eye.y + 4.3 + narrow * 3.1 - distance * Math.tan(p.pitch))
    camera.position.addScaledVector(lag, -0.036).addScaledVector(right, close * (3.2 - narrow * 2))
    camera.position.y += close * 4.2
    camera.position.y = Math.max(
      1.4,
      camera.position.y + landing * 1.2 + shake * Math.sin(game.time * 114),
    )
    camera.position.addScaledVector(right, shake * Math.cos(game.time * 158))
    camera.position
      .addScaledVector(dir, kick * 2.6)
      .addScaledVector(right, kick * Math.cos(phase) * 0.88)
    camera.position.y = Math.max(1.4, camera.position.y + kick * Math.sin(phase * 1.35) * 0.67)
    camera.lookAt(focus)
    camera.rotateX(-narrow * 0.12)
    camera.rotateZ(-bank * 0.042 + kick * Math.cos(phase * 0.52) * 0.061)
    camera.rotateX(kick * Math.sin(phase) * 0.021)
    camera.fov +=
      ((p.boost || p.lunge || p.dive ? 72 : 60 - p.charge * 4) - camera.fov) * (1 - Math.exp(-dt * 12))
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    const { sky, sun, lightOffset } = level
    sky.position.copy(camera.position)
    level.update?.(game, camera, dt, mech.quality)
    machines.update(game, eye)
    mech.root.position.copy(p.pos)
    mech.root.rotation.y = PI - p.yaw
    const speed = Math.min(1, Math.hypot(p.vel.x, p.vel.z) / game.frame.speed)
    const lift = p.onRoof ? 0 : Math.min(1, p.pos.y / 4)
    plume(game.time, speed, lift, p.boost > 0 || p.lunge > 0, mech.quality)
    sun.castShadow = mech.quality !== 'Performance'
    sun.position.copy(lightOffset).add(p.pos)
    sun.target.position.copy(p.pos)
    mech.pose(
      game.time,
      true,
      speed,
      lift,
      p.boost > 0 || p.lunge > 0,
      p.shot * 9,
      p.pitch,
      bank,
      p.landing,
      p.dive,
      lag.dot(dir) / game.frame.speed,
    )
    pilot.animate(p.swing, p.charge)
    rival.update(
      game.enemies.find((e) => e.rival),
      eye,
      game.time,
      dt,
    )
    groundShadow.position.set(p.pos.x, p.onRoof ? p.pos.y + 0.08 : 0.08, p.pos.z)
    groundShadow.material.opacity = p.onRoof
      ? 0.65
      : Math.max(0, (sun.castShadow ? 0.65 : 0.94) - p.pos.y * 0.029)
    for (const [e, b] of bots)
      if (!game.enemies.includes(e)) {
        scene.remove(b.drone)
        b.shade.visible = false
        bots.delete(e)
      }
    for (const e of game.enemies) {
      if (e.rival || e.kind) continue
      if (!bots.has(e)) {
        const b = e.heavy ? pool[4] : pool.find((b) => !b.drone.parent)
        bots.set(e, b)
        scene.add(b.drone)
        b.shade.visible = true
      }
      const b = bots.get(e)
      b.drone.position.copy(e.pos)
      b.drone.lookAt(eye)
      b.drone.rotateZ(e.stun ? 0.68 : Math.sin(game.time * 2 + e.phase) * 0.14)
      b.eye.material.opacity = e.hit ? 1 : e.fire < 0.45 ? 0.98 : 0.37
      b.eye.scale.setScalar(e.fire < 0.45 ? 7 : 3)
      b.shade.position.set(e.pos.x, 0.08, e.pos.z)
      b.shade.material.opacity = 0.58
    }
    for (const [projectile, obj] of shots)
      if (!game.projectiles.includes(projectile)) {
        scene.remove(obj)
        shots.delete(projectile)
      }
    for (const b of game.projectiles) {
      if (!shots.has(b)) {
        const obj = mesh(scene, bead, b.target ? ice : red)
        if (b.damage >= 14) obj.scale.set(2.35, 2.35, 4)
        else obj.scale.z = b.target ? 4 : 2.1
        glow(obj, 0, 0, 0, 4, 4, b.target ? 0x14cdff : 0xff2200)
        shots.set(b, obj)
      }
      const obj = shots.get(b)
      obj.position.copy(b.pos)
      obj.lookAt(b.pos.clone().add(b.vel))
    }
    for (let i = fx.length - 1; i >= 0; i--) {
      const f = fx[i]
      if (!f.fresh) f.ttl -= dt
      f.fresh = false
      if (f.ttl <= 0) {
        scene.remove(f.obj)
        fx.splice(i, 1)
        continue
      }
    }
  }
  return {
    update,
    reset,
    scene,
    effect,
    idle: () => {
      pilot.hide()
      plume(0, 0, 0, false, mech.quality)
    },
  }
}
