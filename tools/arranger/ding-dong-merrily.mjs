// Ding Dong Merrily on High (the dance tune Branle de l'Official, 1589), arranged by Claude and SZ
// for the Studio style in A major. It is treated as the dance it was: a flute and a plucked lute over
// a tabor, then flute and oboe in two voices. In the middle the bells take over and ring real
// changes: eight bells in plain hunt, each row swapping neighbours, starting and ending on the
// descending scale. A quiet verse for celesta and pizzicato lets the brass and bells bring the tune
// back a whole step up, and the Gloria is sung out twice before the bells ring down.
// Built as its own script: the tune and second voice are written out on an eighth-note grid, the
// changes are worked out by the ringers' rule, and the lute, pizzicato and bass follow the chords.
//   node tools/arranger/ding-dong-merrily.mjs [outDir]
import {
  chordBeats, chordTones, drumGrid, entryVelocity, gridBars, heldBar, nearestPitch, noteName,
  outDir, R, repeatBar, saveSong, sectionBuilder, SHARPS, times, transposeBars, voiceLeader,
} from 'toneweft/compose';
import { ABOUT } from './about.mjs';

const out = outDir();
const EIGHTH = 480;
const BAR = 8 * EIGHTH;
const nm = (m) => noteName(m, SHARPS);
const A = -3; // the parts are written in C; this puts them in A
const B = -1; // and this in B, for the last verse

// The tune, from Charles Wood's setting as printed on Wikipedia, moved to C.
const DING = ['C5*2 C5*2 D5 C5 B4 A4', 'G4*6 G4*2', 'A4*2 C5*2 C5*2 B4*2', 'C5*4 C5*4'];
const GLORIA = [
  'G5*3 F5 E5 F5 G5 E5', 'F5*3 E5 D5 E5 F5 D5', 'E5*3 D5 C5 D5 E5 C5', 'D5*3 C5 B4 C5 D5 B4',
  'C5*3 B4 A4 B4 C5 A4', 'B4*3 A4 G4*2 G4*2', 'A4*2 C5*2 C5*2 B4*2', 'C5*4 C5*4',
];
const TUNE = [...DING, ...DING, ...GLORIA];
const DING_CH = ['C C G Em', 'G G G C', 'F F C G', 'C'];
const GLORIA_CH = ['C', 'Dm', 'Am', 'G', 'F', 'G G C C', 'F F C G', 'C'];
const TUNE_CH = [...DING_CH, ...DING_CH, ...GLORIA_CH];

// The second voice: held notes under the bells' "ding dong", then running along under the Gloria.
const LOW_DING = ['E4*4 G4*2 E4*2', 'D4*4 D4*2 E4*2', 'F4*4 E4*2 D4*2', 'E4*4 E4*4'];
const LOW_GLORIA = [
  'E5*3 D5 C5 D5 E5 C5', 'D5*3 C5 A4 C5 D5 A4', 'C5*3 B4 A4 B4 C5 A4', 'B4*3 A4 G4 A4 B4 G4',
  'A4*3 G4 F4 G4 A4 F4', 'G4*3 F4 E4*2 E4*2', 'F4*4 E4*2 D4*2', 'E4*4 E4*4',
];
const SECOND = [...LOW_DING, ...LOW_DING, ...LOW_GLORIA];

// Change ringing: eight bells down the scale, and plain hunt, where every row swaps neighbours,
// first from the first bell and then from the second. Seventeen rows come back to where they began.
const ROUNDS = ['C5', 'B4', 'A4', 'G4', 'F4', 'E4', 'D4', 'C4'];
const HUNT = [ROUNDS];
for (let row = 1; row <= 16; row += 1) {
  const next = [...HUNT[row - 1]];
  for (let k = row % 2 ? 0 : 1; k + 1 < next.length; k += 2) [next[k], next[k + 1]] = [next[k + 1], next[k]];
  HUNT.push(next);
}
const ring = (rows) => rows.map((row) => row.join(' '));

// The dance step is long, short-short: weight on one and three, a lift on the off-beats.
const STEP = [9, -5, 1, -3, 6, -5, 2, -3];
const dance = (level) => (i) => ({ at, units }) => ({ vel: level + STEP[Math.floor(at)] + (units >= 3 ? 3 : 0) + (i % 4 === 3 ? -3 : 0) });
const play = (bars, level, key) => transposeBars(gridBars(bars, EIGHTH, dance(level)), key, nm);
// Ringers strike evenly; only the first bell of each row leans.
const strike = (bars, level, key) => transposeBars(gridBars(bars, EIGHTH, () => ({ at }) => ({ vel: level + (at === 0 ? 8 : at % 2 ? -2 : 0) })), key, nm);

