// Joy to the World (the tune Antioch, arranged by Lowell Mason in 1839), arranged by Claude Opus 5.5
// and SZ for the Orchestral style: tubular bells ring the falling scale alone, the brass sings the
// first verse, the strings the second with the cello echoing "and heaven and nature sing" as the
// hymn's lower voices do, the bells ring again and B-flat 7 lifts it to E-flat, where strings and brass
// take the last verse together, and its last line comes round once more, broad.
// Built as its own script so the echo, the key change and the ending are written out.
//   node tools/arranger/joy-to-the-world.mjs [outDir]
import {
  chordBeats, chordTones, entryVelocity, FLATS, heldBar, nearestPitch, noteName, outDir, R, rampHits,
  saveSong, sectionBuilder, SHARPS, transposeBars, voiceLeader,
} from 'toneweft/compose';
import { ABOUT } from './about.mjs';

const out = outDir();
const BAR = 3840;
const BEAT = 960;

const TUNE = [
  'D5/2 C#5/4. B4/8', 'A4/2. G4/4', 'F#4/2 E4/2', 'D4/2. A4/4', 'B4/2. B4/4', 'C#5/2. C#5/4', 'D5/2. D5/4',
  'D5/4 C#5/4 B4/4 A4/4', 'A4/4. G4/8 F#4/4 D5/4', 'D5/4 C#5/4 B4/4 A4/4', 'A4/4. G4/8 F#4/4 F#4/4',
  'F#4/4 F#4/4 F#4/4 F#4/8 G4/8', 'A4/2. G4/8 F#4/8', 'E4/4 E4/4 E4/4 E4/8 F#4/8', 'G4/2. F#4/8 E4/8',
  'D4/4 D5/2 B4/4', 'A4/4. G4/8 F#4/4 G4/4', 'F#4/2 E4/2', 'D4/1',
];
// A chord a beat where the tune moves through it.
const HARMONY = [
  'D D A A', 'D D D A7', 'D A', 'D', 'G', 'A', 'D',
  'D A G D', 'D A7 D D', 'D A G D', 'D A7 D D',
  'D', 'D', 'A', 'A7',
  'D D D G', 'D A7 D G', 'D A', 'D',
];

// The cello's echo of "and heaven and nature sing" (bars 13-14), as the lower voices sing it.
const ECHO = [...Array(12).fill(R), 'A3/4 A3/4 A3/4 A3/8 B3/8', 'C#4/2. B3/8 A3/8', ...Array(5).fill(R)];

// ---------------------------------------------------------------- this song's parts

const sharp = (m) => noteName(m, SHARPS);
const flat = (m) => noteName(m, FLATS);
const UP = 1; // the last verse in E-flat
const nameFor = (shift) => (shift ? flat : sharp);
const up = (bars, shift) => transposeBars(bars, shift, nameFor(shift));
const beats = (bar, shift = 0) => chordBeats(bar, BAR, BEAT, shift);

let lowPrev = 38;
const lowBar = (bar, shift = 0) => heldBar(bar, (c) => nameFor(shift)(lowPrev = nearestPitch(c.bass, lowPrev, 36, 50)), BAR, shift);

const padSharp = voiceLeader([54, 57, 62], 50, 66, sharp);
const padFlat = voiceLeader([55, 58, 63], 50, 66, flat);
const padBar = (bar, shift = 0, flats = shift !== 0) => heldBar(bar, flats ? padFlat : padSharp, BAR, shift);

const harpBar = (bar, shift = 0) => beats(bar, shift).map((c, i) => {
  const t = chordTones(c, 55, 79);
  return [[0, 2], [1, 3], [2, 4], [3, 1]][i].map((k) => `${nameFor(shift)(t[k])}/8`).join(' ');
}).join(' ');

const TIMP = 'k/4 r/4 k/4 r/4';
const ROLL = (from, n = 16) => rampHits('k', n, 16, from, 2);

// ---------------------------------------------------------------- the arrangement

const KEYS = ['brass', 'strings', 'bells', 'cello', 'harp', 'pad', 'low', 'timpani'];
const { tracks, section, block, sections, startOf } = sectionBuilder(KEYS, {
  barTicks: BAR,
  label: (name, start, end) => `${name} (bars ${start}-${end})`,
});

section('Intro: the bells ring the falling scale', 4, {
  bells: entryVelocity(84, TUNE.slice(0, 4)),
  timpani: [R, R, R, 'v=70 r/2. k/4'],
});

section('Verse 1: brass', 19, {
  brass: entryVelocity(94, TUNE),
  pad: entryVelocity(54, HARMONY.map((b) => padBar(b))),
  low: entryVelocity(66, HARMONY.map((b) => lowBar(b))),
  timpani: entryVelocity(62, [...Array(18).fill('k/4 r/2.'), 'k/4 r/4 k/8 k/8 k/4']),
});

section('Verse 2: strings, the cello echoing', 19, {
  strings: entryVelocity(98, TUNE),
  cello: entryVelocity(76, ECHO),
  harp: entryVelocity(56, HARMONY.map((b) => harpBar(b))),
  pad: entryVelocity(54, HARMONY.map((b) => padBar(b))),
  low: entryVelocity(64, HARMONY.map((b) => lowBar(b))),
  timpani: [...Array(11).fill(R), ...entryVelocity(60, Array(8).fill(TIMP))],
});

