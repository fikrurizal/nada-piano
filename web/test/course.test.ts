import { describe, expect, it } from 'vitest'
import { COURSE, ALL_LESSONS } from '../src/content/course'
import { slice } from '../src/engine/music'

describe('course', () => {
  it('has unique lesson ids', () => {
    const ids = ALL_LESSONS.map((l) => l.id)
    expect(new Set(ids).size).toBe(ids.length)
    expect(COURSE.length).toBeGreaterThanOrEqual(8)
  })
  for (const l of ALL_LESSONS) {
    it(`${l.id} steps have notes to play`, () => {
      for (const st of l.steps) {
        if (st.kind === 'intro') { expect(st.notes.length).toBeGreaterThan(0); continue }
        const s = slice(st.song, { hands: st.hands, startBeat: st.startBeat, endBeat: st.endBeat })
        expect(s.notes.length, `${l.id}: ${st.title}`).toBeGreaterThan(2)
        for (const n of st.song.notes) {
          const bar = Math.floor(n.beat / st.song.beatsPerBar + 1e-9)
          expect(n.beat + n.beats, `${st.song.id} at ${n.beat}`).toBeLessThanOrEqual((bar + 1) * st.song.beatsPerBar + 1e-9)
        }
      }
    })
  }
})
