// Auld Lang Syne (traditional Scottish), arranged by Claude and SZ for the Studio style: New Year's
// Eve in one song. A piano remembers the tune alone in F major; a cello and then a choir take it up,
// quietly. Then the clock strikes twelve, twelve strokes on a bell over chords that climb out of F
// while a snare drum rolls, and midnight lands in G: brass, bells and fiddles, faster now, with the
// chorus twice round and a last slow line on the piano that started it.
// Built as its own script: the tune, second voice and midnight chords are written out on an
// eighth-note grid, and the piano's left hand, strings and bass follow the chords.
//   node tools/arranger/auld-lang-syne.mjs [outDir]
import {
  chordBeats, chordTones, drumGrid, entryVelocity, gridBars, heldBar, MIXED, nearestPitch,
  noteName, outDir, R, rampHits, saveSong, sectionBuilder, times, transposeBars, voiceLeader,
} from 'toneweft/compose';
import { ABOUT } from './about.mjs';

const out = outDir();
const EIGHTH = 480;
const BAR = 8 * EIGHTH;
const G = 2; // after midnight
const nm = (m) => noteName(m, MIXED);

// Bar 8 and bar 16 end with the pickup into what follows, or rest.
const VERSE = [
  'F4*3 F4 F4*2 A4*2', 'G4*3 F4 G4*2 A4*2', 'F4*3 F4 A4*2 C5*2', 'D5*6 D5*2',
  'C5*3 A4 A4*2 F4*2', 'G4*3 F4 G4*2 A4*2', 'F4*3 D4 D4*2 C4*2', 'F4*6 D5*2',
];
const CHORUS = [
  'C5*3 A4 A4*2 F4*2', 'G4*3 F4 G4*2 D5*2', 'C5*3 A4 A4*2 C5*2', 'D5*6 D5*2',
  'C5*3 A4 A4*2 F4*2', 'G4*3 F4 G4*2 A4*2', 'F4*3 D4 D4*2 C4*2', 'F4*6 r*2',
];
const LAST = 'F4*6 r*2';
const link = (bars, note) => [...bars.slice(0, 7), `F4*6 ${note}*2`];
const VERSE_CH = ['F', 'C7', 'F F F F7', 'Bb', 'F', 'C7', 'Bb Bb Bb C7', 'F'];

// A second voice for the cello and the fiddles: long notes that lean against the tune.
const SECOND = [
  'A3*4 C4*4', 'Bb3*8', 'A3*4 C4*4', 'Bb3*4 D4*4', 'C4*4 A3*4', 'Bb3*4 E3*4', 'D3*6 E3*2', 'F3*8',
];

// Midnight: the bell strikes D all the way through, a note every one of these chords can hold, and
// the last of them, D7, turns the D into the way home to G.
const MIDNIGHT_CH = ['Bb', 'Bb', 'Gm', 'Gm', 'D7', 'D7'];

// Phrases breathe over four bars; the dotted notes lean, the eighths after them stay light.
const BREATH = [-2, 1, 3, -3];
const sing = (level, late = 0) => (i) => ({ at, units }) => ({
  vel: level + BREATH[i % 4] + (at === 0 ? 5 : 0) + (units < 2 ? -8 : units >= 3 ? 3 : 0),
  off: at === 0 ? late : 0,
});
const play = (bars, level, by = 0, late = 0) => transposeBars(gridBars(bars, EIGHTH, sing(level, late)), by, nm);

const beats = (bar, key) => chordBeats(bar, BAR, 960, key);
// The piano's left hand: a low note, then the chord opening above it, rolling in eighths.
const leftHand = (bars, level, key = 0) => bars.map((bar, b) => beats(bar, key).map((c, i) => {
  const root = nearestPitch(c.bass, 43, 38, 50);
  const t = chordTones(c, root + 5, root + 20);
  const pair = i % 2 === 0 ? [i === 0 ? root : t[0], t[1]] : [t[2], t[1]];
  return pair.map((n, j) => `${nm(n)}/8:${level + BREATH[b % 4] + (i === 0 && j === 0 ? 8 : j ? -4 : 0)}`).join(' ');
}).join(' '));
// After midnight the piano stamps: bass on the beat, chord off it.
const stride = (bars, level, key) => bars.map((bar) => beats(bar, key).map((c, i) => {
  const root = nearestPitch(i % 2 ? (c.pc + 7) % 12 : c.bass, 43, 38, 50);
  return `${nm(root)}/8:${level + (i % 2 ? 0 : 6)} [${chordTones(c, 55, 70).slice(0, 3).map(nm).join(' ')}]/8:${level - 6}`;
}).join(' '));
const padChord = voiceLeader([53, 57, 60], 50, 67, nm);
const pad = (bars, level, key = 0) => entryVelocity(level, bars.map((bar) => heldBar(bar, padChord, BAR, key)));
const bass = (bars, level, key = 0) => bars.map((bar) => {
  const b = beats(bar, key);
  return [b[0], b[2]].map((c, i) => `${nm(nearestPitch(i && c === b[0] ? (c.pc + 7) % 12 : c.bass, 43, 38, 50))}/2:${level - 6 * i}`).join(' ');
});

