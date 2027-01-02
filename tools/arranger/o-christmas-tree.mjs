// O Christmas Tree (O Tannenbaum, traditional German), arranged by Claude Opus 5.5 and SZ for the
// Orchestral style as a slow waltz: a celesta plays the last line like a music box, the flute sings the
// first verse over a harp waltz, the cello the second under a high violin line, a celesta interlude
// with a tune of its own, the oboe the third with bells in its middle, and the strings the last with
// the flute an octave above, slowing to a held chord.
// Built as its own script so each verse has its own lineup and the interlude is written out.
//   node tools/arranger/o-christmas-tree.mjs [outDir]
import {
  chordBeats, entryVelocity, heldBar, nearestPitch, noteName, outDir, R, saveSong, sectionBuilder,
  SHARPS, transposeBars, voiceLeader,
} from 'toneweft/compose';
import { ABOUT } from './about.mjs';

const out = outDir();
const BAR = 2880; // 3/4
const BEAT = 960;

// The tune; each verse is picked up by an eighth-note D.
const PICKUP = 'r/2 r/8 D4/8';
const TUNE = [
  'G4/8. G4/16 G4/4. A4/8', 'B4/8. B4/16 B4/4. B4/8', 'A4/8 B4/8 C5/4 F#4/4', 'A4/4 G4/4 r/8 D4/8',
  'G4/8. G4/16 G4/4. A4/8', 'B4/8. B4/16 B4/4. B4/8', 'A4/8 B4/8 C5/4 F#4/4', 'A4/4 G4/4 r/8 D5/8',
  'D5/8 B4/8 E5/4. D5/8', 'D5/8 C5/8 C5/4. C5/8', 'C5/8 A4/8 D5/4. C5/8', 'C5/8 B4/8 B4/4 r/8 D4/8',
  'G4/8. G4/16 G4/4. A4/8', 'B4/8. B4/16 B4/4. B4/8', 'A4/8 B4/8 C5/4 F#4/4', 'A4/4 G4/4 r/4',
];
const LINK = 'A4/4 G4/4 r/8 D4/8';
const HARMONY = [
  'G', 'G', 'G D7 D7', 'D7 G G',
  'G', 'G', 'G D7 D7', 'D7 G G',
  'G C C', 'D7', 'D7', 'G',
  'G', 'G', 'G D7 D7', 'D7 G G',
];

// The celesta's interlude: a waltz tune of its own over the carol's chords.
const INTERLUDE = ['E5/4 G5/4 C6/4', 'F#5/4 A5/4 D6/4', 'D6/2 B5/4', 'G5/2.', 'A5/4 C6/4 E6/4', 'D6/4 C6/4 A5/4', 'B5/4 G5/4 D5/4', 'C5/2 r/4'];
const INTERLUDE_CH = ['C', 'D', 'G', 'Em', 'Am', 'D7', 'G', 'D7'];

// ---------------------------------------------------------------- this song's parts

const nm = (m) => noteName(m, SHARPS);
const up = (bars, by) => transposeBars(bars, by, nm);
const beats = (bar) => chordBeats(bar, BAR, BEAT);

// The harp's waltz: the bass note on one, the chord on two and three.
const harpChord = voiceLeader([59, 62, 67], 55, 69, nm);
let harpBass = 43;
const harpWaltz = (bar) => beats(bar).map((c, i) =>
  (i === 0 ? `${nm(harpBass = nearestPitch(c.bass, harpBass, 40, 52))}/4` : `${harpChord(c)}/4`)).join(' ');

const padChord = voiceLeader([55, 59, 62], 50, 66, nm);
const padBar = (bar) => heldBar(bar, padChord, BAR);

// The low strings on one.
let lowPrev = 43;
const lowBar = (bar) => beats(bar).map((c, i) => (i === 0 ? `${nm(lowPrev = nearestPitch(c.bass, lowPrev, 36, 50))}/4` : 'r/4')).join(' ');

// A high violin line over the cello's verse: a long third or fifth of each bar's chord, near the last.
let highPrev = 74;
const highBar = (bar) => {
  const c = beats(bar)[0];
  const options = [(c.pc + c.iv[1]) % 12, (c.pc + 7) % 12].map((pc) => nearestPitch(pc, highPrev, 71, 83));
  highPrev = options.reduce((a, n) => (Math.abs(n - highPrev) <= Math.abs(a - highPrev) ? n : a));
  return `${nm(highPrev)}/2.`;
};

const WALTZ = 'k/4 r/2';

// ---------------------------------------------------------------- the arrangement

const KEYS = ['flute', 'cello', 'oboe', 'strings', 'celesta', 'bells', 'high', 'harp', 'pad', 'low', 'timpani'];
const { tracks, section, block, sections, startOf } = sectionBuilder(KEYS, {
  barTicks: BAR,
  label: (name, start, end) => `${name} (bars ${start}-${end})`,
});

section('Intro: the last line on celesta, like a music box', 4, {
  celesta: entryVelocity(76, [...up(TUNE.slice(12, 15), 12), 'A5/4 G5/4 r/4']),
  harp: entryVelocity(54, HARMONY.slice(12).map(harpWaltz)),
  flute: [R, R, R, 'v=80 ' + PICKUP],
});

