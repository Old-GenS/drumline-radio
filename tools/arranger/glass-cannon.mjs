// Glass Cannon, by Claude and SZ. An original boss-fight theme for the Chiptune style: a fast 7/8,
// counted two-two-three, in F# minor. The hero hits hard and has one hit point left.
//   Four ideas: the fight (a square-wave theme that jumps a fourth and climbs back by step), the
//   boss (a unison riff with a flat fifth, lead and bass together), the hope tune (long notes in D
//   and A over sixteenth arpeggios), and one hit point (a heartbeat kick under pieces of the theme).
//   The Phrygian G major chord before C# is the boss leaning in. The build climbs Bm, C#, D, and
//   that D turns out to be the way into G minor, a half step up, for the second form of the fight.
//   Form, 128 bars: intro, fight, boss, fight, hope, boss, one hit point, build, then fight and hope
//   a half step up, and the boss riff falling over.
//   Built by this script: the tunes, riffs and drum grids are written by hand on an eighth-note
//   grid; the arpeggios, bass and harmony line are read off the chords.
import { sectionBuilder, gridBar, drumGrid, formHeader, repeatBar, cycle, times, transposeBars,
  parseChord, chordTones, nearestPitch, noteMidi, noteName, durationText, FLATS, outDir, saveSong, R } from 'toneweft/compose';

const EIGHTH = 480;
const BAR = 7 * EIGHTH;
const up = (symbols) => symbols.split(' ').map((s) => {
  const { pc } = parseChord(s);
  return FLATS[(pc + 1) % 12] + (s.endsWith('m') ? 'm' : '');
}).join(' ');

const FIGHT = 'F#m F#m D E F#m F#m G C# F#m F#m D E D E F#m F#m';
const FIGHT_SHORT = 'F#m F#m D E D E F#m F#m';
const BOSS = 'F#m G F#m F#m Bm C C# C#';
const HOPE = 'D D A A E E F#m F#m D D A A G G C# C#';
const ONE_HP = 'F#m F#m F#m F#m D D D D Bm Bm G G C# C# C# C#';
const form = [
  { name: 'intro', bars: 'F#m F#m F#m F#m F#m F#m G C#' },
  { name: 'fight', bars: FIGHT },
  { name: 'boss', bars: BOSS },
  { name: 'fight, short', bars: FIGHT_SHORT },
  { name: 'hope', bars: HOPE },
  { name: 'boss again', bars: BOSS },
  { name: 'one hit point', bars: ONE_HP },
  { name: 'build', bars: 'Bm Bm C# C# D D D7 D7' },
  { name: 'second form', bars: up(FIGHT) },
  { name: 'hope, second form', bars: up(HOPE) },
  { name: 'it falls over', bars: 'Gm Ab Gm Gm Gm Ab Gm Gm' },
];
const { chordsOf, chordLines, formLines } = formHeader(form);

// --- playing -------------------------------------------------------------------------------------
// Chip music sits on the grid; the two-two-three count is carried by velocity alone.
const count = (level) => ({ at, units }) => ({ vel: Math.min(120, level + (at === 0 ? 10 : at === 2 || at === 4 ? 5 : -4) + (units >= 3 ? 3 : 0)) });
const lay = (bars, level) => bars.map((bar) => (bar === R ? R : gridBar(bar, EIGHTH, count(level))));

