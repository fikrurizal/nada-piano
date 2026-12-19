// Scrolling grand-staff sheet music. Notes travel right-to-left past a fixed cursor.
import { isBlack, type Hand, type Song } from '../engine/music'
import type { Target } from '../engine/scoring'
import type { Labels } from '../store'
import { COLORS, handColor, label, type Ghost, type NoteState } from './common'

const LETTER_IDX = [0, 0, 1, 1, 2, 3, 3, 4, 4, 5, 5, 6] // pitch class -> C D E F G A B index (sharps)
const FLAT_IDX = [0, 1, 1, 2, 2, 3, 4, 4, 5, 5, 6, 6]

const G = {
  gClef: '\uE050',
  fClef: '\uE062',
  sharp: '\uE262',
  flat: '\uE260',
  natural: '\uE261',
  restWhole: '\uE4E3',
  restHalf: '\uE4E4',
  restQuarter: '\uE4E5',
  rest8th: '\uE4E6',
  rest16th: '\uE4E7',
  flag8Up: '\uE240',
  flag8Down: '\uE241',
  flag16Up: '\uE242',
  flag16Down: '\uE243',
  timeSig: (n: number) => String.fromCharCode(0xe080 + n),
}

function diatonic(midi: number, flats: boolean): number {
  const pc = ((midi % 12) + 12) % 12
  const oct = Math.floor(midi / 12) - 1
  return oct * 7 + (flats ? FLAT_IDX[pc] : LETTER_IDX[pc])
}

const TREBLE_BOTTOM = 4 * 7 + 2 // E4
const BASS_BOTTOM = 2 * 7 + 4 // G2

export interface StaffView {
  song: Song
  targets: Target[]
  states: NoteState[]
  beat: number
  labels: Labels
  ghosts: Ghost[]
  now: number
  hands: Hand[]
  /** Highlight the notes to play now (learn mode). */
  waiting: boolean
  /** No time signature or bar lines (for showing single notes). */
  bare?: boolean
}

interface Staff {
  clef: 'treble' | 'bass'
  top: number // y of the top line
}

