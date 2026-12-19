import { isBlack, MIDDLE_C, type Hand } from '../engine/music'
import type { Labels } from '../store'
import { COLORS, KeyLayout, handColor, label, roundRect } from './common'

export interface KeyboardView {
  /** Keys to play now, with the hand that plays them and an optional finger. */
  expected: Map<number, { hand: Hand; finger?: number }>
  /** Keys currently down: true = right note, false = wrong. */
  pressed: Map<number, boolean>
  labels: Labels
  showLabels: boolean
}

export function drawKeyboard(g: CanvasRenderingContext2D, lay: KeyLayout, y: number, h: number, v: KeyboardView) {
  const { lo, hi } = lay
  // Felt strip above the keys.
  g.fillStyle = '#2a2540'
  g.fillRect(lay.x0, y - 4, lay.width, 4)
  for (let m = lo; m <= hi; m++) {
    if (isBlack(m)) continue
    const [x, w] = lay.rect(m)
    const exp = v.expected.get(m)
    const p = v.pressed.get(m)
    let fill = '#ffffff'
    if (p === true) fill = COLORS.hit
    else if (p === false) fill = COLORS.wrong
    else if (exp) fill = exp.hand === 'R' ? '#cbbdff' : '#a9e8e4'
    const grad = g.createLinearGradient(0, y, 0, y + h)
    grad.addColorStop(0, fill)
    grad.addColorStop(1, p !== undefined || exp ? fill : '#f1eef7')
    g.fillStyle = grad
    roundRect(g, x + 0.5, y, w - 1, h, 5)
    g.fill()
    g.strokeStyle = '#cfc8dd'
    g.lineWidth = 1
    g.stroke()
    // Labels near the bottom of white keys.
    const fs = Math.min(15, w * 0.42)
    if (v.showLabels && v.labels !== 'none') {
      g.font = `600 ${fs}px 'Nunito Variable', system-ui, sans-serif`
      g.textAlign = 'center'
      g.textBaseline = 'alphabetic'
      g.fillStyle = p !== undefined ? '#fff' : exp ? handColor(exp.hand) : '#9a94ad'
      g.fillText(label(m, v.labels), x + w / 2, y + h - 8)
    }
    if (m === MIDDLE_C) {
      g.fillStyle = p !== undefined ? '#fff' : '#ff9f1c'
      g.beginPath()
      g.arc(x + w / 2, y + h - (v.showLabels && v.labels !== 'none' ? fs + 14 : 10), Math.max(2.5, w * 0.08), 0, Math.PI * 2)
      g.fill()
    }
    if (exp?.finger && p === undefined) fingerBadge(g, x + w / 2, y + h * 0.5, Math.min(w * 0.36, 13), exp.finger, handColor(exp.hand))
  }
  for (let m = lo; m <= hi; m++) {
    if (!isBlack(m)) continue
    const [x, w] = lay.rect(m)
    const bh = h * 0.62
    const exp = v.expected.get(m)
    const p = v.pressed.get(m)
    let fill = '#1f1b2e'
    if (p === true) fill = COLORS.hit
    else if (p === false) fill = COLORS.wrong
    else if (exp) fill = handColor(exp.hand)
    g.fillStyle = fill
    roundRect(g, x, y - 2, w, bh, 4)
    g.fill()
    if (p === undefined && !exp) {
      g.fillStyle = 'rgba(255,255,255,0.12)'
      roundRect(g, x + w * 0.18, y + 2, w * 0.64, bh * 0.82, 3)
      g.fill()
    }
    if (exp?.finger && p === undefined) fingerBadge(g, x + w / 2, y + bh * 0.62, Math.min(w * 0.42, 12), exp.finger, '#fff', handColor(exp.hand))
  }
}

function fingerBadge(g: CanvasRenderingContext2D, cx: number, cy: number, r: number, n: number, bg: string, fg = '#fff') {
  g.fillStyle = bg
  g.beginPath()
  g.arc(cx, cy, r, 0, Math.PI * 2)
  g.fill()
  g.fillStyle = fg
  g.font = `800 ${r * 1.25}px 'Nunito Variable', system-ui, sans-serif`
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.fillText(String(n), cx, cy + 0.5)
}
