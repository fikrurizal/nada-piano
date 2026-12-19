// Settings and progress, saved on the device (localStorage). No accounts, no tracking.
import { useEffect, useState } from 'preact/hooks'
import type { Source } from './input/input'

export type Notation = 'sheet' | 'falling'
export type Labels = 'none' | 'letters' | 'solfege'

export interface State {
  onboarded: boolean
  level: 'new' | 'some' | 'reads'
  input: Source
  notation: Notation
  labels: Labels
  keyLabels: boolean
  backing: boolean
  metronome: boolean
  volume: number
  micSensitivity: number
  micLatency: number
  dailyGoalMin: number
  /** Best stars per lesson step, keyed "lessonId/stepIndex". */
  stepStars: Record<string, number>
  /** Lessons finished, with their stars. */
  lessons: Record<string, number>
  /** Best result per song practice, keyed "songId/section/hands". */
  songBest: Record<string, { stars: number; accuracy: number }>
  xp: number
  streak: number
  lastDay: string
  practiceDay: string
  practiceMs: number
  days: string[]
}

const DEFAULT: State = {
  onboarded: false,
  level: 'new',
  input: 'touch',
  notation: 'sheet',
  labels: 'letters',
  keyLabels: true,
  backing: true,
  metronome: false,
  volume: 0.9,
  micSensitivity: 0.6,
  micLatency: 90,
  dailyGoalMin: 10,
  stepStars: {},
  lessons: {},
  songBest: {},
  xp: 0,
  streak: 0,
  lastDay: '',
  practiceDay: '',
  practiceMs: 0,
  days: [],
}

const KEY = 'nada.v1'
let state: State = load()
const subs = new Set<() => void>()

function load(): State {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) return { ...DEFAULT, ...JSON.parse(raw) }
  } catch {
    /* private mode or corrupt: start fresh */
  }
  return { ...DEFAULT }
}

export const getState = () => state

export function update(patch: Partial<State> | ((s: State) => Partial<State>)) {
  const p = typeof patch === 'function' ? patch(state) : patch
  state = { ...state, ...p }
  try {
    localStorage.setItem(KEY, JSON.stringify(state))
  } catch {
    /* storage full or blocked */
  }
  subs.forEach((f) => f())
}

export function useStore(): State {
  const [, set] = useState(0)
  useEffect(() => {
    const f = () => set((n) => n + 1)
    subs.add(f)
    return () => {
      subs.delete(f)
    }
  }, [])
  return state
}

export function today(d = new Date()): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

function dayDiff(a: string, b: string): number {
  const pa = new Date(a + 'T12:00:00').getTime()
  const pb = new Date(b + 'T12:00:00').getTime()
  return Math.round((pb - pa) / 86400000)
}

/** Records practice: keeps the daily streak and minutes, and awards XP. */
export function recordPractice(ms: number, xp: number) {
  const t = today()
  update((s) => {
    let streak = s.streak
    if (s.lastDay !== t) streak = s.lastDay && dayDiff(s.lastDay, t) === 1 ? s.streak + 1 : 1
    const practiceMs = (s.practiceDay === t ? s.practiceMs : 0) + ms
    const days = s.days.includes(t) ? s.days : [...s.days, t].slice(-60)
    return { streak, lastDay: t, practiceDay: t, practiceMs, days, xp: s.xp + xp }
  })
}

/** The streak shown today: it lapses if yesterday was missed. */
export function currentStreak(s: State): number {
  if (!s.lastDay) return 0
  const d = dayDiff(s.lastDay, today())
  return d <= 1 ? s.streak : 0
}

export function minutesToday(s: State): number {
  return s.practiceDay === today() ? Math.floor(s.practiceMs / 60000) : 0
}

export function resetProgress() {
  update({ stepStars: {}, lessons: {}, songBest: {}, xp: 0, streak: 0, lastDay: '', practiceDay: '', practiceMs: 0, days: [] })
}
