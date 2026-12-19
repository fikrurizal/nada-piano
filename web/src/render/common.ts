import { isBlack, letter, solfege, type Hand } from '../engine/music'
import type { Labels } from '../store'

export const COLORS = {
  ink: '#1d1b2f',
  paper: '#fffdf9',
  staff: '#3a3650',
  faint: '#d9d4e6',
  right: '#6c4cf5',
  rightSoft: '#e7e0ff',
  left: '#0fa3a3',
  leftSoft: '#d4f3f1',
  hit: '#22b573',
  hitSoft: '#d2f5e3',
  wrong: '#ff4d5e',
  missed: '#b9b4c7',
  gold: '#ffb400',
  night: '#15132a',
  night2: '#1f1c3a',
}

export const handColor = (h: Hand) => (h === 'R' ? COLORS.right : COLORS.left)
export const handSoft = (h: Hand) => (h === 'R' ? COLORS.rightSoft : COLORS.leftSoft)

export type NoteState = 'pending' | 'current' | 'hit' | 'missed'

export interface Ghost {
  midi: number
  ok: boolean
  at: number // performance.now()
}

export function label(midi: number, mode: Labels): string {
  if (mode === 'none') return ''
  return mode === 'solfege' ? solfege(midi) : letter(midi)
}

/** Keyboard geometry: white keys equal width, black keys narrower and on the boundaries. */
export class KeyLayout {
  readonly whites: number[] = []
  readonly whiteW: number
  readonly blackW: number
  constructor(readonly lo: number, readonly hi: number, readonly x0: number, readonly width: number) {
    for (let m = lo; m <= hi; m++) if (!isBlack(m)) this.whites.push(m)
    this.whiteW = width / this.whites.length
    this.blackW = this.whiteW * 0.6
  }
  /** Left edge and width of a key. */
  rect(midi: number): [number, number] {
    if (!isBlack(midi)) {
      const i = this.whites.indexOf(midi)
      return [this.x0 + i * this.whiteW, this.whiteW]
    }
    const i = this.whites.indexOf(midi - 1)
    // Nudge black keys slightly off-centre like a real keyboard.
    const pc = midi % 12
    const nudge = pc === 1 || pc === 6 ? -0.08 : pc === 3 || pc === 10 ? 0.08 : 0
    const cx = this.x0 + (i + 1) * this.whiteW + nudge * this.blackW
    return [cx - this.blackW / 2, this.blackW]
  }
  center(midi: number): number {
    const [x, w] = this.rect(midi)
    return x + w / 2
  }
  /** Key under a point; black keys win in their top part. */
  hit(x: number, yFrac: number): number | null {
    if (yFrac < 0.62) {
      for (let m = this.lo; m <= this.hi; m++) {
        if (!isBlack(m)) continue
        const [bx, bw] = this.rect(m)
        if (x >= bx && x < bx + bw) return m
      }
    }
    const i = Math.floor((x - this.x0) / this.whiteW)
    return i >= 0 && i < this.whites.length ? this.whites[i] : null
  }
}

/** A keyboard range covering the notes, padded to whole octaves (C..B), at least two octaves. */
export function rangeFor(lowest: number, highest: number, minOctaves = 2): [number, number] {
  let lo = Math.floor(lowest / 12) * 12
  let hi = Math.floor(highest / 12) * 12 + 11
  while ((hi - lo + 1) / 12 < minOctaves) {
    if (lo > 48 && (hi >= 71 || lo - 12 >= 48)) lo -= 12
    else hi += 12
  }
  return [lo, Math.min(108, hi + 1)] // end on the next C, like a real keyboard edge
}

export function roundRect(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  const rr = Math.max(0, Math.min(r, w / 2, h / 2))
  g.beginPath()
  g.moveTo(x + rr, y)
  g.arcTo(x + w, y, x + w, y + h, rr)
  g.arcTo(x + w, y + h, x, y + h, rr)
  g.arcTo(x, y + h, x, y, rr)
  g.arcTo(x, y, x + w, y, rr)
  g.closePath()
}

/** Sizes a canvas to its CSS box at device resolution; returns the 2D context in CSS pixels. */
export function fitCanvas(c: HTMLCanvasElement): [CanvasRenderingContext2D, number, number] {
  const dpr = Math.min(window.devicePixelRatio || 1, 3)
  const w = c.clientWidth
  const h = c.clientHeight
  if (c.width !== Math.round(w * dpr) || c.height !== Math.round(h * dpr)) {
    c.width = Math.round(w * dpr)
    c.height = Math.round(h * dpr)
  }
  const g = c.getContext('2d')!
  g.setTransform(dpr, 0, 0, dpr, 0, 0)
  return [g, w, h]
}
