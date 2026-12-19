import { useState } from 'preact/hooks'
import { LEVEL_NAMES, songById } from '../content/songs'
import { slice, type Hand } from '../engine/music'
import type { Result } from '../engine/scoring'
import { unlockAudio } from '../audio/piano'
import { recordPractice, update, useStore } from '../store'
import type { Route } from './App'
import { Player, type PlayMode } from './Player'
import { ResultCard, Stars } from './bits'

const handKey = (h: Hand[]) => (h.length === 2 ? 'both' : h[0] === 'R' ? 'right' : 'left')

export function SongScreen({ songId, go, onBack }: { songId: string; go: (r: Route) => void; onBack: () => void }) {
  const st = useStore()
  const song = songById(songId)
  const hasLeft = song.notes.some((n) => n.hand === 'L')
  const [section, setSection] = useState(-1)
  const [hands, setHands] = useState<Hand[]>(['R'])
  const [mode, setMode] = useState<PlayMode>('learn')
  const [speed, setSpeed] = useState(0.8)
  const best = st.songBest[`${song.id}/${section}/${handKey(hands)}`]
  const sections = song.sections.length > 1 ? song.sections : []

  const start = (m: PlayMode = mode) => {
    void unlockAudio()
    go({ name: 'songplay', songId, section, hands, mode: m, speed: m === 'learn' ? 1 : speed })
  }

  return (
    <div class="song-screen">
      <header class="sub-top">
        <button class="icon-btn" onClick={onBack} aria-label="Back">
          ←
        </button>
        <div>
          <h1>{song.title}</h1>
          <div class="muted">
            {song.composer} · {LEVEL_NAMES[song.level]} · {song.beatsPerBar === 3 ? '3/4' : song.beatsPerBar === 6 ? '6/8' : '4/4'} · {song.bpm} BPM
          </div>
        </div>
        <button class="btn ghost" onClick={() => start('listen')}>
          🔊 Listen
        </button>
      </header>

      <div class="song-body">
        {sections.length > 0 && (
          <div class="field">
            <label>Part</label>
            <div class="chips">
              <button class={section === -1 ? 'chip on' : 'chip'} onClick={() => setSection(-1)}>
                Whole song
              </button>
              {sections.map((s, i) => (
                <button key={i} class={section === i ? 'chip on' : 'chip'} onClick={() => setSection(i)}>
                  {s.name}
                </button>
              ))}
            </div>
          </div>
        )}
        <div class="field">
          <label>Hands</label>
          <div class="seg-ctl">
            <button class={handKey(hands) === 'right' ? 'on' : ''} onClick={() => setHands(['R'])}>
              Right hand
            </button>
            <button class={handKey(hands) === 'left' ? 'on' : ''} disabled={!hasLeft} onClick={() => setHands(['L'])}>
              Left hand
            </button>
            <button class={handKey(hands) === 'both' ? 'on' : ''} disabled={!hasLeft} onClick={() => setHands(['R', 'L'])}>
              Both hands
            </button>
          </div>
          {hands.length === 1 && hasLeft && <div class="hint">The app plays the other hand for you in Play mode.</div>}
        </div>
        <div class="field">
          <label>Mode</label>
          <div class="mode-cards">
            <button class={mode === 'learn' ? 'mode on' : 'mode'} onClick={() => setMode('learn')}>
              <span class="mode-icon">🐢</span>
              <b>Learn</b>
              <span>The music waits for you to find each note.</span>
            </button>
            <button class={mode === 'play' ? 'mode on' : 'mode'} onClick={() => setMode('play')}>
              <span class="mode-icon">🎤</span>
              <b>Play</b>
              <span>Play in time with the band, and earn stars.</span>
            </button>
          </div>
        </div>
        {mode === 'play' && (
          <div class="field">
            <label>Speed: {Math.round(speed * 100)}%</label>
            <input type="range" min="0.4" max="1.2" step="0.05" value={speed} onInput={(e) => setSpeed(parseFloat((e.target as HTMLInputElement).value))} />
          </div>
        )}
        <div class="start-row">
          {best && (
            <div class="best">
              Best: <Stars n={best.stars} size={16} /> {best.accuracy}%
            </div>
          )}
          <button class="btn primary big" onClick={() => start()}>
            Start
          </button>
        </div>
      </div>
    </div>
  )
}

export function SongSession(p: { songId: string; section: number; hands: Hand[]; mode: PlayMode; speed: number; onExit: () => void }) {
  const song = songById(p.songId)
  const [run, setRun] = useState(0)
  const [result, setResult] = useState<Result | null>(null)
  const sec = p.section >= 0 ? song.sections[p.section] : null
  const part = sec ? slice(song, { startBeat: sec.startBeat, endBeat: sec.endBeat }) : song
  const key = `${song.id}/${p.section}/${handKey(p.hands)}`

  if (result) {
    return (
      <ResultCard
        r={result}
        timed={p.mode === 'play'}
        title={`${song.title}${sec ? ` · ${sec.name}` : ''}`}
        primary={{ label: 'Done', onClick: p.onExit }}
        secondary={{ label: 'Play again', onClick: () => { setResult(null); setRun(run + 1) } }}
      />
    )
  }
  return (
    <Player
      key={run}
      song={part}
      hands={p.hands}
      mode={p.mode}
      speed={p.speed}
      title={song.title}
      subtitle={sec?.name}
      onExit={p.onExit}
      onDone={(r, ms) => {
        update((s) => {
          const prev = s.songBest[key]
          const better = !prev || r.stars > prev.stars || (r.stars === prev.stars && r.accuracy > prev.accuracy)
          return better ? { songBest: { ...s.songBest, [key]: { stars: r.stars, accuracy: r.accuracy } } } : {}
        })
        recordPractice(ms, r.stars * 5 + Math.round(r.accuracy / 20))
        setResult(r)
      }}
    />
  )
}
