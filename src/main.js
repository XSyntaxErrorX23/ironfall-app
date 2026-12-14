import { touchDevice, touchControls } from './touch'
import { soundBank } from './audio'
import { contracts } from './district'
import { Mission } from './mission'
import { display, clock } from './hud'
import { makeArena } from './arena'
import * as T from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { workshop } from './workshop'
import { createKestrel } from './kestrel'
import { hangar } from './hangar'

document.documentElement.classList.toggle('touch', touchDevice)
const canvas = document.querySelector('#screen')
const renderer = new T.WebGLRenderer({ canvas, antialias: !touchDevice })
renderer.shadowMap.enabled = true
renderer.shadowMap.type = T.PCFSoftShadowMap
renderer.toneMapping = T.ACESFilmicToneMapping
renderer.toneMappingExposure = 1.04
const camera = new T.PerspectiveCamera(34, 1, 0.1, 500)
const env = new T.PMREMGenerator(renderer)
const room = new RoomEnvironment()
const reflections = env.fromScene(room, 0.04).texture
env.dispose()
room.dispose()
const bay = hangar(),
  mech = createKestrel()
bay.scene.environment = reflections
bay.scene.environmentIntensity = 0.33
bay.scene.add(mech.root)
const $ = (id) => document.getElementById(id)
let angle = -0.46,
  drag = null,
  zoom = 0
let pixelCap = 1.6
const touch = touchDevice
  ? touchControls(
      canvas,
      () => (mode === 'combat' ? game : null),
      (dx, scale) => {
        angle += dx * 0.009
        if (scale) {
          zoom = T.MathUtils.clamp(zoom + scale, 0, 1)
          resize()
        }
      },
    )
  : null
canvas.onpointerdown = (e) => {
  if (touch) return
  if (!$('hangar').hidden) {
    drag = e.clientX
    canvas.setPointerCapture(e.pointerId)
  }
}
canvas.onlostpointercapture = () => (drag = null)
canvas.onpointermove = (e) => {
  if (drag !== null) {
    angle += (e.clientX - drag) * 0.009
    drag = e.clientX
  }
}
canvas.addEventListener(
  'wheel',
  (e) => {
    if (game || modal.open) return
    e.preventDefault()
    zoom = T.MathUtils.clamp(zoom - e.deltaY * 0.0008, 0, 1)
    resize()
  },
  { passive: false },
)
function resize() {
  const w = innerWidth,
    h = innerHeight
  renderer.setPixelRatio(Math.min(devicePixelRatio, pixelCap))
  renderer.setSize(w, h, false)
  camera.aspect = w / h
  camera.clearViewOffset()
  if (game) {
    touch?.reset()
    camera.fov = 60
    camera.updateProjectionMatrix()
    return
  }
  camera.fov = 34 - zoom * 12
  const portrait = w / h <= (touch ? 1 : 0.8)
  camera.setViewOffset(w, h, portrait ? 0 : -w * 0.123, portrait ? h * 0.165 : 0, w, h)
  camera.position.set(0, 4.67, portrait ? Math.max(24, (13 * h) / w) : Math.max(15.43, (17 * h) / w))
  camera.lookAt(0, 3.55 + 1.49 * zoom, 0)
}
let game,
  arena,
  mode = 'bay',
  sound = localStorage.getItem('audio') !== 'off',
  audio
let last = 0
const held = new Set(),
  pressed = new Set(),
  modal = $('modal')
