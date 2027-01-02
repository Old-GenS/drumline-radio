// God Rest Ye Merry Gentlemen (traditional English), arranged by Claude Opus 5.5 and SZ for the
// Orchestral style: low strings pulse on the off-beats under timpani, the oboe sings the first verse,
// the violins the second over a cello counter-line and harp, a flute interlude in the same key leads to
// a brass call, the brass and strings take the last verse, and "comfort and joy" is sung once more,
// slowing onto an E-major chord.
// Built as its own script so the counter-line, the interlude and the ending are written out.
//   node tools/arranger/god-rest-ye.mjs [outDir]
import {
  chordBeats, chordRuns, chordTones, durationText, entryVelocity, nearestPitch, noteName, outDir, R,
  saveSong, sectionBuilder, SHARPS, voiceLeader,
} from 'toneweft/compose';
import { ABOUT } from './about.mjs';

const out = outDir();
const BAR = 3840;
const BEAT = 960;

// The tune starts on its pickup, "God"; bar 4 ends with the pickup to the second line, bar 8 with
// the pickup to "Remember".
const PICKUP = 'r/2. E4/4';
const TUNE = [
  'E4/4 B4/4 B4/4 A4/4', 'G4/4 F#4/4 E4/4 D4/4', 'E4/4 F#4/4 G4/4 A4/4', 'B4/2. E4/4',
  'E4/4 B4/4 B4/4 A4/4', 'G4/4 F#4/4 E4/4 D4/4', 'E4/4 F#4/4 G4/4 A4/4', 'B4/2. B4/4',
  'C5/4 A4/4 B4/4 C5/4', 'D5/4 E5/4 B4/4 A4/4', 'G4/4 E4/4 F#4/4 G4/4', 'A4/2 G4/4 A4/4',
  'B4/2 C5/4 B4/4', 'B4/4 A4/4 G4/4 F#4/4', 'E4/2 G4/8 F#4/8 E4/4', 'A4/2 G4/4 A4/4',
  'B4/4 C5/4 D5/4 E5/4', 'B4/4 A4/4 G4/4 F#4/4', 'E4/1',
];
const LINK = 'E4/2. E4/4';
// A chord a beat where the tune steps off it.
const HARMONY = [
  'Em', 'Em Bm Em D', 'Em D Em D', 'B B B Em',
  'Em', 'Em Bm Em D', 'Em D Em D', 'B',
  'Am Am G Am', 'G', 'Em Em D Em', 'D D C D',
  'G G Am G', 'Em D Em B', 'Em', 'D D C D',
  'G Am G C', 'Em D Em B7', 'Em',
];

// The cello's counter-line for verse 2, against the tune's motion.
const COUNTER = [
  'G3/2 B3/2', 'B3/4 D4/4 B3/4 A3/4', 'G3/4 F#3/4 E3/4 F#3/4', 'D#3/2. G3/4',
  'B3/2 G3/2', 'B3/4 D4/4 B3/4 A3/4', 'G3/4 F#3/4 E3/4 F#3/4', 'D#3/2 F#3/2',
  'E3/4 C3/4 D3/4 E3/4', 'D3/2 G3/2', 'B3/4 G3/4 A3/4 B3/4', 'F#3/2 E3/4 F#3/4',
  'D4/2 C4/4 D4/4', 'E3/4 F#3/4 G3/4 D#3/4', 'G3/2 B3/2', 'A3/2 G3/4 F#3/4',
  'G3/4 A3/4 B3/4 C4/4', 'G3/4 F#3/4 E3/4 D#3/4', 'E3/1',
];

// The flute's interlude: a new line over the carol's chords, ending on the dominant.
const INTERLUDE = [
  'B5/4 G5/8 A5/8 B5/4 E6/4', 'E6/4 C6/4 G5/2', 'A5/4 F#5/8 G5/8 A5/4 D6/4', 'B5/4 A5/8 F#5/8 D#5/2',
  'E5/4 G5/8 B5/8 E6/4 B5/4', 'E6/4 C6/4 G5/2', 'F#5/4 A5/4 B5/4 D#6/4', 'B5/2. r/4',
];
const INTERLUDE_CH = ['Em', 'C', 'D', 'B7', 'Em', 'C', 'B7', 'B7 B7 B7 Em'];

