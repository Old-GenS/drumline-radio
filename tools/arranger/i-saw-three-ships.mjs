// I Saw Three Ships (traditional English), arranged by Claude and SZ for the Alt rock style as a
// folk-rock shanty in G major. The ships are three voices that sail in one at a time: a clean guitar,
// then a flute, then a shimmering guitar low down. The tune is only eight bars, so between verses the
// band kicks into a jig strain of its own in E minor; a quiet verse leaves the flute over picked
// strings, a stomp breaks it down to boots, claps and one low guitar, and a fuzz guitar brings
// everybody home a step up.
// Built as its own script: the tune, the two other voices and the jig are written out on an
// eighth-note grid, and the strum, picking and bass follow the chords.
//   node tools/arranger/i-saw-three-ships.mjs [outDir]
import {
  chordRuns, chordTones, drumGrid, gridBars, nearestPitch, noteName, outDir, R, saveSong,
  sectionBuilder, SHARPS, times, transposeBars,
} from 'toneweft/compose';
import { ABOUT } from './about.mjs';

const out = outDir();
const EIGHTH = 480;
const BAR = 6 * EIGHTH;
const nm = (m) => noteName(m, SHARPS);
const OCT = 12; // the electric and acoustic guitars sound an octave below what is written
const UP = 2; // the last verses are in A

// The eighth at the end of each verse is the next one's pickup ("I").
const TUNE = [
  'G4*2 G4 A4*2 B4', 'D5*2 B4 A4*2 C5', 'B4*2 G4 G4*2 B4', 'A4*2 F#4 D4*2 D4',
  'G4*2 G4 A4*2 B4', 'D5*2 B4 A4*2 C5', 'B4*2 G4 G4 A4 B4', 'A4*3 G4*2 D4',
];
const PICKUP = 'r*3 r*2 D4';
const last = (bars) => [...bars.slice(0, 7), 'A4*3 G4*3'];
const CH = ['G', 'G D', 'G', 'D', 'G', 'G D', 'G Em', 'D G'];
// The second ship sails close under the tune, the third keeps to long notes below them both.
const SECOND = [
  'D4*2 D4 F#4*2 G4', 'B4*2 G4 F#4*2 A4', 'G4*2 D4 D4*2 G4', 'F#4*2 D4 A3*3',
  'D4*2 D4 F#4*2 G4', 'B4*2 G4 F#4*2 A4', 'G4*2 D4 E4 F#4 G4', 'F#4*3 D4*3',
];
const THIRD = ['G3*3 D4*3', 'G3*3 D4*3', 'B3*3 G3*3', 'D4*3 A3*3', 'G3*3 D4*3', 'G3*3 D4*3', 'B3*3 E4*3', 'D4*3 B3*3'];

// The band's own strain, a jig in E minor that turns back to G.
const JIG = [
  'E5*2 B4 G4*2 B4', 'A4 B4 A4 F#4*2 D4', 'E4 F#4 G4 C5*2 B4', 'A4 G4 F#4 D4*3',
  'E5*2 B4 G4*2 B4', 'D5*2 A4 F#4*2 A4', 'G4 A4 B4 C5 B4 A4', 'B4*2 G4 E4*3',
];
const JIG_TURN = [...JIG.slice(0, 6), 'G4 A4 B4 C5*2 E5', 'D5*2 A4 F#4*2 D4'];
const JIG_CH = ['Em', 'D', 'C', 'D', 'Em', 'D', 'C D', 'Em'];
const JIG_TURN_CH = [...JIG_CH.slice(0, 6), 'C', 'D'];

// A jig rolls: the first of each three leads, the third pushes on, the middle one hides.
const ROLL = [10, -6, 1, 6, -6, 2];
const jig = (level, late = 0) => (i) => ({ at, units }) => ({
  vel: level + ROLL[Math.floor(at)] + (units >= 3 ? 3 : 0) + (i % 8 === 1 || i % 8 === 5 ? 3 : 0),
  off: at === 0 || at === 3 ? late : 0,
});
const play = (bars, level, by = 0, late = 0) => transposeBars(gridBars(bars, EIGHTH, jig(level, late)), by, nm);

