import { MathUtils } from 'three'

export const touchDevice =
  matchMedia('(pointer: coarse)').matches ||
  (navigator.maxTouchPoints > 0 && !matchMedia('(hover: hover)').matches)

export function touchControls(canvas, activeGame, inspect) {
  const pad = document.getElementById('pad')
  const stick = document.getElementById('stick')
  const nub = stick.firstElementChild
  const buttons = [...pad.querySelectorAll('[data-action]')]
  const contacts = new Map()
  const queued = new Set()
  const continuous = ['fire', 'lift', 'charge', 'salvo']
  let x = 0,
    z = 0,
    tracking = true

  function moveStick(e) {
    const rect = stick.getBoundingClientRect()
    const radius = rect.width * 0.34
    const dx = e.clientX - rect.left - rect.width / 2
    const dy = e.clientY - rect.top - rect.height / 2
    const distance = Math.hypot(dx, dy)
    const scale = Math.min(1, radius / Math.max(1, distance))
    const speed = MathUtils.clamp((distance / radius - 0.12) / 0.88, 0, 1)
    x = (dx * speed) / Math.max(1, distance)
    z = (-dy * speed) / Math.max(1, distance)
    nub.style.transform = 'translate(' + dx * scale + 'px,' + dy * scale + 'px)'
  }
  function start(e) {
    const target = e.currentTarget
    const game = activeGame()
    const action =
      target === canvas ? (game ? 'aim' : 'inspect') : target === stick ? 'stick' : target.dataset.action
    if (!game && (action !== 'inspect' || document.getElementById('hangar').hidden)) return
    e.preventDefault()
    if (action !== 'inspect' && [...contacts.values()].some((c) => c.action === action)) return
    target.setPointerCapture(e.pointerId)
    contacts.set(e.pointerId, { target, action, x: e.clientX, y: e.clientY })
    if (action === 'stick') moveStick(e)
    if (target.dataset.action) {
      target.classList.add('down')
      queued.add(action)
      if (action === 'cycle') tracking = true
    }
  }
  function move(e) {
    const c = contacts.get(e.pointerId)
    if (!c) return
    const dx = e.clientX - c.x,
      dy = e.clientY - c.y
    if (c.action === 'stick') moveStick(e)
    if (c.action === 'inspect') {
      const other = [...contacts.values()].find((v) => v !== c && v.action === 'inspect')
      if (other) {
        const distance = (x, y) => Math.hypot(x - other.x, y - other.y)
        inspect(0, (distance(e.clientX, e.clientY) - distance(c.x, c.y)) / 220)
      } else inspect(dx, 0)
    }
    const game = activeGame()
    if (game && (c.action === 'aim' || c.action === 'fire')) {
      // Ignore small thumb movements while holding fire on a tracked target.
      if (tracking && Math.hypot(dx, dy) < 9) return
      game.tracking = tracking = false
      const sensitivity = 2.35 / Math.min(innerWidth, innerHeight)
      game.player.yaw += dx * sensitivity
      game.player.pitch = MathUtils.clamp(game.player.pitch - dy * sensitivity * 0.7, -0.75, 0.7)
    }
    c.x = e.clientX
    c.y = e.clientY
  }
  function release(e) {
    const c = contacts.get(e.pointerId)
    if (!c) return
    contacts.delete(e.pointerId)
    c.target.classList.remove('down')
    if (c.action === 'stick') {
      x = z = 0
      nub.style.transform = ''
    }
    if (e.type === 'pointercancel') queued.delete(c.action)
  }
  for (const el of [canvas, stick, ...buttons]) {
    el.addEventListener('pointerdown', start)
    el.addEventListener('pointermove', move)
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'])
      el.addEventListener(type, release)
    el.oncontextmenu = (e) => e.preventDefault()
  }
  function reset(fresh = false) {
    for (const pointerId of contacts.keys()) release({ pointerId })
    queued.clear()
    if (fresh) tracking = true
  }
  function read(input) {
    if (x || z) Object.assign(input, { x, z })
    for (const action of queued) input[action] = true
    for (const c of contacts.values()) if (continuous.includes(c.action)) input[c.action] = true
    input.assist = tracking
  }
  function display(game) {
    const p = game.player
    for (const b of buttons) {
      const action = b.dataset.action
      const timer = { salvo: p.reload, blade: p.blade, dash: p.cool, charge: p.capacitor }[action]
      const label = timer
        ? timer.toFixed(1) + 's'
        : action === 'charge' && p.charge
          ? Math.round(100 * p.charge) + '%'
          : action === 'cycle' && game.tracking
            ? 'Next'
            : b.getAttribute('aria-label')
      const text = b.lastElementChild
      if (text.textContent !== label) text.textContent = label
      b.classList.toggle(
        'waiting',
        !!timer ||
          (action === 'blade' && p.energy < 16) ||
          (action === 'dash' && p.energy < 24) ||
          (action === 'salvo' && !game.target),
      )
      b.classList.toggle('primed', action === 'charge' && p.charge === 1)
    }
  }
  return { read, reset, display, consume: () => queued.clear() }
}
