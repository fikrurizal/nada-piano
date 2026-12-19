import { useEffect, useRef, useState } from 'preact/hooks'
import { slice, type Hand, type Song } from '../engine/music'
import { MIC_INPUT, MIDI_INPUT, TOUCH_INPUT, TimedSession, WaitSession, type Result } from '../engine/scoring'
import { allNotesOff, keyDown, keyUp, unlockAudio } from '../audio/piano'
import { Transport } from '../audio/transport'
import { emit, micActive, micReading, onNoteInput, setMicLatency, startMic, stopMic, type NoteIn } from '../input/input'
import { getState, update, useStore } from '../store'
import { KeyLayout, fitCanvas, rangeFor, type Ghost, type NoteState } from '../render/common'
import { drawStaff } from '../render/staff'
import { drawFalling } from '../render/falling'
import { drawKeyboard } from '../render/keyboard'
import { setLandscape } from './native'

export type PlayMode = 'learn' | 'play' | 'listen'

export interface PlayerProps {
  /** The section to play, with every hand (other hands are played by the app in play mode). */
  song: Song
  hands: Hand[]
  mode: PlayMode
  speed: number
  title: string
  subtitle?: string
  onDone: (r: Result, ms: number) => void
  onExit: () => void
}

interface Popup {
  text: string
  color: string
  at: number
}