const hit = (digit) => digit * 12;
const drums = (rows) => drumGrid(rows, EIGHTH, hit);
const SOFT = [drums({ k: '6.......', rim: '....4...', h: '..3...3.' }), drums({ k: '6....4..', rim: '....4...', h: '..3...3.' })];
const REEL = [drums({ k: '8...7...', s: '..7...7.', h: '45.545.5' }), drums({ k: '8..57...', s: '..7...75', h: '45.545..' })];
const FILL = drums({ k: '8...8...', s: '..676788' });
const kit = (pair, n) => times(n, (i) => (i === n - 1 ? FILL : pair[i % 2]));

const KEYS = ['piano', 'cello', 'choir', 'brass', 'fiddles', 'clock', 'glock', 'left', 'pad', 'bass', 'drums', 'crash'];
const { tracks, section, block, sections, startOf } = sectionBuilder(KEYS, {
  barTicks: BAR, label: (name, start, end) => `${name} (bars ${start}-${end})`,
});

section('Intro: the piano remembers the last line', 4, {
  piano: play([...CHORUS.slice(5, 7), 'F4*8', 'r*4 r*2 C4*2'], 72, 0, 10),
  left: leftHand(['C7', 'Bb Bb Bb C7', 'F', 'F'], 54),
});
section('Verse 1: piano alone', 8, {
  piano: play(VERSE, 82, 0, 12),
  left: leftHand(VERSE_CH, 56),
});
section('Chorus 1: the cello under it', 8, {
  piano: play(CHORUS, 86, 0, 10),
  cello: play([...SECOND.slice(0, 7), 'F3*6 C4*2'], 74),
  left: leftHand(VERSE_CH, 58),
  pad: pad(VERSE_CH, 60),
});
section('Verse 2: the cello sings', 8, {
  cello: play(link(VERSE, 'r'), 90, 0, 10),
  left: leftHand(VERSE_CH, 58),
  pad: pad(VERSE_CH, 54),
  bass: bass(VERSE_CH, 66),
  drums: times(8, (i) => SOFT[i % 2]),
  choir: [...Array(7).fill(R), ...play(['r*4 r*2 D4*2'], 80, 12)],
});
section('Chorus 2: a choir', 8, {
  choir: play(CHORUS, 92),
  cello: play(SECOND, 80),
  piano: play([R, 'r*4 E5*2 G5*2', R, 'r*2 F5*2 Bb5*4', R, 'r*4 E5*2 G5*2', R, 'r*2 A5*2 C6*4'], 64),
  left: leftHand(VERSE_CH, 60),
  pad: pad(VERSE_CH, 58),
  bass: bass(VERSE_CH, 72),
  drums: times(8, (i) => SOFT[i % 2]),
});
section('Midnight: twelve strokes', 6, {
  // A big clock: the stroke sounds in two octaves, and the first four ring almost alone.
  clock: times(6, (i) => `[D3 D4]/2:${106 + i * 3} [D3 D4]/2:${104 + i * 3}`),
  pad: pad(MIDNIGHT_CH, 66),
  piano: play([R, R, 'r*2 G4*2 Bb4*4', 'r*2 Bb4*2 D5*4', 'r*2 A4*2 C5*2 D5*2', 'F#5*8'], 54),
  bass: ['Bb', 'Bb', 'Gm', 'Gm', 'D7', 'D7'].map((c, i) => `${nm([46, 46, 43, 43, 38, 38][i])}/1:${62 + i * 4}`),
  drums: [R, R, R, `r/2 ${rampHits('s', 8, 16, 30, 2)}`, rampHits('s', 16, 16, 46, 2), rampHits('s', 16, 16, 78, 2)],
  brass: [...Array(5).fill(R), ...play(['r*4 r*2 C4*2'], 92, G)],
});
section('Verse 3: a new year, brass and fiddles', 8, {
  brass: play(VERSE, 98, G),
  fiddles: play(SECOND, 84, G + 12),
  left: stride(VERSE_CH, 70, G),
  pad: pad(VERSE_CH, 60, G),
  bass: bass(VERSE_CH, 84, G),
  drums: kit(REEL, 8),
  clock: ['[G3 G4]/1:104', ...Array(7).fill(R)],
  crash: ['cr/1:96', ...Array(7).fill(R)],
});
section('Chorus 3: everybody', 8, {
  brass: play(link(CHORUS, 'D5'), 102, G),
  choir: play(link(CHORUS, 'D5'), 94, G),
  fiddles: play(SECOND, 88, G + 12),
  left: stride(VERSE_CH, 74, G),
  pad: pad(VERSE_CH, 62, G),
  bass: bass(VERSE_CH, 88, G),
  drums: kit(REEL, 8),
  crash: ['cr/1:92', ...Array(7).fill(R)],
});
section('Chorus 4: once more round, bells on top', 8, {
  brass: play([...CHORUS.slice(0, 7), LAST], 104, G),
  choir: play([...CHORUS.slice(0, 7), LAST], 98, G),
  fiddles: play(CHORUS, 92, G + 12),
  glock: play(CHORUS, 76, G),
  cello: play(SECOND, 86, G),
  left: stride(VERSE_CH, 76, G),
  pad: pad(VERSE_CH, 76, G),
  bass: bass(VERSE_CH, 90, G),
  drums: [...times(7, (i) => REEL[i % 2]), 'k/4:96 r/2.'],
  crash: ['cr/1:96', ...Array(7).fill(R)],
});
section('Close: the piano, alone again', 5, {
  piano: play([CHORUS[5], CHORUS[6], 'F4*8', 'F5*8~', 'F5*8'], 74, G, 14),
  left: [...leftHand(['C7', 'Bb Bb Bb C7', 'F'], 52, G), '[G2 D3 B3]/1:52~', '[G2 D3 B3]/1'],
  pad: [R, R, ...pad(['F', 'F', 'F'], 58, G)],
  clock: [R, R, R, 'G4/1:62', R],
});

