// The guided course: units of short lessons. Each lesson teaches one idea in small steps:
// an explanation, a slow "learn" step that waits for every note, then playing along in time.
import { makeSong, type Hand, type Song } from '../engine/music'
import { songById } from './songs'

export type Step =
  | { kind: 'intro'; title: string; text: string; notes: number[]; hand?: Hand; tip?: string }
  | { kind: 'learn'; title: string; song: Song; hands: Hand[]; startBeat?: number; endBeat?: number }
  | { kind: 'play'; title: string; song: Song; hands: Hand[]; speed: number; startBeat?: number; endBeat?: number }

export interface Lesson {
  id: string
  title: string
  subtitle: string
  icon: string
  steps: Step[]
  /** A lesson built around a song shows the song's name as its reward. */
  songId?: string
}

export interface Unit {
  id: string
  title: string
  description: string
  color: string
  lessons: Lesson[]
}

const ex = (id: string, title: string, bpm: number, right: string, left = '', beatsPerBar = 4) =>
  makeSong({ id: `ex-${id}`, title, bpm, right, left, beatsPerBar, chords: '' })

const learn = (title: string, song: Song, hands: Hand[] = ['R'], range?: [number, number]): Step => ({
  kind: 'learn', title, song, hands, startBeat: range?.[0], endBeat: range?.[1],
})
const play = (title: string, song: Song, hands: Hand[] = ['R'], speed = 1, range?: [number, number]): Step => ({
  kind: 'play', title, song, hands, speed, startBeat: range?.[0], endBeat: range?.[1],
})
const intro = (title: string, text: string, notes: string[] | number[], hand: Hand = 'R', tip?: string): Step => ({
  kind: 'intro', title, text, hand, tip,
  notes: notes.map((n) => (typeof n === 'number' ? n : NOTE[n])),
})
const NOTE: Record<string, number> = {
  C3: 48, D3: 50, E3: 52, F3: 53, G3: 55, A3: 57, B3: 59,
  C4: 60, D4: 62, E4: 64, F4: 65, G4: 67, A4: 69, B4: 71, C5: 72, 'C#4': 61, 'F#4': 66, 'Bb3': 58, 'G#4': 68,
}

/** Song lesson: learn each part slowly, then play the whole thing along with the band. */
function songLesson(id: string, songId: string, icon: string, hands: Hand[] = ['R'], speeds: [number, number] = [0.75, 1]): Lesson {
  const s = songById(songId)
  const steps: Step[] = []
  for (const sec of s.sections) {
    steps.push(learn(`Learn: ${sec.name}`, s, hands, [sec.startBeat, sec.endBeat]))
  }
  steps.push(play(`Play slowly`, s, hands, speeds[0]))
  steps.push(play(`Play at full speed`, s, hands, speeds[1]))
  return { id, title: s.title, subtitle: s.composer === 'Traditional' ? 'Song' : s.composer, icon, steps, songId }
}