section('Verse 1: flute over a harp waltz', 16, {
  flute: entryVelocity(82, [...TUNE.slice(0, 15), LINK]),
  harp: entryVelocity(58, HARMONY.map(harpWaltz)),
  low: entryVelocity(60, HARMONY.map(lowBar)),
});

section('Verse 2: cello under a high violin line', 16, {
  cello: entryVelocity(86, transposeBars(TUNE, -12, nm)),
  high: entryVelocity(86, HARMONY.map(highBar)),
  harp: entryVelocity(54, HARMONY.map(harpWaltz)),
  pad: entryVelocity(50, HARMONY.map(padBar)),
  low: entryVelocity(60, HARMONY.map(lowBar)),
});

section('Interlude: the celesta\'s own waltz', 8, {
  celesta: entryVelocity(80, INTERLUDE),
  pad: entryVelocity(50, INTERLUDE_CH.map(padBar)),
  low: entryVelocity(58, INTERLUDE_CH.map(lowBar)),
  oboe: [...Array(7).fill(R), 'v=80 ' + PICKUP],
});

section('Verse 3: oboe, bells in the middle', 16, {
  oboe: entryVelocity(84, [...TUNE.slice(0, 15), LINK]),
  bells: [...Array(8).fill(R), ...entryVelocity(60, TUNE.slice(8, 12)), ...Array(4).fill(R)],
  harp: entryVelocity(56, HARMONY.map(harpWaltz)),
  pad: entryVelocity(54, HARMONY.map(padBar)),
  low: entryVelocity(62, HARMONY.map(lowBar)),
  timpani: entryVelocity(50, Array(16).fill(WALTZ)),
});

section('Verse 4: strings, the flute an octave up', 16, {
  strings: entryVelocity(98, [...TUNE.slice(0, 15), 'A4/4 G4/2~']),
  flute: entryVelocity(66, up([...TUNE.slice(0, 15), 'A4/4 G4/2'], 12)),
  harp: entryVelocity(60, HARMONY.map(harpWaltz)),
  pad: entryVelocity(58, HARMONY.map(padBar)),
  low: entryVelocity(68, HARMONY.map(lowBar)),
  timpani: ['v=70 [k cr]/4 r/2', ...entryVelocity(56, Array(14).fill(WALTZ)), 'k/4 k/8 k/8 k/4'],
});

section('Coda: the held chord', 2, {
  strings: ['G4/2.~', 'G4/2.'],
  celesta: [R, 'v=66 G5/4 B5/4 D6/4'],
  harp: ['v=60 G3/8 B3/8 D4/8 G4/8 B4/8 D5/8', R],
  pad: entryVelocity(56, ['G', 'G'].map(padBar)),
  low: entryVelocity(64, ['G2/2.', 'G2/2.']),
  timpani: ['v=80 [k cr]/2.', R],
});

const total = tracks.flute.length;

// Bar 12's eighth-note C, stepping down to B, brushes the G chord's B, as the tune always has.
const ok = [['Verse 1', 'flute', 'C5'], ['Verse 2', 'cello', 'C4'], ['Verse 3', 'oboe', 'C5'], ['Verse 3', 'bells', 'C5'],
  ['Verse 4', 'strings', 'C5'], ['Verse 4', 'flute', 'C6']]
  .map(([name, track, note]) => `# ok @${startOf(name) + 11} ${track} ${note}: a passing eighth in the tune, onto the B of the G chord`).join('\n');
const text = `# O Christmas Tree, arranged by Claude Opus 5.5 and SZ for the Orchestral style. Built by
# tools/arranger/o-christmas-tree.mjs: a slow waltz in four verses (flute, cello under a high violin
# line, oboe with bells, strings with the flute above) and a celesta interlude of its own.
title: O Christmas Tree
composer: Traditional (German)
arranger: Claude Opus 5.5 & SZ
about: ${ABOUT['o-christmas-tree']}
year: traditional
source: public-domain
category: carols
key: G major
style: orchestral
tempo: 88
time: 3/4

@bars ${total - 3}-${total} tempo=88..62
${ok}

track flute role=lead inst=woodwind vol=0.7
${block('flute')}

track cello role=lead inst=bank:cello vol=0.9 pan=-0.1
${block('cello')}

track oboe role=lead inst=oboe vol=0.7
${block('oboe')}

track strings role=lead inst=strings vol=1
${block('strings')}

track celesta role=lead inst=bank:celesta vol=0.8 pan=0.2
${block('celesta')}

track bells role=lead2 inst=bells vol=0.5 pan=0.3
${block('bells')}

track high role=counter inst=strings vol=1 pan=0.25
${block('high')}

track harp role=arp inst=bank:pluck vol=0.6 pan=-0.3
${block('harp')}

track pad role=pad inst=string-pad vol=0.6
${block('pad')}

track low role=bass inst=low-strings vol=0.35
${block('low')}

track timpani role=drums vol=0.4
${block('timpani')}
`;
saveSong(out, 'o-christmas-tree.song', text);
console.log(`wrote ${out}/o-christmas-tree.song (${total} bars: ${sections.map((s) => s.name.split(':')[0]).join(', ')})`);
