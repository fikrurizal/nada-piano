// Every way of playing a note (on-screen keys, a MIDI keyboard, or a real piano heard through
// the microphone) arrives here as one stream of note events.
import { NoteTracker, Yin, rms } from '../engine/pitch'
import { audioContext } from '../audio/piano'

export type Source = 'touch' | 'midi' | 'mic'

export interface NoteIn {
  midi: number
  on: boolean
  velocity: number
  /** performance.now() when the note was actually struck (latency-compensated). */
  at: number
  source: Source
}

type Listener = (e: NoteIn) => void
const listeners = new Set<Listener>()

export function onNoteInput(fn: Listener) {
  listeners.add(fn)
  return () => {
    listeners.delete(fn)
  }
}

export function emit(e: NoteIn) {
  listeners.forEach((f) => f(e))
}

// ---------- MIDI keyboards (Chrome on Android, desktop browsers) ----------

interface AndroidMidi {
  midiAvailable(): boolean
  startMidi(): string
}
const android = (window as unknown as { NadaAndroid?: AndroidMidi }).NadaAndroid

export const midiSupported = () => (android ? android.midiAvailable() : typeof navigator !== 'undefined' && 'requestMIDIAccess' in navigator)
let midiAccess: MIDIAccess | null = null

function onMidiMessage(status: number, d1: number, d2: number) {
  const cmd = status & 0xf0
  if (cmd === 0x90 && d2 > 0) emit({ midi: d1, on: true, velocity: d2 / 127, at: performance.now(), source: 'midi' })
  else if (cmd === 0x80 || (cmd === 0x90 && d2 === 0)) emit({ midi: d1, on: false, velocity: 0, at: performance.now(), source: 'midi' })
  else if (cmd === 0xb0 && d1 === 64) sustainListeners.forEach((f) => f(d2 >= 64))
}
const midiStatus = new Set<(names: string[]) => void>()

export function onMidiDevices(fn: (names: string[]) => void) {
  midiStatus.add(fn)
  return () => {
    midiStatus.delete(fn)
  }
}

function midiNames() {
  return midiAccess ? [...midiAccess.inputs.values()].map((i) => i.name ?? 'MIDI keyboard') : []
}

export async function enableMidi(): Promise<string[]> {
  if (!midiSupported()) return []
  if (android) {
    const w = window as unknown as { __nadaMidi?: typeof onMidiMessage; __nadaMidiDevices?: (j: string) => void }
    w.__nadaMidi = onMidiMessage
    w.__nadaMidiDevices = (j) => midiStatus.forEach((f) => f(JSON.parse(j)))
    return JSON.parse(android.startMidi())
  }
  if (!midiAccess) {
    midiAccess = await navigator.requestMIDIAccess()
    const attach = () => {
      midiAccess!.inputs.forEach((input) => {
        input.onmidimessage = (m) => {
          const d = m.data
          if (d && d.length >= 3) onMidiMessage(d[0], d[1], d[2])
        }
      })
      midiStatus.forEach((f) => f(midiNames()))
    }
    midiAccess.onstatechange = attach
    attach()
  }
  return midiNames()
}

const sustainListeners = new Set<(down: boolean) => void>()
export function onSustain(fn: (down: boolean) => void) {
  sustainListeners.add(fn)
  return () => {
    sustainListeners.delete(fn)
  }
}

// ---------- Microphone: hear a real piano ----------

let micStream: MediaStream | null = null
let micTimer: number | null = null
let analyser: AnalyserNode | null = null
let micLevel = 0
let micPitch: number | null = null
export let micLatencyMs = 90

export const micActive = () => micStream !== null
export const micReading = () => ({ level: micLevel, hz: micPitch })
export function setMicLatency(ms: number) {
  micLatencyMs = ms
}

export async function startMic(sensitivity = 0.5): Promise<void> {
  if (micStream) return
  const c = audioContext()
  micStream = await navigator.mediaDevices.getUserMedia({
    audio: { echoCancellation: true, noiseSuppression: false, autoGainControl: false },
  })
  const src = c.createMediaStreamSource(micStream)
  analyser = c.createAnalyser()
  analyser.fftSize = 4096
  analyser.smoothingTimeConstant = 0
  src.connect(analyser)
  // Downsample by 2 to keep the detector light on phones; piano melodies stay well below Nyquist.
  const rate = c.sampleRate / 2
  const frame = 2048
  const yin = new Yin(rate, frame, 0.15, 60, 2400)
  const tracker = new NoteTracker(0.004 + (1 - sensitivity) * 0.03)
  const raw = new Float32Array(analyser.fftSize)
  const buf = new Float32Array(frame)
  micTimer = window.setInterval(() => {
    if (!analyser) return
    analyser.getFloatTimeDomainData(raw)
    for (let i = 0; i < frame; i++) buf[i] = (raw[2 * i] + raw[2 * i + 1]) * 0.5
    const level = rms(buf)
    micLevel = level
    const hz = level > tracker.silenceRms ? yin.detect(buf) : null
    micPitch = hz !== null && yin.confidence > 0.8 ? hz : null
    const midi = tracker.push(micPitch, level)
    if (midi !== null) emit({ midi, on: true, velocity: 0.7, at: performance.now() - micLatencyMs, source: 'mic' })
  }, 20)
}

export function stopMic() {
  if (micTimer !== null) clearInterval(micTimer)
  micTimer = null
  micStream?.getTracks().forEach((t) => t.stop())
  micStream = null
  analyser = null
  micLevel = 0
  micPitch = null
}
