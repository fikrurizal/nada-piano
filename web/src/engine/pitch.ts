// Hearing a real piano: YIN pitch detection plus an onset tracker that turns readings into notes.
import { fromFrequency } from './music'

/** Monophonic YIN pitch detector (de Cheveigné & Kawahara, 2002). */
export class Yin {
  private readonly half: number
  private readonly diff: Float32Array
  private readonly minTau: number
  private readonly maxTau: number
  confidence = 0

  constructor(
    private readonly sampleRate: number,
    readonly frameSize = 2048,
    private readonly threshold = 0.15,
    minHz = 50,
    maxHz = 2400,
  ) {
    this.half = frameSize >> 1
    this.diff = new Float32Array(this.half)
    this.minTau = Math.max(2, Math.floor(sampleRate / maxHz))
    this.maxTau = Math.min(this.half - 2, Math.floor(sampleRate / minHz))
  }

  detect(frame: Float32Array): number | null {
    const { half, diff } = this
    // Only lags up to maxTau matter, which keeps this cheap enough for 40+ frames a second.
    const lastTau = this.maxTau + 1
    for (let tau = 1; tau <= lastTau; tau++) {
      let sum = 0
      for (let i = 0; i < half; i++) {
        const d = frame[i] - frame[i + tau]
        sum += d * d
      }
      diff[tau] = sum
    }
    diff[0] = 1
    let running = 0
    for (let tau = 1; tau <= lastTau; tau++) {
      running += diff[tau]
      diff[tau] = running === 0 ? 1 : (diff[tau] * tau) / running
    }
    let found = -1
    for (let tau = this.minTau; tau <= this.maxTau; tau++) {
      if (diff[tau] < this.threshold) {
        while (tau + 1 <= this.maxTau && diff[tau + 1] < diff[tau]) tau++
        found = tau
        break
      }
    }
    if (found < 0) {
      this.confidence = 0
      return null
    }
    this.confidence = Math.min(1, Math.max(0, 1 - diff[found]))
    const s0 = diff[found - 1], s1 = diff[found], s2 = diff[found + 1]
    const denom = 2 * (2 * s1 - s2 - s0)
    const tau = denom !== 0 ? found + (s2 - s0) / denom : found
    return this.sampleRate / tau
  }
}

export function rms(frame: Float32Array): number {
  let s = 0
  for (let i = 0; i < frame.length; i++) s += frame[i] * frame[i]
  return Math.sqrt(s / frame.length)
}

/**
 * Turns per-frame pitch readings into note onsets. Fires when a stable pitch appears,
 * the pitch changes, or the same key is struck again (a jump in loudness).
 */
export class NoteTracker {
  private current: number | null = null
  private candidate: number | null = null
  private count = 0
  private silent = 0
  private prevRms = 0
  private attack = false
  private sinceOnset = 99

  constructor(public silenceRms = 0.01, private readonly stableFrames = 2, private readonly reattack = 1.7) {}

  push(hz: number | null, level: number): number | null {
    this.sinceOnset++
    const jump = level > this.silenceRms * 2 && level > this.prevRms * this.reattack && this.sinceOnset > 3
    this.prevRms = level
    if (jump) this.attack = true
    const midi = level >= this.silenceRms && hz !== null ? fromFrequency(hz) : null
    if (midi === null) {
      if (++this.silent >= 2) {
        this.current = null
        this.candidate = null
        this.count = 0
      }
      return null
    }
    this.silent = 0
    if (midi === this.candidate) this.count++
    else {
      this.candidate = midi
      this.count = 1
    }
    if (this.count < this.stableFrames) return null
    if (midi !== this.current || this.attack) {
      this.current = midi
      this.attack = false
      this.sinceOnset = 0
      return midi
    }
    return null
  }

  reset() {
    this.current = this.candidate = null
    this.count = this.silent = 0
    this.prevRms = 0
    this.attack = false
    this.sinceOnset = 99
  }
}
