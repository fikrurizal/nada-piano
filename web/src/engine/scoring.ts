// Judging what the player plays: "learn" mode waits for each note, "play" mode grades timing.
import { samePitchClass, type Hand, type Song } from './music'

export interface Target {
  index: number
  midi: number
  beat: number
  beats: number
  hand: Hand
  group: number
  /** False when shown and played back but not checked (e.g. lower chord notes under the mic). */
  judged: boolean
  finger?: number
}

export type Grade = 'perfect' | 'good' | 'missed'

export interface InputOptions {
  /** The microphone hears one note at a time: only the top note of each chord is checked. */
  topNoteOnly: boolean
  /** Accept the right letter in another octave (mics often hear a piano an octave off). */
  octaveTolerant: boolean
  perfectMs: number
  windowMs: number
}

export const TOUCH_INPUT: InputOptions = { topNoteOnly: false, octaveTolerant: false, perfectMs: 90, windowMs: 220 }
export const MIDI_INPUT: InputOptions = { topNoteOnly: false, octaveTolerant: false, perfectMs: 80, windowMs: 200 }
export const MIC_INPUT: InputOptions = { topNoteOnly: true, octaveTolerant: true, perfectMs: 130, windowMs: 300 }

export const matches = (o: InputOptions, expected: number, played: number) =>
  expected === played || (o.octaveTolerant && samePitchClass(expected, played))

export function targetsOf(song: Song, o: InputOptions): Target[] {
  const sorted = [...song.notes].sort((a, b) => a.beat - b.beat || a.midi - b.midi)
  const starts: number[] = []
  for (const n of sorted) if (!starts.length || Math.abs(starts[starts.length - 1] - n.beat) > 1e-6) starts.push(n.beat)
  return sorted.map((n, i) => {
    const group = starts.findIndex((s) => Math.abs(s - n.beat) < 1e-6)
    const top = Math.max(...sorted.filter((m) => Math.abs(m.beat - n.beat) < 1e-6).map((m) => m.midi))
    return { index: i, midi: n.midi, beat: n.beat, beats: n.beats, hand: n.hand, group, judged: o.topNoteOnly ? n.midi === top : true, finger: n.finger }
  })
}

export interface Result {
  stars: number
  accuracy: number
  perfect: number
  good: number
  missed: number
  wrong: number
  total: number
  early: number
  late: number
}

export type WaitOutcome = 'hit' | 'advanced' | 'wrong' | 'ignored'

/** Learn mode: the music waits at each note (or chord) until the player hits it. */
export class WaitSession {
  readonly targets: Target[]
  private readonly groups: Target[][]
  private remaining = new Set<number>()
  readonly hit = new Set<number>()
  groupIndex = 0
  correct = 0
  wrong = 0
  /** Wrong notes per target index, to show "you played D, try E". */
  readonly mistakesAt = new Map<number, number>()

  constructor(readonly song: Song, readonly options: InputOptions = TOUCH_INPUT) {
    this.targets = targetsOf(song, options)
    const g: Target[][] = []
    for (const t of this.targets) (g[t.group] ??= []).push(t)
    this.groups = g
    this.load()
  }

  get done() {
    return this.groupIndex >= this.groups.length
  }
  get current(): Target[] {
    return this.done ? [] : this.groups[this.groupIndex]
  }
  get currentBeat(): number {
    return this.done ? this.song.lengthBeats : this.groups[this.groupIndex][0].beat
  }
  get progress() {
    return this.groups.length ? this.groupIndex / this.groups.length : 1
  }
  /** Notes of the current chord still to be played. */
  get waitingFor(): Target[] {
    return [...this.remaining].map((i) => this.targets[i])
  }

  private load() {
    this.remaining.clear()
    while (!this.done) {
      for (const t of this.groups[this.groupIndex]) if (t.judged) this.remaining.add(t.index)
      if (this.remaining.size) return
      for (const t of this.groups[this.groupIndex]) this.hit.add(t.index)
      this.groupIndex++
    }
  }