// The ending: "O tidings of comfort and joy" again, broadening onto E major.
const CODA = ['A4/2 G4/4 A4/4', 'B4/4 C5/4 D5/4 E5/4', 'B4/4 A4/4 G4/4 F#4/4', 'E4/1~', 'E4/1'];
const CODA_CH = ['D D C D', 'G Am G C', 'Em D Em B7', 'E', 'E'];

// ---------------------------------------------------------------- this song's parts

const nm = (m) => noteName(m, SHARPS);
const beats = (bar) => chordBeats(bar, BAR, BEAT);

// The low strings on the off-beats, each on its beat's bass note.
let lowPrev = 40;
const offbeats = (bar) => beats(bar).map((c) => `r/8 ${nm(lowPrev = nearestPitch(c.bass, lowPrev, 36, 50))}/8`).join(' ');
// The same low strings held, for the slow ending.
const heldLow = (bar) => chordRuns(bar, BAR).map(({ chord, ticks }) =>
  `${nm(lowPrev = nearestPitch(chord.bass, lowPrev, 36, 50))}${durationText(ticks)}`).join(' ');

// The harp: up through each beat's chord in eighths.
const harpBar = (bar) => beats(bar).map((c, i) => {
  const t = chordTones(c, 52, 76);
  return [[0, 2], [1, 3], [2, 4], [3, 1]][i].map((k) => `${nm(t[k])}/8`).join(' ');
}).join(' ');

const padChord = voiceLeader([52, 55, 59], 47, 64, nm);
const padBar = (bar) => chordRuns(bar, BAR).map(({ chord, ticks }) => `${padChord(chord)}${durationText(ticks)}`).join(' ');

const TIMP_LIGHT = 'k/4 r/4 k/4 r/4';
const TIMP_MARCH = 'k/4 r/8 k/8 k/4 k/4';
const ROLL = (from) => Array.from({ length: 16 }, (_, i) => `k/16:${from + i * 2}`).join(' ');

// ---------------------------------------------------------------- the arrangement

const KEYS = ['oboe', 'violins', 'brass', 'flute', 'cello', 'harp', 'pad', 'low', 'timpani'];
const { tracks, section, block, sections } = sectionBuilder(KEYS, {
  barTicks: BAR,
  label: (name, start, end) => `${name} (bars ${start}-${end})`,
});

section('Intro: low strings on the off-beats, timpani', 4, {
  low: entryVelocity(70, ['Em', 'Em', 'Em', 'B'].map(offbeats)),
  timpani: [R, 'v=60 ' + TIMP_LIGHT, TIMP_LIGHT, TIMP_LIGHT],
  oboe: [R, R, R, 'v=84 ' + PICKUP],
});

section('Verse 1: oboe', 19, {
  oboe: entryVelocity(86, [...TUNE.slice(0, 18), LINK]),
  low: entryVelocity(70, HARMONY.map(offbeats)),
  pad: entryVelocity(58, HARMONY.map(padBar)),
  timpani: entryVelocity(60, Array(19).fill(TIMP_LIGHT)),
});

section('Verse 2: violins over a cello counter-line and harp', 19, {
  violins: entryVelocity(96, TUNE),
  cello: entryVelocity(64, COUNTER),
  harp: entryVelocity(56, HARMONY.map(harpBar)),
  low: entryVelocity(56, HARMONY.map(offbeats)),
  pad: entryVelocity(48, HARMONY.map(padBar)),
  timpani: [...Array(8).fill(R), ...entryVelocity(62, Array(11).fill(TIMP_LIGHT))],
});

