// Salt Road, by Claude and SZ. An original desert-blues song for the Studio style in B minor, in a
// loping 12/8 (92 dotted quarters a minute): one dry electric guitar that sings, answers itself and
// finally solos, over a crunchy riff that keeps coming home to a B drone, hand claps, and a
// wordless group that answers from the back.
//   The harmony stays on Bm as long as it can. The verse only leaves for a bar of A and a bar of
//   E major (the raised sixth, G#, is the song's one bright colour); the lift opens to D.
//   Form, 94 bars: guitar alone, claps, the riff, verse, riff, verse with the group, lift, riff,
//   a 16-bar solo that climbs, a breakdown with the verse an octave down over claps, a double lift
//   with everybody, and the riff walking off until one guitar is left.
//   Built by this script: melodies, riff, solo and grooves are written out by hand on an eighth-note
//   grid; the script lays them over the chords and shapes velocity and timing.
import { sectionBuilder, gridBar, drumGrid, formHeader, repeatBar, cycle, transposeBars,
  parseChord, nearestPitch, noteName, outDir, saveSong, R } from 'toneweft/compose';

const EIGHTH = 480;
const BAR = 12 * EIGHTH;

const VERSE = 'Bm Bm Bm A Bm Bm E Bm';
const LIFT = 'D A Bm E D A G A';
const LIFT_HOME = 'D A Bm E D A G Bm';
const SOLO = 'Bm Bm Bm Bm A A Bm Bm G G D D E E A A';
const form = [
  { name: 'guitar alone', bars: 'Bm Bm Bm Bm' },
  { name: 'claps', bars: 'Bm Bm Bm Bm' },
  { name: 'riff', bars: 'Bm Bm Bm Bm Bm Bm A Bm' },
  { name: 'verse 1', bars: VERSE },
  { name: 'riff, short', bars: 'Bm Bm A Bm' },
  { name: 'verse 2, the group answers', bars: VERSE },
  { name: 'lift 1', bars: LIFT },
  { name: 'riff again', bars: 'Bm Bm A Bm' },
  { name: 'solo', bars: SOLO },
  { name: 'breakdown', bars: 'Bm Bm Bm Bm Bm Bm Bm Bm' },
  { name: 'last lift', bars: LIFT },
  { name: 'last lift, everybody', bars: LIFT_HOME },
  { name: 'walking off', bars: 'Bm Bm Bm Bm Bm Bm' },
];
// The riff's low A makes the home chord a Bm7, so the song's chord map says so.
const { chordsOf, chordLines, formLines } = formHeader(form);

// --- how each part is played ---------------------------------------------------------------------
// The voice-guitar leans on the beats, sits a little late, and digs into its long notes.
const sing = (level) => ({ at, units }) => ({
  vel: Math.min(118, level + (at % 3 === 0 ? 8 : 0) + (units >= 3 ? 6 : 0) - (units < 1 ? 10 : 0)),
  off: at % 3 === 0 ? 10 : 18,
});
// The riff accents one and the late push before three, and otherwise drops back to the drone.
const pick = (level) => ({ at }) => ({ vel: level + [12, 0, -8, 6, 0, -4, 10, 0, -8, 4, 0, -2][at], off: at % 3 === 2 ? 14 : 4 });
const even = (level) => ({ at }) => ({ vel: level + (at === 0 ? 5 : at % 3 === 0 ? 2 : -3), off: 0 });
const lay = (bars, touch) => bars.map((bar) => (bar === R ? R : gridBar(bar, EIGHTH, touch)));

// --- the riff ------------------------------------------------------------------------------------
const RIFF = {
  Bm: ['B3*2 B3 D4*2 B3 E4*2 D4 B3*2 A3', 'B3*2 B3 D4*2 E4 F#4*2 E4 D4*2 A3'],
  A: ['A3*2 A3 C#4*2 A3 E4*2 C#4 B3*2 A3'],
  E: ['E4*2 B3 E4*2 F#4 G#4*2 F#4 E4*2 B3'],
  G: ['G3*2 G3 B3*2 D4 E4*2 D4 B3*2 G3'],
  D: ['D4*2 A3 D4*2 E4 F#4*2 E4 D4*2 A3'],
};
const riff = (symbols, level) => lay(symbols.split(' ').map((s, i) => RIFF[s][i % RIFF[s].length]), pick(level));

