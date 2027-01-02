// The Holly and the Ivy (traditional English), arranged by DeepSeek Flash, Claude Opus 5.5 and SZ for
// the Lo-fi style as a brushed waltz: brushes and an upright bass count in, the muted trumpet sings the
// first verse over Rhodes, the flute the second over a plucked arpeggio, a buzzy plucked lead takes a
// solo, the trumpet and flute sing the third in thirds, the refrain comes back softly on Rhodes and
// flute, and the last line slows to a close.
// Built as its own script so each verse has its own lineup and the solo is written out.
//   node tools/arranger/the-holly-and-the-ivy.mjs [outDir]
import {
  chordBeats, chordRuns, chordTones, entryVelocity, FLATS, heldBar, nearestPitch, noteMidi, noteName,
  outDir, R, saveSong, sectionBuilder, voiceLeader,
} from 'toneweft/compose';
import { ABOUT } from './about.mjs';

const out = outDir();
const BAR = 2880; // 3/4
const BEAT = 960;

// The verse (bars 1-8) and the refrain (bars 9-16) share the tune; bar 14 fits the refrain's words.
const TUNE = [
  'F4/4 F4/8 F4/8 F4/4', 'D5/4 C5/4 A4/4~', 'A4/8 F4/8 F4/8 F4/8 F4/4', 'D5/4 C5/2',
  'C5/8 Bb4/8 A4/8 G4/8 F4/4', 'A4/8 A4/8 D4/8 D4/8 C4/4', 'F4/8 G4/8 A4/8 Bb4/8 A4/4', 'G4/4 F4/2',
  'F4/4 F4/8 F4/8 F4/4', 'D5/4 C5/4 A4/4~', 'A4/8 F4/8 F4/8 F4/8 F4/4', 'D5/4 C5/2',
  'C5/8 Bb4/8 A4/8 G4/8 F4/4', 'A4/4 D4/8 D4/8 C4/4', 'F4/8 G4/8 A4/8 Bb4/8 A4/4', 'G4/4 F4/2',
];
// A chord a beat where the tune moves through it.
const HALF = ['F', 'Bb F F', 'F', 'Gm C C', 'Bb C Bb', 'F Dm C', 'Bb Bb F', 'C F F'];
const HARMONY = [...HALF, ...HALF];

// The solo: a plucked line of its own over the carol's chords.
const SOLO = ['A4/8 C5/8 F5/4 C5/4', 'D5/8 F5/8 Bb5/4 F5/4', 'E5/8 G5/8 C6/4 G5/4', 'A5/2 F5/4',
  'D5/8 F5/8 A5/4 F5/4', 'Bb4/8 D5/8 F5/4 D5/4', 'C5/8 E5/8 G5/4 Bb5/4', 'G5/2 r/4'];
const SOLO_CH = ['F', 'Bb', 'C', 'F', 'Dm', 'Bb', 'C7', 'C7'];

// ---------------------------------------------------------------- this song's parts

const nm = (m) => noteName(m, FLATS);
const beats = (bar) => chordBeats(bar, BAR, BEAT);

// The flute a third above the trumpet in verse 3, along the F-major scale.
const SCALE = [5, 7, 9, 10, 0, 2, 4];
const thirdAbove = (bar) => bar.replace(/\b[A-G](?:#|b)?\d\b/g, (name) => {
  const m = noteMidi(name);
  const degree = SCALE.indexOf(m % 12);
  return nm(m + ((SCALE[(degree + 2) % 7] - (m % 12) + 12) % 12));
});

// Rhodes: "pah-pah" on two and three, or the chord held.
const keysChord = voiceLeader([57, 60, 65], 53, 69, nm);
const pahs = (bar) => beats(bar).map((c, i) => (i === 0 ? 'r/4' : `${keysChord(c)}/4`)).join(' ');
const keysHeld = (bar) => heldBar(bar, keysChord, BAR);

// The muted pluck: up through each beat's chord in eighths.
const pluckBar = (bar) => beats(bar).map((c, i) => {
  const t = chordTones(c, 60, 81);
  return [[0, 2], [1, 3], [2, 1]][i].map((k) => `${nm(t[k])}/8`).join(' ');
}).join(' ');

// The upright bass (written an octave above where it sounds): the root on one, the fifth on three.
let bassPrev = 48;
const bassBar = (bar) => {
  const runs = chordRuns(bar, BAR);
  if (runs.length === 1) {
    const c = runs[0].chord;
    const root = bassPrev = nearestPitch(c.bass, bassPrev, 41, 53);
    return `${nm(root)}/4 r/4 ${nm(nearestPitch((c.pc + 7) % 12, root, 41, 55))}/4`;
  }
  const b = beats(bar);
  return b.map((c, i) => (i === 0 || c !== b[i - 1]
    ? `${nm(bassPrev = nearestPitch(c.bass, bassPrev, 41, 53))}/4` : 'r/4')).join(' ');
};

const padChord = voiceLeader([53, 57, 60], 48, 64, nm);
const padBar = (bar) => heldBar(bar, padChord, BAR);

const BRUSH = 'k/4 h/4 h/4';
const BRUSH_FULL = 'k/4 s/4+18 h/8-6 h/8';
const TURN = 'k/4 s/8 s/8+12 s/8 s/8';