// --- the tunes -----------------------------------------------------------------------------------
const FIGHT_A = ['F#5*2 C#5*2 F#5 G#5 A5', 'G#5*2 F#5*2 C#5*3', 'D5*2 F#5*2 A5 G#5 F#5', 'G#5*2 E5*2 B4*3'];
const FIGHT_B = ['F#5*2 C#5*2 F#5 G#5 A5', 'C#6*2 A5*2 G#5 F#5 C#5', 'D5*2 G5*2 B5 A5 G5', 'G#5*2 F5*2 C#5*3'];
const FIGHT_C = ['F#5*2 C#5*2 F#5 G#5 A5', 'G#5*2 F#5*2 C#5 D5 E5', 'F#5*2 D5*2 F#5 G#5 A5', 'B5*2 G#5*2 E5*3'];
const FIGHT_END = ['A5*2 F#5*2 A5 B5 C#6', 'B5*2 G#5*2 A5 B5 G#5', 'A5*2 G#5*2 F#5*3', 'F#5*4 r*3'];
const BOSS_RIFF = [
  'F#4 F#4 A4 F#4 C5 B4 A4', 'G4 G4 B4 G4 D5*3', 'F#4 F#4 A4 F#4 C5 B4 A4', 'C5 B4 A4 G4 F#4*3',
  'B4 B4 D5 B4 F5 E5 D5', 'C5 C5 E5 C5 G5*3', 'C#5 C#5 F5 C#5 G#5 F5 C#5', 'B5 G#5 F5 D5 C#5*3',
];
const HOPE_TUNE = [
  'F#5*4 A5*3', 'D6*4 A5*3', 'C#6*4 B5 A5*2', 'E5*4 A5*3', 'B5*4 G#5*3', 'E5*4 F#5 G#5*2', 'A5*4 G#5 F#5*2', 'C#5*4 r*3',
  'F#5*4 A5*3', 'D6*4 E6 F#6*2', 'E6*4 C#6*3', 'A5*4 B5 C#6*2', 'D6*4 B5*3', 'G5*4 A5 B5*2', 'G#5*4 F5*3', 'C#6*4~ C#6*3',
];
const LAST_BREATH = [
  'F#4*4 C#4*3', R, 'A4*4 G#4 F#4*2', R, 'F#4*4 A4*3', R, 'D5*4 C#5 A4*2', R,
  'B4*4 D5*3', 'F#4*4 r*3', 'D5*4 B4*3', 'G4*4 r*3', 'C#5*4 F5*3', 'G#5*4 r*3', R, R,
];
const CLIMB = [
  'B4 C#5 D5 B4 C#5 D5 F#5', 'B4 C#5 D5 B4 C#5 D5 F#5', 'C#5 D5 F5 C#5 D5 F5 G#5', 'C#5 D5 F5 C#5 D5 F5 G#5',
  'D5 E5 F#5 D5 E5 F#5 A5', 'D5 E5 F#5 D5 E5 F#5 A5', 'F#5 G5 A5 F#5 G5 A5 C6', 'A5*2 C6*2 D6*3',
];
const FALL = ['F#4 F#4 A4 F#4 C5 B4 A4', 'G4 G4 B4 G4 D5*3', 'F#4 F#4 A4 F#4 C5 B4 A4', 'C5 B4 A4 G4 F#4*3',
  'F#5 F#5 A5 F#5 C6 B5 A5', 'G5 G5 B5 G5 D6*3', 'C6 B5 A5 G5 F#5 E5 C#5', "F#5' r*6"];

// --- parts read off the chords ---------------------------------------------------------------------
const bassRoot = (s) => nearestPitch(parseChord(s).pc, 33, 28, 40);
const eachBar = (symbols, fn) => symbols.split(' ').map(fn);
// The fight bass: low-high, low-high, then three to push over the bar line.
const fightBass = (symbols, level) => lay(eachBar(symbols, (s, i) => {
  const [lo, five, hi] = [0, 7, 12].map((n) => noteName(bassRoot(s) + n));
  return i % 4 === 3 ? `${lo}' ${hi}' ${lo}' ${hi}' ${hi} ${five} ${lo}` : `${lo}' ${hi}' ${lo}' ${hi}' ${lo} ${lo} ${five}`;
}), level);
const hopeBass = (symbols, level) => lay(eachBar(symbols, (s) => {
  const [lo, five] = [0, 7].map((n) => noteName(bassRoot(s) + n));
  return `${lo}*3 ${lo} ${five}*2 ${lo}`;
}), level);
const longBass = (symbols, level) => lay(eachBar(symbols, (s) => `${noteName(bassRoot(s))}*4 r*3`), level);
// Arpeggios: a turning shape in eighths under the fight, a fourteen-note run under the hope tune.
const run = (symbols, shape, unit, level) => eachBar(symbols, (s) => {
  const tones = chordTones(parseChord(s), 54, 80);
  return shape.map((n, i) => `${noteName(tones[n])}${durationText(unit)}:${level + (i === 0 ? 8 : i % 2 ? -5 : 0)}`).join(' ');
});
const TURN = [0, 2, 1, 3, 4, 3, 2];
const CASCADE = [0, 1, 2, 3, 4, 3, 2, 1, 2, 3, 4, 5, 4, 3];
// The harmony line: under each note of the tune, the nearest chord tone at least a third below.
const under = (bars, symbols) => bars.map((bar, i) => (bar === R ? R : bar.replace(/[A-G]#?\d/g, (n) => {
  const midi = noteMidi(n);
  return noteName(chordTones(parseChord(symbols.split(' ')[i]), 48, midi - 3).pop());
})));
const PAD = { D: '[D4 A4]', A: '[E4 A4]', E: '[E4 B4]', 'F#m': '[C#4 F#4]', G: '[D4 G4]', 'C#': '[C#4 G#4]', Bm: '[F#4 B4]' };
const pad = (symbols) => eachBar(symbols, (s) => `${PAD[s]}/2~ ${PAD[s]}/4.`).map((bar, i) => `v=${i % 2 ? 94 : 100} ${bar}`);