// --- the singing guitar --------------------------------------------------------------------------
const OPENING = [
  'B3*3 r*3 F#4*2 E4 D4*3', 'E4*2 D4 B3*6 r*3',
  'r*3 B3*2 D4 E4*2 F#4 A4*3', 'F#4*2 E4 D4*2 A3 B3*6',
];
const VERSE_1 = [
  'r*2 F#4 B4*2 B4 A4*2 B4 D5*3', 'C#5*2 B4 A4*2 F#4 B4*6', R, 'r*6 A4*2 B4 A4*2 E4',
  'r*2 F#4 B4*2 C#5 D5*2 E5 F#5*3', 'E5*2 D5 C#5*2 B4 D5*2 C#5 B4*3', 'B4*2 C#5 B4*2 G#4 E4*6', 'F#4*6 r*6',
];
// The second time round it is looser: scoops, a turn, and a longer reach before the fall.
const VERSE_2 = [
  'r*2 F#4 A4^ B4*2 B4*.5 A4*.5 F#4 B4 D5*3', 'C#5*.5 D5*.5 C#5 B4 A4*2 F#4 B4*6', R, 'r*3 E4*2 F#4 A4*2 B4 C#5*3',
  'D5*2 C#5 B4*2 D5 E5^ F#5*2 F#5*3', 'F#5*2 E5 D5*2 C#5 B4*.5 C#5*.5 B4 A4 B4*3', 'E5*2 D5 B4*2 C#5 B4*3 G#4*3', 'F#4*3 A4*2 B4 B4*6',
];
const LIFT_TUNE = [
  'F#5*3 F#5*2 E5 D5*3 E5*2 F#5', 'E5*6 r*3 C#5*2 D5', 'D5*3 D5*2 C#5 B4*3 C#5*2 D5', 'B4*6 r*3 B4*2 C#5',
  'D5*3 D5*2 E5 F#5*3 G5*2 F#5', 'E5*3 C#5*3 A4*3 B4*2 C#5', 'D5*3 B4*2 C#5 D5*3 E5*2 D5', 'C#5*6 r*3 A4*2 B4',
];
const LIFT_TOP = [
  'F#5*3 F#5*2 G5 A5*3 G5*2 F#5', 'E5*6 r*2 A4 C#5*2 D5', 'F#5*3 E5*2 D5 C#5*3 B4*2 D5', 'E5*2 F#5 G#5*3 r*3 E5*2 F#5',
  'A5*3 A5*2 G5 F#5*3 E5*2 D5', 'E5*3 F#5*2 E5 C#5*3 B4*2 C#5', 'D5*3 E5*2 D5 B4*3 A4*2 C#5', 'B4*6 r*6',
];
const SOLO_LINE = [
  'B4*2 D5 E5*2 D5 B4*2 A4 B4*3', 'r*3 F#4*2 A4 B4*.5 D5*.5 B4 A4 F#4*3',
  'r*2 D5 E5^ F#5*2 F#5*2 E5 D5*2 B4', 'D5 E5 D5 B4*2 A4 B4*6',
  'r*3 E5*2 E5 E5*2 C#5 A4*2 B4', 'C#5 E5 C#5 A4*3 B4*.5 C#5*.5 B4 A4 E4*3',
  'F#4 A4 B4 D5 B4 D5 E5^ F#5*2 F#5*3', 'F#5 E5 D5 E5 D5 B4 r*3 B4*2 D5',
  'B5*3 A5*2 G5 E5*2 F#5 G5*3', 'D5 E5 G5 E5 D5 B4 D5*6',
  'A5*2 A5 A5*2 F#5 E5*2 F#5 A5*3', 'F#5 E5 D5 E5 D5 A4 r*3 D5 E5 F#5',
  'G#5*3 F#5*2 E5 B4*2 E5 G#5*3', 'B5 G#5 F#5 G#5 F#5 E5 F#5*.5 G#5*.5 F#5 E5 B4*3',
  'A5^ B5*2 A5*3 r*3 E5*2 F#5', 'A5 E5 C#5 E5 C#5 B4 C#5*2 B4 A4*3',
];
const GOODBYE = ['r*2 F#4 B4*2 B4 A4*2 F#4 E4*3', 'F#4*2 E4 D4*2 A3 B3*6', R, 'r*6 F#4*2 E4 D4*3', 'E4*2 D4 B3*2 A3 B3*6', 'B3*6~ B3*6'];

// --- the group: a short answer in the verse's gap, then long open chords in the last lift ----------
const ANSWER = [R, R, '[F#4 B4]*3 [F#4 B4]*2 [E4 A4] [F#4 B4]*6', R, R, R, R, 'r*6 [D4 F#4]*3 [E4 A4]*2 [F#4 B4]'];
const GROUP = { D: '[F#4 A4]', A: '[E4 A4]', Bm: '[F#4 B4]', E: '[G#4 B4]', G: '[G4 B4]' };
const held = (symbols) => symbols.split(' ').map((s) => `${GROUP[s]}*6~ ${GROUP[s]}*6`);

