// Notes, songs and the small text notation the lessons are written in.

export type Hand = 'R' | 'L'

export interface NoteEvent {
  midi: number
  beat: number
  beats: number
  hand: Hand
  /** Suggested finger 1-5, shown on the note when present. */
  finger?: number
}

export interface Section {
  name: string
  startBeat: number
  endBeat: number
}

export interface ChordEvent {
  symbol: string
  beat: number
  beats: number
}

export interface Song {
  id: string
  title: string
  composer: string
  bpm: number
  beatsPerBar: number
  notes: NoteEvent[]
  /** Backing-track chords ("C", "G7", "Am"; "-" for none), placed in beats. */
  chords: ChordEvent[]
  sections: Section[]
  lengthBeats: number
  key: number // sharps (+) or flats (-) in the key signature
  level: number // 1 easiest .. 4
}

const LETTERS: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }
const SHARP_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B']
const BLACK = [false, true, false, true, false, false, true, false, true, false, true, false]

export const MIDDLE_C = 60

export const frequency = (midi: number) => 440 * Math.pow(2, (midi - 69) / 12)

export function fromFrequency(hz: number): number | null {
  if (!(hz > 0)) return null
  const m = Math.round(69 + 12 * Math.log2(hz / 440))
  return m >= 21 && m <= 108 ? m : null
}

export const isBlack = (midi: number) => BLACK[((midi % 12) + 12) % 12]
export const letter = (midi: number) => SHARP_NAMES[((midi % 12) + 12) % 12]
export const octave = (midi: number) => Math.floor(midi / 12) - 1
export const noteName = (midi: number) => letter(midi) + octave(midi)
export const samePitchClass = (a: number, b: number) => (((a - b) % 12) + 12) % 12 === 0

/** Solfège names, which many beginners learn first. */
const SOLFEGE = ['Do', 'Do#', 'Re', 'Re#', 'Mi', 'Fa', 'Fa#', 'Sol', 'Sol#', 'La', 'La#', 'Si']
export const solfege = (midi: number) => SOLFEGE[((midi % 12) + 12) % 12]

