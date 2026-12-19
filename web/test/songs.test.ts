import { describe, expect, it } from 'vitest'
import { SONGS } from '../src/content/songs'

describe('song library', () => {
  for (const s of SONGS) {
    it(`${s.title} is well formed`, () => {
      expect(s.notes.length).toBeGreaterThan(8)
      for (const n of s.notes) {
        const bar = Math.floor(n.beat / s.beatsPerBar + 1e-9)
        expect(n.beat + n.beats, `${s.id} note at beat ${n.beat} crosses a bar line`).toBeLessThanOrEqual((bar + 1) * s.beatsPerBar + 1e-9)
      }
      for (const hand of ['R', 'L'] as const) {
        const ns = s.notes.filter((n) => n.hand === hand)
        if (!ns.length) continue
        const end = Math.max(...ns.map((n) => n.beat + n.beats))
        expect(end, `${s.id} ${hand} hand length`).toBeLessThanOrEqual(s.lengthBeats + 1e-9)
        expect(end, `${s.id} ${hand} hand length`).toBeGreaterThan(s.lengthBeats - s.beatsPerBar)
      }
      if (s.chords.length) {
        const end = s.chords.reduce((m, c) => Math.max(m, c.beat + c.beats), 0)
        expect(end, `${s.id} chords length`).toBeCloseTo(s.lengthBeats, 5)
      }
      const secEnd = s.sections[s.sections.length - 1].endBeat
      expect(secEnd, `${s.id} sections`).toBeCloseTo(s.lengthBeats, 5)
    })
  }
})
