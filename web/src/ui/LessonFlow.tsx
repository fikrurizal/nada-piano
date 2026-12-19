import { useEffect, useRef, useState } from 'preact/hooks'
import { lessonById, type Lesson, type Step } from '../content/course'
import { makeSong, noteName, slice, type Hand } from '../engine/music'
import type { Result } from '../engine/scoring'
import { keyDown, keyUp, playNote, unlockAudio } from '../audio/piano'
import { emit, onNoteInput, startMic, stopMic } from '../input/input'
import { getState, recordPractice, update, useStore } from '../store'
import { KeyLayout, fitCanvas, rangeFor, type NoteState } from '../render/common'
import { drawKeyboard } from '../render/keyboard'
import { drawStaff } from '../render/staff'
import { Player } from './Player'
import { Confetti, ResultCard, Stars } from './bits'

type Phase = { kind: 'step'; run: number } | { kind: 'result'; r: Result } | { kind: 'complete'; stars: number; xp: number }

export function LessonFlow({ lessonId, lesson: given, onExit }: { lessonId?: string; lesson?: Lesson; onExit: () => void }) {
  const lesson = given ?? lessonById(lessonId!)!
  const isWorkout = !!given
  const [idx, setIdx] = useState(0)
  const [phase, setPhase] = useState<Phase>({ kind: 'step', run: 0 })
  const step = lesson.steps[idx]
  const startedAt = useRef(performance.now())

  const finishLesson = () => {
    const st = getState()
    const scored = lesson.steps.map((s, i) => (s.kind === 'intro' ? null : st.stepStars[`${lesson.id}/${i}`] ?? 1)).filter((x): x is number => x !== null)
    const stars = Math.max(1, Math.round(scored.reduce((a, b) => a + b, 0) / Math.max(1, scored.length)))
    const xp = 20 + stars * 10
    if (!isWorkout) update((s) => ({ lessons: { ...s.lessons, [lesson.id]: Math.max(stars, s.lessons[lesson.id] ?? 0) } }))
    recordPractice(0, xp)
    setPhase({ kind: 'complete', stars, xp })
  }

  const nextStep = () => {
    if (idx + 1 >= lesson.steps.length) finishLesson()
    else {
      setIdx(idx + 1)
      setPhase({ kind: 'step', run: 0 })
    }
  }

  const onStepDone = (r: Result, ms: number) => {
    const key = `${lesson.id}/${idx}`
    update((s) => ({ stepStars: { ...s.stepStars, [key]: Math.max(r.stars, s.stepStars[key] ?? 0) } }))
    recordPractice(ms, r.stars * 5 + Math.round(r.accuracy / 20))
    setPhase({ kind: 'result', r })
  }

  const header = (
    <div class="lesson-steps">
      {lesson.steps.map((s, i) => (
        <div key={i} class={`seg ${i < idx || (i === idx && phase.kind !== 'step') ? 'done' : ''} ${i === idx ? 'cur' : ''}`} title={s.title} />
      ))}
    </div>
  )

  if (phase.kind === 'complete') {
    return (
      <div class="result">
        <Confetti />
        <div class="result-card">
          <div class="eyebrow">{isWorkout ? 'Workout complete' : 'Lesson complete'}</div>
          <div class="trophy">{lesson.icon}</div>
          <h1>{lesson.title}</h1>
          <Stars n={phase.stars} size={48} animate />
          <p class="muted">+{phase.xp} XP · {Math.max(1, Math.round((performance.now() - startedAt.current) / 60000))} min of practice</p>
          {lesson.songId && <p>“{lesson.title}” is now in your repertoire. Play it any time from Songs.</p>}
          <div class="result-actions">
            <button class="btn primary big" onClick={onExit}>
              Continue
            </button>
          </div>
        </div>
      </div>
    )
  }

  if (phase.kind === 'result') {
    const timed = step.kind === 'play'
    const passed = phase.r.stars >= 1
    return (
      <div class="lesson">
        {header}
        <ResultCard
          r={phase.r}
          timed={timed}
          title={step.title}
          primary={passed ? { label: idx + 1 >= lesson.steps.length ? 'Finish lesson' : 'Next', onClick: nextStep } : { label: 'Try again', onClick: () => setPhase({ kind: 'step', run: Math.random() }) }}
          secondary={passed && phase.r.stars < 3 ? { label: 'Retry', onClick: () => setPhase({ kind: 'step', run: Math.random() }) } : undefined}
          tertiary={!passed ? { label: 'Leave lesson', onClick: onExit } : undefined}
        />
      </div>
    )
  }

  return (
    <div class="lesson">
      {header}
      {step.kind === 'intro' ? (
        <IntroStep key={`${idx}`} step={step} onNext={nextStep} onExit={onExit} />
      ) : (
        <Player
          key={`${idx}-${phase.run}`}
          song={slice(step.song, { startBeat: step.startBeat, endBeat: step.endBeat })}
          hands={step.hands}
          mode={step.kind === 'learn' ? 'learn' : 'play'}
          speed={step.kind === 'play' ? step.speed : 1}
          title={step.title}
          subtitle={lesson.title}
          onDone={onStepDone}
          onExit={onExit}
        />
      )}
    </div>
  )
}

