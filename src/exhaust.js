import * as T from 'three'
import { group, mesh } from './parts'

// The exhaust shares the nozzle transform. Only the boost distortion pass
// samples the framebuffer, once for all engines and only at High quality.
export function exhaust({ torso, legs }) {
  const engines = []
  const cone = new T.CylinderGeometry(0.34, 0.022, 1, 20, 1, true)
  cone.translate(0, -0.5, 0).rotateX(Math.PI / 2)
  const time = { value: 0 },
    strength = { value: 0 }
  const plume = new T.ShaderMaterial({
    uniforms: { time, strength },
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    side: T.DoubleSide,
    vertexShader: `varying vec2 v;
      void main(){
        v=uv;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader: `varying vec2 v;
      uniform float time,strength;
      void main(){
        float bands=sin(v.x*62.832+v.y*9.+time*20.);
        float flame=pow(v.y,1.5)*(.9+.09*bands);
        vec3 c=mix(vec3(.05,.28,1.),vec3(.41,1.,1.),flame);
        gl_FragColor=vec4(c,flame*strength);
      }`,
  })
  plume.forceSinglePass = true
  const size = new T.Vector2()
  const warp = new T.ShaderMaterial({
    uniforms: { time, screen: { value: null }, resolution: { value: size } },
    depthWrite: false,
    transparent: true,
    side: T.DoubleSide,
    vertexShader: `varying vec2 v;
      void main(){
        v=uv;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader: `varying vec2 v;
      uniform sampler2D screen;
      uniform vec2 resolution;
      uniform float time;
      void main(){
        vec2 st=gl_FragCoord.xy/resolution;
        float wave=sin(st.y*260.+time*48.)+sin(st.x*179.-time*23.);
        vec2 delta=vec2(wave,cos(137.*st.x+time*23.))*3./resolution;
        gl_FragColor=vec4(texture2D(screen,st+delta).rgb,.48*sin(3.14159*v.y));
      }`,
  })
  warp.forceSinglePass = true
  let captured = false
  function capture(renderer) {
    if (captured) return
    captured = true
    renderer.getDrawingBufferSize(size)
    const screen = warp.uniforms.screen
    if (screen.value?.image.width !== size.x || screen.value.image.height !== size.y) {
      screen.value?.dispose()
      screen.value = new T.FramebufferTexture(size.x, size.y)
    }
    renderer.copyFramebufferToTexture(screen.value)
  }
  const sparkGeo = new T.BufferGeometry()
  const coords = new T.BufferAttribute(new Float32Array(28 * 3), 3)
  sparkGeo.setAttribute('position', coords)
  const sparkMat = new T.PointsMaterial({
    color: 0x8ffaff,
    size: 0.032,
    blending: T.AdditiveBlending,
    transparent: true,
    depthWrite: false,
  })
  for (const { knee, s } of legs) {
    for (const [p, x, y, z, r] of [
      [torso, s * 0.86, -0.11, -1.65, 0.43],
      [knee, 0, -0.78, -0.52, 0.31],
    ]) {
      const base = group(p, x, y, z, -0.34)
      const outlet = group(base, 0, 0, -1.15 * r)
      const heat = mesh(outlet, cone, warp)
      heat.renderOrder = 2
      heat.onBeforeRender = capture
      const flame = mesh(outlet, cone, plume)
      flame.renderOrder = 3
      const sparks = new T.Points(sparkGeo, sparkMat)
      sparks.renderOrder = 4
      sparks.frustumCulled = false
      outlet.add(sparks)
      engines.push({ outlet, flame, heat, sparks, r })
    }
  }
  return function update(t, speed, lift, dash, quality) {
    const power = dash ? 1 : Math.max(speed * 0.49, lift * 0.73)
    captured = false
    time.value = t
    strength.value = 0.75 + power * 0.32
    for (const { outlet, flame, heat, sparks, r } of engines) {
      outlet.visible = power > 0.025
      if (!outlet.visible) continue
      const len = ((0.13 + power * 3.1) * (1 + 0.07 * Math.sin(97 * t)) * r) / 0.43
      flame.scale.set(r * 2, r * 2, len)
      heat.visible = dash && quality === 'High'
      heat.scale.set(r * 4.5, r * 4.5, len * 1.47)
      sparks.visible = quality !== 'Performance'
      sparks.scale.set(r, r, len)
    }
    if (power > 0.025 && quality !== 'Performance')
      for (let i = 0; i < coords.count; i++) {
        const progress = (t * (1.63 + (i % 4) * 0.19) + i * 0.618) % 1
        const a = i * 2.4 + t * 1.8
        coords.setXYZ(i, Math.cos(a) * progress * 1.14, Math.sin(a) * progress * 1.14, -progress * 1.44)
      }
    coords.needsUpdate = true
  }
}
