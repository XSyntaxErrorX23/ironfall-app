// Web Audio patches. Each layer sets a waveform, pitch sweep, decay, level, delay and attack.
const patches = {
  blade: [
    ['noise', 270, 6500, 0.29, 0.54, 0, 0.135],
    ['triangle', 190, 1380, 0.24, 0.15, 0, 0.12],
    ['sine', 1150, 130, 0.17, 0.12, 0.12],
  ],
  cut: [
    ['sine', 205, 32, 0.49, 0.76],
    ['noise', 8700, 370, 0.39, 0.92],
    ...[884, 1441, 2267, 3900].map((f) => ['sine', f, f * 0.9, 0.66, 0.083, 0.012]),
    ['triangle', 265, 42, 0.29, 0.27, 0.024],
    ['noise', 1900, 110, 0.61, 0.52, 0.07],
  ],
  shot: [
    ['triangle', 560, 52, 0.13, 0.14],
    ['noise', 4200, 680, 0.085, 0.28],
    ['sine', 127, 51, 0.11, 0.2],
  ],
  pulse: [
    ['triangle', 1350, 44, 0.48, 0.28],
    ['sine', 170, 35, 0.58, 0.52],
    ['noise', 4500, 200, 0.47, 0.62],
  ],
  enemy: [
    ['triangle', 415, 120, 0.21, 0.063],
    ['noise', 1700, 700, 0.15, 0.09],
  ],
  impact: [
    ['noise', 4600, 1100, 0.12, 0.19],
    ['sine', 1550, 537, 0.14, 0.04],
  ],
  break: [
    ...[0, 1, 2, 3, 4].map((i) => ['triangle', 2000 - i * 265, 227, 0.2, 0.078, 0.034 * i]),
    ['noise', 6900, 2100, 0.37, 0.37],
  ],
  dash: [
    ['noise', 300, 2200, 0.4, 0.57, 0, 0.03],
    ['triangle', 94, 430, 0.31, 0.16],
  ],
  hurt: [
    ['triangle', 145, 38, 0.34, 0.34],
    ['noise', 2700, 230, 0.4, 0.5],
  ],
  warning: [0, 1, 2].map((i) => ['triangle', 670, 810, 0.14, 0.105, 0.14 * i]),
  land: [
    ['sine', 126, 26, 0.4, 0.22],
    ['noise', 1420, 140, 0.44, 0.36],
  ],
  slam: [
    ['sine', 166, 26, 0.48, 0.6],
    ['noise', 1800, 140, 0.45, 0.5],
  ],
  quake: [
    ['sine', 126, 26, 1.2, 0.6],
    ['noise', 1420, 140, 0.64, 0.46],
    ['triangle', 63, 32, 1.34, 0.32],
  ],
  skyfall: [
    ['triangle', 1600, 91, 0.5, 0.26],
    ['noise', 5700, 120, 0.92, 0.64],
  ],
  burst: [
    ['sine', 157, 28, 0.52, 0.42],
    ['noise', 2300, 60, 0.74, 0.67],
  ],
  equip: [
    ['noise', 3400, 910, 0.17, 0.35],
    ['triangle', 146, 59, 0.17, 0.19, 0.052],
  ],
  click: [['sine', 760, 1150, 0.11, 0.09]],
}
patches.shatter = [
  ...patches.burst,
  ['triangle', 94, 27, 1.12, 0.29, 0.085],
  ...[1, 2, 3, 4].map((i) => ['noise', 1380 * i, 320, 0.5, 0.23, 0.105 * i]),
]
for (const key of ['salvo', 'volley'])
  patches[key] = [0, 1, 2].flatMap((i) => [
    ['noise', 2700, 350, 0.39, 0.4, 0.072 * i],
    ['triangle', key === 'salvo' ? 525 : 220, 60, 0.28, 0.17, 0.072 * i],
  ])
for (const [key, notes] of Object.entries({
  purchase: [550, 825, 1100],
  wave: [220, 330, 440],
  win: [330, 415, 494, 660, 988],
  loss: [294, 220, 147, 73],
})) {
  patches[key] = notes.map((f, i) => [
    'triangle',
    f,
    f,
    0.47,
    0.116,
    i * (key === 'purchase' ? 0.063 : 0.128),
  ])
}
export function soundBank(ctx) {
  const master = ctx.createGain()
  const compressor = ctx.createDynamicsCompressor()
  compressor.threshold.value = -14
  compressor.ratio.value = 6
  compressor.attack.value = 0.002
  compressor.release.value = 0.15
  master.connect(compressor).connect(ctx.destination)
  const noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate)
  const samples = noise.getChannelData(0)
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1
  const last = new Map()
  const hum = ctx.createOscillator()
  const level = ctx.createGain()
  hum.type = 'triangle'
  level.gain.value = 0
  hum.connect(level).connect(master)
  hum.start()
  function charge(amount) {
    hum.frequency.setTargetAtTime(110 + amount * 450, ctx.currentTime, 0.04)
    level.gain.setTargetAtTime(amount * 0.077, ctx.currentTime, 0.016)
  }
  function play(type, pan = 0) {
    const now = ctx.currentTime
    // Coalesce simultaneous debris and multi-projectile events.
    if (!patches[type] || now - (last.get(type) ?? -1) < 0.045) return
    last.set(type, now)
    const bus = ctx.createStereoPanner()
    bus.pan.value = pan
    bus.connect(master)
    const detune = ['shot', 'impact', 'burst'].includes(type) ? 0.95 + Math.random() * 0.1 : 1
    for (const [wave, from, to, duration, volume, delay = 0, attack = 0.003] of patches[type]) {
      const start = now + delay
      const gain = ctx.createGain()
      gain.gain.setValueAtTime(0, start)
      gain.gain.linearRampToValueAtTime(volume, start + attack)
      gain.gain.exponentialRampToValueAtTime(0.0001, start + duration)
      gain.connect(bus)
      const filtered = wave === 'noise'
      const source = filtered ? ctx.createBufferSource() : ctx.createOscillator()
      let pitch
      if (filtered) {
        const filter = ctx.createBiquadFilter()
        filter.type = 'bandpass'
        filter.Q.value = 0.8
        source.buffer = noise
        source.connect(filter).connect(gain)
        pitch = filter.frequency
      } else {
        source.type = wave
        source.connect(gain)
        pitch = source.frequency
      }
      pitch.setValueAtTime(from * detune, start)
      pitch.exponentialRampToValueAtTime(to, start + duration)
      if (filtered) source.start(start, Math.random() * 0.5)
      else source.start(start)
      source.stop(start + duration)
    }
  }
  return {
    play,
    charge,
    mute(on) {
      master.gain.setTargetAtTime(on ? 0 : 1, ctx.currentTime, 0.012)
    },
  }
}