// --- the strummed acoustic: only in the lifts and the solo ------------------------------------------
const STRUM = { Bm: '[B3 D4 F#4]', A: '[A3 C#4 E4]', E: '[B3 E4 G#4]', G: '[G3 B3 D4]', D: '[A3 D4 F#4]' };
const strum = (symbols, level) => lay(symbols.split(' ').map((s, i) => {
  const v = STRUM[s];
  return i % 2 ? `${v}*2 ${v}' ${v}*2 ${v}' ${v}*2 ${v}' ${v}' ${v}' ${v}'` : `${v}*2 ${v}' r*2 ${v}' ${v}*2 ${v}' ${v}*2 ${v}'`;
}), pick(level));

// --- the bass: root, a breath, then the push into beat three ----------------------------------------
const name = (n) => noteName(n);
const bass = (symbols, level, busy = true) => lay(symbols.split(' ').map((s, i) => {
  const { pc } = parseChord(s);
  const root = nearestPitch(pc, 35, 28, 40);
  const [r, five, top] = [root, root + 7, root + 12].map(name);
  if (!busy) return `${r}*6 r*2 r*3 ${r}`;
  return i % 2 ? `${r}*3 r*2 ${r} ${r}*2 ${five} ${top}*2 ${five}` : `${r}*3 r*2 ${r} ${r}*3 ${five}*2 ${r}`;
}), even(level));

// --- drums: claps on two and four with a late echo, a low drum, and a shaker of closed hats ----------
const hit = (digit) => digit * 13;
const drums = (rows) => drumGrid(rows, EIGHTH, hit);
const shaker = (row) => drumGrid({ h: row }, EIGHTH, (d) => d * 9, (i) => (i % 3 === 2 ? 16 : 0));
const CLAPS = drums({ cl: '...7.....7.4' });
const LOPE = [drums({ k: '8....68.....', cl: '...7.....7.4' }), drums({ k: '8....68.....', cl: '...7.....7..', tl: '..........56' })];
const DRIVE = [
  drums({ k: '9..5.79..5..', s: '...8.....8..', tm: '...........4' }),
  drums({ k: '9..5.79.....', s: '...8.....8.4', tl: '.......5..6.' }),
];
const FILL = drums({ k: '9.....8.....', s: '...8.4.57678', tl: '....5.......' });
const STOP = drums({ k: '9...........', s: '...........5', cl: '...7.....7..' });
const groove = (pattern, n, last = null) => cycle(pattern, n).map((bar, i) => (last && i === n - 1 ? last : bar));
const SHAKE = shaker('735635735635');
const RIDE = drumGrid({ rd: '7..5.46..5.4' }, EIGHTH, (d) => d * 10);
const CRASH = drumGrid({ cr: '8...........', rd: '...5.46..5.4' }, EIGHTH, (d) => d * 10);
const rides = (n) => [CRASH, ...repeatBar(RIDE, n - 1)];

const KEYS = ['voice', 'riff', 'strum', 'group', 'bass', 'drums', 'shaker'];
const { section, block } = sectionBuilder(KEYS, { barTicks: BAR, label: (n, a, b) => `${a}-${b}: ${n}` });
const add = (n, parts) => section(n, chordsOf(n).split(' ').length, parts);

add('guitar alone', { voice: lay(OPENING, sing(78)) });
add('claps', { riff: riff(chordsOf('claps'), 68), drums: repeatBar(CLAPS, 4), shaker: [R, R, SHAKE, SHAKE] });
add('riff', { riff: riff(chordsOf('riff'), 80), bass: bass(chordsOf('riff'), 84), drums: groove(LOPE, 8), shaker: repeatBar(SHAKE, 8) });
add('verse 1', { voice: lay(VERSE_1, sing(84)), riff: riff(VERSE, 62), bass: bass(VERSE, 82), drums: groove(LOPE, 8), shaker: repeatBar(SHAKE, 8) });
add('riff, short', { riff: riff(chordsOf('riff, short'), 82), bass: bass(chordsOf('riff, short'), 86), drums: groove(LOPE, 4), shaker: repeatBar(SHAKE, 4) });
add('verse 2, the group answers', { voice: lay(VERSE_2, sing(86)), riff: riff(VERSE, 64), group: lay(ANSWER, even(96)),
  bass: bass(VERSE, 84), drums: groove(LOPE, 8, FILL), shaker: repeatBar(SHAKE, 8) });
