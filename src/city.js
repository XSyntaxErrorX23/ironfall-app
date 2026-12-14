import * as T from 'three'
import { Reflector } from 'three/addons/objects/Reflector.js'
import { PI, mesh, group, box, cyl, link, batch, texture, standard, solid, shadow, glow } from './parts'
import { obstruction, structures, contracts } from './district'

const steel = standard(0x39485b, 0.43, 0.6),
  tar = standard(0x192330, 0.55, 0.51)
const rust = standard(0xb64528, 0.42, 0.56),
  yellow = standard(0xd98427, 0.36, 0.56),
  trim = standard(0x7996a1)
const red = solid(0xff3a41),
  cyan = solid(0x49edff),
  sunlight = solid(0xffb43e)
const signs = [cyan, red, sunlight]

function windows(type, night) {
  const map = texture(256, 768, (c, w, h) => {
    c.fillStyle = ['#101b29', '#16212d', '#192b38'][type]
    c.fillRect(0, 0, w, h)
    for (let j = 0; j < 42; j++) {
      c.fillStyle = '#313c49'
      c.fillRect(0, 18 * j, w, 1)
      const tint = ['#7defff', '#ffc692', '#d6faff'][type]
      for (let i = 0; i < 12; i++) {
        c.fillStyle = Math.random() < 0.23 ? tint : '#263642'
        c.fillRect(5 + i * 21, 4 + j * 18, 16, Math.random() > 0.35 ? 6 : 10)
      }
      if (j % 10 === 6) {
        c.fillStyle = '#0b141f'
        c.fillRect(0, j * 18, w, 17)
      }
    }
    c.fillStyle = '#0c141c'
    for (let i = 0; i < 4; i++) c.fillRect(i * 84, 0, 6, h)
  })
  return standard(night ? 0x37475a : 0xb6bfbf, 0.18, 0.8, {
    map,
    emissiveMap: map,
    emissive: 0xffffff,
    emissiveIntensity: night ? 0.94 : 0.25,
  })
}

