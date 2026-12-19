import { useEffect, useState } from 'preact/hooks'
import type { Hand } from '../engine/music'
import { getState, useStore } from '../store'
import { Onboarding } from './Onboarding'
import { Home, type Tab } from './Home'
import { LessonFlow } from './LessonFlow'
import { SongScreen, SongSession } from './SongScreen'
import { Settings } from './Settings'
import { Workout } from './Workout'
import { onPianoProgress, pianoProgress } from '../audio/piano'

export type Route =
  | { name: 'home'; tab: Tab }
  | { name: 'lesson'; lessonId: string }
  | { name: 'song'; songId: string }
  | { name: 'songplay'; songId: string; section: number; hands: Hand[]; mode: 'learn' | 'play' | 'listen'; speed: number }
  | { name: 'settings' }
  | { name: 'workout' }

export function App() {
  const st = useStore()
  const [stack, setStack] = useState<Route[]>([{ name: 'home', tab: 'course' }])
  const [, setLoad] = useState(0)
  const route = stack[stack.length - 1]

  useEffect(() => onPianoProgress(() => setLoad(pianoProgress())), [])

  // Screens form a stack mirrored in browser history, so the Android back button and
  // browser back both step back through the app.
  useEffect(() => {
    const onPop = () => setStack((s) => (s.length > 1 ? s.slice(0, -1) : s))
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [])

  const go = (r: Route) => {
    history.pushState({ depth: stack.length }, '')
    setStack((s) => [...s, r])
  }
  const back = () => history.back()
  const setTab = (tab: Tab) => setStack((s) => [{ name: 'home', tab }, ...s.slice(1)])

  if (!st.onboarded) return <Onboarding />

  switch (route.name) {
    case 'home':
      return <Home tab={route.tab} go={go} setTab={setTab} />
    case 'lesson':
      return <LessonFlow lessonId={route.lessonId} onExit={back} />
    case 'song':
      return <SongScreen songId={route.songId} go={go} onBack={back} />
    case 'songplay':
      return <SongSession {...route} onExit={back} />
    case 'settings':
      return <Settings onBack={back} />
    case 'workout':
      return <Workout onExit={back} />
  }
}

export const levelUnlocksUnits = () => {
  const l = getState().level
  return l === 'reads' ? 99 : l === 'some' ? 2 : 0
}
