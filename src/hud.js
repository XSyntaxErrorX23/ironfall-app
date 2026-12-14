import { obstruction } from './district'
import { origin } from './mission'

const $ = (id) => document.getElementById(id)
const markers = Array.from({ length: 5 }, () => {
  const m = document.createElement('div')
  m.innerHTML = '<div class="health"><div></div></div><div class="stress"></div><span></span>'
  $('markers').append(m)
  return m
})
export const clock = (t) =>
  [Math.floor(t / 60), Math.floor(t % 60)].map((x) => String(x).padStart(2, '0')).join(':')
export function display(game, camera) {
  const p = game.player
  $('wave').textContent = game.duel
    ? 'Rival duel'
    : 'Wave 0' + game.wave + ' / 0' + game.waves.length + '   ·   ' + game.kills + ' / ' + game.total
  $('velocity').textContent = Math.round(p.vel.length()) + ' m/s   ·   ' + p.pos.y.toFixed(1) + ' m ALT'
  $('lock').textContent =
    game.tracking && game.target ? 'Tracking' : game.target ? 'Auto lock' : 'Seeking'
  if (game.target && obstruction(game.sites, origin(p), game.target.pos)) $('lock').textContent = 'Cover'
  $('blade').textContent = p.blade
    ? 'Blade ' + p.blade.toFixed(1) + 's'
    : p.energy < 16
      ? 'Low energy'
      : 'Blade'
  $('charge').textContent = p.charge
    ? 'Charge ' + Math.floor(p.charge * 100) + '%'
    : p.capacitor
      ? 'Charge ' + p.capacitor.toFixed(1) + 's'
      : 'Hold charge'
  $('charge').classList.toggle('ready', p.charge === 1)
  const rival = game.enemies.find((e) => e.rival || e.boss)
  $('boss').hidden = !rival
  if (rival) {
    $('bossName').textContent = rival.kind || 'Vesper'
    $('rivalHP').textContent = Math.ceil((rival.hp / rival.max) * 100) + '%'
    $('rivalArmor').max = rival.max
    $('rivalArmor').value = rival.hp
    $('strain').max = rival.threshold
    $('strain').value = rival.strain
    $('intent').textContent = rival.stun
      ? 'Staggered'
      : {
          advance: 'Advancing',
          barrage: 'Barrage',
          strike: 'Skyfall',
          quake: 'Shockwave',
          impact: 'Impact',
          exposed: 'Exposed',
          rise: 'Ascending',
          charge: 'Volley',
          windup: 'Blade',
          rush: 'Rushing',
          recover: 'Recovering',
          strafe: 'Strafing',
          approach: 'Closing',
        }[rival.phase]
  }
  $('clock').textContent = clock(game.time)
  $('hp').textContent = p.hp + ' / ' + game.frame.armor
  $('armor').max = game.frame.armor
  $('en').textContent = Math.round(p.energy) + '%'
  $('armor').value = p.hp
  $('energy').value = p.energy
  $('damage').style.opacity = game.flash * 3
  $('cut').hidden = !game.cut
  if (game.cut) {
    $('cut').textContent = game.cutDamage ? 'Blade hit  /  ' + game.cutDamage : 'Cover broken'
    $('cut').style.opacity = Math.min(1, game.cut * 6)
  }
  $('cross').classList.toggle('hit', game.hit > 0)
  $('salvo').textContent = p.reload
    ? 'Salvo ' + p.reload.toFixed(1) + 's'
    : game.target
      ? 'Salvo ready'
      : 'No lock'
  const pulse = game.pulses.some((w) => !w.hit)
  const danger =
    pulse ||
    (rival && !rival.stun && ['charge', 'windup', 'strike', 'quake', 'barrage'].includes(rival.phase))
  $('status').classList.toggle('danger', !!danger)
  $('status').textContent = game.result
    ? ''
    : danger
      ? pulse || rival.phase === 'quake'
        ? 'Shockwave · Ascend'
        : rival.phase === 'strike'
          ? 'Skyfall · Leave the rings'
          : rival.phase === 'windup'
            ? 'Blade rush · Evade'
            : 'Volley · Evade'
      : rival?.stun
        ? 'Armor break'
        : game.intermission > 0
          ? 'Wave clear'
          : game.banner
            ? game.duel
              ? 'Duel start'
              : game.repaired
                ? 'Armor +' + game.repaired
                : 'Wave 0' + game.wave
            : Math.hypot(p.pos.x, p.pos.z) > game.radius - 2
              ? 'Area limit'
              : ''
  // Portrait framing moves the pilot below the line of aim to leave room for the controls.
  const cross = $('cross')
  if (camera.aspect < 1) {
    const aim = (
      game.target?.pos.clone() ??
      origin(p).addScaledVector(
        {
          x: Math.sin(p.yaw),
          y: Math.tan(p.pitch),
          z: -Math.cos(p.yaw),
        },
        43,
      )
    ).project(camera)
    cross.style.left = 50 + 50 * aim.x + '%'
    cross.style.top = 50 - 50 * aim.y + '%'
  } else if (cross.style.left) {
    cross.style.left = cross.style.top = ''
  }
  markers.forEach((m, i) => {
    const e = game.enemies[i]
    m.hidden = !e
    if (!e) return
    const v = e.pos.clone().project(camera)
    const off = Math.abs(v.x) > 0.91 || Math.abs(v.y) > 0.82 || v.z > 1
    if (off) {
      const scale = (v.z > 1 ? -1 : 1) / Math.max(Math.abs(v.x) / 0.91, Math.abs(v.y) / 0.82, 0.001)
      v.x *= scale
      v.y *= scale
      m.style.rotate = Math.atan2(-v.y * innerHeight, v.x * innerWidth) + 'rad'
    } else m.style.rotate = ''
    m.className = 'marker' + (off ? ' off' : e === game.target ? ' locked' : '')
    m.style.left = 50 + 50 * v.x + '%'
    m.style.top = 50 - 50 * v.y + '%'
    m.classList.toggle('rival', !!(e.rival || e.boss))
    m.classList.toggle('stunned', !!e.stun)
    m.children[1].style.width = (100 * e.strain) / e.threshold + '%'
    m.firstElementChild.firstElementChild.style.width = (100 * e.hp) / e.max + '%'
    m.lastElementChild.textContent =
      (e.stun
        ? 'Break · '
        : e.kind
          ? e.kind + ' · '
          : e.rival
            ? 'Vesper · '
            : e.heavy
              ? 'Heavy · '
              : '') +
      Math.round(p.pos.distanceTo(e.pos)) +
      ' m'
  })
}