function skyline(root, night, radius) {
  const facades = signs.map((_, i) => windows(i, night))
  for (let i = 0; i < 68; i++) {
    const a = (PI * i) / 34
    const block = group(root, 0, 0, 0, 0, a)
    if (!night && i % 17 > 3 && i % 17 < 14) continue
    const depth = radius + 42 + ((i * 19) % 36)
    const w = 16 + ((i * 23) % 17),
      h = (night ? 57 : 23) + ((i * 97) % (night ? 103 : 51))
    box(block, facades[i % 3], 0, h / 2, depth, w, h, w)
    for (const side of [-1, 1]) {
      box(block, tar, w * 0.5 * side, h / 2, depth - w * 0.495, 0.8, h, 0.8)
      box(block, steel, w * 0.31 * side, h / 2, depth - w * 0.5, 0.41, h, 0.74)
    }
    box(block, steel, 0, h + 0.84, depth, w + 0.6, 1.7, w + 0.6)
    box(block, tar, 0, h + 3, depth, w * 0.72, 6, w * 0.63)
    if (i % 3) {
      cyl(block, tar, 0, h + 9, depth, 0.4, 17)
      cyl(block, red, 0, h + 18, depth, 0.55, 1.2)
      box(block, signs[i % 3], w * 0.39, h * 0.72, depth - w / 2 - 0.13, 0.59, h * 0.5, 0.18)
    }
    if (i % 4 === 0) {
      box(block, facades[(i + 1) % 3], 12, h * 0.64, depth + 37, w, 1.28 * h, w)
      box(block, cyan, 12, h * 1.21, depth + 36 - w / 2, w, 1.53, 0.42)
    }
  }
  // Elevated transit ring carries two continuous bands of signal lights.
  for (let i = 0; i < 36; i++) {
    const span = group(root, 0, 0, 0, 0, (i * PI) / 18)
    const d = radius + 23,
      w = d * 0.178
    if (night) {
      box(span, tar, 0, 18, d, w, 2.3, 7)
      box(span, steel, 0, 9, d, 3.1, 18, 5)
      box(span, night ? cyan : sunlight, 0, 18.48, d - 3.53, w, 0.27, 0.17)
      box(span, steel, 0, 20, d - 3.1, w, 0.28, 0.31)
      for (let k = -3; k <= 3; k++) box(span, steel, (k * w) / 7, 19.4, d - 3.1, 0.22, 1.4, 0.22)
    } else if (i % 6 === 3) {
      const ship = group(span, 0, 0, d + 29)
      box(ship, tar, 0, 3.7, 0, 94, 13, 25)
      box(ship, rust, 0, 1, -12.6, 94, 5, 1)
      box(ship, trim, 0, 10, 0, 95, 1.4, 26)
      box(ship, steel, 32, 18, 0, 14, 18, 22)
      box(ship, tar, 32, 25, 0, 19, 2.9, 24)
      box(ship, cyan, 32, 25, -12, 16, 1.5, 0.4)
      cyl(ship, tar, 31, 32, 0, 0.57, 12)
      box(ship, red, 31, 38, 0, 0.87, 1.1, 1.1)
      for (let j = -3; j < 2; j++)
        for (let k = 0; k < 2 + (j % 2); k++)
          box(ship, [steel, rust, yellow][(j + k + 3) % 3], j * 13, 13 + 5 * k, 0, 12.6, 4.8, 21)
    }
    if (i % 3 === 0) {
      const crane = group(span, 0, 0, d + 8)
      for (const side of [-1, 1]) {
        box(crane, rust, side * 3, 23, 0, 1.7, 46, 4)
        box(crane, yellow, 8, 45 + side * 2, 0, 60, 1, 4)
        link(crane, tar, [0, 59, 0], [side * 30 + 8, 47, 0], 0.24)
      }
      box(crane, rust, 0, 52, 0, 2.1, 14, 3)
      box(crane, red, 0, 59, 0, 1.3, 1, 1.3)
      box(crane, rust, -15, 44, 0, 9, 8, 6)
      for (let k = 0; k < 15; k++)
        link(crane, tar, [4 * k - 22, 43 + (k % 2) * 4, 0], [4 * k - 18, 47 - (k % 2) * 4, 0], 0.39)
      for (let k = 0; k < 8; k++)
        link(crane, steel, [-3 + (k % 2) * 6, k * 5, 0], [3 - (k % 2) * 6, k * 5 + 5, 0], 0.45)
      cyl(crane, steel, 29, 35, 0, 0.18, 16)
      box(crane, yellow, 29, 26, 0, 2, 2, 2)
    }
  }
  batch(root, false)
}

