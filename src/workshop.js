import {
  frames,
  restorePilot,
  preset,
  assemble,
  price,
  purchase,
  slots,
  modules,
  difficulties,
  settle,
} from './frames'
import { touchDevice } from './touch'
import { paints } from './kestrel'
import { finishes } from './surface'

const $ = (id) => document.getElementById(id)
const profiles = {
  High: {
    ratio: 1.6,
    shadow: 2048,
    threshold: 230,
    description: 'Full armor detail, fine shadows and heat shimmer during boosts.',
  },
  Balanced: {
    ratio: 1.15,
    shadow: 1024,
    threshold: 460,
    description: 'Close-up detail in the hangar and lighter geometry in combat.',
  },
  Performance: {
    ratio: touchDevice ? 1.05 : 0.85,
    shadow: 0,
    threshold: Infinity,
    description: 'Lower resolution, basic armor and contact shadows for slower devices.',
  },
}
const factory = { colors: ['#e2e1d8', '#949ea2', paints[0]], finish: 'Satin', decals: true }
function preferences() {
  const value = {
    ...factory,
    colors: factory.colors.slice(),
    ...restorePilot(),
    shake: 'Full',
    quality: touchDevice ? 'Performance' : 'High',
    counter: false,
  }
  try {
    const old = Number(localStorage.getItem('paint'))
    if (paints[old]) value.colors[2] = paints[old]
    const saved = JSON.parse(localStorage.getItem('ironfall.workshop'))
    if (!saved) return value
    Object.assign(value, restorePilot(saved))
    for (const [key, options] of Object.entries({
      shake: { Full: 1, Reduced: 1, Off: 1 },
      quality: profiles,
      finish: finishes,
    })) {
      if (Object.hasOwn(options, saved[key])) value[key] = saved[key]
    }
    if (
      Array.isArray(saved.colors) &&
      saved.colors.length === 3 &&
      saved.colors.every((x) => /^#[0-9a-f]{6}$/i.test(x))
    )
      value.colors = saved.colors
    for (const key of ['counter', 'decals']) if (typeof saved[key] === 'boolean') value[key] = saved[key]
  } catch {}
  return value
}
export function workshop(mech, bay, resize, cue) {
  const options = preferences()
  const buttons = []
  let preview = null
  let tab = 'frames'
  function clearPreview() {
    if (!preview) return
    preview = null
    apply()
  }
  function chooseTab(key) {
    tab = key
    clearPreview()
    $('stats').hidden = !['frames', 'assembly'].includes(tab)
    for (const b of $('tabs').children) {
      const active = b.dataset.tab === key
      b.setAttribute('aria-pressed', active)
      $(b.dataset.tab).hidden = !active
    }
  }
  function toggle(open) {
    clearPreview()
    document.querySelector('.brief').hidden = open
    $('workshop').hidden = !open
    if (open) {
      $('workshop').scrollTop = 0
      $('tabs').querySelector('[aria-pressed=true]').focus({ preventScroll: true })
    } else $('customize').focus()
  }
  $('customize').onclick = () => toggle(true)
  $('done').onclick = () => toggle(false)
  window.addEventListener('keydown', (e) => {
    if (e.code === 'Escape' && !$('modal').open && !$('workshop').hidden) toggle(false)
  })
  for (const b of $('tabs').children) b.onclick = () => chooseTab(b.dataset.tab)
  chooseTab('frames')
  for (const [key, f] of Object.entries(frames)) {
    const button = document.createElement('button')
    button.innerHTML = f.name + ' <span></span>'
    button.dataset.frame = key
    button.onclick = () => {
      preview = options.owned.includes(key) ? null : key
      if (!preview) {
        options.frame = key
        options.parts = preset(key)
      }
      cue('equip')
      apply()
    }
    $('classes').append(button)
  }
  for (const k of Object.keys(difficulties)) $('difficulty').add(new Option(k, k))
  $('difficulty').onchange = () => {
    options.difficulty = $('difficulty').value
    cue('click')
    apply()
  }
  function buy(id) {
    if (!purchase(options, id)) return
    preview = null
    cue('purchase')
    apply()
  }
  $('unlock').onclick = () => buy(preview)
  for (const [id, mod] of Object.entries(modules)) {
    const button = document.createElement('button')
    button.id = id
    button.innerHTML =
      '<strong>' +
      mod.name +
      ' <small></small><em>' +
      mod.bonus +
      ' per level</em></strong><span></span>'
    button.onclick = () => buy(id)
    $('upgrades').append(button)
  }
  for (const key of [...slots, 'module']) {
    $(key).onchange = () => {
      if (key === 'module') options.module = $(key).value
      else {
        options.parts[key] = $(key).value
        options.frame = options.parts.core
      }
      cue('equip')
      apply()
    }
  }
  $('shake').onchange = () => {
    options.shake = $('shake').value
    apply()
  }
  const pigments = ['Armor', 'Trim', 'Accent'].map((name, i) => {
    const label = document.createElement('label')
    label.textContent = name
    const input = document.createElement('input')
    input.type = 'color'
    input.oninput = () => {
      options.colors[i] = input.value
      apply()
    }
    label.append(input)
    $('pigments').append(label)
    return input
  })
  paints.forEach((color, i) => {
    const b = document.createElement('button')
    b.title = ['Vermilion', 'Amber', 'Cobalt', 'Graphite'][i]
    b.setAttribute('aria-label', b.title + ' paint')
    b.style.setProperty('--paint', color)
    b.onclick = () => {
      options.colors[2] = color
      apply()
    }
    $('colors').append(b)
    buttons.push(b)
  })
  for (const [id, choices] of Object.entries({ finish: finishes, quality: profiles })) {
    for (const choice of Object.keys(choices)) $(id).add(new Option(choice, choice))
    $(id).onchange = () => {
      options[id] = $(id).value
      apply()
    }
  }
  for (const id of ['counter', 'decals'])
    $(id).onchange = () => {
      options[id] = $(id).checked
      apply()
    }
  $('factory').onclick = () => {
    Object.assign(options, factory, { colors: factory.colors.slice() })
    apply()
  }
  let quality
  function apply() {
    const build = preview ? { ...options, frame: preview, parts: preset(preview) } : options
    const custom = slots.some((k) => build.parts[k] !== build.frame)
    const frame = { ...frames[build.frame], ...assemble(build) }
    $('career').textContent = options.wins + ' wins  ·  ' + options.credits + ' CR'
    $('wallet').textContent = options.credits + ' CR'
    $('shake').value = options.shake
    $('difficulty').value = options.difficulty
    $('multiplier').textContent = difficulties[options.difficulty].reward.toFixed(1) + '× CR'
    $('unlock').hidden = !preview
    if (preview) {
      $('unlock').textContent = 'Buy & equip ' + frame.name + ' · ' + frame.price + ' CR'
      $('unlock').disabled = options.credits < frame.price
    }
    for (const k of slots) {
      $(k).replaceChildren(...options.owned.map((id) => new Option(frames[id].name, id)))
      $(k).value = options.parts[k]
    }
    $('module').replaceChildren(new Option('None', ''))
    for (const [id, mod] of Object.entries(modules)) {
      const level = options.levels[id]
      const cost = price(options, id)
      const b = $(id)
      b.querySelector('small').textContent = level + ' / 3'
      b.querySelector('span').textContent = cost ? cost + ' CR' : 'Max'
      b.disabled = !cost || options.credits < cost
      if (level) $('module').add(new Option(mod.name + ' ' + level, id))
    }
    $('module').value = options.module
    $('modStats').textContent = 'Blade ' + frame.blade + ' · Recharge ' + frame.regen + '/s'
    const profile = profiles[options.quality]
    mech.configure(build)
    $('badge').innerHTML =
      '<span>' + (preview ? 'Preview' : custom ? 'Custom' : frame.id) + '</span> ' + frame.name
    $('frameName').textContent = custom ? 'Custom' : frame.name
    $('stats').innerHTML = [
      ['Armor', frame.armor],
      ['Speed', frame.speed],
      ['Boost', frame.boost],
    ]
      .map(
        ([label, value]) =>
          '<div><dt>' +
          label +
          '</dt><dd>' +
          value +
          (label === 'Armor' ? '' : ' <small>m/s</small>') +
          '</dd></div>',
      )
      .join('')
    for (const b of $('classes').children) {
      const k = b.dataset.frame
      const f = frames[k]
      b.setAttribute('aria-pressed', !custom && k === build.frame)
      b.querySelector('span').textContent = options.owned.includes(k) ? f.type : f.price + ' CR'
    }
    pigments.forEach((input, i) => (input.value = options.colors[i]))
    buttons.forEach((b, i) => b.setAttribute('aria-pressed', paints[i] === options.colors[2]))
    for (const id of ['finish', 'quality']) $(id).value = options[id]
    for (const id of ['decals', 'counter']) $(id).checked = options[id]
    $('profile').textContent = profile.description
    $('fps').hidden = !options.counter
    if (quality !== options.quality) {
      quality = options.quality
      bay.key.castShadow = !!profile.shadow
      if (profile.shadow && bay.key.shadow.mapSize.x !== profile.shadow) {
        const shadow = bay.key.shadow
        shadow.map?.dispose()
        shadow.map = null
        shadow.mapSize.setScalar(profile.shadow)
      }
      resize(profile.ratio)
    }
    save()
  }
  function save() {
    try {
      localStorage.setItem('ironfall.workshop', JSON.stringify(options))
    } catch {}
  }
  apply()
  let last = 0,
    count = 0
  function update(camera, ms, combat) {
    const profile = profiles[options.quality]
    const distance = combat ? 17 : camera.position.z
    const size = (innerHeight * 3.5) / (distance * Math.tan((camera.fov * Math.PI) / 360))
    mech.setDetail(size >= profile.threshold)
    if (options.counter) {
      count++
      if (ms - last > 750) {
        $('fps').textContent = Math.round((1000 * count) / (ms - last)) + ' FPS'
        last = ms
        count = 0
      }
    }
  }
  function award(game) {
    const credits = settle(options, game)
    save()
    $('career').textContent = options.wins + ' wins  ·  ' + options.credits + ' CR'
    $('wallet').textContent = options.credits + ' CR'
    return credits
  }
  return { options, update, award, refresh: apply }
}
