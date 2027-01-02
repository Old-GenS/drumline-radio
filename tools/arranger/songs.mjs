// The classics built by the arranger. Each recipe is a melody, chords, and the song's own intro,
// bass line, and drum groove. Writes .song files to <outDir> (default: src/songs).
//   node tools/arranger/songs.mjs [outDir] [song-id ...]
// The carols, Für Elise, Greensleeves, Mountain King, Swan Lake, and the originals have their own
// scripts; Valkyries is hand-written.
import { arrange, arrangeForm, head } from 'toneweft/compose';
import { ABOUT } from './about.mjs';

const [out = 'src/songs', ...only] = process.argv.slice(2);
let written = 0;
const A = (spec) => {
  const id = spec.file.replace(/\.song$/, '');
  if (only.length && !only.includes(id)) return;
  if (!ABOUT[id]) throw new Error(`${id}: no story in about.mjs`);
  (spec.form ? arrangeForm : arrange)(out, { ...spec, head: spec.head.replace(/^(arranger: .*)$/m, `$1\nabout: ${ABOUT[id]}`) });
  written += 1;
};

// ---------------- Classics ----------------
A({
  file: 'korobeiniki.song', style: 'chiptune', time: [4, 4], tempo: 144, passes: 3, keyUp: 1,
  intro: { type: 'tease', tease: [0, 1] }, bass: 'oompah', drums: 'polka',
  head: head('Korobeiniki (Tetris tune)', 'Traditional (Russian)', '1861', 'A minor', 'A folk-dance oom-pah under the tune, teased on the arp first.', 'classics'),
  melody: [
    'E5/4 B4/8 C5/8 D5/4 C5/8 B4/8', 'A4/4 A4/8 C5/8 E5/4 D5/8 C5/8', 'B4/4. C5/8 D5/4 E5/4', 'C5/4 A4/4 A4/2',
    'r/8 D5/4 F5/8 A5/4 G5/8 F5/8', 'E5/4. C5/8 E5/4 D5/8 C5/8', 'B4/4 B4/8 C5/8 D5/4 E5/4', 'C5/4 A4/4 A4/2',
    'E5/4 B4/8 C5/8 D5/4 C5/8 B4/8', 'A4/4 A4/8 C5/8 E5/4 D5/8 C5/8', 'B4/4. C5/8 D5/4 E5/4', 'C5/4 A4/4 A4/2',
    'r/8 D5/4 F5/8 A5/4 G5/8 F5/8', 'E5/4. C5/8 E5/4 D5/8 C5/8', 'B4/4 B4/8 C5/8 D5/4 E5/4', 'C5/4 A4/4 A4/2',
    'E5/2 C5/2', 'D5/2 B4/2', 'C5/2 A4/2', 'G#4/2 B4/2', 'E5/2 C5/2', 'D5/2 B4/2', 'C5/4 E5/4 A5/2', 'G#5/1',
  ],
  chords: ['E Am', 'Am', 'E', 'Am', 'Dm', 'C', 'E', 'Am', 'E Am', 'Am', 'E', 'Am', 'Dm', 'C', 'E', 'Am',
    'Am', 'E', 'Am', 'E', 'Am', 'E', 'Am', 'E'],
  final: 'A5/1', finalChord: 'Am',
});

A({
  file: 'ode-to-joy.song', style: 'orchestral', time: [4, 4], tempo: 112, passes: 3, keyUp: 2, hidden: true,
  intro: { type: 'pad', bars: 2 }, bass: 'walk', drums: 'orch',
  head: head('Ode to Joy', 'Ludwig van Beethoven', '1824', 'D major', 'A string swell, then a walking bass under the tune; up a step at the end.', 'classics'),
  melody: [
    'F#5/4 F#5/4 G5/4 A5/4', 'A5/4 G5/4 F#5/4 E5/4', 'D5/4 D5/4 E5/4 F#5/4', 'F#5/4. E5/8 E5/2',
    'F#5/4 F#5/4 G5/4 A5/4', 'A5/4 G5/4 F#5/4 E5/4', 'D5/4 D5/4 E5/4 F#5/4', 'E5/4. D5/8 D5/2',
    'E5/4 E5/4 F#5/4 D5/4', 'E5/4 F#5/8 G5/8 F#5/4 D5/4', 'E5/4 F#5/8 G5/8 F#5/4 E5/4', 'D5/4 E5/4 A4/2',
    'F#5/4 F#5/4 G5/4 A5/4', 'A5/4 G5/4 F#5/4 E5/4', 'D5/4 D5/4 E5/4 F#5/4', 'E5/4. D5/8 D5/2',
  ],
  chords: ['D', 'A', 'D', 'A', 'D', 'A', 'D', 'A D', 'A', 'D', 'A', 'D A', 'D', 'A', 'D', 'A D'],
});