// The strum: down on each beat, a brushed up-stroke on the third eighth.
const strum = (bars, level, key = 0) => bars.map((bar) => chordRuns(bar, BAR, key).map(({ chord, ticks }) => {
  const low = nearestPitch(chord.pc, 57, 52, 63);
  const v = `[${chordTones(chord, low, low + 16).slice(0, 4).map(nm).join(' ')}]`;
  return times(ticks / (3 * EIGHTH), (i) => `${v}/4:${level + (i ? 0 : 6)} ${v}/8':${level - 12}`).join(' ');
}).join(' '));
const picking = (bars, level) => bars.map((bar) => chordRuns(bar, BAR).map(({ chord, ticks }) => {
  const t = chordTones(chord, 55, 81);
  return [0, 2, 3, 4, 3, 2].slice(0, ticks / EIGHTH).map((k, i) => `${nm(t[k])}/8:${level + (i % 3 ? -4 : 6)}`).join(' ');
}).join(' '));
// The bass bounces root and fifth, with a push into the next bar.
const bass = (bars, level, key = 0) => bars.map((bar) => {
  const runs = chordRuns(bar, BAR, key);
  const root = (c) => nearestPitch(c.pc, 38, 33, 45);
  const a = root(runs[0].chord);
  const b = runs[1] ? root(runs[1].chord) : a + 7;
  return `${nm(a)}/4:${level + 5} ${nm(a)}/8:${level - 8} ${nm(b)}/4:${level} ${nm(runs[1] ? b : a)}/8:${level - 4}`;
});

const drums = (rows) => drumGrid(rows, EIGHTH, (level) => level * 13);
const KICKS = [drums({ k: '8.....', h: '6.46.4' }), drums({ k: '8..5..', h: '6.46.4' })];
const BAND = [drums({ k: '9..5.6', s: '...8..', h: '6.4..4' }), drums({ k: '9.6...', s: '...8..', h: '6.46.5' })];
const LOUD = [drums({ k: '9..6.7', s: '...9..', oh: '6..6..' }), drums({ k: '9.7..6', s: '...9..', oh: '6..6..' })];
const STOMP = [drums({ k: '9..7..', cl: '...8..' }), drums({ k: '9..7..', cl: '...8.6' })];
const FILL = drums({ k: '9.....', s: '...678', th: '.6....', tm: '..7...' });
const kit = (pair, n) => times(n, (i) => (i === n - 1 ? FILL : pair[i % 2]));
const CRASH = 'cr/2.:92';
const crash = (n) => times(n, (i) => (i % 8 === 0 ? CRASH : R));

const KEYS = ['one', 'two', 'three', 'fuzz', 'strum', 'picking', 'bass', 'drums', 'crash'];
const { tracks, section, block, sections } = sectionBuilder(KEYS, {
  barTicks: BAR, label: (name, start, end) => `${name} (bars ${start}-${end})`,
});