const middleC = ex('middle-c', 'Middle C', 80, 'C4/1:2 C4:2 | C4 C4 C4:2 | C4 C4 C4 C4 | C4:4')
const cde = ex('cde', 'C, D and E', 84, 'C4/1 D4/2 E4/3:2 | E4 D4 C4:2 | C4 D4 E4 D4 | C4:4')
const cdeMix = ex('cde-mix', 'Up and down', 92, 'C4 E4 D4 E4 | C4 D4 E4:2 | E4 C4 D4 C4 | E4 D4 C4:2 | C4 C4 E4 E4 | D4 D4 C4:2')
const fg = ex('fg', 'F and G', 88, 'E4/3 F4/4 G4/5:2 | G4 F4 E4:2 | C4/1 D4 E4 F4 | G4:4 | G4 F4 E4 D4 | C4:4')
const fiveFinger = ex('five', 'Five-finger walk', 96, 'C4/1 D4/2 E4/3 F4/4 | G4/5 F4 E4 D4 | C4 E4 G4 E4 | C4:4 | G4 E4 C4 E4 | G4 F4 E4 D4 | C4 D4 E4 D4 | C4:4')
const rhythm = ex('rhythm', 'Long and short notes', 88, 'C4:4 | D4:2 D4:2 | E4 E4 E4 E4 | F4:2 E4:2 | G4:4 | G4 F4 E4 D4 | C4:2 R:2 | C4:4')
const rests = ex('rests', 'Counting rests', 92, 'C4 R C4 R | E4 R E4:2 | G4 R:3 | E4 D4 C4 R | C4 C4 R:2 | G4 G4 R:2 | E4 R D4 R | C4:4')
const eighths = ex('eighths', 'Quick notes', 84, 'C4:.5 D4:.5 E4 E4:2 | E4:.5 F4:.5 G4 G4:2 | G4:.5 F4:.5 E4:.5 D4:.5 C4:2 | C4:.5 E4:.5 G4:.5 E4:.5 C4:2')
const ab = ex('ab', 'A, B and high C', 90, 'G4/3 A4/4 B4/5:2 | B4 A4 G4:2 | G4/1 A4/2 B4/3 C5/4 | C5:4 | C5 B4 A4 G4 | F4 E4 D4 C4 | E4 G4 C5:2 | C4:4')
const leap = ex('leap', 'Big jumps', 84, 'C4 G4 C4 G4 | E4 C5 E4 C5 | G4:2 C4:2 | C5 G4 E4 C4 | D4 B4 D4 B4 | C4:4')
const lhIntro = ex('lh-c', 'Left hand C', 80, '', 'C3/5:2 C3:2 | C3 C3 C3:2 | E3/3 D3/4 C3/5:2 | C3:4')
const lhFive = ex('lh-five', 'Left hand five fingers', 88, '', 'C3/5 D3/4 E3/3 F3/2 | G3/1 F3 E3 D3 | C3 E3 G3 E3 | C3:4 | G3 F3 E3 D3 | C3:4')
const lhBass = ex('lh-bass', 'Bass notes', 84, '', 'C3:4 | G3:4 | F3:4 | C3:4 | C3:2 G3:2 | F3:2 G3:2 | C3:4')
const handsTake = ex('hands-take', 'Taking turns', 88, 'C4 D4 E4:2 | R:4 | E4 D4 C4:2 | R:4', 'R:4 | C3 D3 E3:2 | R:4 | E3 D3 C3:2')
const handsTogether = ex('hands-together', 'Together!', 72, 'C4:2 E4:2 | G4:2 E4:2 | C4:4 | E4 D4 C4:2 | D4 E4 C4:2', 'C3:4 | C3:4 | C3:4 | G3:4 | G3:2 C3:2')
const waltz = ex('waltz', 'Count to three', 96, 'C4:2 E4 | G4:3 | E4:2 G4 | C5:3 | B4:2 G4 | A4:2 F4 | G4:2 E4 | C4:3', '', 3)
const sharps = ex('sharps', 'Black keys', 84, 'C4 C#4 D4:2 | F4 F#4 G4:2 | G4 G#4 A4:2 | A4 G#4 A4:2 | E4 D#4 E4:2 | C4:4')
const scale = ex('c-scale', 'The C major scale', 90, 'C4/1 D4/2 E4/3 F4/1 | G4/2 A4/3 B4/4 C5/5 | C5 B4 A4 G4 | F4 E4 D4 C4:1 | C4:4')
const chordsEx = ex('chords', 'Left-hand chords', 72, 'C4:4 | B3:4 | C4:4 | C4:4', 'C3+E3+G3:4 | G3+B2:4 | F3+A3:4 | C3+E3+G3:4')

