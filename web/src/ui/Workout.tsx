import { useMemo } from 'preact/hooks'
import { ALL_LESSONS, type Lesson, type Step } from '../content/course'
import { SONGS } from '../content/songs'
import { makeSong, noteName } from '../engine/music'
import { getState } from '../store'
import { LessonFlow } from './LessonFlow'

/** A quick daily session: note-reading flash cards, a song part to learn, and one to play. */
export function Workout({ onExit }: { onExit: () => void }) {
  const lesson = useMemo(() => build(), [])
  return <LessonFlow lesson={lesson} onExit={onExit} />
}

function pick<T>(a: T[]): T {
  return a[Math.floor(Math.random() * a.length)]
}

function build(): Lesson {
  const st = getState()
  const done = ALL_LESSONS.filter((l) => st.lessons[l.id] !== undefined)
  const knownSongs = SONGS.filter((s) => done.some((l) => l.songId === s.id))
  const pool = knownSongs.length ? knownSongs : SONGS.filter((s) => s.level === 1)
  // Notes the player has met so far.
  const usesLeft = done.some((l) => l.steps.some((s: Step) => s.kind !== 'intro' && s.hands.includes('L')))
  const range = done.length >= 12 ? [60, 62, 64, 65, 67, 69, 71, 72] : done.length >= 5 ? [60, 62, 64, 65, 67] : [60, 62, 64]
  const flash = Array.from({ length: 10 }, () => pick(range))
  const flashSong = makeSong({ id: 'flash', title: 'Flash notes', bpm: 80, right: flash.map((m) => `${noteName(m)}:2`).join(' ') })
  const steps: Step[] = [
    { kind: 'learn', title: 'Flash notes: read and play', song: flashSong, hands: ['R'] },
  ]
  if (usesLeft) {
    const lf = Array.from({ length: 8 }, () => pick([48, 50, 52, 53, 55]))
    steps.push({ kind: 'learn', title: 'Flash notes: left hand', song: makeSong({ id: 'flash-l', title: '', bpm: 80, right: '', left: lf.map((m) => `${noteName(m)}:2`).join(' ') }), hands: ['L'] })
  }
  const a = pick(pool)
  const sec = pick(a.sections)
  steps.push({ kind: 'learn', title: `${a.title}: ${sec.name}`, song: a, hands: ['R'], startBeat: sec.startBeat, endBeat: sec.endBeat })
  const b = pick(pool)
  steps.push({ kind: 'play', title: `Play: ${b.title}`, song: b, hands: ['R'], speed: 0.85 })
  return { id: 'workout', title: 'Daily workout', subtitle: '5 minutes', icon: '⚡', steps }
}