section('Intro: the strum, then the boots', 8, {
  strum: strum(['G', 'G', 'C', 'D', 'G', 'G', 'C', 'D'], 74, OCT),
  bass: [R, R, R, R, ...bass(['G', 'G', 'C', 'D'], 82)],
  drums: [R, R, R, R, ...kit(STOMP, 4)],
  one: [...Array(7).fill(R), ...play([PICKUP], 88, OCT)],
});
section('Verse 1: the first ship, a guitar', 8, {
  one: play(last(TUNE), 92, OCT, 8),
  strum: strum(CH, 70, OCT),
  bass: bass(CH, 82),
  drums: kit(KICKS, 8),
  two: [...Array(7).fill(R), ...play([PICKUP], 80)],
});
section('Verse 2: the second ship, a flute', 8, {
  two: play(last(TUNE), 92, OCT),
  one: play(SECOND, 66, OCT, 8),
  strum: strum(CH, 72, OCT),
  bass: bass(CH, 84),
  drums: kit(KICKS, 8),
});
section('Verse 3: the third ship, and all three together', 8, {
  one: play(last(TUNE), 98, OCT, 8),
  two: play(SECOND, 84, OCT),
  three: play(THIRD, 100),
  strum: strum(CH, 76, OCT),
  bass: bass(CH, 88),
  drums: kit(BAND, 8),
  crash: crash(8),
});
section('The jig', 16, {
  one: play([...JIG, ...JIG_TURN], 98, OCT, 6),
  two: [...Array(8).fill(R), ...play(JIG_TURN, 86, OCT)],
  strum: strum([...JIG_CH, ...JIG_TURN_CH], 78, OCT),
  bass: bass([...JIG_CH, ...JIG_TURN_CH], 90),
  drums: kit(BAND, 16),
  crash: crash(16),
});
section('Verse 4: the flute, in calm water', 8, {
  two: play(last(TUNE), 82, 0),
  picking: picking(CH, 70),
  three: play(THIRD, 82),
});
section('Verse 5: calm water, the guitar joins', 8, {
  one: play(last(TUNE), 82, OCT, 10),
  two: play(SECOND, 72, OCT),
  picking: picking(CH, 70),
  bass: bass(CH, 74),
  drums: [...Array(6).fill(R), drums({ k: '6..6..' }), FILL],
});
section('The stomp: boots, claps and one low guitar', 8, {
  one: play(last(TUNE), 96, 0, 8),
  drums: kit(STOMP, 8),
});
section('The jig again', 16, {
  two: play([...JIG, ...JIG_TURN], 94, OCT),
  one: [...Array(8).fill(R), ...play(JIG_TURN, 102, OCT, 6)],
  strum: strum([...JIG_CH, ...JIG_TURN_CH], 80, OCT),
  bass: bass([...JIG_CH, ...JIG_TURN_CH], 92),
  drums: kit(BAND, 16),
  crash: crash(16),
});
section('The turn to A', 2, {
  strum: strum(['E', 'E7'], 84, OCT),
  bass: bass(['E', 'E7'], 94),
  drums: [drums({ k: '9..9..', s: '...7..' }), FILL],
  fuzz: [R, ...play(['r*3 r*2 E4'], 96, OCT)],
});
section('Verse 6: the fuzz guitar, up a step', 8, {
  fuzz: play(last(TUNE), 98, OCT + UP),
  three: play(THIRD, 88, UP),
  strum: strum(CH, 84, OCT + UP),
  bass: bass(CH, 94, UP),
  drums: kit(LOUD, 8),
  crash: crash(8),
});
section('Verse 7: everybody', 8, {
  fuzz: play(last(TUNE), 102, OCT + UP),
  two: play(last(TUNE), 96, OCT + UP),
  one: play(SECOND, 76, OCT + UP),
  three: play(THIRD, 92, UP),
  strum: strum(CH, 86, OCT + UP),
  bass: bass(CH, 96, UP),
  drums: kit(LOUD, 8),
  crash: crash(8),
});
const TAG = [TUNE[6], 'A4*3 G4*3', TUNE[6], 'A4*3 G4*3~', 'G4*6'];
const TAG_CH = ['G Em', 'D G', 'G Em', 'D G', 'G'];
section('Tag: on Christmas Day in the morning', 5, {
  fuzz: play(TAG, 100, OCT + UP),
  two: play([R, R, ...TAG.slice(2)], 92, OCT + UP),
  one: play([...SECOND.slice(6), ...SECOND.slice(6), 'D4*6'], 90, OCT + UP),
  three: play([...THIRD.slice(6), ...THIRD.slice(6), 'G3*6'], 90, UP),
  strum: [...strum(TAG_CH.slice(0, 4), 84, OCT + UP), '[A4 C#5 E5 A5]/2.:88'],
  bass: [...bass(TAG_CH.slice(0, 4), 94, UP), `${nm(33)}/2.:92`],
  drums: [...times(3, (i) => LOUD[i % 2]), FILL, 'k/2.:112'],
  crash: [R, R, R, R, CRASH],
});

const total = tracks.one.length;
const text = `# I Saw Three Ships, arranged by Claude and SZ for the Alt rock style. Built by
# tools/arranger/i-saw-three-ships.mjs: a folk-rock shanty whose three voices enter one at a time, with a
# jig strain of its own in E minor, a stomp, and a fuzz guitar a step up.
title: I Saw Three Ships
composer: Traditional (English)
arranger: Claude & SZ
about: ${ABOUT['i-saw-three-ships']}
year: traditional
source: public-domain
category: carols
key: G major to A major
style: altrock
tempo: 150
time: 6/8

@bars ${total - 2}-${total} tempo=150..100

track one role=lead inst=clean-electric vol=0.65 pan=-0.15
${block('one')}

track two role=lead inst=bank:concert-flute vol=1 pan=0.2
${block('two')}

track three role=counter inst=shimmer-guitar vol=0.9 pan=-0.3
${block('three')}

track fuzz role=lead inst=fuzz-lead vol=0.5
${block('fuzz')}

track strum role=chords inst=acoustic-guitar vol=0.55 pan=0.3
${block('strum')}

track picking role=arp inst=clean-guitar vol=0.8 pan=-0.25
${block('picking')}

track bass role=bass inst=pick-bass vol=0.22
${block('bass')}

track drums role=drums inst=rock-kit vol=0.7
${block('drums')}

track crash role=drums inst=rock-kit vol=0.4
${block('crash')}
`;
saveSong(out, 'i-saw-three-ships.song', text);
console.log(`wrote ${out}/i-saw-three-ships.song (${total} bars: ${sections.map((s) => s.name.split(':')[0]).join(', ')})`);