// ---------------------------------------------------------------- the arrangement

const KEYS = ['trumpet', 'flute', 'solo', 'pluck', 'keys', 'pad', 'bass', 'drums'];
const { tracks, section, block, sections } = sectionBuilder(KEYS, {
  barTicks: BAR,
  label: (name, start, end) => `${name} (bars ${start}-${end})`,
});

section('Intro: brushes and the upright bass', 4, {
  bass: entryVelocity(70, ['F', 'Bb F F', 'C F F', 'F'].map(bassBar)),
  drums: entryVelocity(60, [BRUSH, BRUSH, BRUSH, TURN]),
});

section('Verse 1: muted trumpet over Rhodes', 16, {
  trumpet: entryVelocity(84, TUNE),
  keys: entryVelocity(56, HARMONY.map(pahs)),
  bass: entryVelocity(70, HARMONY.map(bassBar)),
  drums: entryVelocity(62, [...Array(15).fill(BRUSH), TURN]),
});

section('Verse 2: flute over a plucked arpeggio', 16, {
  flute: entryVelocity(84, TUNE),
  pluck: entryVelocity(60, HARMONY.map(pluckBar)),
  keys: entryVelocity(50, HARMONY.map(keysHeld)),
  bass: entryVelocity(72, HARMONY.map(bassBar)),
  drums: entryVelocity(64, [...Array(15).fill(BRUSH_FULL), TURN]),
});

section('Break: a buzzy plucked solo', 8, {
  solo: entryVelocity(84, SOLO),
  keys: entryVelocity(54, SOLO_CH.map(pahs)),
  bass: entryVelocity(72, SOLO_CH.map(bassBar)),
  drums: entryVelocity(64, [...Array(7).fill(BRUSH_FULL), TURN]),
});

section('Verse 3: trumpet and flute in thirds', 16, {
  trumpet: entryVelocity(88, TUNE),
  flute: entryVelocity(66, TUNE.map(thirdAbove)),
  pluck: entryVelocity(56, HARMONY.map(pluckBar)),
  keys: entryVelocity(54, HARMONY.map(pahs)),
  pad: entryVelocity(48, HARMONY.map(padBar)),
  bass: entryVelocity(68, HARMONY.map(bassBar)),
  drums: entryVelocity(68, [...Array(15).fill(BRUSH_FULL), TURN]),
});

section('The refrain once more, softly', 8, {
  flute: entryVelocity(72, TUNE.slice(8)),
  keys: entryVelocity(54, HALF.map(keysHeld)),
  pad: entryVelocity(46, HALF.map(padBar)),
  bass: [R, R, R, R, ...entryVelocity(46, HALF.slice(4).map(bassBar))],
});

const CODA_CH = ['Bb Bb F', 'C F F', 'F', 'F'];
section('Coda: the last line, slowing', 4, {
  trumpet: entryVelocity(80, [TUNE[14], 'G4/4 F4/2~', 'F4/2.', R]),
  flute: entryVelocity(60, [TUNE[14], 'G4/4 F4/2~', 'F4/2.', R].map((b) => (b === R ? R : thirdAbove(b)))),
  keys: entryVelocity(52, CODA_CH.map(keysHeld)),
  pad: entryVelocity(48, CODA_CH.map(padBar)),
  bass: entryVelocity(50, [bassBar(CODA_CH[0]), bassBar(CODA_CH[1]), `${nm(41)}/2.`, R]),
  drums: ['v=58 ' + BRUSH, 'k/4 r/2', 'k/2.', R],
});

const total = tracks.trumpet.length;
const text = `# The Holly and the Ivy, arranged by DeepSeek Flash, Claude Opus 5.5 and SZ for the Lo-fi style. Built by
# tools/arranger/the-holly-and-the-ivy.mjs: a brushed waltz with muted trumpet, flute, a plucked solo,
# trumpet and flute in thirds, and the refrain once more, softly.
title: The Holly and the Ivy
composer: Traditional (English)
arranger: DeepSeek Flash, Claude Opus 5.5 & SZ
about: ${ABOUT['the-holly-and-the-ivy']}
year: traditional
source: public-domain
category: carols
key: F major
style: lofi
tempo: 84
time: 3/4

@bars ${total - 3}-${total} tempo=84..64

track trumpet role=lead inst=soft-lead vol=0.7
${block('trumpet')}

track flute role=lead inst=soft-flute vol=0.6 pan=0.15
${block('flute')}

track solo role=lead inst=radio-lead vol=0.6 pan=-0.1
${block('solo')}

track pluck role=arp inst=muted-pluck vol=0.7 pan=-0.25
${block('pluck')}

track keys role=chords inst=tine-keys vol=0.5 pan=0.2
${block('keys')}

track pad role=pad inst=tape-pad vol=0.75
${block('pad')}

track bass role=bass inst=round-bass vol=0.35
${block('bass')}

track drums role=drums vol=0.6
${block('drums')}
`;
saveSong(out, 'the-holly-and-the-ivy.song', text);
console.log(`wrote ${out}/the-holly-and-the-ivy.song (${total} bars: ${sections.map((s) => s.name.split(':')[0]).join(', ')})`);