let bank
function play(type, pos) {
  if (!sound || !bank) return
  const p = game?.player
  const pan =
    pos && p
      ? T.MathUtils.clamp(
          ((pos.x - p.pos.x) * Math.cos(p.yaw) + (pos.z - p.pos.z) * Math.sin(p.yaw)) / 38,
          -0.85,
          0.85,
        )
      : 0
  bank.play(type, pan)
}
function enableAudio() {
  if (sound && window.AudioContext) {
    audio ??= new AudioContext()
    bank ??= soundBank(audio)
    audio.resume()
  }
  bank?.mute(!sound)
}
function soundLabel() {
  $('sound').classList.toggle('mute', !sound)
  $('sound').setAttribute('aria-label', sound ? 'Mute audio' : 'Enable audio')
}
soundLabel()
$('sound').onclick = () => {
  sound = !sound
  localStorage.setItem('audio', sound ? 'on' : 'off')
  soundLabel()
  enableAudio()
  play('click')
}
function capture() {
  if (!touch && !document.pointerLockElement) {
    try {
      canvas.requestPointerLock?.()?.catch(() => {})
    } catch {}
  }
}
function resume() {
  modal.close()
  mode = 'combat'
  held.clear()
  pressed.clear()
  last = performance.now()
  enableAudio()
  capture()
}
let selected = 0
function selectMission(index) {
  const c = contracts[index]
  selected = index
  const title = document.querySelector('.brief h1')
  const words = c.title.split(' ')
  title.replaceChildren(words[0], document.createElement('br'), ' ' + words[1])
  document.querySelector('.brief p').textContent = c.summary
  $('stageCount').textContent = '0' + c.waves.length + (c.waves.length === 1 ? ' wave' : ' waves')
  $('unitCount').textContent = c.waves.reduce((a, b) => a + b, 0) + ' hostiles'
  for (const [i, b] of Array.from($('contracts').children).entries())
    b.setAttribute('aria-pressed', i === index)
}
contracts.forEach((contract, i) => {
  const button = document.createElement('button')
  button.textContent = '0' + (i + 1)
  button.title = contract.title
  button.setAttribute('aria-label', contract.title)
  button.onclick = () => selectMission(i)
  $('contracts').append(button)
})
selectMission(0)
let debrief = 0
function start(duel = false) {
  touch?.reset(true)
  debrief = 0
  drag = null
  enableAudio()
  arena ??= makeArena(mech, reflections)
  arena.reset(duel ? 0 : selected)
  game = new Mission(
    (type, pos) => {
      play(type, pos)
      arena.effect(type, pos)
    },
    shop.options.frame,
    duel,
    selected,
    shop.options,
  )
  $('hangar').hidden = true
  $('hud').hidden = false
  canvas.style.cursor = 'crosshair'
  resize()
  arena.update(game, camera, 0)
  resume()
}
function home() {
  mode = 'bay'
  touch?.reset()
  game = null
  modal.close()
  document.exitPointerLock?.()
  $('hangar').hidden = false
  $('hud').hidden = true
  canvas.style.cursor = ''
  arena?.idle()
  shop.refresh()
  bay.scene.add(mech.root)
  mech.root.position.set(0, 0, 0)
  resize()
}
function panel(state) {
  if (modal.open) return
  bank?.charge(0)
  mode = state
  touch?.reset()
  held.clear()
  if (document.pointerLockElement) document.exitPointerLock()
  const controls = state === 'controls',
    end = state === 'end'
  $('heading').textContent = controls ? 'Controls' : end ? game.result : 'Paused'
  $('reward').hidden = !end
  $('summary').hidden = !end
  if (end)
    $('summary').textContent =
      game.kills +
      ' / ' +
      game.total +
      ' destroyed · ' +
      clock(game.time) +
      (game.contract ? ' · ' + game.demolished + ' sites down' : '')
  $('keys').hidden = end || touchDevice
  $('touchHelp').hidden = end || !touchDevice
  $('confirm').textContent = controls ? 'Close' : end ? 'Retry mission' : 'Resume'
  $('confirm').onclick = controls ? home : end ? () => start(game.duel) : resume
  $('leave').hidden = controls
  modal.showModal()
}
$('controls').onclick = () => panel('controls')
$('pause').onclick = () => {
  if (mode === 'combat') panel('paused')
}
// Secondary touches do not synthesize clicks when another thumb is holding the stick.
if (touch)
  $('pause').onpointerdown = (e) => {
    if (!e.isPrimary && mode === 'combat') {
      e.preventDefault()
      panel('paused')
    }
  }