// --- drums, on a sixteenth grid: 2 + 2 + 3 -----------------------------------------------------------
const beat = (rows) => drumGrid(rows, 240, (d) => d * 13);
const SPLIT = [
  beat({ k: '9.....7.......', s: '....8.....8...', h: '6.4.6.4.6.4.4.' }),
  beat({ k: '9..6..7.......', s: '....8.....8..5', h: '6.4.6.4.6.4.4.' }),
];
const ROLL = beat({ k: '9.......8.....', s: '....8...678889', h: '6.4.6.4.......' });
const PUNCH = beat({ k: '9.8.6.8.9.....', s: '........9.....', h: '....5.....5.5.' });
const WIDE = [beat({ k: '9.......7.....', s: '....8.......5.', oh: '..5...5...5...' }), beat({ k: '9.......7...6.', s: '....8.........', oh: '..5...5...5...' })];
const HEART = beat({ k: '8.5...........' });
const TICKS_ONLY = beat({ h: '6.3.5.3.5.3.3.' });
const HATS_IN = beat({ k: '8.5...........', h: '....4...4...4.' });
const CRASH = beat({ cr: '8.............' });
const HIT = beat({ k: '9.............', s: '9.............' });
const BUILD = [beat({ s: '5...5...5.....' }), beat({ s: '5...5...5...5.' }), beat({ s: '6.5.6.5.6.5.5.' }), beat({ s: '66667777788888' })];
const groove = (list, n, last = ROLL) => cycle(list, n).map((bar, i) => (i === n - 1 ? last : i % 8 === 7 ? ROLL : bar));
const crash = (n) => times(n, (i) => (i % 8 === 0 ? CRASH : R));

const KEYS = ['lead', 'duo', 'pad', 'arp', 'bass', 'drums', 'crash'];
const { section, block } = sectionBuilder(KEYS, { barTicks: BAR, label: (n, a, b) => `${a}-${b}: ${n}` });
const flatName = (n) => noteName(n, FLATS);
const raise = (bars) => transposeBars(bars, 1, flatName);
const add = (n, parts, raised = false) => {
  const all = Object.fromEntries(Object.entries(parts).map(([k, bars]) => [k, raised && k !== 'drums' && k !== 'crash' ? raise(bars) : bars]));
  section(n, chordsOf(n).split(' ').length, all);
};
const down = (bars) => transposeBars(bars, -24);

add('intro', { bass: fightBass(chordsOf('intro'), 92), arp: [...repeatBar(R, 4), ...run('F#m F#m G C#', TURN, EIGHTH, 78)],
  drums: [R, R, TICKS_ONLY, TICKS_ONLY, ...groove(SPLIT, 4)] });
const fight = [...FIGHT_A, ...FIGHT_B, ...FIGHT_C, ...FIGHT_END];
add('fight', { lead: lay(fight, 96), arp: run(FIGHT, TURN, EIGHTH, 76), bass: fightBass(FIGHT, 92), drums: groove(SPLIT, 16), crash: crash(16) });
add('boss', { lead: lay(BOSS_RIFF, 100), bass: lay(down(BOSS_RIFF), 96), drums: [...repeatBar(PUNCH, 7), ROLL], crash: crash(8) });
const shortFight = [...FIGHT_C, ...FIGHT_END];
add('fight, short', { lead: lay(shortFight, 98), duo: lay(under(shortFight, FIGHT_SHORT), 82), arp: run(FIGHT_SHORT, TURN, EIGHTH, 76),
  bass: fightBass(FIGHT_SHORT, 94), drums: groove(SPLIT, 8), crash: crash(8) });
