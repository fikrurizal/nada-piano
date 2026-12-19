import { COURSE, type Lesson } from '../content/course'
import { LEVEL_NAMES, SONGS, SONG_EMOJI } from '../content/songs'
import { currentStreak, minutesToday, useStore, type State } from '../store'
import { unlockAudio } from '../audio/piano'
import type { Route } from './App'
import { levelUnlocksUnits } from './App'
import { Stars } from './bits'

export type Tab = 'course' | 'songs' | 'me'

export function lessonUnlocked(st: State, unitIdx: number, lessonIdx: number): boolean {
  if (unitIdx < levelUnlocksUnits()) return true
  if (unitIdx === 0 && lessonIdx === 0) return true
  const prev = lessonIdx > 0 ? COURSE[unitIdx].lessons[lessonIdx - 1] : COURSE[unitIdx - 1].lessons[COURSE[unitIdx - 1].lessons.length - 1]
  return st.lessons[prev.id] !== undefined
}

/** The first lesson not yet finished: where "Continue" takes you. */
export function nextLesson(st: State): Lesson | null {
  for (const [ui, u] of COURSE.entries())
    for (const [li, l] of u.lessons.entries()) if (st.lessons[l.id] === undefined && lessonUnlocked(st, ui, li)) return l
  return null
}

export function Home(p: { tab: Tab; go: (r: Route) => void; setTab: (t: Tab) => void }) {
  const st = useStore()
  const streak = currentStreak(st)
  const mins = minutesToday(st)
  const goal = Math.min(1, mins / st.dailyGoalMin)
  return (
    <div class="home" onPointerDown={() => void unlockAudio()}>
      <header class="topbar">
        <div class="brand">
          <span class="logo">◆</span> Nada
        </div>
        <div class="stats">
          <div class="stat" title="Day streak">
            <span class={streak > 0 ? 'flame on' : 'flame'}>🔥</span>
            {streak}
          </div>
          <div class="stat" title="Today's practice goal">
            <Ring frac={goal} />
            {mins}/{st.dailyGoalMin} min
          </div>
          <div class="stat" title="Experience">
            <span class="xp">XP</span>
            {st.xp}
          </div>
        </div>
      </header>
      <main class="tab-body">
        {p.tab === 'course' && <CourseMap go={p.go} />}
        {p.tab === 'songs' && <SongLibrary go={p.go} />}
        {p.tab === 'me' && <Profile go={p.go} />}
      </main>
      <nav class="tabbar">
        <TabBtn on={p.tab === 'course'} icon="🗺️" label="Course" onClick={() => p.setTab('course')} />
        <TabBtn on={p.tab === 'songs'} icon="🎵" label="Songs" onClick={() => p.setTab('songs')} />
        <TabBtn on={p.tab === 'me'} icon="👤" label="Me" onClick={() => p.setTab('me')} />
      </nav>
    </div>
  )
}

function TabBtn(p: { on: boolean; icon: string; label: string; onClick: () => void }) {
  return (
    <button class={p.on ? 'tab on' : 'tab'} onClick={p.onClick}>
      <span class="tab-icon">{p.icon}</span>
      <span>{p.label}</span>
    </button>
  )
}

function Ring({ frac }: { frac: number }) {
  const r = 8
  const c = 2 * Math.PI * r
  return (
    <svg width="22" height="22" viewBox="0 0 22 22" class="ring">
      <circle cx="11" cy="11" r={r} fill="none" stroke="#e6e1f2" stroke-width="3.5" />
      <circle
        cx="11" cy="11" r={r} fill="none" stroke={frac >= 1 ? '#22b573' : '#6c4cf5'} stroke-width="3.5"
        stroke-dasharray={`${c * frac} ${c}`} stroke-linecap="round" transform="rotate(-90 11 11)"
      />
    </svg>
  )
}