export function Player(p: PlayerProps) {
  const st = useStore()
  const canvas = useRef<HTMLCanvasElement>(null)
  const [paused, setPaused] = useState(false)
  const [countIn, setCountIn] = useState<number | null>(null)
  const [progress, setProgress] = useState(0)
  const [micErr, setMicErr] = useState<string | null>(null)
  const [portrait, setPortrait] = useState(false)
  const ctl = useRef<{ pause: () => void; resume: () => void } | null>(null)

  useEffect(() => {
    setLandscape(true)
    return () => setLandscape(false)
  }, [])

  useEffect(() => {
    const s = getState()
    const input = s.input === 'mic' ? MIC_INPUT : s.input === 'midi' ? MIDI_INPUT : TOUCH_INPUT
    const played = slice(p.song, { hands: p.hands })
    const learn = p.mode === 'learn' ? new WaitSession(played, input) : null
    let timed = p.mode === 'play' ? new TimedSession(played, p.speed, input) : null
    const listenTargets = p.mode === 'listen' ? new TimedSession(played, p.speed, input) : null
    const targets = (learn ?? timed ?? listenTargets)!.targets
    const states: NoteState[] = targets.map(() => 'pending')
    const others = (['R', 'L'] as Hand[]).filter((h) => !p.hands.includes(h) && p.song.notes.some((n) => n.hand === h))
    let transport: Transport | null = null
    const msPerBeat = 60000 / (p.song.bpm * p.speed)
    const makeTransport = () =>
      new Transport(p.song, {
        speed: p.speed,
        countInBeats: p.mode === 'listen' ? 0 : p.song.beatsPerBar,
        metronome: s.metronome,
        backing: s.backing && (s.input !== 'mic' || others.length === 0),
        autoHands: others,
        demo: p.mode === 'listen',
        volume: s.input === 'mic' ? 0.5 : 0.85,
      })
    const mids = played.notes.map((n) => n.midi)
    const [lo, hi] = rangeFor(Math.min(...mids, 60), Math.max(...mids, 60))
    const ghosts: Ghost[] = []
    const popups: Popup[] = []
    const pressed = new Map<number, boolean>()
    const pressTimers = new Map<number, number>()
    let displayBeat = learn ? learn.currentBeat - 0.6 : -p.song.beatsPerBar
    let finished = false
    let raf = 0
    let last = performance.now()
    const started = performance.now()
    let pauseStarted = 0
    let pausedTotal = 0
    let isPaused = false

    const finish = (r: Result) => {
      if (finished) return
      finished = true
      window.setTimeout(() => p.onDone(r, performance.now() - started - pausedTotal), 700)
    }

    if (p.mode !== 'learn') {
      transport = makeTransport()
      transport.start()
    }

    const markPress = (midi: number, ok: boolean, hold: boolean) => {
      pressed.set(midi, ok)
      clearTimeout(pressTimers.get(midi))
      if (!hold) pressTimers.set(midi, window.setTimeout(() => pressed.delete(midi), 260))
    }

    const handle = (e: NoteIn) => {
      if (finished || isPaused) return
      if (!e.on) {
        if (e.source !== 'mic') pressed.delete(e.midi)
        return
      }
      const hold = e.source !== 'mic'
      const now = performance.now()
      if (learn) {
        const before = learn.groupIndex
        const out = learn.onNote(e.midi)
        if (out === 'wrong') {
          ghosts.push({ midi: e.midi, ok: false, at: now })
          markPress(e.midi, false, hold)
          if (learn.wrong % 3 === 0) popups.push({ text: 'Look for the glowing key', color: '#ff4d5e', at: now })
        } else {
          markPress(e.midi, true, hold)
          if (out === 'advanced' && learn.groupIndex > before) {
            for (let i = 0; i < targets.length; i++) if (learn.hit.has(i)) states[i] = 'hit'
            if (learn.done) finish(learn.result())
          } else if (out === 'hit') {
            for (let i = 0; i < targets.length; i++) if (learn.hit.has(i)) states[i] = 'hit'
          }
        }
      } else if (timed && transport) {
        const t = transport.timeMs() - (now - e.at)
        if (t < -msPerBeat) return
        const hit = timed.onNote(e.midi, t)
        if (hit) {
          states[hit.target.index] = 'hit'
          markPress(e.midi, true, hold)
          if (hit.grade === 'perfect') popups.push({ text: 'Perfect!', color: '#22b573', at: now })
          else popups.push({ text: hit.deltaMs < 0 ? 'Early' : 'Late', color: '#ff9f1c', at: now })
        } else {
          // Under the mic, stray readings (the band, room noise) aren't the player's fault.
          if (e.source === 'mic') return
          markPress(e.midi, false, hold)
          ghosts.push({ midi: e.midi, ok: false, at: now })
        }
      }
    }
    const offInput = onNoteInput(handle)

    if (s.input === 'mic') {
      setMicLatency(s.micLatency)
      startMic(s.micSensitivity).catch(() => setMicErr('Microphone is blocked. Allow it in your browser settings, or switch to on-screen keys in Settings.'))
    }

    // On-screen keys.
    const c = canvas.current!
    let lay: KeyLayout | null = null
    let kbTop = 0
    let kbH = 0
    const touches = new Map<number, number>()
    const keyAt = (ev: PointerEvent) => {
      if (!lay) return null
      const r = c.getBoundingClientRect()
      const x = ev.clientX - r.left
      const y = ev.clientY - r.top
      if (y < kbTop - 6) return null
      return lay.hit(x, (y - kbTop) / kbH)
    }
    const down = (midi: number) => {
      keyDown(midi, 0.75)
      emit({ midi, on: true, velocity: 0.75, at: performance.now(), source: 'touch' })
    }
    const up = (midi: number) => {
      keyUp(midi)
      emit({ midi, on: false, velocity: 0, at: performance.now(), source: 'touch' })
    }
    const onDown = (ev: PointerEvent) => {
      void unlockAudio()
      const m = keyAt(ev)
      if (m === null) return
      ev.preventDefault()
      c.setPointerCapture?.(ev.pointerId)
      touches.set(ev.pointerId, m)
      down(m)
    }
    const onMove = (ev: PointerEvent) => {
      if (!touches.has(ev.pointerId)) return
      const m = keyAt(ev)
      const prev = touches.get(ev.pointerId)!
      if (m !== null && m !== prev) {
        up(prev)
        touches.set(ev.pointerId, m)
        down(m)
      }
    }
    const onUp = (ev: PointerEvent) => {
      const m = touches.get(ev.pointerId)
      if (m === undefined) return
      touches.delete(ev.pointerId)
      up(m)
    }
    c.addEventListener('pointerdown', onDown)
    c.addEventListener('pointermove', onMove)
    c.addEventListener('pointerup', onUp)
    c.addEventListener('pointercancel', onUp)

    const kd = (ev: KeyboardEvent) => {
      if (ev.key === ' ' && p.mode === 'play') {
        ev.preventDefault()
        isPaused ? ctl.current?.resume() : ctl.current?.pause()
      }
    }
    window.addEventListener('keydown', kd)

    ctl.current = {
      pause: () => {
        if (isPaused || finished) return
        isPaused = true
        pauseStarted = performance.now()
        transport?.pause()
        allNotesOff()
        setPaused(true)
      },
      resume: () => {
        if (!isPaused) return
        isPaused = false
        pausedTotal += performance.now() - pauseStarted
        transport?.resume()
        setPaused(false)
      },
    }

    let lastCount: number | null = null
    let lastProg = -1
    const frame = () => {
      raf = requestAnimationFrame(frame)
      const now = performance.now()
      const dt = Math.min(0.1, (now - last) / 1000)
      last = now
      const [g, w, h] = fitCanvas(c)
      const s2 = getState()
      const kbFrac = s2.input === 'touch' ? 0.34 : 0.24
      kbH = Math.round(Math.min(220, Math.max(90, h * kbFrac)))
      kbTop = h - kbH
      const margin = 6
      if (!lay || lay.width !== w - margin * 2) lay = new KeyLayout(lo, hi, margin, w - margin * 2)

      let beat: number
      if (learn) {
        const target = learn.currentBeat
        displayBeat += (target - displayBeat) * Math.min(1, dt * 7)
        beat = displayBeat
        for (const t of learn.waitingFor) states[t.index] = 'current'
      } else {
        const tMs = transport!.timeMs()
        beat = tMs / msPerBeat
        if (!isPaused) {
          const n = tMs < 0 ? Math.ceil(-tMs / msPerBeat) : null
          if (n !== lastCount) {
            lastCount = n
            setCountIn(n)
          }
        }
        if (timed && !isPaused) {
          for (const t of timed.advance(tMs)) states[t.index] = 'missed'
          if (tMs > timed.endMs + 400) finish(timed.result())
        }
        if (listenTargets) {
          for (const t of targets) if (t.beat <= beat && states[t.index] === 'pending') states[t.index] = 'hit'
          if (tMs > listenTargets.endMs + 600 && !finished) {
            finished = true
            window.setTimeout(() => p.onExit(), 400)
          }
        }
      }
      const prog = learn ? learn.progress : Math.max(0, Math.min(1, beat / p.song.lengthBeats))
      if (Math.abs(prog - lastProg) > 0.004) {
        lastProg = prog
        setProgress(prog)
      }

      // Keys to light up.
      const expected = new Map<number, { hand: Hand; finger?: number }>()
      if (learn) for (const t of learn.waitingFor) expected.set(t.midi, { hand: t.hand, finger: t.finger })
      else
        for (const t of targets)
          if (beat >= t.beat - 0.05 && beat < t.beat + Math.max(0.3, t.beats - 0.1)) expected.set(t.midi, { hand: t.hand, finger: t.finger })
      if (listenTargets) {
        pressed.clear()
        for (const t of targets) if (beat >= t.beat && beat < t.beat + t.beats * 0.9) pressed.set(t.midi, true)
      }

      while (ghosts.length && now - ghosts[0].at > 800) ghosts.shift()
      const areaH = kbTop - 4
      if (s2.notation === 'falling') {
        drawFalling(g, lay, w, areaH, { song: played, targets, states, beat, labels: s2.labels, now, waiting: !!learn })
        g.fillStyle = '#15132a'
        g.fillRect(0, areaH, w, h - areaH)
      } else {
        g.save()
        g.beginPath()
        g.rect(0, 0, w, areaH)
        g.clip()
        drawStaff(g, w, areaH, { song: played, targets, states, beat, labels: s2.labels, ghosts, now, hands: p.hands, waiting: !!learn })
        g.restore()
        g.fillStyle = '#2a2540'
        g.fillRect(0, areaH, w, h - areaH)
      }
      drawKeyboard(g, lay, kbTop, kbH - 6, { expected, pressed, labels: s2.labels === 'none' ? 'letters' : s2.labels, showLabels: s2.keyLabels })

      // Feedback popups float up from the cursor area.
      while (popups.length && now - popups[0].at > 900) popups.shift()
      for (const pp of popups) {
        const a = (now - pp.at) / 900
        g.globalAlpha = 1 - a * a
        g.fillStyle = pp.color
        g.font = `900 ${Math.max(18, Math.min(28, w / 30))}px 'Nunito Variable', system-ui, sans-serif`
        g.textAlign = 'center'
        g.textBaseline = 'middle'
        const x = s2.notation === 'falling' ? w / 2 : Math.min(w * 0.3, 160)
        g.fillText(pp.text, x, areaH * 0.18 - a * 30)
        g.globalAlpha = 1
      }

      // Mic level meter.
      if (micActive()) {
        const r = micReading()
        const lvl = Math.min(1, r.level * 12)
        g.fillStyle = 'rgba(29,27,47,0.08)'
        g.fillRect(w - 70, 10, 56, 6)
        g.fillStyle = r.hz ? '#22b573' : '#9a94ad'
        g.fillRect(w - 70, 10, 56 * lvl, 6)
      }
    }
    raf = requestAnimationFrame(frame)

    const onVis = () => {
      if (document.hidden) ctl.current?.pause()
    }
    document.addEventListener('visibilitychange', onVis)
    const onResize = () => setPortrait(window.innerHeight > window.innerWidth && window.innerWidth < 700)
    onResize()
    window.addEventListener('resize', onResize)

    return () => {
      cancelAnimationFrame(raf)
      offInput()
      transport?.stop()
      timed = null
      allNotesOff()
      c.removeEventListener('pointerdown', onDown)
      c.removeEventListener('pointermove', onMove)
      c.removeEventListener('pointerup', onUp)
      c.removeEventListener('pointercancel', onUp)
      window.removeEventListener('keydown', kd)
      document.removeEventListener('visibilitychange', onVis)
      window.removeEventListener('resize', onResize)
      pressTimers.forEach((t) => clearTimeout(t))
      if (getState().input === 'mic') stopMic()
    }
  }, [])

  const modeLabel = p.mode === 'learn' ? 'Learn · waits for you' : p.mode === 'play' ? `Play · ${Math.round(p.speed * 100)}% speed` : 'Listen'
  return (
    <div class="player">
      <div class="hud">
        <button class="icon-btn" aria-label="Close" onClick={() => p.onExit()}>
          ✕
        </button>
        <div class="hud-title">
          <div class="hud-name">{p.title}</div>
          <div class="hud-sub">{p.subtitle ? `${p.subtitle} · ${modeLabel}` : modeLabel}</div>
        </div>
        <div class="hud-progress">
          <div style={{ width: `${progress * 100}%` }} />
        </div>
        <button
          class="icon-btn"
          aria-label="Change view"
          title="Sheet music / falling notes"
          onClick={() => update({ notation: st.notation === 'sheet' ? 'falling' : 'sheet' })}
        >
          {st.notation === 'sheet' ? '▥' : '♫'}
        </button>
        {p.mode !== 'learn' && (
          <button class="icon-btn" aria-label="Pause" onClick={() => (paused ? ctl.current?.resume() : ctl.current?.pause())}>
            {paused ? '▶' : '❚❚'}
          </button>
        )}
      </div>
      <canvas ref={canvas} class="stage" />
      {countIn !== null && countIn > 0 && !paused && <div class="countin">{countIn}</div>}
      {p.mode === 'learn' && progress === 0 && (
        <div class="hint-chip">{st.input === 'mic' ? 'Play the glowing note on your piano' : 'Play the glowing key'}</div>
      )}
      {portrait && <div class="rotate-hint">Turn your phone sideways for a bigger keyboard</div>}
      {micErr && <div class="toast error">{micErr}</div>}
      {paused && (
        <div class="overlay">
          <div class="sheet small">
            <h2>Paused</h2>
            <button class="btn primary" onClick={() => ctl.current?.resume()}>
              Resume
            </button>
            <button class="btn" onClick={() => p.onExit()}>
              Leave
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