add('lift 1', { voice: lay(LIFT_TUNE, sing(92)), strum: strum(LIFT, 80), bass: bass(LIFT, 88), drums: groove(DRIVE, 8), shaker: rides(8) });
add('riff again', { riff: riff(chordsOf('riff again'), 86), bass: bass(chordsOf('riff again'), 88), drums: groove(DRIVE, 4, FILL), shaker: repeatBar(SHAKE, 4) });
add('solo', { voice: lay(SOLO_LINE, ({ at, units }) => sing(units < 1 ? 92 : 94)({ at, units })), riff: [...riff('Bm Bm Bm Bm A A Bm Bm', 70), ...repeatBar(R, 8)],
  strum: [...repeatBar(R, 8), ...strum('G G D D E E A A', 82)], bass: bass(SOLO, 88),
  drums: [...groove(LOPE, 8, FILL), ...groove(DRIVE, 8, STOP)], shaker: [...repeatBar(SHAKE, 8), ...rides(8)] });
add('breakdown', { voice: lay(transposeBars(VERSE_1.map((b, i) => (i === 6 ? 'B4*2 C#5 B4*2 A4 F#4*6' : i === 3 ? 'r*6 A4*2 B4 A4*2 F#4' : b)), -12), sing(80)),
  group: lay([R, R, ANSWER[2], R, R, R, R, 'r*6 [D4 F#4]*3 [E4 A4]*2 [F#4 B4]'], even(92)),
  bass: [...repeatBar(R, 4), ...bass('Bm Bm Bm Bm', 78, false)],
  drums: [...repeatBar(CLAPS, 4), ...groove(LOPE, 4, FILL)], shaker: [...repeatBar(R, 4), ...repeatBar(SHAKE, 4)] });
add('last lift', { voice: lay(LIFT_TUNE, sing(94)), strum: strum(LIFT, 84), group: lay(held(LIFT), even(90)), bass: bass(LIFT, 90),
  drums: groove(DRIVE, 8, FILL), shaker: rides(8) });
add('last lift, everybody', { voice: lay(LIFT_TOP, sing(98)), riff: riff(LIFT_HOME, 66), strum: strum(LIFT_HOME, 86), group: lay(held(LIFT_HOME), even(94)),
  bass: bass(LIFT_HOME, 92), drums: groove(DRIVE, 8), shaker: rides(8) });
add('walking off', { voice: lay(GOODBYE, sing(80)), riff: [...riff('Bm Bm Bm', 74), ...riff('Bm', 62), R, R],
  bass: [...bass('Bm Bm', 82), ...bass('Bm', 76, false), R, R, R], drums: [...groove(LOPE, 2), CLAPS, CLAPS, CLAPS, R],
  shaker: [SHAKE, SHAKE, SHAKE, R, R, R] });

const text = `# Salt Road, by Claude and SZ. An original desert-blues song for the Studio style: a singing electric
# guitar over a loping 12/8 riff on a B drone, hand claps, and a wordless group that answers.
# Built by tools/arranger/salt-road.mjs: edit the script, not this file.
${formLines.join('\n')}
${chordLines.join('\n').replaceAll('Bm', 'Bm7')}
title: Salt Road
composer: Claude & SZ
about: A desert-blues original in a loping 12/8: one dry electric guitar sings over a riff that keeps coming home to the same low B, with hand claps for company. A wordless group answers from the back, the solo climbs for sixteen bars, and at the end everyone walks off and leaves the guitar where it started.
year: 2026
source: original
category: originals
style: studio
key: B minor
tempo: 138
time: 12/8

track voice role=lead inst=clean-electric vol=0.7
${block('voice', { perRow: 2 })}

track riff role=lead2 inst=crunch-guitar vol=0.42 pan=-0.3
${block('riff', { perRow: 2 })}

track strum role=chords inst=plugged-acoustic vol=0.5 pan=0.35
${block('strum', { perRow: 2 })}

track group role=counter inst=choir-aah vol=1 pan=0.1
${block('group', { perRow: 2 })}

track bass role=bass inst=pick-bass vol=0.4
${block('bass', { perRow: 2 })}

track drums role=drums inst=studio-kit vol=0.8
${block('drums', { perRow: 2 })}

track shaker role=drums inst=studio-kit vol=0.45 pan=0.2
${block('shaker', { perRow: 2 })}
`;
console.log('wrote', saveSong(outDir(), 'salt-road.song', text));
