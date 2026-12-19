import { useEffect, useState } from 'preact/hooks'
import { unlockAudio } from '../audio/piano'
import { enableMidi, midiSupported, onNoteInput } from '../input/input'
import { noteName } from '../engine/music'
import { update, type State } from '../store'
import { MicTest } from './Settings'

type Step = 'welcome' | 'level' | 'input' | 'mic' | 'midi'

export function Onboarding() {
  const [step, setStep] = useState<Step>('welcome')
  const [level, setLevel] = useState<State['level']>('new')

  const finish = (input: State['input']) => update({ onboarded: true, level, input })

  return (
    <div class="onboard">
      {step === 'welcome' && (
        <div class="ob-card">
          <div class="ob-logo">◆</div>
          <h1>Nada</h1>
          <p class="lead">Learn piano one note at a time. Bite-sized lessons, songs you know, and instant feedback as you play.</p>
          <button class="btn primary big" onClick={() => { void unlockAudio(); setStep('level') }}>
            Get started
          </button>
        </div>
      )}
      {step === 'level' && (
        <div class="ob-card">
          <h2>How much piano have you played?</h2>
          <div class="choices">
            <Choice icon="🌱" title="I'm brand new" sub="Start from the very first note." on={level === 'new'} onClick={() => setLevel('new')} />
            <Choice icon="🎹" title="I know a little" sub="Skip ahead past the first two units." on={level === 'some'} onClick={() => setLevel('some')} />
            <Choice icon="🎼" title="I can read music" sub="Open every lesson and song." on={level === 'reads'} onClick={() => setLevel('reads')} />
          </div>
          <button class="btn primary big" onClick={() => setStep('input')}>
            Next
          </button>
        </div>
      )}
      {step === 'input' && (
        <div class="ob-card">
          <h2>What will you play on?</h2>
          <div class="choices">
            <Choice icon="🎹" title="A piano or keyboard" sub="Nada listens through your microphone." onClick={() => setStep('mic')} />
            {midiSupported() && <Choice icon="🔌" title="A MIDI keyboard" sub="Connected by USB or Bluetooth." onClick={() => setStep('midi')} />}
            <Choice icon="📱" title="No piano yet" sub="Play on the keys on your screen." onClick={() => finish('touch')} />
          </div>
          <p class="fine">You can change this any time in Settings.</p>
        </div>
      )}
      {step === 'mic' && (
        <div class="ob-card">
          <h2>Let's hear your piano</h2>
          <p class="lead">Put your device on the music stand and play middle C, the white key just left of the two black keys in the middle.</p>
          <MicTest goal={60} />
          <button class="btn primary big" onClick={() => finish('mic')}>
            Continue
          </button>
          <button class="link" onClick={() => finish('touch')}>
            Use on-screen keys instead
          </button>
        </div>
      )}
      {step === 'midi' && <MidiSetup onDone={() => finish('midi')} onSkip={() => finish('touch')} />}
    </div>
  )
}

function Choice(p: { icon: string; title: string; sub: string; on?: boolean; onClick: () => void }) {
  return (
    <button class={p.on ? 'choice on' : 'choice'} onClick={p.onClick}>
      <span class="choice-icon">{p.icon}</span>
      <span>
        <b>{p.title}</b>
        <span>{p.sub}</span>
      </span>
    </button>
  )
}

function MidiSetup({ onDone, onSkip }: { onDone: () => void; onSkip: () => void }) {
  const [names, setNames] = useState<string[] | null>(null)
  const [last, setLast] = useState<number | null>(null)
  useEffect(() => {
    enableMidi().then(setNames).catch(() => setNames([]))
    return onNoteInput((e) => {
      if (e.on && e.source === 'midi') setLast(e.midi)
    })
  }, [])
  return (
    <div class="ob-card">
      <h2>Connect your keyboard</h2>
      <p class="lead">
        {names === null ? 'Looking for keyboards…' : names.length ? `Found: ${names.join(', ')}` : 'No keyboard found yet. Plug it in or pair it, then press a key.'}
      </p>
      <div class="big-note">{last !== null ? noteName(last) : '—'}</div>
      <button class="btn primary big" onClick={onDone}>
        Continue
      </button>
      <button class="link" onClick={onSkip}>
        Use on-screen keys instead
      </button>
    </div>
  )
}