$('deploy').onclick = () => start()
$('duel').onclick = () => start(true)
$('leave').onclick = home
modal.oncancel = (e) => {
  e.preventDefault()
  if (mode === 'paused') resume()
  else home()
}
document.addEventListener('pointerlockchange', () => {
  if (mode === 'combat' && !document.pointerLockElement) panel('paused')
})
document.addEventListener('visibilitychange', () => {
  if (document.hidden && mode === 'combat') panel('paused')
})
addEventListener('blur', () => {
  if (mode === 'combat') panel('paused')
})
addEventListener('keydown', (e) => {
  if (mode === 'paused' && e.code === 'KeyP' && !e.repeat) {
    resume()
    return
  }
  if (mode !== 'combat') return
  if (e.code === 'KeyP' || e.code === 'Escape') {
    e.preventDefault()
    if (!e.repeat) panel('paused')
    return
  }
  if (e.code === 'Space' || e.code === 'Tab' || e.code.startsWith('Arrow')) e.preventDefault()
  if (!e.repeat) {
    held.add(e.code)
    pressed.add(e.code)
  }
})
addEventListener('keyup', (e) => held.delete(e.code))
canvas.oncontextmenu = (e) => e.preventDefault()
canvas.addEventListener('mousedown', (e) => {
  if (touch || mode !== 'combat') return
  held.add('mouse' + e.button)
  pressed.add('mouse' + e.button)
  capture()
})
addEventListener('mouseup', (e) => held.delete('mouse' + e.button))
addEventListener('mousemove', (e) => {
  if (touch || mode !== 'combat' || (!document.pointerLockElement && !e.buttons)) return
  const p = game.player
  if (e.movementX || e.movementY) game.tracking = false
  p.yaw += e.movementX * 0.00235
  p.pitch = T.MathUtils.clamp(p.pitch - e.movementY * 0.0021, -0.75, 0.7)
})
function simulate(dt) {
  const down = (k) => held.has(k) || pressed.has(k)
  const input = {
    turn: down('ArrowRight') - down('ArrowLeft'),
    look: down('ArrowUp') - down('ArrowDown'),
    x: down('KeyD') - down('KeyA'),
    z: down('KeyW') - down('KeyS'),
    lift: down('Space'),
    dash: down('ShiftLeft') || down('ShiftRight'),
    fire: down('mouse0') || down('KeyF'),
    salvo: down('mouse2') || down('KeyR'),
    cycle: down('Tab'),
    blade: down('KeyE'),
    dive: down('KeyC'),
    charge: down('KeyQ'),
  }
  touch?.read(input)
  // Small substeps keep fast projectiles reliable during long frames.
  for (let left = dt; left > 0; left -= 1 / 90) {
    const frozen = game.hitStop > 0
    game.tick(Math.min(left, 1 / 90), input)
    if (frozen) continue
    touch?.consume()
    input.dash = input.cycle = input.blade = input.dive = false
  }
  if (dt > 0 && !game.hitStop) {
    pressed.clear()
    held.delete('ShiftLeft')
    held.delete('ShiftRight')
    held.delete('Tab')
    held.delete('KeyE')
    held.delete('KeyC')
  }
  arena.update(game, camera, dt)
  display(game, camera)
  touch?.display(game)
  bank?.charge(game.result ? 0 : game.player.charge)
  if (game.result) {
    mode = 'ending'
    const earned = shop.award(game)
    $('reward').textContent =
      '+' + earned + ' CR · ' + shop.options.difficulty + ' · Balance ' + shop.options.credits + ' CR'
    play(game.result === 'Unit lost' ? 'loss' : 'win')
    debrief = 0.86
    if (document.pointerLockElement) document.exitPointerLock()
  }
}
const shop = workshop(
  mech,
  bay,
  (cap) => {
    pixelCap = cap
    resize()
  },
  (type) => {
    enableAudio()
    play(type)
  },
)
addEventListener('resize', resize)
function render(ms) {
  const dt = T.MathUtils.clamp((ms - last) / 1000, 0, 0.1)
  last = ms
  shop.update(camera, ms, !!game)
  if (game) {
    if (mode === 'combat') simulate(dt)
    else if (mode === 'ending') {
      arena.update(game, camera, dt)
      debrief -= dt
      if (debrief <= 0) panel('end')
    }
    renderer.render(arena.scene, camera)
  } else {
    const t = ms / 1000
    mech.root.rotation.y = angle
    mech.pose(t)
    bay.specks.rotation.y = t * 0.017
    renderer.render(bay.scene, camera)
  }
  requestAnimationFrame(render)
}
requestAnimationFrame(render)
