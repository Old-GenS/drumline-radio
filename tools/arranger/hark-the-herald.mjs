// Hark! The Herald Angels Sing (Felix Mendelssohn, 1840), arranged by Claude Opus 5.5 and SZ for the
// Orchestral style: tubular bells peal and the brass gives out the last line, the brass sings the
// first verse, the violins the second with a flute descant over its second half, the bells peal again
// and the music turns to A-flat, and strings and brass take the last verse together with the bells on
// the descant, broadening into the final "newborn King".
// Built as its own script so the descant, the peals and the key change are written out.
//   node tools/arranger/hark-the-herald.mjs [outDir]
import {
  chordBeats, chordRuns, chordTones, durationText, entryVelocity, FLATS, nearestPitch, noteName, outDir,
  R, saveSong, sectionBuilder, SHARPS, transposeBars, voiceLeader,
} from './lib.mjs';
import { ABOUT } from './about.mjs';

const out = outDir();
const BAR = 3840;
const BEAT = 960;

const TUNE = [
  'D4/4 G4/4 G4/4. F#4/8', 'G4/4 B4/4 B4/4 A4/4', 'D5/4 D5/4 D5/4. C5/8', 'B4/4 A4/4 B4/2',
  'D4/4 G4/4 G4/4. F#4/8', 'G4/4 B4/4 B4/4 A4/4', 'D5/4 A4/4 A4/4. F#4/8', 'F#4/4 E4/4 D4/2',
  'D5/4 D5/4 D5/4 G4/4', 'C5/4 B4/4 B4/4 A4/4', 'D5/4 D5/4 D5/4 G4/4', 'C5/4 B4/4 B4/4 A4/4',
  'E5/4. E5/8 E5/4 D5/4', 'C5/4 B4/4 C5/2', 'A4/4 B4/8 C5/8 D5/4. G4/8', 'G4/4 A4/4 B4/2',
  'E5/4. E5/8 E5/4 D5/4', 'C5/4 B4/4 C5/2', 'A4/4 B4/8 C5/8 D5/4. G4/8', 'G4/4 A4/4 G4/2',
];
// A chord a beat where the tune moves off it; the second line turns to D.
const HARMONY = [
  'G', 'G G G D', 'G G D7 D7', 'G D G G',
  'G', 'G G G D', 'D D A A', 'D A D D',
  'G', 'C G G D', 'G', 'C G G D',
  'C C Am G', 'C G C C', 'D D D G', 'G D G G',
  'C C Am G', 'C G C C', 'D D D G', 'G D G G',
];

// A descant over the second half of the verse (bars 9-20), above the tune.
const DESCANT = [
  'G5/2 B5/2', 'C6/4 B5/4 D6/4 A5/4', 'B5/2 D6/2', 'E6/4 D6/4 B5/4 A5/4',
  'G5/2 A5/4 B5/4', 'C6/4 D6/4 E6/2', 'F#5/2 A5/4 B5/4', 'B5/4 A5/4 G5/2',
  'E6/2 C6/4 D6/4', 'E6/4 D6/4 C6/2', 'D6/2 A5/4 B5/4', 'G5/4 F#5/4 G5/2',
];

// The bells' peal: down the scale of G.
const PEAL = ['G5/4 F#5/4 E5/4 D5/4', 'C5/4 B4/4 A4/4 G4/4'];
const PEAL_CH = ['G D Em D', 'C G D G'];

// ---------------------------------------------------------------- this song's parts

const sharp = (m) => noteName(m, SHARPS);
const flat = (m) => noteName(m, FLATS);
const UP = 1; // the last verse in A-flat
const nameFor = (shift) => (shift ? flat : sharp);
const up = (bars, shift) => transposeBars(bars, shift, nameFor(shift));
const beats = (bar, shift = 0) => chordBeats(bar, BAR, BEAT, shift);

// The low strings: the bass of each chord, held for as long as it lasts.
let lowPrev = 43;
const lowBar = (bar, shift = 0) => chordRuns(bar, BAR, shift).map(({ chord, ticks }) =>
  `${nameFor(shift)(lowPrev = nearestPitch(chord.bass, lowPrev, 36, 50))}${durationText(ticks)}`).join(' ');

// The string pad, voiced to move as little as it can (one voice-leader per key's spelling).
const padSharp = voiceLeader([55, 59, 62], 50, 66, sharp);
const padFlat = voiceLeader([56, 60, 63], 50, 66, flat);
const padBar = (bar, shift = 0, flats = shift !== 0) => chordRuns(bar, BAR, shift).map(({ chord, ticks }) =>
  `${(flats ? padFlat : padSharp)(chord)}${durationText(ticks)}`).join(' ');

// The harp, two eighths a beat up through the chord.
const harpBar = (bar, shift = 0) => beats(bar, shift).map((c, i) => {
  const t = chordTones(c, 55, 79);
  return [[0, 2], [1, 3], [2, 4], [3, 5]][i].map((k) => `${nameFor(shift)(t[k])}/8`).join(' ');
}).join(' ');

const TIMP = 'k/4 r/2.';
const TIMP2 = 'k/4 r/4 k/4 r/4';
const ROLL = (from, n = 16) => Array.from({ length: n }, (_, i) => `k/16:${from + i * 2}`).join(' ');

// ---------------------------------------------------------------- the arrangement

const KEYS = ['brass', 'violins', 'flute', 'bells', 'harp', 'pad', 'low', 'timpani'];
const { tracks, section, block, sections } = sectionBuilder(KEYS, {
  barTicks: BAR,
  label: (name, start, end) => `${name} (bars ${start}-${end})`,
});

