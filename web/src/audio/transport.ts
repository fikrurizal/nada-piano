// Song clock for "play" steps: count-in, metronome, band accompaniment and auto-played parts,
// all scheduled ahead on the Web Audio clock so timing stays tight.
import { chordNotes, type Hand, type Song } from '../engine/music'
import { audioContext, masterOut, playNote, type Voice } from './piano'

export interface TransportOptions {
  speed: number
  countInBeats: number
  metronome: boolean
  /** Chord accompaniment from the song's chord symbols. */
  backing: boolean
  /** Hands the app plays for the player (e.g. the left hand while practising the right). */
  autoHands: Hand[]
  /** Play every note of the song (the "listen" demo). */
  demo: boolean
  volume: number
}

interface Ev {
  ms: number
  run: (when: number) => void
}

let noiseBuf: AudioBuffer | null = null
function noise(c: AudioContext) {
  if (!noiseBuf) {
    noiseBuf = c.createBuffer(1, Math.floor(c.sampleRate * 0.05), c.sampleRate)
    const d = noiseBuf.getChannelData(0)
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 4)
  }
  return noiseBuf
}

/** A woodblock-like click: filtered noise, which the mic's pitch detector ignores. */
export function click(when: number, accent: boolean, volume = 1) {
  const c = audioContext()
  const s = c.createBufferSource()
  s.buffer = noise(c)
  const f = c.createBiquadFilter()
  f.type = 'bandpass'
  f.frequency.value = accent ? 2600 : 1800
  f.Q.value = 1.2
  const g = c.createGain()
  g.gain.value = (accent ? 1.6 : 1.0) * volume
  s.connect(f).connect(g).connect(masterOut())
  s.start(when)
}

export class Transport {
  readonly msPerBeat: number
  readonly countInMs: number
  private startAt = 0 // AudioContext time of song beat 0
  private pausedAt: number | null = null
  private events: Ev[] = []
  private next = 0
  private timer: number | null = null
  private voices: Voice[] = []
  private bus: GainNode
  running = false

  constructor(readonly song: Song, readonly opts: TransportOptions) {
    this.msPerBeat = 60000 / (song.bpm * opts.speed)
    this.countInMs = opts.countInBeats * this.msPerBeat
    const c = audioContext()
    this.bus = c.createGain()
    this.bus.gain.value = opts.volume
    this.bus.connect(masterOut())
    this.build()
  }

  private build() {
    const { song, opts } = this
    const mpb = this.msPerBeat
    const ev: Ev[] = []
    for (let i = 0; i < this.opts.countInBeats; i++) {
      const accent = i % song.beatsPerBar === 0
      ev.push({ ms: -this.countInMs + i * mpb, run: (w) => click(w, accent, 1.2) })
    }
    if (opts.metronome) {
      for (let b = 0; b < song.lengthBeats; b++) {
        const accent = b % song.beatsPerBar === 0
        ev.push({ ms: b * mpb, run: (w) => click(w, accent, 0.7) })
      }
    }
    const bus = this.bus
    const hold = (midi: number, vel: number, startMs: number, lenMs: number) =>
      ev.push({
        ms: startMs,
        run: (w) => {
          const v = playNote(midi, vel, w, bus)
          this.voices.push(v)
          v.stop(w + Math.max(0.08, lenMs / 1000 - 0.03), 0.25)
        },
      })
    for (const n of song.notes) {
      if (opts.demo || opts.autoHands.includes(n.hand)) {
        hold(n.midi, opts.demo ? 0.7 : 0.5, n.beat * mpb, n.beats * mpb)
      }
    }
    if (opts.backing && !opts.demo) {
      const bpb = song.beatsPerBar
      for (const c of song.chords) {
        const ch = chordNotes(c.symbol)
        if (!ch) continue
        for (let b = 0; b < c.beats; b++) {
          const beat = c.beat + b
          const inBar = Math.round(beat) % bpb
          const t = beat * mpb
          // Simple "oom-pah": bass on the strong beat, soft chord on the others.
          const strong = inBar === 0 || (bpb === 4 && inBar === 2) || (bpb === 6 && inBar === 3)
          if (strong) {
            if (!opts.autoHands.includes('L')) hold(ch.root, 0.42, t, mpb * 0.95)
          } else if (bpb !== 6 || inBar === 2 || inBar === 5) {
            for (const m of ch.notes) hold(m + 12, 0.2, t, mpb * 0.8)
          }
        }
      }
    }
    ev.sort((a, b) => a.ms - b.ms)
    this.events = ev
  }

  /** Song time in ms (negative during the count-in). */
  timeMs(): number {
    const c = audioContext()
    if (this.pausedAt !== null) return this.pausedAt
    if (!this.running) return -this.countInMs
    // Account for output latency so what you see matches what you hear.
    const lat = (c.outputLatency || 0) + (c.baseLatency || 0)
    return (c.currentTime - lat - this.startAt) * 1000
  }

  start(fromMs = -this.countInMs) {
    const c = audioContext()
    this.startAt = c.currentTime + 0.12 - fromMs / 1000
    this.next = this.events.findIndex((e) => e.ms >= fromMs)
    if (this.next < 0) this.next = this.events.length
    this.pausedAt = null
    this.running = true
    this.tick()
    this.timer = window.setInterval(() => this.tick(), 25)
  }

  private tick() {
    const c = audioContext()
    const horizon = (c.currentTime + 0.15 - this.startAt) * 1000
    while (this.next < this.events.length && this.events[this.next].ms <= horizon) {
      const e = this.events[this.next++]
      e.run(this.startAt + e.ms / 1000)
    }
  }

  pause() {
    if (!this.running) return
    const t = this.timeMs()
    this.halt()
    this.pausedAt = t
  }

  /** Resume after a pause, with a fresh one-bar count-in. */
  resume() {
    if (this.pausedAt === null) return
    const from = this.pausedAt
    this.pausedAt = null
    const bar = this.song.beatsPerBar * this.msPerBeat
    for (let i = 0; i < this.song.beatsPerBar; i++) {
      this.events.push({ ms: from - bar + i * this.msPerBeat, run: (w) => click(w, i === 0, 1.2) })
    }
    this.events.sort((a, b) => a.ms - b.ms)
    this.start(from - bar)
  }

  private halt() {
    if (this.timer !== null) clearInterval(this.timer)
    this.timer = null
    this.running = false
    this.voices.forEach((v) => v.stop(0, 0.08))
    this.voices = []
  }

  stop() {
    this.halt()
    this.pausedAt = null
    try {
      this.bus.disconnect()
    } catch {
      /* already gone */
    }
  }
}
