// Grand piano sound from Salamander Grand Piano V3 samples (CC BY 3.0, Alexander Holm).
// Samples exist every three semitones (C, D#, F#, A); notes in between are re-pitched slightly.

const SAMPLE_NOTES = ['C', 'Ds', 'Fs', 'A']
const SAMPLE_OFFSETS = [0, 3, 6, 9]

let ctx: AudioContext | null = null
let master: GainNode
let comp: DynamicsCompressorNode
const buffers = new Map<number, AudioBuffer>()
let loading: Promise<void> | null = null
let loadedCount = 0
const listeners = new Set<() => void>()

export function audioContext(): AudioContext {
  if (!ctx) {
    // iOS: play through the ring/silent switch like a music app.
    const nav = navigator as Navigator & { audioSession?: { type: string } }
    if (nav.audioSession) {
      try {
        nav.audioSession.type = 'playback'
      } catch {
        /* older Safari */
      }
    }
    ctx = new AudioContext({ latencyHint: 'interactive' })
    comp = ctx.createDynamicsCompressor()
    comp.threshold.value = -10
    comp.knee.value = 10
    comp.ratio.value = 4
    master = ctx.createGain()
    master.gain.value = 0.9
    master.connect(comp).connect(ctx.destination)
  }
  return ctx
}

export function masterOut(): AudioNode {
  audioContext()
  return master
}

/** Call from a tap/click: browsers only start audio after a user gesture. */
export async function unlockAudio() {
  const c = audioContext()
  if (c.state !== 'running') {
    try {
      await c.resume()
    } catch {
      /* ignore */
    }
  }
  // A silent buffer fully unlocks audio on older iOS.
  const b = c.createBuffer(1, 1, 22050)
  const s = c.createBufferSource()
  s.buffer = b
  s.connect(c.destination)
  s.start()
  void loadPiano()
}

export function setVolume(v: number) {
  audioContext()
  master.gain.value = v
}

export const pianoProgress = () => loadedCount / 30
export const pianoReady = () => loadedCount >= 30
export function onPianoProgress(fn: () => void) {
  listeners.add(fn)
  return () => listeners.delete(fn)
}

function sampleMidi(octave: number, idx: number) {
  return (octave + 1) * 12 + SAMPLE_OFFSETS[idx]
}

export function loadPiano(): Promise<void> {
  if (loading) return loading
  const c = audioContext()
  const jobs: Promise<void>[] = []
  // A0 .. C8, middle octaves first so lessons can start sooner.
  const order = [4, 3, 5, 2, 6, 1, 7, 0, 8]
  for (const oct of order) {
    for (let i = 0; i < 4; i++) {
      const midi = sampleMidi(oct, i)
      if (midi < 21 || midi > 108) continue
      const url = `samples/${SAMPLE_NOTES[i]}${oct}v8.mp3`
      jobs.push(
        fetch(url)
          .then((r) => {
            if (!r.ok) throw new Error(url)
            return r.arrayBuffer()
          })
          .then((a) => c.decodeAudioData(a))
          .then((buf) => {
            buffers.set(midi, buf)
            loadedCount++
            listeners.forEach((f) => f())
          })
          .catch((e) => console.warn('sample failed', e)),
      )
    }
  }
  loading = Promise.all(jobs).then(() => undefined)
  return loading
}

function nearestSample(midi: number): [AudioBuffer, number] | null {
  let best: number | null = null
  for (const m of buffers.keys()) if (best === null || Math.abs(m - midi) < Math.abs(best - midi)) best = m
  if (best === null) return null
  return [buffers.get(best)!, best]
}

export interface Voice {
  stop(when?: number, release?: number): void
}

/** Plays a note now (or at `when`, AudioContext time). Velocity 0..1. */
export function playNote(midi: number, velocity = 0.8, when = 0, out?: AudioNode): Voice {
  const c = audioContext()
  const t = Math.max(when, c.currentTime)
  const g = c.createGain()
  const level = 0.15 + 0.85 * velocity * velocity
  g.gain.setValueAtTime(level, t)
  g.connect(out ?? master)
  const s = nearestSample(midi)
  let src: AudioScheduledSourceNode
  if (s) {
    const b = c.createBufferSource()
    b.buffer = s[0]
    b.playbackRate.value = Math.pow(2, (midi - s[1]) / 12)
    src = b
  } else {
    // Samples still loading: a soft synthetic tone so the keys never feel dead.
    const o = c.createOscillator()
    o.type = 'triangle'
    o.frequency.value = 440 * Math.pow(2, (midi - 69) / 12)
    g.gain.setValueAtTime(level * 0.35, t)
    g.gain.setTargetAtTime(0, t + 0.02, 0.4)
    src = o
  }
  src.connect(g)
  src.start(t)
  let stopped = false
  return {
    stop(at = 0, release = 0.18) {
      if (stopped) return
      stopped = true
      const st = Math.max(at, c.currentTime)
      g.gain.cancelScheduledValues(st)
      g.gain.setValueAtTime(g.gain.value || level, st)
      g.gain.setTargetAtTime(0, st, release / 3)
      src.stop(st + release * 2 + 0.05)
    },
  }
}

// Keys held by the player (on-screen keys or MIDI), with a sustain pedal.
const held = new Map<number, Voice>()
const sustained = new Set<Voice>()
let pedal = false

export function keyDown(midi: number, velocity = 0.8) {
  held.get(midi)?.stop(0, 0.05)
  held.set(midi, playNote(midi, velocity))
}

export function keyUp(midi: number) {
  const v = held.get(midi)
  if (!v) return
  held.delete(midi)
  if (pedal) sustained.add(v)
  else v.stop()
}

export function setPedal(down: boolean) {
  pedal = down
  if (!down) {
    sustained.forEach((v) => v.stop(0, 0.3))
    sustained.clear()
  }
}

export function allNotesOff() {
  held.forEach((v) => v.stop())
  held.clear()
  sustained.forEach((v) => v.stop())
  sustained.clear()
}