export function drawStaff(g: CanvasRenderingContext2D, w: number, h: number, v: StaffView) {
  const usesR = v.hands.includes('R') && v.song.notes.some((n) => n.hand === 'R')
  const usesL = v.hands.includes('L') && v.song.notes.some((n) => n.hand === 'L')
  const grand = usesR && usesL
  const s = Math.max(8, Math.min(grand ? 19 : 22, grand ? h / 17 : h / 11))
  const staves: Staff[] = []
  if (grand) {
    const total = 13 * s
    const top = (h - total) / 2
    staves.push({ clef: 'treble', top }, { clef: 'bass', top: top + 9 * s })
  } else {
    staves.push({ clef: usesL ? 'bass' : 'treble', top: (h - 4 * s) / 2 })
  }
  const staffFor = (hand: Hand) => (grand ? (hand === 'R' ? staves[0] : staves[1]) : staves[0])
  const flats = v.song.key < 0
  const yOf = (st: Staff, midi: number) => {
    const bottom = st.top + 4 * s
    const d = diatonic(midi, flats) - (st.clef === 'treble' ? TREBLE_BOTTOM : BASS_BOTTOM)
    return bottom - d * (s / 2)
  }

  g.fillStyle = COLORS.paper
  g.fillRect(0, 0, w, h)

  const keySigW = v.song.key > 0 ? v.song.key * s * 1.1 : 0
  const clefW = 4.2 * s + keySigW + (v.bare ? 0 : 2.4 * s)
  const cursorX = clefW + 3.5 * s
  const pxPerBeat = 7.5 * s
  let viewBeat = v.beat
  if (v.bare && v.targets.length) {
    // Static display: centre the notes in the space right of the clef.
    const first = Math.min(...v.targets.map((t) => t.beat))
    const last = Math.max(...v.targets.map((t) => t.beat))
    viewBeat = (first + last) / 2 - ((clefW + w) / 2 - cursorX) / pxPerBeat
  }
  const xOf = (beat: number) => cursorX + (beat - viewBeat) * pxPerBeat
  const visible = (x: number) => x > clefW - 4 * s && x < w + 4 * s

  // Staff lines.
  g.strokeStyle = COLORS.staff
  g.lineWidth = Math.max(1, s * 0.09)
  for (const st of staves) {
    for (let i = 0; i < 5; i++) {
      const y = Math.round(st.top + i * s) + 0.5
      g.beginPath()
      g.moveTo(0, y)
      g.lineTo(w, y)
      g.stroke()
    }
  }
  const sysTop = staves[0].top
  const sysBottom = staves[staves.length - 1].top + 4 * s

  // Cursor band.
  if (!v.bare) g.fillStyle = 'rgba(108,76,245,0.10)'
  if (!v.bare) g.fillRect(cursorX - s * 1.1, sysTop - 2 * s, s * 2.2, sysBottom - sysTop + 4 * s)

  // Time signature at the start, then bar lines with bar numbers.
  const bpb = v.song.beatsPerBar
  g.lineWidth = Math.max(1, s * 0.12)
  for (let b = bpb, bar = 2; !v.bare && b <= v.song.lengthBeats + 1e-6; b += bpb, bar++) {
    const x = Math.round(xOf(b) - s * 1.7) + 0.5
    if (!visible(x)) continue
    const last = Math.abs(b - v.song.lengthBeats) < 1e-6
    g.strokeStyle = COLORS.staff
    g.beginPath()
    g.moveTo(x, sysTop)
    g.lineTo(x, sysBottom)
    g.stroke()
    if (last) {
      g.lineWidth = s * 0.45
      g.beginPath()
      g.moveTo(x + s * 0.5, sysTop)
      g.lineTo(x + s * 0.5, sysBottom)
      g.stroke()
      g.lineWidth = Math.max(1, s * 0.12)
    } else {
      g.fillStyle = '#9a94ad'
      g.font = `600 ${s * 0.85}px 'Nunito Variable', system-ui, sans-serif`
      g.textAlign = 'left'
      g.fillText(String(bar), x + 2, sysTop - s * 0.6)
    }
  }

  // Rests in each hand's gaps.
  for (const hand of (v.bare ? [] : ['R', 'L']) as Hand[]) {
    if ((hand === 'R' && !usesR) || (hand === 'L' && !usesL)) continue
    const st = staffFor(hand)
    for (const r of restsFor(v.song, hand)) {
      const x = xOf(r.beat)
      if (!visible(x)) continue
      g.fillStyle = r.beat + r.beats <= v.beat + 1e-6 ? '#b8b2c9' : COLORS.ink
      g.font = `${4 * s}px Bravura`
      g.textAlign = 'center'
      g.textBaseline = 'alphabetic'
      const glyph = r.beats >= 4 ? G.restWhole : r.beats >= 2 ? G.restHalf : r.beats >= 1 ? G.restQuarter : r.beats >= 0.5 ? G.rest8th : G.rest16th
      const y = r.beats >= 4 ? st.top + s : st.top + 2 * s
      g.fillText(glyph, x, y)
      if (r.beats === 3 || r.beats === 1.5) dot(g, x + s * 1.1, st.top + 1.5 * s, s)
    }
  }

  // Notes, grouped into chords per hand.
  const labelsOn = v.labels !== 'none'
  const rx = s * (labelsOn ? 0.78 : 0.62)
  const ry = s * (labelsOn ? 0.58 : 0.46)
  const groups = new Map<string, Target[]>()
  for (const t of v.targets) {
    const k = `${t.hand}@${t.beat.toFixed(4)}`
    let arr = groups.get(k)
    if (!arr) groups.set(k, (arr = []))
    arr.push(t)
  }
  // Pairs of eighth notes on a beat share a beam instead of flags.
  const beamed = new Map<Target[], { up: boolean; tip: number; other: Target[]; first: boolean }>()
  for (const grp of groups.values()) {
    const t0 = grp[0]
    if (Math.abs(t0.beats - 0.5) > 1e-6 || Math.abs(t0.beat % 1) > 1e-6 || beamed.has(grp)) continue
    const partner = groups.get(`${t0.hand}@${(t0.beat + 0.5).toFixed(4)}`)
    if (!partner || Math.abs(partner[0].beats - 0.5) > 1e-6) continue
    const st = staffFor(t0.hand)
    const all = [...grp, ...partner].map((t) => yOf(st, t.midi))
    const up = all.reduce((a, b) => a + b, 0) / all.length > st.top + 2 * s
    const tip = up ? Math.min(...all) - 3.2 * s : Math.max(...all) + 3.2 * s
    beamed.set(grp, { up, tip, other: partner, first: true })
    beamed.set(partner, { up, tip, other: grp, first: false })
  }
  for (const grp of groups.values()) {
    const t0 = grp[0]
    const x = xOf(t0.beat)
    if (!visible(x) && !(beamed.get(grp)?.first && visible(x + 0.5 * pxPerBeat))) continue
    const st = staffFor(t0.hand)
    const mid = st.top + 2 * s
    const ys = grp.map((t) => yOf(st, t.midi))
    const avg = ys.reduce((a, b) => a + b, 0) / ys.length
    const beam = beamed.get(grp)
    const stemUp = beam ? beam.up : avg > mid
    const beats = t0.beats
    const states = grp.map((t) => v.states[t.index])
    const groupColor = states.every((x) => x === 'hit')
      ? COLORS.hit
      : states.some((x) => x === 'current')
        ? handColor(t0.hand)
        : states.every((x) => x === 'missed')
          ? COLORS.missed
          : COLORS.ink

    // Ledger lines.
    g.strokeStyle = COLORS.staff
    g.lineWidth = Math.max(1, s * 0.11)
    for (const y of ys) {
      for (let ly = st.top + 5 * s; ly <= y + 0.1; ly += s) line(g, x - rx * 1.6, ly, x + rx * 1.6, ly)
      for (let ly = st.top - s; ly >= y - 0.1; ly -= s) line(g, x - rx * 1.6, ly, x + rx * 1.6, ly)
    }

    // Highlight halo for notes to play now.
    if (v.waiting && states.some((x) => x === 'current')) {
      const pulse = 0.5 + 0.5 * Math.sin(v.now / 180)
      g.fillStyle = t0.hand === 'R' ? `rgba(108,76,245,${0.12 + 0.1 * pulse})` : `rgba(15,163,163,${0.12 + 0.1 * pulse})`
      const top = Math.min(...ys) - s * 1.4
      const bot = Math.max(...ys) + s * 1.4
      g.beginPath()
      g.roundRect?.(x - s * 1.5, top, s * 3, bot - top, s)
      g.fill()
    }

    // Stem and flags.
    if (beats < 4) {
      const sx = stemUp ? x + rx * 0.92 : x - rx * 0.92
      const yTip = beam ? beam.tip : stemUp ? Math.min(...ys) - 3.4 * s : Math.max(...ys) + 3.4 * s
      const yBase = stemUp ? Math.max(...ys) : Math.min(...ys)
      g.strokeStyle = groupColor
      g.lineWidth = Math.max(1.2, s * 0.13)
      line(g, sx, yBase, sx, yTip)
      if (beam?.first) {
        const x2 = xOf(beam.other[0].beat) + (stemUp ? rx * 0.92 : -rx * 0.92)
        g.fillStyle = groupColor
        const th = s * 0.5
        g.beginPath()
        g.moveTo(sx - 0.5, stemUp ? yTip : yTip - th)
        g.lineTo(x2 + 0.5, stemUp ? yTip : yTip - th)
        g.lineTo(x2 + 0.5, stemUp ? yTip + th : yTip)
        g.lineTo(sx - 0.5, stemUp ? yTip + th : yTip)
        g.fill()
      } else if (beats < 1 && !beam) {
        g.fillStyle = groupColor
        g.font = `${4 * s}px Bravura`
        g.textAlign = 'left'
        g.textBaseline = 'alphabetic'
        const sixteenth = beats <= 0.25 + 1e-6
        g.fillText(stemUp ? (sixteenth ? G.flag16Up : G.flag8Up) : sixteenth ? G.flag16Down : G.flag8Down, sx - s * 0.06, yTip)
      }
    }

    grp.forEach((t, i) => {
      const y = ys[i]
      const state = v.states[t.index]
      const color = state === 'hit' ? COLORS.hit : state === 'current' ? handColor(t.hand) : state === 'missed' ? COLORS.missed : COLORS.ink
      const hollow = beats >= 2
      head(g, x, y, rx, ry, color, hollow, s)
      // Accidentals (no key signature support beyond F#, which is all the library needs).
      if (isBlack(t.midi)) {
        const coveredByKey = v.song.key >= 1 && t.midi % 12 === 6
        if (!coveredByKey) glyph(g, flats ? G.flat : G.sharp, x - rx - s * 0.9, y, s, color)
      } else if (v.song.key >= 1 && t.midi % 12 === 5) {
        glyph(g, G.natural, x - rx - s * 0.8, y, s, color)
      }
      if (beats === 1.5 || beats === 3 || beats === 0.75 || beats === 6) {
        const onLine = Math.abs(((y - st.top) / s) % 1) < 0.1
        dot(g, x + rx + s * 0.5, onLine ? y - s / 2 : y, s, color)
      }
      if (labelsOn) {
        g.fillStyle = hollow ? color : '#fff'
        const txt = label(t.midi, v.labels)
        g.font = `800 ${s * (txt.length > 2 ? 0.62 : txt.length > 1 ? 0.75 : 0.95)}px 'Nunito Variable', system-ui, sans-serif`
        g.textAlign = 'center'
        g.textBaseline = 'middle'
        g.fillText(txt, x, y + s * 0.04)
      }
    })
  }

  // Wrong notes the player just pressed, as fading red heads at the cursor.
  for (const gh of v.ghosts) {
    const age = (v.now - gh.at) / 700
    if (age >= 1 || gh.ok) continue
    const hand: Hand = grand ? (gh.midi >= 60 ? 'R' : 'L') : usesL ? 'L' : 'R'
    const st = staffFor(hand)
    const y = yOf(st, gh.midi)
    g.globalAlpha = 1 - age
    g.strokeStyle = COLORS.wrong
    g.lineWidth = Math.max(1, s * 0.11)
    for (let ly = st.top + 5 * s; ly <= y + 0.1; ly += s) line(g, cursorX - rx * 1.6, ly, cursorX + rx * 1.6, ly)
    for (let ly = st.top - s; ly >= y - 0.1; ly -= s) line(g, cursorX - rx * 1.6, ly, cursorX + rx * 1.6, ly)
    head(g, cursorX, y, rx, ry, COLORS.wrong, false, s)
    g.globalAlpha = 1
  }

  // Clef panel over the scrolling notes.
  const fade = g.createLinearGradient(clefW - s, 0, clefW + 1.5 * s, 0)
  fade.addColorStop(0, COLORS.paper)
  fade.addColorStop(1, 'rgba(255,253,249,0)')
  g.fillStyle = COLORS.paper
  g.fillRect(0, 0, clefW - s, h)
  g.fillStyle = fade
  g.fillRect(clefW - s, 0, 2.5 * s, h)
  g.strokeStyle = COLORS.staff
  g.lineWidth = Math.max(1, s * 0.09)
  for (const st of staves) {
    for (let i = 0; i < 5; i++) {
      const y = Math.round(st.top + i * s) + 0.5
      line(g, 0, y, clefW - s, y)
    }
  }
  g.lineWidth = Math.max(1.5, s * 0.15)
  line(g, s * 0.6, sysTop, s * 0.6, sysBottom)
  g.fillStyle = COLORS.ink
  g.font = `${4 * s}px Bravura`
  g.textAlign = 'left'
  g.textBaseline = 'alphabetic'
  for (const st of staves) {
    if (st.clef === 'treble') g.fillText(G.gClef, s * 1.2, st.top + 3 * s)
    else g.fillText(G.fClef, s * 1.2, st.top + s)
    // Key signature: F# only (sharps on F5 / F3 lines).
    for (let k = 0; k < Math.max(0, v.song.key); k++) {
      const y = st.clef === 'treble' ? st.top : st.top + s
      glyph(g, G.sharp, s * 4.3 + k * s * 1.1, y, s, COLORS.ink, 'left')
    }
  }
  if (!v.bare) {
    const tsX = 4.6 * s + keySigW + 0.6 * s
    const bottomNum = bpb === 6 ? 8 : 4
    g.fillStyle = COLORS.ink
    g.font = `${4 * s}px Bravura`
    g.textAlign = 'center'
    for (const st of staves) {
      g.fillText(G.timeSig(bpb), tsX, st.top + s)
      g.fillText(G.timeSig(bottomNum), tsX, st.top + 3 * s)
    }
  }
  if (grand) {
    // Brace-like bracket joining the grand staff.
    g.strokeStyle = COLORS.ink
    g.lineWidth = s * 0.35
    line(g, s * 0.25, sysTop, s * 0.25, sysBottom)
  }

  // Cursor line.
  if (v.bare) return
  g.strokeStyle = 'rgba(108,76,245,0.55)'
  g.lineWidth = 2
  line(g, cursorX, sysTop - 1.6 * s, cursorX, sysBottom + 1.6 * s)
}