export const COURSE: Unit[] = [
  {
    id: 'basics-1', title: 'First Notes', description: 'Find middle C and play your first melodies with the right hand.', color: '#7c5cff',
    lessons: [
      {
        id: 'l-middle-c', title: 'Middle C', subtitle: 'Your first note', icon: '🎹',
        steps: [
          intro('Meet middle C', 'Keys come in groups of two and three black keys. Middle C is the white key just left of the two black keys, in the middle of the keyboard.', ['C4'], 'R', 'Use your right thumb, finger 1.'),
          learn('Play middle C', middleC),
          play('Keep the beat', middleC, ['R'], 0.9),
        ],
      },
      {
        id: 'l-cde', title: 'C, D and E', subtitle: 'Three fingers', icon: '🖐️',
        steps: [
          intro('Two new notes', 'D sits between the two black keys, and E is just to the right of them. Place fingers 1, 2 and 3 on C, D and E.', ['C4', 'D4', 'E4']),
          learn('Climb up and down', cde),
          learn('Mix them up', cdeMix),
          play('Play in time', cdeMix, ['R'], 0.9),
        ],
      },
      songLesson('l-hot-cross', 'hot-cross-buns', '🥐', ['R'], [0.8, 1]),
      songLesson('l-mary', 'mary', '🐑'),
    ],
  },
  {
    id: 'basics-2', title: 'Five Fingers', description: 'Add F and G so every finger has its own key.', color: '#ff6b8b',
    lessons: [
      {
        id: 'l-fg', title: 'F and G', subtitle: 'Fingers 4 and 5', icon: '✋',
        steps: [
          intro('F and G', 'F is just left of the three black keys, and G is next to it. With C D E F G under fingers 1 to 5, you are in "C position".', ['F4', 'G4']),
          learn('Reach for F and G', fg),
          learn('Five-finger walk', fiveFinger),
          play('Walk in time', fiveFinger, ['R'], 0.85),
        ],
      },
      songLesson('l-ode', 'ode-to-joy', '🎼'),
      songLesson('l-jingle', 'jingle-bells', '🔔'),
      songLesson('l-lightly', 'lightly-row', '🚣'),
    ],
  },
  {
    id: 'rhythm', title: 'Feel the Rhythm', description: 'Long notes, short notes and silence.', color: '#18b6a4',
    lessons: [
      {
        id: 'l-rhythm', title: 'Long and Short', subtitle: 'Note lengths', icon: '⏱️',
        steps: [
          intro('Note lengths', 'A filled note with a stem lasts one beat. An open note with a stem lasts two beats, and an open note without a stem lasts four. Hold each key for its full length.', ['C4']),
          learn('Read the lengths', rhythm),
          play('Hold each note', rhythm, ['R'], 0.9),
        ],
      },
      {
        id: 'l-rests', title: 'Rests', subtitle: 'Counting silence', icon: '🤫',
        steps: [
          intro('Rests are silence', 'A rest means "count, but don\'t play". Keep counting the beat in your head while you wait.', ['C4', 'E4', 'G4']),
          play('Count the rests', rests, ['R'], 0.85),
          play('A bit faster', rests, ['R'], 1),
        ],
      },
      {
        id: 'l-eighths', title: 'Quick Notes', subtitle: 'Half-beat notes', icon: '⚡',
        steps: [
          intro('Eighth notes', 'A note with a flag, or two notes joined by a beam, lasts half a beat. Two of them fit in one beat: say "one-and".', ['C4', 'D4', 'E4']),
          learn('Learn the quick notes', eighths),
          play('Quick notes in time', eighths, ['R'], 0.8),
        ],
      },
      songLesson('l-frere', 'frere-jacques', '🔔'),
    ],
  },
  {
    id: 'reach', title: 'Reaching Further', description: 'Move beyond C position: A, B and high C.', color: '#ff9f1c',
    lessons: [
      {
        id: 'l-ab', title: 'A, B and High C', subtitle: 'Moving your hand', icon: '🧗',
        steps: [
          intro('Moving up', 'A and B sit between and after the three black keys. The next C up is "high C". Slide your hand up when the music climbs.', ['A4', 'B4', 'C5']),
          learn('Climb to high C', ab),
          learn('Big jumps', leap),
          play('Jump in time', leap, ['R'], 0.85),
        ],
      },
      songLesson('l-twinkle', 'twinkle', '⭐'),
      songLesson('l-london', 'london-bridge', '🌉'),
      songLesson('l-saints', 'saints', '🎺'),
      songLesson('l-yankee', 'yankee-doodle', '🎩'),
    ],
  },
  {
    id: 'left-hand', title: 'Left Hand', description: 'Read the bass clef and give your left hand a job.', color: '#3a86ff',
    lessons: [
      {
        id: 'l-lh-c', title: 'Left-Hand C', subtitle: 'The bass clef', icon: '🤚',
        steps: [
          intro('The bass clef', 'Low notes are written on the bottom staff, with the bass clef. Your left hand plays here. Find the C below middle C with finger 5, your pinky.', ['C3', 'D3', 'E3'], 'L'),
          learn('Left-hand C, D, E', lhIntro, ['L']),
          learn('Five left fingers', lhFive, ['L']),
          play('Left hand in time', lhFive, ['L'], 0.85),
        ],
      },
      {
        id: 'l-lh-bass', title: 'Bass Notes', subtitle: 'Holding the low end', icon: '🎸',
        steps: [
          intro('Bass notes', 'Most songs use the left hand for long, low notes that hold the music together. C, F and G are the most common.', ['C3', 'F3', 'G3'], 'L'),
          learn('Find the bass notes', lhBass, ['L']),
          play('Hold the bass', lhBass, ['L'], 0.9),
        ],
      },
      songLesson('l-mary-lh', 'mary', '🐑', ['L']),
      songLesson('l-old-mac', 'old-macdonald', '🐄'),
    ],
  },
  {
    id: 'both-hands', title: 'Both Hands', description: 'Melody on top, bass below: you are really playing piano now.', color: '#e63946',
    lessons: [
      {
        id: 'l-turns', title: 'Taking Turns', subtitle: 'Hand to hand', icon: '🤝',
        steps: [
          intro('Hands take turns', 'First, the hands take turns: the right hand plays, then the left answers. Keep both hands resting on their keys.', ['C3', 'C4'], 'R'),
          learn('Take turns', handsTake, ['R', 'L']),
          play('Turns in time', handsTake, ['R', 'L'], 0.85),
        ],
      },
      {
        id: 'l-together', title: 'Together', subtitle: 'Two notes at once', icon: '🙌',
        steps: [
          intro('Play together', 'When two notes line up, press them at the same moment, one with each hand. Go slowly; the music waits for you.', ['C3', 'C4']),
          learn('Together, slowly', handsTogether, ['R', 'L']),
          play('Together in time', handsTogether, ['R', 'L'], 0.85),
        ],
      },
      songLesson('l-ode-both', 'ode-to-joy', '🎼', ['R', 'L'], [0.65, 0.85]),
      songLesson('l-twinkle-both', 'twinkle', '⭐', ['R', 'L'], [0.7, 0.9]),
      songLesson('l-jingle-both', 'jingle-bells', '🔔', ['R', 'L'], [0.65, 0.85]),
    ],
  },
  {
    id: 'waltz', title: 'Three-Four Time', description: 'Songs that count to three, and your first chords.', color: '#8338ec',
    lessons: [
      {
        id: 'l-waltz', title: 'Count to Three', subtitle: 'Waltz time', icon: '💃',
        steps: [
          intro('3/4 time', 'Some music counts in threes: ONE two three, ONE two three. A dotted half note lasts all three beats.', ['C4', 'E4', 'G4']),
          learn('Feel the three', waltz),
          play('Waltz in time', waltz, ['R'], 0.9),
        ],
      },
      {
        id: 'l-chords', title: 'Chords', subtitle: 'Three notes at once', icon: '🎶',
        steps: [
          intro('Your first chord', 'A chord is several notes played together. C major is C, E and G: fingers 5, 3 and 1 of your left hand.', ['C3', 'E3', 'G3'], 'L'),
          learn('Left-hand chords', chordsEx, ['R', 'L']),
          play('Chords in time', chordsEx, ['R', 'L'], 0.85),
        ],
      },
      songLesson('l-amazing', 'amazing-grace', '🕊️'),
      songLesson('l-merry', 'merry-christmas', '🎄'),
      songLesson('l-silent', 'silent-night', '🌙'),
    ],
  },
  {
    id: 'black-keys', title: 'Black Keys', description: 'Sharps, flats and the classics.', color: '#2b2d42',
    lessons: [
      {
        id: 'l-sharps', title: 'Sharps and Flats', subtitle: 'The black keys', icon: '♯',
        steps: [
          intro('Sharps and flats', 'A sharp (♯) means the next key to the right, usually a black key. A flat (♭) means the next key to the left. C♯ is the black key right of C.', ['C#4', 'F#4', 'G#4']),
          learn('Black-key steps', sharps),
          play('Sharps in time', sharps, ['R'], 0.85),
        ],
      },
      {
        id: 'l-scale', title: 'The C Scale', subtitle: 'Thumb under', icon: '🪜',
        steps: [
          intro('Thumb under', 'To play eight notes with five fingers, tuck your thumb under after E and keep climbing: 1 2 3, 1 2 3 4 5.', ['C4', 'D4', 'E4', 'F4', 'G4', 'A4', 'B4', 'C5']),
          learn('Climb the scale', scale),
          play('Scale in time', scale, ['R'], 0.8),
        ],
      },
      songLesson('l-greensleeves', 'greensleeves', '🍃'),
      songLesson('l-minuet', 'minuet-in-g', '🎻', ['R'], [0.7, 0.9]),
      songLesson('l-elise', 'fur-elise', '🌹', ['R'], [0.6, 0.8]),
      songLesson('l-mountain', 'mountain-king', '⛰️', ['R'], [0.7, 0.9]),
    ],
  },
]

export const ALL_LESSONS: Lesson[] = COURSE.flatMap((u) => u.lessons)

export function lessonById(id: string): Lesson | undefined {
  return ALL_LESSONS.find((l) => l.id === id)
}