const beats = (bar, key) => chordBeats(bar, BAR, 960, key);
// The lute (a nylon guitar, written an octave above where it sounds): bass on one and three, and a
// quick strum of the upper notes on two and four with a flick after it.
const lute = (bars, level, key) => bars.map((bar) => beats(bar, key).map((c, i) => {
  const root = nearestPitch(c.bass, 52, 47, 58);
  if (i % 2 === 0) return `${nm(root)}/4:${level + 6}`;
  const top = chordTones(c, 60, 76).slice(0, 3).map(nm).join(' ');
  return `[${top}]/8:${level} [${top}]/8':${level - 12}`;
}).join(' '));
const pizz = (bars, level, key) => bars.map((bar) => beats(bar, key).map((c, i) => {
  const t = chordTones(c, 55, 79);
  return [[0, 2], [3, 1], [2, 4], [3, 2]][i].map((k, j) => `${nm(t[k])}/8:${level - 5 * j + (i === 0 ? 6 : 0)}`).join(' ');
}).join(' '));
const bass = (bars, level, key) => bars.map((bar) => {
  const b = beats(bar, key);
  return [b[0], b[2]].map((c, i) => `${nm(nearestPitch(i && c === b[0] ? (c.pc + 7) % 12 : c.bass, 44, 38, 50))}/2:${level - 5 * i}`).join(' ');
});
const padChord = voiceLeader([57, 61, 64], 52, 69, nm);
const pad = (bars, level, key) => entryVelocity(level, bars.map((bar) => heldBar(bar, padChord, BAR, key)));

const hit = (digit) => digit * 11;
const drums = (rows) => drumGrid(rows, EIGHTH, hit);
const TABOR = [drums({ tl: '8...7...', tm: '..45..45' }), drums({ tl: '8...7.6.', tm: '..45...5' })];
const FEAST = [drums({ k: '8...7...', tm: '..56..56', h: '4.6.4.6.' }), drums({ k: '8...7.5.', s: '..5...7.', h: '4.6.4.6.' })];
const TURN = drums({ tl: '8..6.6.8', tm: '..5.6.7.' });
const step = (pair, n) => times(n, (i) => (i === n - 1 ? TURN : pair[i % 2]));

const KEYS = ['flute', 'oboe', 'brass', 'celesta', 'bells', 'glock', 'lute', 'pizz', 'pad', 'bass', 'drums'];
const { tracks, section, block, sections } = sectionBuilder(KEYS, {
  barTicks: BAR, label: (name, start, end) => `${name} (bars ${start}-${end})`,
});