function line(g: CanvasRenderingContext2D, x1: number, y1: number, x2: number, y2: number) {
  g.beginPath()
  g.moveTo(x1, y1)
  g.lineTo(x2, y2)
  g.stroke()
}

function head(g: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, color: string, hollow: boolean, s: number) {
  g.save()
  g.translate(x, y)
  g.rotate(-0.33)
  g.beginPath()
  g.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2)
  if (hollow) {
    g.fillStyle = COLORS.paper
    g.fill()
    g.strokeStyle = color
    g.lineWidth = Math.max(1.5, s * 0.2)
    g.stroke()
  } else {
    g.fillStyle = color
    g.fill()
  }
  g.restore()
}

function glyph(g: CanvasRenderingContext2D, ch: string, x: number, y: number, s: number, color: string, align: CanvasTextAlign = 'center') {
  g.fillStyle = color
  g.font = `${4 * s}px Bravura`
  g.textAlign = align
  g.textBaseline = 'alphabetic'
  g.fillText(ch, x, y)
}

function dot(g: CanvasRenderingContext2D, x: number, y: number, s: number, color = COLORS.ink) {
  g.fillStyle = color
  g.beginPath()
  g.arc(x, y, s * 0.18, 0, Math.PI * 2)
  g.fill()
}

/** Gaps in one hand's part, split at bar lines and into standard rest lengths. */
export function restsFor(song: Song, hand: Hand): { beat: number; beats: number }[] {
  const notes = song.notes.filter((n) => n.hand === hand).sort((a, b) => a.beat - b.beat)
  const out: { beat: number; beats: number }[] = []
  let pos = 0
  const bpb = song.beatsPerBar
  const fill = (from: number, to: number) => {
    let b = from
    while (to - b > 1e-6) {
      const barEnd = (Math.floor(b / bpb + 1e-9) + 1) * bpb
      const room = Math.min(to, barEnd) - b
      const whole = Math.abs(room - bpb) < 1e-6 && Math.abs(b % bpb) < 1e-6
      const len = whole ? Math.max(4, bpb) : [4, 3, 2, 1.5, 1, 0.5, 0.25].find((l) => l <= room + 1e-6 && l <= bpb) ?? room
      out.push({ beat: b, beats: whole ? 4 : len })
      b += whole ? room : len
    }
  }
  for (const n of notes) {
    if (n.beat - pos > 0.24) fill(pos, n.beat)
    pos = Math.max(pos, n.beat + n.beats)
  }
  if (notes.length && song.lengthBeats - pos > 0.24) fill(pos, song.lengthBeats)
  return out
}