function surface(root, radius, night) {
  const asphalt = texture(512, 512, (c, w, h) => {
    c.fillStyle = night ? '#334051' : '#6f716d'
    c.fillRect(0, 0, w, h)
    for (let j = 0; j < 26000; j++) {
      c.fillStyle = j % 2 ? '#00000024' : '#97949230'
      c.fillRect(Math.random() * w, Math.random() * h, 2 + Math.random() * 5, 3)
    }
    c.strokeStyle = '#070d17'
    c.lineWidth = 2
    c.strokeRect(0, 0, w, h)
    c.fillStyle = '#10151e'
    for (const x of [15, 491]) for (const y of [15, 491]) c.fillRect(x, y, 6, 6)
  })
  asphalt.wrapS = asphalt.wrapT = T.RepeatWrapping
  asphalt.repeat.setScalar(40)
  if (!night) {
    const water = mesh(
      root,
      new T.PlaneGeometry(630, 630),
      standard(0x38617d, 0.47, 0.26),
      0,
      -1.3,
      0,
      -PI / 2,
    )
    water.receiveShadow = true
  }
  const ground = mesh(
    root,
    new T.CircleGeometry(radius + 7, 128),
    standard(0xffffff, 0.23, night ? 0.34 : 0.76, { map: asphalt }),
    0,
    0,
    0,
    -PI / 2,
  )
  ground.receiveShadow = true
  const lanes = group(root)
  for (let j = 0; j < 2; j++) {
    const track = group(lanes, 0, 0, 0, 0, (PI * j) / 2)
    for (const s of [-1, 1]) {
      box(track, steel, s * 9, 0.024, 0, 0.38, 0.042, radius * 2)
      box(track, yellow, s * 9.6, 0.024, 0, 0.16, 0.042, radius * 2)
      for (let z = -radius + 6; z < radius; z += 8) {
        box(track, trim, s * 3, 0.036, z, 0.23, 0.03, 4)
        box(track, night ? cyan : sunlight, s * 9, 0.056, z, 0.25, 0.04, 1.41)
      }
      for (let z = -radius + 10; z < radius; z += 36)
        for (let k = 0; k < 7; k++)
          box(track, yellow, s * 7.1, 0.042, z + k * 0.61, 1.34, 0.051, 0.3, 0, s * 0.38)
    }
  }
  for (let i = 0; i < 96; i++) {
    const edge = group(lanes, 0, 0, 0, 0, (PI * i) / 48)
    box(edge, red, 0, 0.09, radius, radius * 0.055, 0.13, 0.33)
    box(edge, steel, 0, 1.65, radius + 5, radius * 0.068, 3.3, 3)
    box(edge, tar, 0, 3.4, radius + 5, radius * 0.068, 0.23, 3.5)
    if (i % 3 === 0) box(edge, sunlight, 0, 2.87, radius + 3.46, 5, 0.21, 0.12)
  }
  batch(lanes, false)
  if (!night) return
  const shader = Reflector.ReflectorShader
  const mirror = new Reflector(new T.PlaneGeometry(400, 400), {
    textureWidth: 512,
    textureHeight: 320,
    multisample: 0,
    color: 0x999999,
    shader: {
      ...shader,
      fragmentShader: shader.fragmentShader
        .replace(
          'vec4 base = texture2DProj( tDiffuse, vUv );',
          `vec2 uv=vUv.xy/vUv.w;
       float ripple=fract(sin(dot(floor(gl_FragCoord.xy*vec2(.28,.9)),vec2(13.32,4.57)))*4312.5);
       vec4 base=texture2D(tDiffuse,uv+vec2(.003,.035)*(ripple-.5));`,
        )
        .replace('color ), 1.0', 'color ), .32'),
    },
  })
  mirror.position.y = 0.012
  mirror.rotation.x = -PI / 2
  mirror.material.transparent = true
  mirror.material.depthWrite = false
  mirror.camera.layers.set(1)
  mirror.renderOrder = -10
  root.add(mirror)
  return mirror
}