section('Intro: the bells ring rounds, the tabor joins', 8, {
  bells: strike(ring(repeatBar(ROUNDS, 4)), 74, A),
  lute: [R, R, R, R, ...lute(['C', 'C', 'F F C G', 'C'], 66, A)],
  bass: [R, R, R, R, ...bass(['C', 'C', 'F F C G', 'C'], 70, A)],
  drums: [R, R, ...step(TABOR, 6)],
});
section('Verse 1: flute, lute and tabor', 16, {
  flute: play(TUNE, 88, A),
  lute: lute(TUNE_CH, 64, A),
  bass: bass(TUNE_CH, 72, A),
  drums: step(TABOR, 16),
});
section('Verse 2: flute and oboe, two voices', 16, {
  flute: play(TUNE, 90, A),
  oboe: play(SECOND, 78, A),
  lute: lute(TUNE_CH, 64, A),
  pizz: [...Array(8).fill(R), ...pizz(GLORIA_CH, 70, A)],
  bass: bass(TUNE_CH, 76, A),
  drums: step(TABOR, 16),
});
section('The changes: eight bells in plain hunt', 17, {
  bells: strike(ring(HUNT), 80, A),
  pad: pad(repeatBar('C', 17), 52, A),
  bass: [...repeatBar(R, 8), ...entryVelocity(60, repeatBar(`${nm(45)}/1`, 9))],
  drums: [...repeatBar(R, 13), ...step(TABOR, 4)],
});
section('Verse 3: celesta and pizzicato', 16, {
  celesta: play(TUNE, 80, A),
  pizz: pizz(TUNE_CH, 74, A),
  pad: [...Array(8).fill(R), ...pad(GLORIA_CH, 54, A)],
  oboe: [...Array(8).fill(R), ...play(LOW_GLORIA, 64, A)],
  bass: [...Array(8).fill(R), ...bass(GLORIA_CH, 42, A)],
  drums: [...Array(14).fill(R), drums({ tl: '5...5...' }), TURN],
});
section('Verse 4: brass and bells, up a step', 16, {
  brass: play(TUNE, 98, B),
  flute: [...Array(8).fill(R), ...play(GLORIA, 84, B + 12)],
  oboe: play(SECOND, 84, B),
  bells: strike([...ring([ROUNDS, ROUNDS, ROUNDS]), 'C5*4 C4*4', ...ring([ROUNDS, ROUNDS, ROUNDS]), 'C5*4 C4*4', ...Array(8).fill(R)], 66, B),
  lute: lute(TUNE_CH, 70, B),
  pad: pad(TUNE_CH, 60, B),
  bass: bass(TUNE_CH, 84, B),
  drums: step(FEAST, 16),
});
section('Gloria once more', 8, {
  brass: play(GLORIA, 104, B),
  flute: play(GLORIA, 90, B + 12),
  oboe: play(LOW_GLORIA, 88, B),
  glock: play(GLORIA, 74, B),
  lute: lute(GLORIA_CH, 72, B),
  pad: pad(GLORIA_CH, 64, B),
  bass: bass(GLORIA_CH, 88, B),
  drums: ['[k cr]/4:96 tm/8:60 tm/8:66 k/4:84 tm/8:60 tm/8:66', ...step(FEAST, 7)],
});
section('The bells ring down', 5, {
  bells: strike([...ring(repeatBar(ROUNDS, 3)), 'C4*8~', 'C4*8'], 78, B),
  brass: play([R, R, R, '[E4 G4 C5]*8~', '[E4 G4 C5]*8'], 80, B),
  pad: pad(repeatBar('C', 5), 58, B),
  bass: entryVelocity(80, repeatBar(`${nm(47)}/1`, 5)),
  drums: ['k/4:80 r/2.', 'k/4:76 r/2.', 'k/4:72 r/4 tl/8:60 tl/8:68 tl/8:76 tl/8:84', '[k cr]/1:92', R],
});

const total = tracks.flute.length;
const text = `# Ding Dong Merrily on High, arranged by Claude and SZ for the Studio style. Built by
# tools/arranger/ding-dong-merrily.mjs: a Renaissance dance for flute, oboe, lute and tabor, eight bells
# ringing plain hunt in the middle, and brass and bells a step up.
title: Ding Dong Merrily on High
composer: Traditional (French)
arranger: Claude & SZ
about: ${ABOUT['ding-dong-merrily']}
year: 1589
source: public-domain
category: carols
key: A major to B major
style: studio
tempo: 152
time: 4/4

@bars ${total - 4}-${total} tempo=152..96

track flute role=lead inst=concert-flute vol=0.75 pan=-0.1
${block('flute')}

track oboe role=lead2 inst=oboe vol=0.5 pan=0.2
${block('oboe')}

track brass role=lead inst=fm-brass vol=0.75
${block('brass')}

track celesta role=lead inst=celesta vol=0.9 pan=0.1
${block('celesta')}

track bells role=lead2 inst=fm-bells vol=0.6 pan=-0.2
${block('bells')}

track glock role=lead2 inst=glockenspiel vol=0.5 pan=0.3
${block('glock')}

track lute role=chords inst=nylon-guitar vol=0.7 pan=0.25
${block('lute')}

track pizz role=arp inst=pizzicato vol=0.9 pan=-0.3
${block('pizz')}

track pad role=pad inst=string-pad vol=0.6
${block('pad')}

track bass role=bass inst=string-bass vol=0.45
${block('bass')}

track drums role=drums inst=studio-kit vol=0.7
${block('drums')}
`;
saveSong(out, 'ding-dong-merrily.song', text);
console.log(`wrote ${out}/ding-dong-merrily.song (${total} bars: ${sections.map((s) => s.name.split(':')[0]).join(', ')})`);