function CourseMap({ go }: { go: (r: Route) => void }) {
  const st = useStore()
  const next = nextLesson(st)
  const done = Object.keys(st.lessons).length
  const total = COURSE.reduce((n, u) => n + u.lessons.length, 0)
  return (
    <div class="course">
      <section class="hero-card">
        <div>
          <div class="eyebrow">Piano Basics</div>
          <h1>{next ? next.title : 'Course complete!'}</h1>
          <p>{next ? `Lesson ${done + 1} of ${total} · ${next.subtitle}` : 'You finished every lesson. Try the song library next.'}</p>
          <div class="hero-actions">
            {next && (
              <button class="btn primary big" onClick={() => go({ name: 'lesson', lessonId: next.id })}>
                {done === 0 ? 'Start first lesson' : 'Continue'}
              </button>
            )}
            <button class="btn ghost" onClick={() => go({ name: 'workout' })}>
              ⚡ 5-minute workout
            </button>
          </div>
        </div>
        <div class="hero-art" aria-hidden="true">
          <MiniKeys />
        </div>
      </section>
      {COURSE.map((u, ui) => {
        const unitDone = u.lessons.filter((l) => st.lessons[l.id] !== undefined).length
        return (
          <section class="unit" key={u.id}>
            <div class="unit-head" style={{ background: u.color }}>
              <div>
                <div class="unit-num">Unit {ui + 1}</div>
                <h2>{u.title}</h2>
                <p>{u.description}</p>
              </div>
              <div class="unit-count">
                {unitDone}/{u.lessons.length}
              </div>
            </div>
            <div class="path">
              {u.lessons.map((l, li) => {
                const open = lessonUnlocked(st, ui, li)
                const stars = st.lessons[l.id]
                const isNext = next?.id === l.id
                const offset = [0, 1, 2, 1][li % 4]
                return (
                  <div class="node-row" key={l.id} style={{ paddingLeft: `${offset * 18}%` }}>
                    <button
                      class={`node ${open ? '' : 'locked'} ${stars !== undefined ? 'done' : ''} ${isNext ? 'next' : ''}`}
                      style={{ '--c': u.color } as Record<string, string>}
                      disabled={!open}
                      onClick={() => go({ name: 'lesson', lessonId: l.id })}
                      aria-label={l.title}
                    >
                      <span class="node-icon">{open ? l.icon : '🔒'}</span>
                    </button>
                    <div class="node-label">
                      <div class="node-title">{l.title}</div>
                      <div class="node-sub">{l.songId ? '🎵 ' : ''}{l.subtitle}</div>
                      {stars !== undefined && <Stars n={stars} size={14} />}
                    </div>
                  </div>
                )
              })}
            </div>
          </section>
        )
      })}
    </div>
  )
}

function MiniKeys() {
  const whites = 10
  return (
    <svg viewBox="0 0 200 110" width="200" height="110">
      {Array.from({ length: whites }, (_, i) => (
        <rect key={i} x={i * 20 + 0.5} y="10" width="19" height="95" rx="4" fill={i === 2 || i === 4 ? '#cbbdff' : '#fff'} stroke="#d6cfe6" />
      ))}
      {[0, 1, 3, 4, 5, 7, 8].map((i) => (
        <rect key={i} x={i * 20 + 14} y="8" width="12" height="58" rx="3" fill={i === 3 ? '#6c4cf5' : '#221d33'} />
      ))}
      <circle cx="170" cy="22" r="7" fill="#ffb400" />
      <circle cx="150" cy="34" r="5" fill="#ff6b8b" />
    </svg>
  )
}

function SongLibrary({ go }: { go: (r: Route) => void }) {
  const st = useStore()
  const levels = [1, 2, 3, 4]
  return (
    <div class="library">
      <h1 class="page-title">Songs</h1>
      <p class="page-sub">Pick any song. Practise it part by part, hand by hand, at any speed.</p>
      {levels.map((lv) => (
        <section key={lv}>
          <h2 class="shelf-title">{LEVEL_NAMES[lv]}</h2>
          <div class="shelf">
            {SONGS.filter((s) => s.level === lv).map((s, i) => {
              const best = Math.max(0, ...Object.entries(st.songBest).filter(([k]) => k.startsWith(s.id + '/')).map(([, v]) => v.stars))
              return (
                <button class="song-card" key={s.id} onClick={() => go({ name: 'song', songId: s.id })}>
                  <div class={`cover c${(i + lv) % 6}`}>
                    <span>{SONG_EMOJI[s.id] ?? '♪'}</span>
                  </div>
                  <div class="song-title">{s.title}</div>
                  <div class="song-sub">{s.composer}</div>
                  {best > 0 && <Stars n={best} size={12} />}
                </button>
              )
            })}
          </div>
        </section>
      ))}
    </div>
  )
}

function Profile({ go }: { go: (r: Route) => void }) {
  const st = useStore()
  const streak = currentStreak(st)
  const lessonsDone = Object.keys(st.lessons).length
  const starsTotal = Object.values(st.lessons).reduce((a, b) => a + b, 0)
  const days: string[] = []
  const d = new Date()
  for (let i = 27; i >= 0; i--) {
    const x = new Date(d.getFullYear(), d.getMonth(), d.getDate() - i)
    days.push(`${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`)
  }
  return (
    <div class="profile">
      <h1 class="page-title">Your progress</h1>
      <div class="stat-grid">
        <div class="stat-card"><div class="big">🔥 {streak}</div><div>day streak</div></div>
        <div class="stat-card"><div class="big">{lessonsDone}</div><div>lessons done</div></div>
        <div class="stat-card"><div class="big">⭐ {starsTotal}</div><div>stars earned</div></div>
        <div class="stat-card"><div class="big">{st.xp}</div><div>XP</div></div>
      </div>
      <h2 class="shelf-title">Last 4 weeks</h2>
      <div class="calendar">
        {days.map((day) => (
          <div key={day} class={st.days.includes(day) ? 'day on' : 'day'} title={day} />
        ))}
      </div>
      <button class="btn wide" onClick={() => go({ name: 'settings' })}>
        ⚙️ Settings: input, sound, notes
      </button>
    </div>
  )
}
