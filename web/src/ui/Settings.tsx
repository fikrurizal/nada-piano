import { useEffect, useState } from 'preact/hooks'
import { noteName, samePitchClass, letter } from '../engine/music'
import { setVolume, unlockAudio } from '../audio/piano'
import { enableMidi, micReading, midiSupported, onNoteInput, startMic, stopMic } from '../input/input'
import { resetProgress, update, useStore, type State } from '../store'

export function Settings({ onBack }: { onBack: () => void }) {
  const st = useStore()
  const [confirmReset, setConfirmReset] = useState(false)
  const set = (p: Partial<State>) => update(p)
  return (
    <div class="settings">
      <header class="sub-top">
        <button class="icon-btn" onClick={onBack} aria-label="Back">
          ←
        </button>
        <h1>Settings</h1>
      </header>
      <div class="settings-body">
        <section>
          <h2>How you play</h2>
          <div class="seg-ctl">
            <button class={st.input === 'mic' ? 'on' : ''} onClick={() => set({ input: 'mic' })}>
              🎹 Real piano (mic)
            </button>
            <button class={st.input === 'midi' ? 'on' : ''} disabled={!midiSupported()} onClick={() => { set({ input: 'midi' }); void enableMidi() }}>
              🔌 MIDI keyboard
            </button>
            <button class={st.input === 'touch' ? 'on' : ''} onClick={() => set({ input: 'touch' })}>
              📱 On-screen keys
            </button>
          </div>
          {!midiSupported() && <p class="hint">MIDI keyboards work in the Android app and in Chrome. Safari on iPhone and iPad doesn't support them, so use the microphone there.</p>}
          {st.input === 'mic' && (
            <div class="panel">
              <MicTest />
              <Slider label="Mic sensitivity" min={0} max={1} step={0.05} value={st.micSensitivity} fmt={(v) => `${Math.round(v * 100)}%`} onChange={(v) => set({ micSensitivity: v })} />
              <Slider label="Timing correction" min={0} max={250} step={10} value={st.micLatency} fmt={(v) => `${v} ms`} onChange={(v) => set({ micLatency: v })} />
              <p class="hint">Raise timing correction if Play mode says you're late when you're not. Quiet rooms work best; turn the band down if it confuses the mic.</p>
            </div>
          )}
        </section>
        <section>
          <h2>Music display</h2>
          <Row label="View">
            <div class="seg-ctl small">
              <button class={st.notation === 'sheet' ? 'on' : ''} onClick={() => set({ notation: 'sheet' })}>Sheet music</button>
              <button class={st.notation === 'falling' ? 'on' : ''} onClick={() => set({ notation: 'falling' })}>Falling notes</button>
            </div>
          </Row>
          <Row label="Note names">
            <div class="seg-ctl small">
              <button class={st.labels === 'letters' ? 'on' : ''} onClick={() => set({ labels: 'letters' })}>C D E</button>
              <button class={st.labels === 'solfege' ? 'on' : ''} onClick={() => set({ labels: 'solfege' })}>Do Re Mi</button>
              <button class={st.labels === 'none' ? 'on' : ''} onClick={() => set({ labels: 'none' })}>Off</button>
            </div>
          </Row>
          <Toggle label="Names on the keys" on={st.keyLabels} onChange={(v) => set({ keyLabels: v })} />
        </section>
        <section>
          <h2>Sound</h2>
          <Toggle label="Backing band in Play mode" on={st.backing} onChange={(v) => set({ backing: v })} />
          <Toggle label="Metronome" on={st.metronome} onChange={(v) => set({ metronome: v })} />
          <Slider label="Volume" min={0} max={1} step={0.05} value={st.volume} fmt={(v) => `${Math.round(v * 100)}%`} onChange={(v) => { set({ volume: v }); void unlockAudio(); setVolume(v) }} />
        </section>
        <section>
          <h2>Goals</h2>
          <Row label="Daily practice goal">
            <div class="seg-ctl small">
              {[5, 10, 15, 20].map((m) => (
                <button key={m} class={st.dailyGoalMin === m ? 'on' : ''} onClick={() => set({ dailyGoalMin: m })}>
                  {m} min
                </button>
              ))}
            </div>
          </Row>
          <Row label="Starting level">
            <div class="seg-ctl small">
              <button class={st.level === 'new' ? 'on' : ''} onClick={() => set({ level: 'new' })}>New</button>
              <button class={st.level === 'some' ? 'on' : ''} onClick={() => set({ level: 'some' })}>Some</button>
              <button class={st.level === 'reads' ? 'on' : ''} onClick={() => set({ level: 'reads' })}>Reads music</button>
            </div>
          </Row>
          {confirmReset ? (
            <div class="row">
              <span>Erase all stars, lessons and streaks?</span>
              <span>
                <button class="btn danger" onClick={() => { resetProgress(); setConfirmReset(false) }}>Erase</button>
                <button class="btn" onClick={() => setConfirmReset(false)}>Cancel</button>
              </span>
            </div>
          ) : (
            <button class="btn" onClick={() => setConfirmReset(true)}>Reset progress</button>
          )}
        </section>
        <section class="credits">
          <h2>About</h2>
          <p>Nada is free, has no ads and keeps everything on your device.</p>
          <p>
            Piano sound: Salamander Grand Piano V3 by Alexander Holm, licensed CC BY 3.0. Music font: Bravura by Steinberg (SIL OFL). Font: Nunito (SIL OFL).
            All songs are traditional or classical works in the public domain, arranged for Nada.
          </p>
          <p class="fine">Computer keyboard: A S D F G H J K = C D E F G A B C, W E T Y U for the black keys.</p>
        </section>
      </div>
    </div>
  )
}

function Row(p: { label: string; children: preact.ComponentChildren }) {
  return (
    <div class="row">
      <span>{p.label}</span>
      {p.children}
    </div>
  )
}

function Toggle(p: { label: string; on: boolean; onChange: (v: boolean) => void }) {
  return (
    <label class="row toggle">
      <span>{p.label}</span>
      <input type="checkbox" checked={p.on} onChange={(e) => p.onChange((e.target as HTMLInputElement).checked)} />
      <span class="switch" />
    </label>
  )
}

function Slider(p: { label: string; min: number; max: number; step: number; value: number; fmt: (v: number) => string; onChange: (v: number) => void }) {
  return (
    <div class="row slider">
      <span>
        {p.label} <b>{p.fmt(p.value)}</b>
      </span>
      <input type="range" min={p.min} max={p.max} step={p.step} value={p.value} onInput={(e) => p.onChange(parseFloat((e.target as HTMLInputElement).value))} />
    </div>
  )
}

/** Live microphone check: level meter and the note it hears. */
export function MicTest({ goal }: { goal?: number }) {
  const st = useStore()
  const [err, setErr] = useState<string | null>(null)
  const [level, setLevel] = useState(0)
  const [note, setNote] = useState<number | null>(null)
  const [reached, setReached] = useState(false)
  useEffect(() => {
    let timer = 0
    let alive = true
    unlockAudio()
      .then(() => startMic(st.micSensitivity))
      .then(() => {
        timer = window.setInterval(() => alive && setLevel(micReading().level), 60)
      })
      .catch(() => setErr('The microphone is blocked. Allow microphone access for this app in your browser or system settings.'))
    const off = onNoteInput((e) => {
      if (e.on && e.source === 'mic') {
        setNote(e.midi)
        if (goal !== undefined && samePitchClass(e.midi, goal)) setReached(true)
      }
    })
    return () => {
      alive = false
      clearInterval(timer)
      off()
      stopMic()
    }
  }, [st.micSensitivity])
  if (err) return <div class="toast error inline">{err}</div>
  return (
    <div class="mictest">
      <div class="meter">
        <div style={{ width: `${Math.min(100, level * 1200)}%` }} />
      </div>
      <div class={reached ? 'big-note ok' : 'big-note'}>{note !== null ? noteName(note) : '…'}</div>
      <div class="hint">
        {goal !== undefined
          ? reached
            ? `Heard ${letter(goal)}. Your piano sounds great!`
            : 'Play middle C and watch for the note name.'
          : 'Play any key: the note name appears when Nada hears it.'}
      </div>
    </div>
  )
}