add('hope', { lead: lay(HOPE_TUNE, 98), pad: pad(HOPE), arp: run(HOPE, CASCADE, 240, 74), bass: hopeBass(HOPE, 90), drums: groove(WIDE, 16), crash: crash(16) });
add('boss again', { lead: lay(BOSS_RIFF, 102), duo: lay(transposeBars(BOSS_RIFF, -12), 88), bass: lay(down(BOSS_RIFF), 98), drums: repeatBar(PUNCH, 8), crash: crash(8) });
add('one hit point', { duo: lay(LAST_BREATH, 88), pad: [...repeatBar(R, 8), ...pad('Bm Bm G G C# C# C# C#')], arp: [...repeatBar(R, 4), ...run('D D D D Bm Bm G G C# C# C# C#', TURN, EIGHTH, 62)],
  bass: [...repeatBar(R, 8), ...longBass('Bm Bm G G C# C# C# C#', 82)], drums: [...repeatBar(HEART, 8), ...repeatBar(HATS_IN, 8)] });
add('build', { lead: lay(CLIMB, 92), arp: run(chordsOf('build'), TURN, EIGHTH, 76), bass: fightBass(chordsOf('build'), 92),
  drums: [BUILD[0], BUILD[0], BUILD[1], BUILD[1], BUILD[2], BUILD[2], BUILD[3], BUILD[3]] });
add('second form', { lead: lay(fight, 102), duo: lay(under(fight, FIGHT), 86), arp: run(FIGHT, CASCADE, 240, 74), bass: fightBass(FIGHT, 96), drums: groove(SPLIT, 16), crash: crash(16) }, true);
add('hope, second form', { lead: lay(HOPE_TUNE, 104), duo: lay(under(HOPE_TUNE, HOPE), 86), pad: pad(HOPE), arp: run(HOPE, CASCADE, 240, 76), bass: hopeBass(HOPE, 94), drums: groove(SPLIT, 16), crash: crash(16) }, true);
add('it falls over', { lead: lay(FALL, 104), duo: lay(transposeBars(FALL, -12), 90), bass: lay([...down(FALL.slice(0, 4)), ...transposeBars(FALL.slice(4), -36)], 98),
  drums: [...repeatBar(PUNCH, 6), ROLL, HIT], crash: [CRASH, R, R, R, CRASH, R, R, CRASH] }, true);

// The theme's second bar leans on the ninth and falls to the root.
const OK = [[10, 'G#5'], [18, 'G#5'], [23, 'G#5'], [34, 'G#5'], [39, 'G#5'], [90, 'A5'], [98, 'A5'], [103, 'A5']]
  .map(([bar, note]) => `# ok @${bar} lead ${note}: the ninth leans on the root it falls to`).join('\n');

const text = `# Glass Cannon, by Claude and SZ. An original boss-fight theme for the Chiptune style, in a fast 7/8
# counted two-two-three: a square-wave fight theme, a unison boss riff, a tune of hope, and a second form.
# Built by tools/arranger/glass-cannon.mjs: edit the script, not this file.
${formLines.join('\n')}
${chordLines.join('\n')}
${OK}
# balance-ok bass: the chip kit's noise kick has almost no low end, so the triangle bass carries it
title: Glass Cannon
composer: Claude & SZ
about: A boss fight in seven-eight: you hit hard and have one hit point left. The hero's theme trades blows with a snarling unison riff, drops to a heartbeat when it looks lost, then comes back a half step higher, because so does the boss.
year: 2026
source: original
category: originals
style: chiptune
key: F# minor to G minor
tempo: 168
time: 7/8

track lead role=lead inst=square-lead vol=0.95
${block('lead')}

track duo role=lead2 inst=pulse-lead vol=0.8 pan=-0.25
${block('duo')}

track pad role=pad vol=1
${block('pad')}

track arp role=arp vol=1 pan=0.3
${block('arp', { perRow: 2 })}

track bass role=bass vol=0.2
${block('bass')}

track drums role=drums vol=1
${block('drums', { perRow: 2 })}

track crash role=drums vol=0.6
${block('crash')}
`;
console.log('wrote', saveSong(outDir(), 'glass-cannon.song', text));
