/**
 * Tiny synthesized sounds (Web Audio, no audio files): a tea-glass clink and an original
 * chaabi groove in 6/8 (bendir + krakeb + a plucked melody in the Hijaz mode).
 */

let ctx: AudioContext | null = null
let noise: AudioBuffer | null = null

function ac(): AudioContext {
  if (!ctx) ctx = new AudioContext()
  if (ctx.state === 'suspended') void ctx.resume()
  return ctx
}

function noiseBuffer(c: AudioContext): AudioBuffer {
  if (noise) return noise
  noise = c.createBuffer(1, c.sampleRate * 0.5, c.sampleRate)
  const data = noise.getChannelData(0)
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
  return noise
}

function env(c: AudioContext, out: AudioNode, t: number, peak: number, decay: number): GainNode {
  const g = c.createGain()
  g.gain.setValueAtTime(0.0001, t)
  g.gain.exponentialRampToValueAtTime(peak, t + 0.004)
  g.gain.exponentialRampToValueAtTime(0.0001, t + decay)
  g.connect(out)
  return g
}

export function clink(volume = 1): void {
  const c = ac()
  const t = c.currentTime + 0.01
  for (const [f, d, a] of [
    [2637, 0.6, 0.09],
    [3951, 0.4, 0.05],
    [5588, 0.25, 0.03]
  ]) {
    const o = c.createOscillator()
    o.type = 'sine'
    o.frequency.value = f
    o.connect(env(c, c.destination, t, a * volume, d))
    o.start(t)
    o.stop(t + d + 0.05)
  }
}

function bendir(c: AudioContext, out: AudioNode, t: number, low: boolean): void {
  const o = c.createOscillator()
  o.type = 'sine'
  o.frequency.setValueAtTime(low ? 110 : 190, t)
  o.frequency.exponentialRampToValueAtTime(low ? 55 : 120, t + 0.18)
  o.connect(env(c, out, t, low ? 0.9 : 0.45, low ? 0.32 : 0.16))
  o.start(t)
  o.stop(t + 0.4)
  // skin slap
  const n = c.createBufferSource()
  n.buffer = noiseBuffer(c)
  const f = c.createBiquadFilter()
  f.type = 'bandpass'
  f.frequency.value = low ? 900 : 1800
  n.connect(f)
  f.connect(env(c, out, t, low ? 0.12 : 0.22, 0.07))
  n.start(t)
  n.stop(t + 0.1)
}

function krakeb(c: AudioContext, out: AudioNode, t: number, accent: boolean): void {
  for (const dt of [0, 0.045]) {
    const n = c.createBufferSource()
    n.buffer = noiseBuffer(c)
    const f = c.createBiquadFilter()
    f.type = 'highpass'
    f.frequency.value = 4200
    n.connect(f)
    f.connect(env(c, out, t + dt, accent ? 0.28 : 0.16, 0.05))
    n.start(t + dt)
    n.stop(t + dt + 0.07)
  }
}

function pluck(c: AudioContext, out: AudioNode, t: number, freq: number, len: number): void {
  const o = c.createOscillator()
  o.type = 'sawtooth'
  o.frequency.value = freq
  const lp = c.createBiquadFilter()
  lp.type = 'lowpass'
  lp.frequency.setValueAtTime(3200, t)
  lp.frequency.exponentialRampToValueAtTime(500, t + len)
  o.connect(lp)
  lp.connect(env(c, out, t, 0.22, len))
  o.start(t)
  o.stop(t + len + 0.05)
}

// Hijaz on D
const N: Record<string, number> = { D: 293.66, Eb: 311.13, Fs: 369.99, G: 392, A: 440, Bb: 466.16, C: 523.25, D2: 587.33 }
// five bars of 6/8, one entry per eighth note ('' = rest); an original tune
const MELODY = [
  'A', 'A', 'G', 'Fs', 'G', 'A',
  'Bb', 'A', 'G', 'Fs', 'Eb', 'D',
  'D', 'Fs', 'G', 'A', 'Bb', 'C',
  'Bb', 'A', 'G', 'Fs', 'G', '',
  'D', '', 'D', '', 'D2', ''
]

/** About 4.5 seconds of chaabi. */
export function playChaabi(volume = 1): number {
  const c = ac()
  const out = c.createGain()
  out.gain.value = 0.35 * volume
  out.connect(c.destination)
  const eighth = 0.15
  const t0 = c.currentTime + 0.05
  MELODY.forEach((note, i) => {
    const t = t0 + i * eighth
    const pos = i % 6
    if (pos === 0 || pos === 3) bendir(c, out, t, pos === 0)
    if (pos === 2 || pos === 5) bendir(c, out, t, false)
    krakeb(c, out, t, pos === 0 || pos === 3)
    if (note) pluck(c, out, t, N[note], eighth * 1.8)
  })
  return MELODY.length * eighth * 1000
}