function facility(site, id, glazing) {
  const p = group(),
    { kind, w, d, h } = site
  if (kind === 'tower') {
    box(p, glazing, 0, h * 0.5, 0, w - 1, h - 1, d - 1)
    for (const s of [-1, 1])
      for (const t of [-1, 1]) {
        box(p, steel, s * (w / 2 - 0.7), h / 2, t * (d / 2 - 0.7), 1.4, h, 1.4)
        box(p, cyan, s * (w / 2 - 0.7), h * 0.7, (t * d) / 2, 0.29, h * 0.54, 0.28)
      }
    for (const y of [1.5, h * 0.45, h - 1]) box(p, tar, 0, y, 0, w, 2, d)
    box(p, steel, 0, h + 0.33, 0, w * 0.71, 0.75, d * 0.7)
    for (const s of [-1, 1]) {
      box(p, signs[id % 3], 0, h * 0.45, (s * d) / 2, w * 0.92, 0.29, 0.14)
      for (const t of [-1, 1]) {
        box(p, steel, w * 0.31 * s, h / 2, (t * d) / 2, 0.91, h, 0.87)
        box(p, red, w * 0.41 * s, h + 0.46, t * d * 0.41, 0.64, 0.64, 0.64)
      }
      for (let j = 0; j < 6; j++) {
        box(p, steel, (s * w) / 2, 4 + j * 2, 0, 0.64, 0.61, d * 0.78)
        box(p, tar, 0, 3 + j * 0.6, (s * d) / 2, 14, 0.31, 0.36)
      }
    }
  } else if (kind === 'silo') {
    box(p, tar, 0, 0.84, 0, w, 1.68, d)
    cyl(p, trim, 0, h * 0.5, 0, w * 0.45, h, 'y', 18)
    for (let k = 0; k < 5; k++)
      cyl(
        p,
        k === 3 ? rust : steel,
        0,
        h * (0.2 + k * 0.19),
        0,
        w * 0.47,
        k === 3 ? 1.67 : 0.51,
        'y',
        18,
      )
    cyl(p, tar, 0, h, 0, w * 0.46, 0.42, 'y', 18)
    for (let j = 0; j < 18; j++) {
      const brace = group(p, 0, 0, 0, 0, (j * PI) / 9)
      box(brace, steel, 0, h * 0.49, w * 0.45, 0.19, h, 0.18)
      box(brace, tar, 0, h + 0.72, w * 0.428, 0.087, 1, 0.08)
      box(brace, steel, 0, h + 1.17, w * 0.428, w * 0.16, 0.113, 0.11)
      if (j % 3 === 0) box(brace, red, 0, h + 0.38, w * 0.457, 0.35, 0.26, 0.31)
    }
    for (const s of [-1, 1]) {
      cyl(p, steel, 1.17 * s, h * 0.46, w * 0.48, 0.145, h * 0.95, 'y', 8)
      cyl(p, tar, 3.51 * s, h * 0.32, w * 0.413, 0.455, h * 0.65, 'y', 8)
      for (let j = 0; j < 4; j++)
        cyl(p, yellow, 3.51 * s, h * (0.14 + j * 0.143), w * 0.413, 0.51, 0.24, 'y', 8)
    }
    for (let j = 0; j < 16; j++) box(p, tar, 0, 1 + (j * (h - 1)) / 16, w * 0.481, 2.27, 0.137, 0.24)
    for (const s of [-1, 1]) {
      cyl(p, steel, s * w * 0.41, h * 0.51, d * 0.33, 0.43, h)
      box(p, sunlight, 0, h * 0.91, s * d * 0.45, w * 0.32, 0.34, 0.2)
    }
  } else {
    box(p, tar, 0, h * 0.5, 0, w, h, d)
    for (const s of [-1, 1]) {
      for (const t of [-1, 1]) box(p, tar, s * (w * 0.5 - 0.13), h * 0.5, t * d * 0.5, 0.37, h, 0.54)
      for (let j = 0; j < 4; j++) {
        box(p, steel, s * w * 0.5, h * 0.5, (j - 1.5) * d * 0.23, 0.26, h, 0.11)
        box(p, steel, 0, (h * j) / 3, d * 0.5 * s, w, 0.22, 0.39)
      }
    }
    for (let j = 0; j < 3; j++) {
      box(
        p,
        [rust, steel, yellow][(j + id) % 3],
        0,
        ((j + 0.5) * h) / 3,
        0,
        w + 0.08,
        h / 3 - 0.24,
        d + 0.08,
      )
      for (const s of [-1, 1]) {
        for (let k = -9; k <= 9; k++)
          box(p, tar, (k * w) / 19, ((j + 0.5) * h) / 3, s * d * 0.5, 0.091, h / 3, 0.28)
        for (const t of [-1, 1]) {
          const edge = t * (w * 0.5 - 0.48)
          box(p, trim, edge, ((j + 0.5) * h) / 3, s * (d * 0.5 + 0.14), 0.17, h / 3, 0.17)
          box(p, tar, edge - t * 1.56, ((j + 0.64) * h) / 3, s * (d * 0.5 + 0.186), 2.04, 0.91, 0.071)
          box(p, trim, edge - t * 1.56, ((j + 0.7) * h) / 3, s * (d * 0.5 + 0.236), 1.52, 0.146, 0.07)
          box(p, trim, edge - t * 1.82, ((j + 0.58) * h) / 3, s * (d * 0.5 + 0.236), 0.97, 0.119, 0.07)
        }
        for (let k = -4; k <= 4; k++)
          box(p, tar, s * w * 0.5, ((j + 0.5) * h) / 3, (k * d) / 10, 0.28, h / 3, 0.094)
        box(p, steel, (s * w) / 2, ((j + 0.5) * h) / 3, 0, 0.3, 0.26, d)
      }
    }
    for (const s of [-1, 1]) box(p, sunlight, s * w * 0.41, h - 0.32, 0, 1.26, 0.19, d + 0.22)
  }
  batch(p, false)
  return p
}

