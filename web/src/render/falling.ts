// "Falling notes" view: bars drop onto the keys they belong to.
import { isBlack, type Song } from '../engine/music'
import type { Target } from '../engine/scoring'
import type { Labels } from '../store'
import { COLORS, KeyLayout, handColor, label, roundRect, type NoteState } from './common'

export interface FallingView {
  song: Song
  targets: Target[]
  states: NoteState[]
  beat: number
  labels: Labels
  now: number
  waiting: boolean
}

export function drawFalling(g: CanvasRenderingContext2D, lay: KeyLayout, w: number, hitY: number, v: FallingView) {
  const bg = g.createLinearGradient(0, 0, 0, hitY)
  bg.addColorStop(0, COLORS.night)
  bg.addColorStop(1, COLORS.night2)
  g.fillStyle = bg
  g.fillRect(0, 0, w, hitY)

  // Lanes for black keys, faint C lines.
  for (let m = lay.lo; m <= lay.hi; m++) {
    const [x, kw] = lay.rect(m)
    if (isBlack(m)) {
      g.fillStyle = 'rgba(255,255,255,0.025)'
      g.fillRect(x, 0, kw, hitY)
    } else if (m % 12 === 0) {
      g.fillStyle = 'rgba(255,255,255,0.08)'
      g.fillRect(x, 0, 1, hitY)
    }
  }

  const pxPerBeat = Math.max(60, Math.min(150, hitY / 4.2))
  const yOf = (beat: number) => hitY - (beat - v.beat) * pxPerBeat
  const bpb = v.song.beatsPerBar
  for (let b = 0; b <= v.song.lengthBeats; b += 1) {
    const y = yOf(b)
    if (y < 0 || y > hitY) continue
    g.fillStyle = b % bpb === 0 ? 'rgba(255,255,255,0.16)' : 'rgba(255,255,255,0.05)'
    g.fillRect(0, Math.round(y), w, 1)
  }

  for (const t of v.targets) {
    const top = yOf(t.beat + t.beats)
    const bottom = yOf(t.beat)
    if (bottom < -10 || top > hitY + 2) continue
    const [x, kw] = lay.rect(t.midi)
    const state = v.states[t.index]
    const base = state === 'hit' ? COLORS.hit : state === 'missed' ? '#5a5670' : handColor(t.hand)
    const pad = isBlack(t.midi) ? 1 : 3
    const y1 = Math.max(top, -20)
    const y2 = Math.min(bottom, hitY)
    if (y2 - y1 < 1) continue
    if (state === 'current' && v.waiting) {
      g.shadowColor = base
      g.shadowBlur = 18 + 8 * Math.sin(v.now / 160)
    }
    const grad = g.createLinearGradient(x, 0, x + kw, 0)
    grad.addColorStop(0, base)
    grad.addColorStop(1, shade(base, -18))
    g.fillStyle = grad
    roundRect(g, x + pad, y1 + 1, kw - pad * 2, y2 - y1 - 2, Math.min(8, kw / 3))
    g.fill()
    g.shadowBlur = 0
    if (v.labels !== 'none' && bottom - top > 18) {
      g.fillStyle = 'rgba(255,255,255,0.95)'
      g.font = `800 ${Math.min(14, kw * 0.5)}px 'Nunito Variable', system-ui, sans-serif`
      g.textAlign = 'center'
      g.textBaseline = 'bottom'
      g.fillText(label(t.midi, v.labels), x + kw / 2, Math.min(bottom, hitY) - 5)
    }
  }

  // Hit line glow.
  const glow = g.createLinearGradient(0, hitY - 14, 0, hitY)
  glow.addColorStop(0, 'rgba(108,76,245,0)')
  glow.addColorStop(1, 'rgba(160,140,255,0.55)')
  g.fillStyle = glow
  g.fillRect(0, hitY - 14, w, 14)
}

function shade(hex: string, amt: number): string {
  const n = parseInt(hex.slice(1), 16)
  const c = (v: number) => Math.max(0, Math.min(255, v + amt))
  return `rgb(${c(n >> 16)},${c((n >> 8) & 255)},${c(n & 255)})`
}