A({
  file: 'can-can.song', style: 'chiptune', time: [2, 4], tempo: 152, passes: 4, keyUp: 2, hidden: true,
  intro: { type: 'drums', bars: 2 }, bass: 'gallop', drums: 'march',
  head: head('Can-Can', 'Jacques Offenbach', '1858', 'C major', 'A snare roll-in, a galloping bass, four times round.', 'classics'),
  melody: [
    'C5/4 C5/4', 'D5/8 F5/8 E5/8 D5/8', 'G5/4 G5/4', 'G5/8 A5/8 E5/8 F5/8', 'D5/4 D5/4', 'D5/8 F5/8 E5/8 D5/8',
    'C5/8 C6/8 B5/8 A5/8', 'G5/8 F5/8 E5/8 D5/8',
    'C5/4 C5/4', 'D5/8 F5/8 E5/8 D5/8', 'G5/4 G5/4', 'G5/8 A5/8 E5/8 F5/8', 'D5/4 D5/4', 'D5/8 F5/8 E5/8 D5/8',
    'C5/8 G5/8 D5/8 E5/8', 'C5/4 r/4',
  ],
  chords: ['C', 'G7', 'C', 'C', 'G7', 'G7', 'C', 'G7', 'C', 'G7', 'C', 'C', 'G7', 'G7', 'C G7', 'C'],
});

A({
  file: 'canon-in-d.song', style: 'orchestral', time: [4, 4], tempo: 70, passes: 4, keyUp: 0,
  intro: { type: 'bassriff', bars: 4 }, bass: 'held', drums: 'canon',
  head: head('Canon in D', 'Johann Pachelbel', 'around 1680', 'D major', 'The ground bass alone, then the canon lines build over it.', 'classics'),
  melody: [
    'F#5/2 E5/2', 'D5/2 C#5/2', 'B4/2 A4/2', 'B4/2 C#5/2',
    'D4/4 F#4/4 A4/4 G4/4', 'F#4/4 D4/4 F#4/4 E4/4', 'D4/4 B3/4 D4/4 A4/4', 'G4/4 B4/4 A4/4 G4/4',
    'D5/8 F#5/8 A5/8 F#5/8 C#5/8 E5/8 A5/8 E5/8', 'B4/8 D5/8 F#5/8 D5/8 A4/8 C#5/8 F#5/8 C#5/8',
    'B4/8 D5/8 G5/8 D5/8 A4/8 D5/8 F#5/8 D5/8', 'B4/8 D5/8 G5/8 D5/8 C#5/8 E5/8 A5/8 E5/8',
  ],
  chords: ['D A', 'Bm F#m', 'G D', 'G A', 'D A', 'Bm F#m', 'G D', 'G A', 'D A', 'Bm F#m', 'G D', 'G A'],
  final: 'F#5/1', finalChord: 'D', ramp: [70, 56],
});

A({
  file: 'eine-kleine-nachtmusik.song', style: 'techno', time: [4, 4], tempo: 128, passes: 3, keyUp: 2, hidden: true,
  intro: { type: 'drums', bars: 4 }, bass: 'pulse16', drums: 'disco',
  head: head('Eine kleine Nachtmusik', 'Wolfgang Amadeus Mozart', '1787', 'G major', 'Four bars of open hats, then Mozart over a pulsing bass.', 'classics'),
  melody: [
    'G4/4 r/8 D4/8 G4/4 r/8 D4/8', 'G4/8 D4/8 G4/8 B4/8 D5/4 r/4', 'C5/4 r/8 A4/8 C5/4 r/8 A4/8', 'C5/8 A4/8 F#4/8 A4/8 D4/4 r/4',
    'G4/4 G4/4 G4/8 B4/8 A4/8 G4/8', 'G4/4 F#4/4 F#4/8 A4/8 C5/8 F#4/8', 'A4/4 G4/4 G4/8 B4/8 A4/8 G4/8', 'G4/4 F#4/4 G4/2',
  ],
  chords: ['G', 'G', 'D', 'D', 'G', 'D', 'G', 'D G'],
});

A({
  file: 'when-the-saints.song', style: 'synthwave', time: [4, 4], tempo: 120, passes: 3, keyUp: 2, hidden: true,
  intro: { type: 'drums', bars: 2 }, bass: 'walk', drums: 'march',
  head: head('When the Saints Go Marching In', 'Traditional', 'traditional', 'C major', 'A marching snare, a walking bass, the last chorus up a step.', 'classics'),
  melody: [
    'r/4 C5/4 E5/4 F5/4', 'G5/1', 'r/4 C5/4 E5/4 F5/4', 'G5/1', 'r/4 C5/4 E5/4 F5/4', 'G5/2 E5/2', 'C5/2 E5/2', 'D5/1',
    'r/4 E5/4 E5/4 D5/4', 'C5/2. C5/4', 'E5/2 G5/2', 'G5/4 F5/2.', 'r/4 E5/4 F5/4 G5/4', 'E5/2 C5/2', 'D5/1', 'C5/1',
  ],
  chords: ['C', 'C', 'C', 'C', 'C', 'C', 'C', 'G', 'C', 'C', 'C7', 'F', 'C', 'C', 'G7', 'C'],
});

// ---------------- Carols ----------------
console.log(`${written} songs written to ${out}`);