function fracture() {
  const map = texture(256, 256, (c) => {
    const shade = c.createRadialGradient(128, 128, 5, 128, 128, 116)
    shade.addColorStop(0, '#0b0605')
    shade.addColorStop(1, '#26181000')
    c.fillStyle = shade
    c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 13; i++) {
      const a = (i * PI) / 6.5
      let x = 128,
        y = 128
      for (let k = 0; k < 7; k++) {
        c.beginPath()
        c.moveTo(x, y)
        x += Math.cos(a) * 15 + Math.random() * 18 - 9
        y += Math.sin(a) * 15 + Math.random() * 18 - 9
        c.lineTo(x, y)
        c.lineWidth = 7 - k
        c.strokeStyle = '#121012'
        c.stroke()
        c.lineWidth = 2 - k * 0.24
        c.strokeStyle = '#ff6523'
        c.stroke()
      }
    }
  })
  return new T.MeshBasicMaterial({ transparent: true, map, depthWrite: false })
}
function createSites(root, id) {
  const cracked = fracture()
  const glazing = windows(0, true)
  const rubble = group()
  for (let j = 0; j < 17; j++)
    box(
      rubble,
      j % 3 === 0 ? rust : steel,
      Math.sin(j * 8) * 0.39,
      0.18,
      Math.sin(j * 6) * 0.44,
      0.25,
      0.59,
      0.29,
      j * 0.2,
      j * 3,
      j,
    )
  batch(rubble, false)
  const templates = new Map()
  return structures(id).map((site, i) => {
    const key = [site.kind, site.w, site.h, i % 3].join()
    if (!templates.has(key)) templates.set(key, facility(site, i, glazing))
    const building = templates.get(key).clone()
    const remains = rubble.clone()
    root.add(building, remains)
    building.position.set(site.pos.x, 0, site.pos.z)
    remains.position.copy(building.position)
    remains.scale.set(site.w, 0.9, site.d)
    const shade = shadow(root, site.w * 2.1, site.d * 2.2)
    shade.position.set(site.pos.x, 0.079, site.pos.z)
    const sparks = glow(root, site.pos.x, site.h + 0.6, site.pos.z, 7, 5, 0xff4a12)
    const damage = group(root, site.pos.x, 0, site.pos.z)
    for (let j = 0; j < 4; j++) {
      const depth = (j % 2 ? site.w : site.d) * 0.5
      const span = j % 2 ? site.d : site.w
      const side = group(damage, 0, site.h * 0.48, 0, 0, (PI * j) / 2)
      const layer = mesh(
        side,
        new T.PlaneGeometry(span * 0.78, Math.min(span, site.h) * 0.92),
        cracked,
        0,
        0,
        depth + 0.34,
      )
      if (site.kind === 'silo') {
        layer.scale.x = 0.61
        layer.position.z = depth * 0.91
      }
    }
    return { building, remains, shade, sparks, damage, fall: 0 }
  })
}