// The bells again, then B-flat 7 turns the music to E-flat.
section('Interlude: the bells, and the turn to E-flat', 4, {
  bells: entryVelocity(84, [...TUNE.slice(0, 2), R, R]),
  brass: [R, R, 'v=82 Bb3/4 D4/4 F4/4 Ab4/4', 'Bb4/2. r/4'],
  pad: entryVelocity(52, [padBar(HARMONY[0]), padBar(HARMONY[1]), padBar('Bb7', 0, true), padBar('Bb7', 0, true)]),
  low: entryVelocity(64, ['D2/1', 'D2/1', 'Bb1/1', 'Bb1/1']),
  timpani: [R, 'v=60 k/2 r/2', 'v=60 ' + ROLL(60), 'v=90 ' + ROLL(90, 8) + ' r/2'],
});

section('Verse 3: strings and brass in E-flat', 19, {
  strings: entryVelocity(100, up(TUNE, UP)),
  brass: entryVelocity(86, up(TUNE, UP)),
  bells: entryVelocity(70, [...up(TUNE.slice(0, 4), UP), ...Array(15).fill(R)]),
  cello: entryVelocity(80, up(ECHO, UP)),
  harp: entryVelocity(62, HARMONY.map((b) => harpBar(b, UP))),
  pad: entryVelocity(60, HARMONY.map((b) => padBar(b, UP))),
  low: entryVelocity(74, HARMONY.map((b) => lowBar(b, UP))),
  timpani: ['v=96 [k cr]/4 r/4 k/4 r/4', ...entryVelocity(76, Array(10).fill(TIMP)),
    'v=90 [k cr]/4 r/4 k/4 r/4', ...entryVelocity(80, Array(6).fill(TIMP)), 'k/4 k/4 k/8 k/8 k/4'],
});

// The last line once more, broad, onto a held chord.
const CODA = up([TUNE[15], TUNE[16], TUNE[17], 'D4/1'], UP);
const CODA_CH = HARMONY.slice(15);
section('Coda: the wonders of his love', 4, {
  strings: entryVelocity(98, CODA),
  brass: entryVelocity(90, CODA),
  bells: [R, R, R, 'v=80 ' + up(['D5/1'], UP)[0]],
  harp: [...entryVelocity(60, CODA_CH.slice(0, 3).map((b) => harpBar(b, UP))), 'v=64 Eb3/8 G3/8 Bb3/8 Eb4/8 G4/8 Bb4/8 Eb5/8 G5/8'],
  pad: entryVelocity(60, CODA_CH.map((b) => padBar(b, UP))),
  low: entryVelocity(74, CODA_CH.map((b) => lowBar(b, UP))),
  timpani: ['v=84 k/4 r/4 k/4 r/4', 'k/4 r/4 k/4 r/4', 'v=60 ' + ROLL(60), 'v=104 [k cr]/1'],
});

const total = tracks.brass.length;

// The eighth-note G that passes between F-sharp and A in bars 12 and 13 brushes the D chord's F-sharp.
const ok = [['Verse 1', 'brass', 'G4'], ['Verse 2', 'strings', 'G4'], ['Verse 3', 'brass', 'Ab4'], ['Verse 3', 'strings', 'Ab4']]
  .flatMap(([name, track, note]) => [11, 12].map((b) => `# ok @${startOf(name) + b} ${track} ${note}: a passing eighth in the tune, as Mason wrote it`)).join('\n');
const text = `# Joy to the World, arranged by Claude Opus 5.5 and SZ for the Orchestral style. Built by
# tools/arranger/joy-to-the-world.mjs: bells alone, the brass verse, the strings with the cello's echo,
# then strings and brass in E-flat and the last line once more.
title: Joy to the World
composer: Traditional, arr. Lowell Mason
arranger: Claude Opus 5.5 & SZ
about: ${ABOUT['joy-to-the-world']}
year: 1839
source: public-domain
category: carols
key: D major
style: orchestral
tempo: 100
time: 4/4

@bars ${total - 3}-${total} tempo=100..72
${ok}

track brass role=lead inst=brass vol=0.7
${block('brass')}

track strings role=lead inst=strings vol=1
${block('strings')}

track bells role=lead2 inst=tubular-bells vol=0.5 pan=0.3
${block('bells')}

track cello role=counter inst=bank:cello vol=0.8 pan=-0.2
${block('cello')}

track harp role=arp inst=harp vol=0.6 pan=-0.3
${block('harp')}

track pad role=pad inst=string-pad vol=0.6
${block('pad')}

track low role=bass inst=low-strings vol=0.35
${block('low')}

track timpani role=drums vol=0.45
${block('timpani')}
`;
saveSong(out, 'joy-to-the-world.song', text);
console.log(`wrote ${out}/joy-to-the-world.song (${total} bars: ${sections.map((s) => s.name.split(':')[0]).join(', ')})`);