export function parseNote(name: string): number {
  const m = /^([A-Ga-g])([#b]*)(-?\d)$/.exec(name.trim())
  if (!m) throw new Error(`Bad note name '${name}'`)
  let semis = LETTERS[m[1].toUpperCase()]
  for (const c of m[2]) semis += c === '#' ? 1 : -1
  return (parseInt(m[3], 10) + 1) * 12 + semis
}

/**
 * Parses one hand of a song. Tokens are separated by spaces:
 *   C4      middle C, one beat           C4:2    two beats       C4:.5   half a beat
 *   C4+E4+G4:2   a chord                 R:1     a rest           |       bar line (ignored)
 *   E4/3    E4 played with finger 3 (combine as E4/3:2)
 */
export function parseHand(text: string, hand: Hand): NoteEvent[] {
  const out: NoteEvent[] = []
  let beat = 0
  for (const raw of text.trim().split(/\s+/)) {
    if (!raw || raw === '|') continue
    const [pitches, len] = raw.split(':')
    const beats = len === undefined ? 1 : parseFloat(len)
    if (!(beats > 0)) throw new Error(`Bad length in '${raw}'`)
    if (pitches.toUpperCase() !== 'R') {
      for (const p of pitches.split('+')) {
        const [n, f] = p.split('/')
        const ev: NoteEvent = { midi: parseNote(n), beat, beats, hand }
        if (f) ev.finger = parseInt(f, 10)
        out.push(ev)
      }
    }
    beat += beats
  }
  return out
}

export interface SongSpec {
  id: string
  title: string
  composer?: string
  bpm: number
  beatsPerBar?: number
  right: string
  /** Left-hand notation, or "roots" / "fifths" to derive a simple bass line from the chords. */
  left?: string
  /** Chords, one per bar by default; "G7:2" lasts two beats. */
  chords?: string
  level?: number
  /** "Name:bars" pairs, e.g. "Verse:4 Chorus:4". Defaults to 4-bar sections. */
  sections?: string
  key?: number
}

export function makeSong(spec: SongSpec): Song {
  const beatsPerBar = spec.beatsPerBar ?? 4
  const chords: ChordEvent[] = []
  if (spec.chords) {
    let b = 0
    for (const tok of spec.chords.trim().split(/\s+/)) {
      if (tok === '|') continue
      const [symbol, len] = tok.split(':')
      const beats = len === undefined ? beatsPerBar : parseFloat(len)
      chords.push({ symbol, beat: b, beats })
      b += beats
    }
  }
  const leftSpec = spec.left ?? ''
  const left = leftSpec === 'roots' || leftSpec === 'fifths' ? bassFromChords(chords, leftSpec) : parseHand(leftSpec, 'L')
  const notes = [...parseHand(spec.right, 'R'), ...left]
  notes.sort((a, b) => a.beat - b.beat || a.midi - b.midi)
  const end = notes.reduce((m, n) => Math.max(m, n.beat + n.beats), 0)
  const lengthBeats = Math.ceil(end / beatsPerBar - 1e-9) * beatsPerBar
  const bars = lengthBeats / beatsPerBar
  const sections: Section[] = []
  if (spec.sections) {
    let bar = 0
    for (const tok of spec.sections.trim().split(/\s+/)) {
      const [name, n] = tok.split(':')
      const count = parseInt(n, 10)
      sections.push({ name: name.replace(/_/g, ' '), startBeat: bar * beatsPerBar, endBeat: (bar + count) * beatsPerBar })
      bar += count
    }
  } else {
    const per = bars <= 8 ? bars : 4
    for (let b = 0, i = 1; b < bars; b += per, i++) {
      sections.push({ name: bars <= per ? 'Whole song' : `Part ${i}`, startBeat: b * beatsPerBar, endBeat: Math.min(bars, b + per) * beatsPerBar })
    }
  }
  return {
    id: spec.id,
    title: spec.title,
    composer: spec.composer ?? 'Traditional',
    bpm: spec.bpm,
    beatsPerBar,
    notes,
    chords,
    sections,
    lengthBeats,
    key: spec.key ?? 0,
    level: spec.level ?? 1,
  }
}

/** A beginner bass line: the chord root held for the chord's length (or root + fifth). */
function bassFromChords(chords: ChordEvent[], style: 'roots' | 'fifths'): NoteEvent[] {
  const out: NoteEvent[] = []
  for (const c of chords) {
    const ch = chordNotes(c.symbol)
    if (!ch) continue
    let root = ch.root
    while (root < 43) root += 12 // keep the left hand between G2 and F#3
    while (root > 54) root -= 12
    if (style === 'fifths' && c.beats >= 2) {
      const half = c.beats / 2
      out.push({ midi: root, beat: c.beat, beats: half, hand: 'L' }, { midi: root + 7, beat: c.beat + half, beats: half, hand: 'L' })
    } else out.push({ midi: root, beat: c.beat, beats: c.beats, hand: 'L' })
  }
  return out
}

/** A copy of the song limited to some hands and a beat range, re-timed to start at 0. */
export function slice(song: Song, opts: { hands?: Hand[]; startBeat?: number; endBeat?: number }): Song {
  const start = opts.startBeat ?? 0
  const end = opts.endBeat ?? song.lengthBeats
  const hands = opts.hands ?? ['R', 'L']
  const notes = song.notes
    .filter((n) => hands.includes(n.hand) && n.beat >= start - 1e-9 && n.beat < end - 1e-9)
    .map((n) => ({ ...n, beat: n.beat - start }))
  const chords = song.chords
    .filter((c) => c.beat + c.beats > start + 1e-9 && c.beat < end - 1e-9)
    .map((c) => {
      const b = Math.max(c.beat, start)
      return { ...c, beat: b - start, beats: Math.min(c.beat + c.beats, end) - b }
    })
  return { ...song, notes, chords, sections: [], lengthBeats: end - start }
}

const CHORD_QUALITIES: Record<string, number[]> = {
  '': [0, 4, 7],
  m: [0, 3, 7],
  '7': [0, 4, 7, 10],
  m7: [0, 3, 7, 10],
  maj7: [0, 4, 7, 11],
  dim: [0, 3, 6],
  sus4: [0, 5, 7],
}

/** Chord symbol to MIDI notes around C3, e.g. "G7" -> [43, 47, 50, 53]. Null for "-". */
export function chordNotes(symbol: string): { root: number; notes: number[] } | null {
  const m = /^([A-G])([#b]?)(.*)$/.exec(symbol)
  if (!m) return null
  let root = LETTERS[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0)
  root = ((root % 12) + 12) % 12
  const q = CHORD_QUALITIES[m[3]] ?? CHORD_QUALITIES['']
  const base = 48 + root // C3..B3
  return { root: 36 + root, notes: q.map((i) => base + i) }
}