export function district(id) {
  const root = new T.Scene(),
    night = id === 1,
    radius = contracts[id].radius
  root.background = new T.Color(night ? 0x183559 : 0xef9972)
  root.fog = new T.FogExp2(night ? 0x173150 : 0xd18a76, night ? 0.0052 : 0.0034)
  const sky = mesh(
    root,
    new T.SphereGeometry(389, 32, 24),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms: { night: { value: night } },
      vertexShader:
        'varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec3 v;uniform bool night;
    void main(){
      vec3 d=normalize(v);
      vec3 a=night?vec3(.095,.245,.52):vec3(1.95,.81,.41);
      vec3 b=night?vec3(.004,.008,.04):vec3(.104,.119,.254);
      vec3 col=mix(a,b,smoothstep(-.14,.72,d.y));
      float s=max(dot(d,normalize(vec3(-.46,.393,-1.))),0.);
      col+=(night?vec3(.35,.78,1.):vec3(1.6,1.,.64))*(pow(s,130.)*.81+smoothstep(.996,.9966,s)*4.);
      gl_FragColor=vec4(col,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
    }),
  )
  const sun = new T.DirectionalLight(night ? 0x9bbdff : 0xffddb5, night ? 2.34 : 3.35)
  sun.position.set(-44, 62, -51)
  sun.shadow.mapSize.set(1024, 1024)
  sun.shadow.normalBias = 0.032
  Object.assign(sun.shadow.camera, { left: -20, right: 20, top: 20, bottom: -20, near: 6, far: 145 })
  root.add(
    sun,
    sun.target,
    new T.HemisphereLight(night ? 0xadcfff : 0xf3e4df, night ? 0x627b9b : 0xf2a278, night ? 1.08 : 1.36),
  )
  skyline(group(root), night, radius)
  const objects = createSites(root, id)
  root.traverse((o) => o.layers.enable(1))
  const mirror = surface(root, radius, night)
  const rain = new T.BufferGeometry(),
    data = []
  if (night)
    for (let i = 0; i < 1700; i++) {
      const x = Math.random() * 92 - 46,
        y = Math.random() * 58 - 19,
        z = Math.random() * 92 - 46
      data.push(x, y, z, x - 0.12, y + 1.24, z)
    }
  rain.setAttribute('position', new T.Float32BufferAttribute(data, 3))
  const drops = new T.LineSegments(
    rain,
    new T.LineBasicMaterial({ color: 0xc1e3ff, transparent: true, opacity: 0.16, depthWrite: false }),
  )
  root.add(drops)
  function update(game, camera, dt, quality) {
    if (mirror) {
      mirror.visible = quality === 'High'
      drops.visible = quality !== 'Performance'
      drops.position.copy(camera.position)
      drops.position.y -= (game.time * 32) % 17
    }
    const eye = game.player.pos.clone().setY(game.player.pos.y + 4.3)
    const between = obstruction(game.sites, eye, camera.position)?.site
    for (const [i, obj] of objects.entries()) {
      const site = game.sites[i]
      const alive = site.hp > 0
      obj.fall = alive ? 0 : Math.min(1, obj.fall + dt * 1.9)
      obj.building.visible = obj.fall < 1 && site !== between
      obj.building.scale.y = 1 - 0.995 * obj.fall ** 2
      obj.building.rotation.z = 0.14 * obj.fall
      obj.shade.material.opacity = alive ? 0.91 : 0.41
      obj.remains.visible = !alive
      obj.damage.visible = obj.building.visible && alive && site.hp < site.max
      obj.sparks.visible = obj.damage.visible
      obj.sparks.material.opacity = 0.55 + Math.sin(35 * game.time + i) * 0.3
    }
  }
  return { root, sky, sun, update, lightOffset: sun.position.clone() }
}
