import { render } from 'preact'
import '@fontsource-variable/nunito'
import './styles.css'
import { App } from './ui/App'
import { inAndroidApp } from './ui/native'
import { getState } from './store'
import { emit, enableMidi, onNoteInput, onSustain } from './input/input'
import { keyDown, keyUp, setPedal, setVolume, audioContext, unlockAudio } from './audio/piano'

// MIDI keyboards make sound through the app (controllers often have no speakers).
if (getState().input === 'midi') enableMidi().catch(() => {})
onNoteInput((e) => {
  if (e.source !== 'midi') return
  if (e.on) keyDown(e.midi, e.velocity)
  else keyUp(e.midi)
})
onSustain(setPedal)

// Computer keyboard as a piano: A S D F G H J K L = C D E F G A B C D, W E T Y U O = black keys.
const KEYS: Record<string, number> = { a: 60, w: 61, s: 62, e: 63, d: 64, f: 65, t: 66, g: 67, y: 68, h: 69, u: 70, j: 71, k: 72, o: 73, l: 74 }
const isField = (t: EventTarget | null) => t instanceof HTMLInputElement || t instanceof HTMLTextAreaElement
window.addEventListener('keydown', (e) => {
  const m = KEYS[e.key.toLowerCase()]
  if (m === undefined || e.repeat || e.metaKey || e.ctrlKey || isField(e.target)) return
  void unlockAudio()
  keyDown(m, 0.75)
  emit({ midi: m, on: true, velocity: 0.75, at: performance.now(), source: 'touch' })
})
window.addEventListener('keyup', (e) => {
  const m = KEYS[e.key.toLowerCase()]
  if (m === undefined) return
  keyUp(m)
  emit({ midi: m, on: false, velocity: 0, at: performance.now(), source: 'touch' })
})
audioContext()
setVolume(getState().volume)

// Bravura must be loaded before the first sheet-music frame.
document.fonts?.load('20px Bravura').catch(() => {})

render(<App />, document.getElementById('app')!)

// The Android app serves files from the APK, so it needs no service worker.
if ('serviceWorker' in navigator && location.protocol === 'https:' && !inAndroidApp()) {
  navigator.serviceWorker.register('./sw.js').catch(() => {})
}
