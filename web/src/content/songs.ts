// The song library. Every melody here is a traditional or classical tune in the public domain,
// arranged for beginners.
import { makeSong, type Song } from '../engine/music'

export const SONGS: Song[] = [
  makeSong({
    id: 'hot-cross-buns', title: 'Hot Cross Buns', bpm: 92, level: 1,
    right: 'E4/3 D4/2 C4/1:2 | E4 D4 C4:2 | C4:.5 C4:.5 C4:.5 C4:.5 D4:.5 D4:.5 D4:.5 D4:.5 | E4 D4 C4:2',
    chords: 'C C G7:2 C:2 C', left: 'roots',
  }),
  makeSong({
    id: 'mary', title: 'Mary Had a Little Lamb', bpm: 100, level: 1,
    right: 'E4/3 D4/2 C4/1 D4 | E4 E4 E4:2 | D4 D4 D4:2 | E4 G4/5 G4:2 | E4 D4 C4 D4 | E4 E4 E4 E4 | D4 D4 E4 D4 | C4:4',
    chords: 'C C G C C C G C', left: 'roots', sections: 'Part_1:4 Part_2:4',
  }),
  makeSong({
    id: 'lightly-row', title: 'Lightly Row', bpm: 100, level: 1,
    right: 'G4/5 E4/3 E4:2 | F4/4 D4/2 D4:2 | C4/1 D4 E4 F4 | G4 G4 G4:2 | G4 E4 E4 E4 | F4 D4 D4 D4 | C4 E4 G4 G4 | C4:4',
    chords: 'C G C:2 G7:2 C C G C C', left: 'roots', sections: 'Part_1:4 Part_2:4',
  }),
  makeSong({
    id: 'ode-to-joy', title: 'Ode to Joy', composer: 'Ludwig van Beethoven', bpm: 100, level: 1,
    right: 'E4/3 E4 F4 G4 | G4 F4 E4 D4 | C4/1 C4 D4 E4 | E4:1.5 D4:.5 D4:2 | E4 E4 F4 G4 | G4 F4 E4 D4 | C4 C4 D4 E4 | D4:1.5 C4:.5 C4:2 | ' +
      'D4 D4 E4 C4 | D4 E4:.5 F4:.5 E4 C4 | D4 E4:.5 F4:.5 E4 D4 | C4 D4 G3:2 | E4 E4 F4 G4 | G4 F4 E4 D4 | C4 C4 D4 E4 | D4:1.5 C4:.5 C4:2',
    chords: 'C G C G C G C G:2 C:2 G C G C:2 G:2 C G C G:2 C:2', left: 'roots', sections: 'Theme:4 Answer:4 Bridge:4 Ending:4',
  }),
  makeSong({
    id: 'jingle-bells', title: 'Jingle Bells', composer: 'James Lord Pierpont', bpm: 112, level: 1,
    right: 'E4/3 E4 E4:2 | E4 E4 E4:2 | E4 G4/5 C4/1 D4/2 | E4:4 | F4/4 F4 F4 F4 | F4 E4 E4 E4:.5 E4:.5 | E4 D4 D4 E4 | D4:2 G4:2 | ' +
      'E4 E4 E4:2 | E4 E4 E4:2 | E4 G4 C4 D4 | E4:4 | F4 F4 F4 F4 | F4 E4 E4 E4:.5 E4:.5 | G4 G4 F4 D4 | C4:4',
    chords: 'C C C C F C D7 G C C C C F C G7 C', left: 'roots', sections: 'Jingle:4 Bells:4 Jingle_again:4 Ending:4',
  }),
  makeSong({
    id: 'frere-jacques', title: 'Frère Jacques', bpm: 104, level: 1,
    right: 'C4/1 D4 E4 C4 | C4 D4 E4 C4 | E4/3 F4 G4:2 | E4 F4 G4:2 | G4:.5 A4:.5 G4:.5 F4:.5 E4 C4 | G4:.5 A4:.5 G4:.5 F4:.5 E4 C4 | C4 G3 C4:2 | C4 G3 C4:2',
    chords: 'C C C C C C C:2 G:2 C', left: 'roots', sections: 'Part_1:4 Part_2:4',
  }),
  makeSong({
    id: 'old-macdonald', title: 'Old MacDonald', bpm: 112, level: 2,
    right: 'C4 C4 C4 G3 | A3 A3 G3:2 | E4 E4 D4 D4 | C4:3 G3 | C4 C4 C4 G3 | A3 A3 G3:2 | E4 E4 D4 D4 | C4:4',
    chords: 'C F:2 C:2 C G7:2 C:2 C F:2 C:2 C:2 G7:2 C', left: 'roots', sections: 'Part_1:4 Part_2:4',
  }),
  makeSong({
    id: 'twinkle', title: 'Twinkle, Twinkle, Little Star', bpm: 100, level: 2,
    right: 'C4/1 C4 G4/5 G4 | A4 A4 G4:2 | F4/4 F4 E4 E4 | D4 D4 C4:2 | G4 G4 F4 F4 | E4 E4 D4:2 | G4 G4 F4 F4 | E4 E4 D4:2 | ' +
      'C4 C4 G4 G4 | A4 A4 G4:2 | F4 F4 E4 E4 | D4 D4 C4:2',
    chords: 'C F:2 C:2 F:2 C:2 G:2 C:2 C:2 F:2 C:2 G:2 C:2 F:2 C:2 G:2 C F:2 C:2 F:2 C:2 G:2 C:2',
    left: 'roots', sections: 'Twinkle:4 Up_above:4 Like_a_diamond:4',
  }),
  makeSong({
    id: 'london-bridge', title: 'London Bridge', bpm: 104, level: 2,
    right: 'G4:1.5 A4:.5 G4 F4 | E4 F4 G4:2 | D4 E4 F4:2 | E4 F4 G4:2 | G4:1.5 A4:.5 G4 F4 | E4 F4 G4:2 | D4:2 G4:2 | E4 C4:3',
    chords: 'C C G C C C G:2 G7:2 C', left: 'roots', sections: 'Part_1:4 Part_2:4',
  }),
  makeSong({
    id: 'au-clair', title: 'Au Clair de la Lune', bpm: 100, level: 2,
    right: 'C4 C4 C4 D4 | E4:2 D4:2 | C4 E4 D4 D4 | C4:4 | C4 C4 C4 D4 | E4:2 D4:2 | C4 E4 D4 D4 | C4:4 | ' +
      'D4 D4 D4 D4 | A3:2 A3:2 | D4 C4 B3 A3 | G3:4 | C4 C4 C4 D4 | E4:2 D4:2 | C4 E4 D4 D4 | C4:4',
    chords: 'C C:2 G:2 C:2 G:2 C C C:2 G:2 C:2 G:2 C G Dm G G C C:2 G:2 C:2 G:2 C',
    left: 'roots', sections: 'Moonlight:4 Again:4 Middle:4 Ending:4',
  }),
  makeSong({
    id: 'yankee-doodle', title: 'Yankee Doodle', bpm: 116, level: 2,
    right: 'C4 C4 D4 E4 | C4 E4 D4 G3 | C4 C4 D4 E4 | C4:2 B3:2 | C4 C4 D4 E4 | F4 E4 D4 C4 | B3 G3 A3 B3 | C4:2 C4:2',
    chords: 'C C:2 G:2 C G C F:2 C:2 G C', left: 'roots', sections: 'Part_1:4 Part_2:4',
  }),
  makeSong({
    id: 'saints', title: 'When the Saints Go Marching In', bpm: 120, level: 2,
    right: 'R:1 C4/1 E4/3 F4/4 | G4/5:4 | R:1 C4 E4 F4 | G4:4 | R:1 C4 E4 F4 | G4:2 E4:2 | C4:2 E4:2 | D4:4 | ' +
      'R:1 E4 E4 D4 | C4:3 C4 | E4:2 G4:2 | G4 F4:3 | R:1 E4 F4 G4 | E4:2 C4:2 | D4:2 G3:2 | C4:4',
    chords: 'C C C C C C C G G C C F F C:2 G:2 C:2 G:2 C', left: 'roots', sections: 'Oh_when:4 The_saints:4 Oh_how:4 Ending:4',
  }),
  makeSong({
    id: 'row-your-boat', title: 'Row, Row, Row Your Boat', bpm: 168, beatsPerBar: 6, level: 2,
    right: 'C4:3 C4:3 | C4:2 D4:1 E4:3 | E4:2 D4:1 E4:2 F4:1 | G4:6 | C5 C5 C5 G4 G4 G4 | E4 E4 E4 C4 C4 C4 | G4:2 F4:1 E4:2 D4:1 | C4:6',
    chords: 'C C C C C C G7 C', left: 'roots', sections: 'Row:4 Merrily:4',
  }),
  makeSong({
    id: 'amazing-grace', title: 'Amazing Grace', composer: 'John Newton (words), traditional', bpm: 84, beatsPerBar: 3, level: 3,
    right: 'R:2 G3 | C4:2 E4:.5 C4:.5 | E4:2 D4 | C4:2 A3 | G3:2 G3 | C4:2 E4:.5 C4:.5 | E4:2 D4 | G4:3 | R:2 E4:.5 G4:.5 | ' +
      'G4:2 E4:.5 C4:.5 | E4:2 D4 | C4:2 A3 | G3:2 G3 | C4:2 E4:.5 C4:.5 | E4:2 D4 | C4:3',
    chords: '-:3 C C F C C G G G7 C C F C C G C', left: 'roots', sections: 'Amazing:8 Grace:8',
  }),
  makeSong({
    id: 'silent-night', title: 'Silent Night', composer: 'Franz Xaver Gruber', bpm: 76, beatsPerBar: 3, level: 3,
    right: 'G4:1.5 A4:.5 G4 | E4:3 | G4:1.5 A4:.5 G4 | E4:3 | D5:2 D5 | B4:3 | C5:2 C5 | G4:3 | A4:2 A4 | C5:1.5 B4:.5 A4 | G4:1.5 A4:.5 G4 | E4:3 | ' +
      'A4:2 A4 | C5:1.5 B4:.5 A4 | G4:1.5 A4:.5 G4 | E4:3 | D5:2 D5 | F5:1.5 D5:.5 B4 | C5:3 | E5:3 | C5:1.5 G4:.5 E4 | G4:1.5 F4:.5 D4 | C4:3',
    chords: 'C C C C G G C C F F C C F F C C G G C C C G7 C', left: 'roots', sections: 'Silent_night:4 All_is_calm:4 Round_yon:8 Sleep:7',
  }),
  makeSong({
    id: 'merry-christmas', title: 'We Wish You a Merry Christmas', bpm: 132, beatsPerBar: 3, level: 3,
    right: 'R:2 G3 | C4 C4:.5 D4:.5 C4:.5 B3:.5 | A3 A3 A3 | D4 D4:.5 E4:.5 D4:.5 C4:.5 | B3 G3 G3 | E4 E4:.5 F4:.5 E4:.5 D4:.5 | C4 A3 G3:.5 G3:.5 | A3 D4 B3 | C4:3',
    chords: '-:3 C F D7 G E7 Am F:2 G:1 C', left: 'roots', sections: 'Whole_song:9',
  }),
  makeSong({
    id: 'auld-lang-syne', title: 'Auld Lang Syne', bpm: 88, level: 3,
    right: 'R:3 G3 | C4:1.5 C4:.5 C4 E4 | D4:1.5 C4:.5 D4 E4 | C4:1.5 C4:.5 E4 G4 | A4:3 A4 | G4:1.5 E4:.5 E4 C4 | D4:1.5 C4:.5 D4 E4 | C4:1.5 A3:.5 A3 G3 | C4:4',
    chords: '- C G7 C F C G7 F:2 G:2 C', left: 'roots', sections: 'Whole_song:9',
  }),
  makeSong({
    id: 'greensleeves', title: 'Greensleeves', bpm: 96, beatsPerBar: 3, level: 3,
    right: 'R:2 A4 | C5:2 D5 | E5:1.5 F5:.5 E5 | D5:2 B4 | G4:1.5 A4:.5 B4 | C5:2 A4 | A4:1.5 G#4:.5 A4 | B4:2 G#4 | E4:2 A4 | ' +
      'C5:2 D5 | E5:1.5 F5:.5 E5 | D5:2 B4 | G4:1.5 A4:.5 B4 | C5:1.5 B4:.5 A4 | G#4:1.5 F#4:.5 G#4 | A4:3',
    chords: '-:3 Am C G Em Am E E E Am C G Em Am E Am', left: 'roots', sections: 'Alas:9 My_love:7',
  }),
  makeSong({
    id: 'minuet-in-g', title: 'Minuet in G', composer: 'Christian Petzold', bpm: 104, beatsPerBar: 3, key: 1, level: 3,
    right: 'D5 G4:.5 A4:.5 B4:.5 C5:.5 | D5 G4 G4 | E5 C5:.5 D5:.5 E5:.5 F#5:.5 | G5 G4 G4 | C5 D5:.5 C5:.5 B4:.5 A4:.5 | B4 C5:.5 B4:.5 A4:.5 G4:.5 | F#4 G4:.5 A4:.5 B4:.5 G4:.5 | A4:3 | ' +
      'D5 G4:.5 A4:.5 B4:.5 C5:.5 | D5 G4 G4 | E5 C5:.5 D5:.5 E5:.5 F#5:.5 | G5 G4 G4 | C5 D5:.5 C5:.5 B4:.5 A4:.5 | B4 C5:.5 B4:.5 A4:.5 G4:.5 | A4 B4:.5 A4:.5 G4:.5 F#4:.5 | G4:3',
    left: 'G3+B3:2 A3 | B3:3 | C4:3 | B3:3 | A3:3 | G3:3 | D4 B3 G3 | D4 D3 C4 | B3:2 A3 | G3:3 | C4:3 | B3:3 | A3:3 | G3:3 | D4:2 D3 | G3:2 G2',
    chords: 'G G C G Am G D D G G C G Am G D G', sections: 'Part_1:8 Part_2:8',
  }),
  makeSong({
    id: 'fur-elise', title: 'Für Elise', composer: 'Ludwig van Beethoven', bpm: 132, beatsPerBar: 3, level: 4,
    right: 'R:2 E5:.5 D#5:.5 | E5:.5 D#5:.5 E5:.5 B4:.5 D5:.5 C5:.5 | A4:.5 R:1 C4:.5 E4:.5 A4:.5 | B4:.5 R:1 E4:.5 G#4:.5 B4:.5 | C5:.5 R:1 E4:.5 E5:.5 D#5:.5 | ' +
      'E5:.5 D#5:.5 E5:.5 B4:.5 D5:.5 C5:.5 | A4:.5 R:1 C4:.5 E4:.5 A4:.5 | B4:.5 R:1 E4:.5 C5:.5 B4:.5 | A4:3',
    left: 'R:3 | R:3 | A2:.5 E3:.5 A3:.5 R:1.5 | E2:.5 E3:.5 G#3:.5 R:1.5 | A2:.5 E3:.5 A3:.5 R:1.5 | R:3 | A2:.5 E3:.5 A3:.5 R:1.5 | E2:.5 E3:.5 G#3:.5 R:1.5 | A2:.5 E3:.5 A3:.5 R:1.5',
    chords: '-:3 -:3 Am E Am -:3 Am E Am', sections: 'Opening:9',
  }),
  makeSong({
    id: 'mountain-king', title: 'In the Hall of the Mountain King', composer: 'Edvard Grieg', bpm: 100, level: 4,
    right: 'A3:.5 B3:.5 C4:.5 D4:.5 E4:.5 C4:.5 E4 | D#4:.5 B3:.5 D#4 D4:.5 A#3:.5 D4 | A3:.5 B3:.5 C4:.5 D4:.5 E4:.5 C4:.5 E4:.5 A4:.5 | G4:.5 E4:.5 C4:.5 E4:.5 G4:2 | ' +
      'A3:.5 B3:.5 C4:.5 D4:.5 E4:.5 C4:.5 E4 | D#4:.5 B3:.5 D#4 D4:.5 A#3:.5 D4 | A3:.5 B3:.5 C4:.5 D4:.5 E4:.5 C4:.5 E4:.5 A4:.5 | G4:.5 E4:.5 C4:.5 E4:.5 G4:2',
    left: 'A2:4 | B2:2 A#2:2 | A2:4 | E2:4 | A2:4 | B2:2 A#2:2 | A2:4 | E2:4',
    chords: 'Am B:2 Bb:2 Am Em Am B:2 Bb:2 Am Em', sections: 'Sneaking:4 Louder:4',
  }),
]

export const songById = (id: string) => {
  const s = SONGS.find((x) => x.id === id)
  if (!s) throw new Error(`No song ${id}`)
  return s
}

export const SONG_EMOJI: Record<string, string> = {
  'hot-cross-buns': '🥐', mary: '🐑', 'lightly-row': '🚣', 'ode-to-joy': '🎼', 'jingle-bells': '🔔', 'frere-jacques': '😴',
  'old-macdonald': '🐄', twinkle: '⭐', 'london-bridge': '🌉', 'au-clair': '🌙', 'yankee-doodle': '🎩', saints: '🎺',
  'row-your-boat': '🛶', 'amazing-grace': '🕊️', 'silent-night': '❄️', 'merry-christmas': '🎄', 'auld-lang-syne': '🥂',
  greensleeves: '🍃', 'minuet-in-g': '🎻', 'fur-elise': '🌹', 'mountain-king': '⛰️',
}

export const LEVEL_NAMES = ['', 'Beginner', 'Easy', 'Intermediate', 'Challenging']