  onNote(midi: number): WaitOutcome {
    if (this.done) return 'ignored'
    const t = this.waitingFor.find((x) => matches(this.options, x.midi, midi))
    if (!t) {
      if (this.current.some((x) => this.hit.has(x.index) && matches(this.options, x.midi, midi))) return 'ignored'
      this.wrong++
      const first = this.waitingFor[0]
      if (first) this.mistakesAt.set(first.index, (this.mistakesAt.get(first.index) ?? 0) + 1)
      return 'wrong'
    }
    this.remaining.delete(t.index)
    this.hit.add(t.index)
    this.correct++
    if (this.remaining.size === 0) {
      for (const x of this.current) this.hit.add(x.index)
      this.groupIndex++
      this.load()
      return 'advanced'
    }
    return 'hit'
  }

  result(): Result {
    const total = this.targets.filter((t) => t.judged).length
    const acc = this.correct + this.wrong === 0 ? 0 : this.correct / (this.correct + this.wrong)
    // Learning earns up to 3 stars for accuracy alone; being in time is judged in play mode.
    const stars = !this.done ? 0 : acc >= 0.9 ? 3 : acc >= 0.7 ? 2 : 1
    return { stars, accuracy: Math.round(acc * 100), perfect: this.correct, good: 0, missed: 0, wrong: this.wrong, total, early: 0, late: 0 }
  }
}

export interface TimedHit {
  target: Target
  grade: Exclude<Grade, 'missed'>
  /** Positive when late, in milliseconds. */
  deltaMs: number
}

/** Play mode: notes arrive in time and each is graded by how close the player hits it. */
export class TimedSession {
  readonly targets: Target[]
  readonly grades: (Grade | null)[]
  readonly msPerBeat: number
  readonly endMs: number
  wrong = 0
  early = 0
  late = 0
  private lastAdvance = -Infinity

  constructor(readonly song: Song, readonly speed = 1, readonly options: InputOptions = TOUCH_INPUT) {
    this.targets = targetsOf(song, options)
    this.grades = this.targets.map((t) => (t.judged ? null : 'perfect'))
    this.msPerBeat = 60000 / (song.bpm * speed)
    this.endMs = song.lengthBeats * this.msPerBeat
  }

  timeOf(t: Target) {
    return t.beat * this.msPerBeat
  }

  /** A note played at song time tMs. Returns the hit, or null for a wrong/extra note. */
  onNote(midi: number, tMs: number): TimedHit | null {
    let best: Target | null = null
    let bestD = Infinity
    for (const t of this.targets) {
      if (!t.judged || this.grades[t.index] !== null) continue
      const d = Math.abs(this.timeOf(t) - tMs)
      if (d <= this.options.windowMs && d < bestD && matches(this.options, t.midi, midi)) {
        best = t
        bestD = d
      }
    }
    if (!best) {
      this.wrong++
      return null
    }
    const deltaMs = tMs - this.timeOf(best)
    const grade = bestD <= this.options.perfectMs ? 'perfect' : 'good'
    if (grade === 'good') deltaMs < 0 ? this.early++ : this.late++
    this.grades[best.index] = grade
    return { target: best, grade, deltaMs }
  }

  /** Marks notes whose window has passed as missed; returns them. */
  advance(tMs: number): Target[] {
    if (tMs <= this.lastAdvance) return []
    this.lastAdvance = tMs
    const out: Target[] = []
    for (const t of this.targets) {
      if (this.grades[t.index] === null && this.timeOf(t) + this.options.windowMs < tMs) {
        this.grades[t.index] = 'missed'
        out.push(t)
      }
    }
    return out
  }

  get done() {
    return this.lastAdvance >= this.endMs
  }

  get progress() {
    return Math.min(1, Math.max(0, this.lastAdvance / this.endMs))
  }

  result(): Result {
    const judged = this.targets.filter((t) => t.judged)
    const total = judged.length
    const perfect = judged.filter((t) => this.grades[t.index] === 'perfect').length
    const good = judged.filter((t) => this.grades[t.index] === 'good').length
    const missed = total - perfect - good
    const points = perfect + 0.75 * good - 0.2 * this.wrong
    const acc = total === 0 ? 0 : Math.min(1, Math.max(0, points / total))
    const stars = acc >= 0.9 ? 3 : acc >= 0.72 ? 2 : acc >= 0.5 ? 1 : 0
    return { stars, accuracy: Math.round(acc * 100), perfect, good, missed, wrong: this.wrong, total, early: this.early, late: this.late }
  }
}
