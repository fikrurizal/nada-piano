import { describe, expect, it } from 'vitest'
import { chordNotes, frequency, makeSong, noteName, parseHand, parseNote, slice } from '../src/engine/music'
import { MIC_INPUT, TimedSession, WaitSession } from '../src/engine/scoring'
import { NoteTracker, Yin, rms } from '../src/engine/pitch'

const song = makeSong({ id: 't', title: 'T', bpm: 120, right: 'C4 D4 E4 F4 | G4:2 G4:2', left: 'C3+E3+G3:4 | C3:4' })

describe('music', () => {
  it('names and parses notes', () => {
    expect(parseNote('C4')).toBe(60)
    expect(parseNote('A4')).toBe(69)
    expect(parseNote('Bb3')).toBe(58)
    expect(parseNote('F#5')).toBe(78)
    expect(noteName(61)).toBe('C#4')
    expect(frequency(69)).toBeCloseTo(440)
  })
  it('parses hands, chords, fingers and rests', () => {
    const n = parseHand('C4/1 R:1 E4/3:2 C4+G4:.5', 'R')
    expect(n.map((x) => [x.midi, x.beat, x.beats, x.finger])).toEqual([[60, 0, 1, 1], [64, 2, 2, 3], [60, 4, 0.5, undefined], [67, 4, 0.5, undefined]])
  })
  it('builds songs with sections and slices', () => {
    expect(song.lengthBeats).toBe(8)
    expect(song.sections.length).toBe(1)
    const r = slice(song, { hands: ['R'], startBeat: 4, endBeat: 8 })
    expect(r.notes.map((x) => [x.midi, x.beat])).toEqual([[67, 0], [67, 2]])
    expect(chordNotes('G7')!.notes).toEqual([55, 59, 62, 65])
  })
})

describe('learn mode', () => {
  it('waits for every note of a chord and counts mistakes', () => {
    const s = new WaitSession(song)
    expect(s.current.map((t) => t.midi)).toEqual([48, 52, 55, 60])
    expect(s.onNote(60)).toBe('hit')
    expect(s.onNote(62)).toBe('wrong')
    expect(s.onNote(48)).toBe('hit')
    expect(s.onNote(52)).toBe('hit')
    expect(s.onNote(55)).toBe('advanced')
    for (const m of [62, 64, 65]) s.onNote(m)
    s.onNote(48); s.onNote(67); s.onNote(67)
    expect(s.done).toBe(true)
    expect(s.result().stars).toBe(3)
    expect(s.result().wrong).toBe(1)
  })
  it('under the mic checks only the top note, any octave', () => {
    const s = new WaitSession(song, MIC_INPUT)
    expect(s.waitingFor.map((t) => t.midi)).toEqual([60])
    expect(s.onNote(72)).toBe('advanced')
  })
})

describe('play mode', () => {
  it('grades timing and misses', () => {
    const r = makeSong({ id: 'r', title: 'R', bpm: 60, right: 'C4 D4 E4 F4' })
    const s = new TimedSession(r)
    expect(s.onNote(60, 30)!.grade).toBe('perfect')
    expect(s.onNote(62, 1150)!.grade).toBe('good')
    expect(s.onNote(70, 1500)).toBeNull()
    s.advance(5000)
    const res = s.result()
    expect([res.perfect, res.good, res.missed, res.wrong, res.late]).toEqual([1, 1, 2, 1, 1])
    expect(s.done).toBe(true)
  })
  it('a clean run earns 3 stars', () => {
    const r = makeSong({ id: 'r', title: 'R', bpm: 60, right: 'C4 D4 E4 F4' })
    const s = new TimedSession(r, 0.5)
    ;[60, 62, 64, 65].forEach((m, i) => s.onNote(m, i * 2000 + 20))
    s.advance(9000)
    expect(s.result().stars).toBe(3)
  })
})

function piano(midi: number, sr: number, n: number, offset = 0) {
  const f = frequency(midi)
  const out = new Float32Array(n)
  for (let i = 0; i < n; i++) {
    const t = (i + offset) / sr
    let v = 0
    for (let h = 1; h <= 6; h++) v += Math.sin(2 * Math.PI * f * h * t) * (0.6 / h)
    out[i] = v * 0.3
  }
  return out
}

describe('pitch detection', () => {
  it('finds piano-like tones from C2 to C7', () => {
    const y = new Yin(44100)
    for (const m of [36, 45, 48, 55, 60, 64, 69, 72, 79, 84, 96]) {
      const hz = y.detect(piano(m, 44100, 2048))
      expect(hz, noteName(m)).not.toBeNull()
      expect(Math.round(69 + 12 * Math.log2(hz! / 440)), noteName(m)).toBe(m)
    }
  })
  it('ignores noise', () => {
    const y = new Yin(44100)
    const noise = new Float32Array(2048).map(() => Math.random() * 0.02 - 0.01)
    const t = new NoteTracker()
    expect(t.push(y.detect(noise), rms(noise))).toBeNull()
  })
  it('tracks onsets, changes and repeated strikes', () => {
    const t = new NoteTracker()
    const seq: [number | null, number][] = [[null, 0], [261.6, 0.1], [261.6, 0.1], [261.6, 0.08], [293.7, 0.08], [293.7, 0.08], [293.7, 0.04], [293.7, 0.03], [293.7, 0.02], [293.7, 0.1], [293.7, 0.1], [null, 0], [null, 0]]
    const out = seq.map(([hz, l]) => t.push(hz, l)).filter((x) => x !== null)
    expect(out).toEqual([60, 62, 62])
  })
})