const total = tracks.piano.length;
const midnight = startOf('Midnight');
const party = startOf('Verse 3');
const OK = [['Chorus 1', 'piano'], ['Verse 2', 'cello'], ['Chorus 2', 'choir']]
  .flatMap(([name, track]) => [1, 5].map((n) => `# ok @${startOf(name) + n} ${track} F4: the tune's light passing eighth between two Gs`))
  .join('\n');
const text = `# Auld Lang Syne, arranged by Claude and SZ for the Studio style. Built by
# tools/arranger/auld-lang-syne.mjs: piano, cello and choir in F, a clock striking twelve, then brass,
# fiddles and bells in G, and the piano alone to close.
${OK}
# balance-ok @${midnight}-${party} clock: midnight strikes over everything else
title: Auld Lang Syne
composer: Traditional (Scottish)
arranger: Claude & SZ
about: ${ABOUT['auld-lang-syne']}
year: traditional
source: public-domain
category: carols
key: F major to G major
style: studio
tempo: 88
time: 4/4

@bars ${midnight}-${midnight + 5} tempo=84..100
@bar ${party} tempo=116
@bars ${total - 5}-${total} tempo=92..62

track piano role=lead inst=grand-piano vol=0.8
${block('piano')}

track cello role=counter inst=cello vol=0.8 pan=-0.2
${block('cello')}

track choir role=lead inst=choir-aah vol=0.8 pan=0.1
${block('choir')}

track brass role=lead inst=fm-brass vol=0.75
${block('brass')}

track fiddles role=lead2 inst=strings vol=0.8 pan=0.25
${block('fiddles')}

track clock role=lead2 inst=fm-bells vol=1
${block('clock')}

track glock role=lead2 inst=glockenspiel vol=0.8 pan=0.3
${block('glock')}

track left role=chords inst=grand-piano vol=0.55 pan=-0.1
${block('left')}

track pad role=pad inst=string-pad vol=0.6
${block('pad')}

track bass role=bass inst=string-bass vol=0.45
${block('bass')}

track drums role=drums inst=studio-kit vol=0.65
${block('drums')}

track crash role=drums inst=studio-kit vol=0.4
${block('crash')}
`;
saveSong(out, 'auld-lang-syne.song', text);
console.log(`wrote ${out}/auld-lang-syne.song (${total} bars: ${sections.map((s) => s.name.split(':')[0]).join(', ')})`);