section('Intro: the bells peal, the brass gives out the last line', 4, {
  bells: entryVelocity(84, [...PEAL, R, R]),
  brass: [R, R, ...entryVelocity(90, TUNE.slice(18))],
  pad: entryVelocity(50, [...PEAL_CH, ...HARMONY.slice(18)].map((b) => padBar(b))),
  low: entryVelocity(62, [...PEAL_CH, ...HARMONY.slice(18)].map((b) => lowBar(b))),
  timpani: ['v=70 k/2 r/2', 'k/2 r/2', 'v=60 ' + TIMP2, 'k/4 r/4 ' + ROLL(64, 8)],
});

section('Verse 1: brass', 20, {
  brass: entryVelocity(94, TUNE),
  pad: entryVelocity(54, HARMONY.map((b) => padBar(b))),
  low: entryVelocity(68, HARMONY.map((b) => lowBar(b))),
  timpani: entryVelocity(64, [...Array(19).fill(TIMP), 'k/4 r/4 k/8 k/8 k/4']),
});

section('Verse 2: violins, a flute descant', 20, {
  violins: entryVelocity(98, TUNE),
  flute: [...Array(8).fill(R), ...entryVelocity(74, DESCANT)],
  harp: entryVelocity(56, HARMONY.map((b) => harpBar(b))),
  pad: entryVelocity(54, HARMONY.map((b) => padBar(b))),
  low: entryVelocity(66, HARMONY.map((b) => lowBar(b))),
  timpani: [...Array(8).fill(R), ...entryVelocity(60, Array(12).fill(TIMP2))],
});

// The bells peal again, then E-flat 7 turns the music to A-flat.
section('Interlude: the bells, and the turn to A-flat', 4, {
  bells: entryVelocity(84, [...PEAL, R, R]),
  brass: [R, R, 'v=80 Eb4/4 G4/4 Bb4/4 Db5/4', 'Eb5/2 r/2'],
  pad: entryVelocity(52, [...PEAL_CH.map((b) => padBar(b)), padBar('Eb7', 0, true), padBar('Eb7', 0, true)]),
  low: entryVelocity(64, [...PEAL_CH.map((b) => lowBar(b)), 'Eb2/1', 'Eb2/1']),
  timpani: [R, 'v=60 k/2 r/2', 'v=60 ' + ROLL(60), 'v=90 ' + ROLL(90, 8) + ' r/2'],
});

section('Verse 3: strings and brass in A-flat, bells on the descant', 20, {
  violins: entryVelocity(100, up(TUNE, UP)),
  brass: entryVelocity(86, up(TUNE, UP)),
  bells: [...Array(8).fill(R), ...entryVelocity(76, up(DESCANT, UP))],
  harp: entryVelocity(62, HARMONY.map((b) => harpBar(b, UP))),
  pad: entryVelocity(60, HARMONY.map((b) => padBar(b, UP))),
  low: entryVelocity(74, HARMONY.map((b) => lowBar(b, UP))),
  timpani: ['v=96 [k cr]/4 r/4 k/4 r/4', ...entryVelocity(76, Array(7).fill(TIMP2)),
    'v=92 [k cr]/4 r/4 k/4 r/4', ...entryVelocity(80, Array(10).fill(TIMP2)), 'k/4 k/4 k/8 k/8 k/4'],
});

// The last line once more, broad, onto a held chord.
const CODA = up(['A4/4 B4/8 C5/8 D5/4. G4/8', 'G4/4 A4/4 G4/2~', 'G4/1'], UP);
const CODA_CH = ['D D D G', 'G D G G', 'G'];
section('Coda: the newborn King', 3, {
  violins: entryVelocity(98, CODA),
  brass: entryVelocity(90, CODA),
  bells: [R, R, 'v=80 ' + up(['G5/1'], UP)[0]],
  harp: [...entryVelocity(60, CODA_CH.slice(0, 2).map((b) => harpBar(b, UP))), 'v=64 Ab3/8 C4/8 Eb4/8 Ab4/8 C5/8 Eb5/8 Ab5/8 C6/8'],
  pad: entryVelocity(60, CODA_CH.map((b) => padBar(b, UP))),
  low: entryVelocity(74, CODA_CH.map((b) => lowBar(b, UP))),
  timpani: ['v=84 k/4 r/4 k/4 r/4', 'v=60 ' + ROLL(60), 'v=104 [k cr]/1'],
});

const total = tracks.brass.length;
const text = `# Hark! The Herald Angels Sing, arranged by Claude Opus 5.5 and SZ for the Orchestral style. Built by
# tools/arranger/hark-the-herald.mjs: bells and a brass introduction, the brass verse, the violins with
# a flute descant, then strings and brass in A-flat with the bells on the descant.
title: Hark! The Herald Angels Sing
composer: Felix Mendelssohn
arranger: Claude Opus 5.5 & SZ
about: ${ABOUT['hark-the-herald']}
year: 1840
source: public-domain
category: carols
key: G major
style: orchestral
tempo: 104
time: 4/4

@bars ${total - 2}-${total} tempo=104..72

track brass role=lead inst=brass vol=0.7
${block('brass')}

track violins role=lead inst=strings vol=1
${block('violins')}

track flute role=counter inst=woodwind vol=0.6 pan=0.2
${block('flute')}

track bells role=lead2 inst=tubular-bells vol=0.5 pan=0.3
${block('bells')}

track harp role=arp inst=harp vol=0.6 pan=-0.3
${block('harp')}

track pad role=pad inst=string-pad vol=0.6
${block('pad')}

track low role=bass inst=low-strings vol=0.35
${block('low')}

track timpani role=drums vol=0.45
${block('timpani')}
`;
saveSong(out, 'hark-the-herald.song', text);
console.log(`wrote ${out}/hark-the-herald.song (${total} bars: ${sections.map((s) => s.name.split(':')[0]).join(', ')})`);