section('Interlude: flute, then a brass call', 8, {
  flute: entryVelocity(82, INTERLUDE),
  pad: entryVelocity(50, INTERLUDE_CH.map(padBar)),
  low: entryVelocity(64, INTERLUDE_CH.map(offbeats)),
  brass: [...Array(7).fill(R), 'v=96 ' + PICKUP],
  timpani: [R, R, R, R, 'v=58 ' + TIMP_LIGHT, TIMP_LIGHT, 'v=60 ' + ROLL(60), 'v=84 ' + ROLL(84).split(' ').slice(0, 12).join(' ') + ' r/4'],
});

section('Verse 3: brass and violins', 19, {
  brass: entryVelocity(100, [...TUNE.slice(0, 18), TUNE[14]]),
  violins: entryVelocity(86, [...TUNE.slice(0, 18), TUNE[14]].map((b) => b.replace(/(\d)\//g, (m, o) => `${Number(o) + 1}/`))),
  cello: entryVelocity(72, COUNTER),
  harp: entryVelocity(60, HARMONY.map(harpBar)),
  low: entryVelocity(74, HARMONY.map(offbeats)),
  pad: entryVelocity(54, HARMONY.map(padBar)),
  timpani: ['v=96 [k cr]/4 r/8 k/8 k/4 k/4', ...entryVelocity(78, Array(7).fill(TIMP_MARCH)),
    'v=92 [k cr]/4 r/8 k/8 k/4 k/4', ...entryVelocity(80, Array(9).fill(TIMP_MARCH)), 'k/4 r/4 k/8 k/8 k/4'],
});

section('Coda: comfort and joy, onto E major', 5, {
  brass: entryVelocity(92, CODA),
  violins: entryVelocity(84, CODA.map((b) => b.replace(/(\d)\//g, (m, o) => `${Number(o) + 1}/`))),
  cello: entryVelocity(70, ['F#3/2 E3/4 F#3/4', 'G3/4 A3/4 B3/4 C4/4', 'G3/4 F#3/4 E3/4 D#3/4', 'G#3/1~', 'G#3/1']),
  pad: entryVelocity(54, CODA_CH.map(padBar)),
  low: entryVelocity(72, CODA_CH.map(heldLow)),
  timpani: ['v=80 k/4 r/4 k/4 r/4', 'k/4 r/4 k/4 r/4', 'k/4 k/4 k/4 k/4', 'v=60 ' + ROLL(60), 'v=100 [k cr]/1'],
});

const total = tracks.oboe.length;
const text = `# God Rest Ye Merry Gentlemen, arranged by Claude Opus 5.5 and SZ for the Orchestral style. Built
# by tools/arranger/god-rest-ye.mjs: oboe over off-beat low strings, the violins with a cello
# counter-line, a flute interlude, brass and violins, and a last "comfort and joy" onto E major.
title: God Rest Ye Merry Gentlemen
composer: Traditional (English)
arranger: Claude Opus 5.5 & SZ
about: ${ABOUT['god-rest-ye']}
year: traditional
source: public-domain
category: carols
key: E minor
style: orchestral
tempo: 112
time: 4/4

@bars ${total - 3}-${total} tempo=112..76

track oboe role=lead inst=oboe vol=0.7
${block('oboe')}

track violins role=lead inst=strings vol=1
${block('violins')}

track brass role=lead inst=brass vol=0.7
${block('brass')}

track flute role=lead inst=woodwind vol=0.7 pan=0.15
${block('flute')}

track cello role=counter inst=bank:cello vol=0.8 pan=-0.2
${block('cello')}

track harp role=arp inst=harp vol=0.6 pan=-0.3
${block('harp')}

track pad role=pad inst=string-pad vol=0.6
${block('pad')}

track low role=bass inst=low-strings vol=0.4
${block('low')}

track timpani role=drums vol=0.45
${block('timpani')}
`;
saveSong(out, 'god-rest-ye.song', text);
console.log(`wrote ${out}/god-rest-ye.song (${total} bars: ${sections.map((s) => s.name.split(':')[0]).join(', ')})`);