function IntroStep({ step, onNext, onExit }: { step: Extract<Step, { kind: 'intro' }>; onNext: () => void; onExit: () => void }) {
  const st = useStore()
  const canvas = useRef<HTMLCanvasElement>(null)
  const [played, setPlayed] = useState<Set<number>>(new Set())
  const allDone = step.notes.every((m) => played.has(m))

  useEffect(() => {
    const hand: Hand = step.hand ?? 'R'
    const notes = step.notes.map((m) => `${noteName(m)}:4`).join(' ')
    const song = makeSong({ id: 'intro', title: '', bpm: 60, right: hand === 'R' ? notes : '', left: hand === 'L' ? notes : '' })
    const targets = song.notes.map((n, i) => ({ index: i, midi: n.midi, beat: n.beat, beats: n.beats, hand: n.hand, group: i, judged: true }))
    const done = new Set<number>()
    const pressed = new Map<number, boolean>()
    const [lo, hi] = rangeFor(Math.min(...step.notes, 60), Math.max(...step.notes, 60))
    const c = canvas.current!
    let lay: KeyLayout | null = null
    let kbTop = 0
    let kbH = 0
    let raf = 0
    const frame = () => {
      raf = requestAnimationFrame(frame)
      const [g, w, h] = fitCanvas(c)
      kbH = Math.round(Math.min(200, h * 0.48))
      kbTop = h - kbH
      if (!lay || lay.width !== w - 12) lay = new KeyLayout(lo, hi, 6, w - 12)
      const states: NoteState[] = targets.map((t) => (done.has(t.midi) ? 'hit' : 'current'))
      g.save()
      g.beginPath()
      g.rect(0, 0, w, kbTop - 4)
      g.clip()
      // Lay the notes out so all of them are visible from the cursor.
      drawStaff(g, w, kbTop - 4, {
        song, targets: targets.map((t) => ({ ...t, beat: t.beat * 0.35, beats: 4 })), states, beat: -Math.max(1.2, (w / 2 - 120) / 110 - (step.notes.length - 1) * 0.7), labels: st.labels === 'none' ? 'letters' : st.labels,
        ghosts: [], now: performance.now(), hands: [hand], waiting: true, bare: true,
      })
      g.restore()
      g.fillStyle = '#2a2540'
      g.fillRect(0, kbTop - 4, w, h - kbTop + 4)
      const expected = new Map<number, { hand: Hand }>()
      for (const m of step.notes) if (!done.has(m)) expected.set(m, { hand })
      drawKeyboard(g, lay, kbTop, kbH - 6, { expected, pressed, labels: st.labels === 'none' ? 'letters' : st.labels, showLabels: true })
    }
    raf = requestAnimationFrame(frame)
    const off = onNoteInput((e) => {
      if (!e.on) {
        if (e.source !== 'mic') pressed.delete(e.midi)
        return
      }
      const ok = step.notes.some((m) => m === e.midi || (e.source === 'mic' && (m - e.midi) % 12 === 0))
      const match = step.notes.find((m) => m === e.midi) ?? step.notes.find((m) => (m - e.midi) % 12 === 0)
      pressed.set(e.midi, ok)
      if (e.source === 'mic') setTimeout(() => pressed.delete(e.midi), 300)
      if (ok && match !== undefined) {
        done.add(match)
        setPlayed(new Set(done))
      }
    })
    const touches = new Map<number, number>()
    const keyAt = (ev: PointerEvent) => {
      if (!lay) return null
      const r = c.getBoundingClientRect()
      const y = ev.clientY - r.top
      if (y < kbTop) return null
      return lay.hit(ev.clientX - r.left, (y - kbTop) / kbH)
    }
    const onDown = (ev: PointerEvent) => {
      void unlockAudio()
      const m = keyAt(ev)
      if (m === null) return
      touches.set(ev.pointerId, m)
      keyDown(m)
      emit({ midi: m, on: true, velocity: 0.75, at: performance.now(), source: 'touch' })
    }
    const onUp = (ev: PointerEvent) => {
      const m = touches.get(ev.pointerId)
      if (m === undefined) return
      touches.delete(ev.pointerId)
      keyUp(m)
      emit({ midi: m, on: false, velocity: 0, at: performance.now(), source: 'touch' })
    }
    c.addEventListener('pointerdown', onDown)
    c.addEventListener('pointerup', onUp)
    c.addEventListener('pointercancel', onUp)
    if (getState().input === 'mic') startMic(getState().micSensitivity).catch(() => {})
    return () => {
      cancelAnimationFrame(raf)
      off()
      c.removeEventListener('pointerdown', onDown)
      c.removeEventListener('pointerup', onUp)
      c.removeEventListener('pointercancel', onUp)
      if (getState().input === 'mic') stopMic()
    }
  }, [])

  const hearSequence = async () => {
    await unlockAudio()
    step.notes.forEach((m, i) => {
      setTimeout(() => {
        const v = playNote(m, 0.75)
        setTimeout(() => v.stop(), 500)
      }, i * 550)
    })
  }

  return (
    <div class="intro">
      <div class="intro-top">
        <button class="icon-btn" aria-label="Close" onClick={onExit}>
          ✕
        </button>
        <div class="intro-text">
          <h1>{step.title}</h1>
          <p>{step.text}</p>
          {step.tip && <p class="tip">👉 {step.tip}</p>}
        </div>
        <div class="intro-actions">
          <button class="btn" onClick={hearSequence}>
            🔊 Hear it
          </button>
          <button class={allDone ? 'btn primary big glow' : 'btn'} onClick={onNext}>
            {allDone ? 'Continue' : 'Skip'}
          </button>
        </div>
      </div>
      <div class="intro-prompt">
        {allDone ? 'Well done! ' : `Play ${step.notes.length > 1 ? 'each glowing key' : 'the glowing key'}${st.input === 'mic' ? ' on your piano' : ''} `}
        <span class="dots">
          {step.notes.map((m) => (
            <span key={m} class={played.has(m) ? 'dot on' : 'dot'} />
          ))}
        </span>
      </div>
      <canvas ref={canvas} class="stage intro-stage" />
    </div>
  )
}
