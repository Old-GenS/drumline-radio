// O Holy Night (Adolphe Adam, 1847), arranged by DeepSeek Flash, Claude Opus 5.5 and SZ for the
// Cinematic style: a rolling piano opens, the cello sings the verse with the bass and a pad rising
// under it, the strings and choir take the refrain, a two-bar piano interlude turns to B-flat, the
// refrain returns in E-flat with the cello an octave below the tune, and the last Eb chord is held.
// Built as its own script so the rolling 6/8 accompaniment, the key change and the held ending are
// written out.
//   node tools/arranger/o-holy-night.mjs [outDir]
import {
  chordRuns, durationText, entryVelocity, FLATS, heldBar, nearestPitch, noteName, outDir, saveSong,
  sectionBuilder, SHARPS, transposeBars, voiceLeader,
} from 'toneweft/compose';
import { ABOUT } from './about.mjs';

const out = outDir();
const BAR = 2880; // 6/8, two dotted quarters

// The verse (bars 1-26) and the refrain (bars 27-50), as published.
const TUNE = [
  'F#4/4. F#4/4 F#4/8', 'A4/4.~ A4/4 A4/8', 'B4/4 B4/8 G4/4 B4/8', 'D5/2.',
  'A4/4 A4/8 F#4/4 E4/8', 'D4/4. F#4/4 G4/8', 'A4/4. G4/4 E4/8', 'D4/2.~',
  'D4/2 r/4', 'F#4/4. F#4/4 F#4/8', 'A4/4.~ A4/4 A4/8', 'B4/4 B4/8 G4/4 B4/8',
  'D5/2.', 'A4/4 A4/8 G#4/4 F#4/8', 'C#5/4. A4/4 B4/8', 'C#5/4. D5/4 C#5/8',
  'F#4/2.~', 'F#4/4. r/4 A4/8', 'A4/4. B4/4.', 'E4/4. A4/4.',
  'B4/4 A4/8 D5/4 F#4/8', 'B4/4. A4/4 A4/8', 'A4/4. B4/4.', 'E4/4. A4/4.',
  'B4/4 A4/8 D5/4 F#4/8', 'A4/4.~ A4/4 r/8',
  'D5/2.~', 'D5/4 r/8 C#5/4 B4/8', 'C#5/2.~', 'C#5/4 r/8 C#5/4.', 'E5/2.~',
  'E5/8 r/8 B4/8 B4/4 B4/8', 'D5/2.~', 'D5/4. r/4 D5/8', 'F#5/2.', 'E5/4.~ E5/4 A4/8',
  'D5/2.~', 'D5/4 r/8 C#5/4 B4/8', 'A4/2.~', 'A4/8 r/8 A4/8 B4/4 A4/8', 'A4/2.~',
  'A4/4 r/8 D5/4.', 'E5/2.~', 'E5/4 r/8 A4/4.', 'F#5/2.~', 'F#5/4. E5/4.', 'D5/4.~ D5/4 r/8',
  'C#5/4. D5/4 E5/8', 'D5/2.~', 'D5/2 r/4',
];
// One symbol a bar or one per half-bar chord; the refrain cadences through F-sharp minor and B minor.
const HARMONY = [
  'D', 'D', 'G', 'D', 'D', 'D', 'A', 'D', 'D', 'D', 'D', 'G', 'D', 'D C#', 'F#m', 'C#',
  'F#m', 'F#m A', 'A', 'A', 'D', 'G D', 'A', 'A', 'D', 'D',
  'Bm', 'Bm', 'F#m', 'F#m', 'Em', 'Em', 'Bm', 'Bm', 'D', 'A', 'D', 'G', 'D', 'A', 'D', 'D',
  'A', 'A', 'D', 'D A', 'D', 'A', 'D', 'D',
];

// ---------------------------------------------------------------- this song's parts

const sharp = (m) => noteName(m, SHARPS);
const flat = (m) => noteName(m, FLATS);
// The piano's rolling 6/8 accompaniment: root, fifth, tenth, then back down a whole bar, or up a
// half-bar's three eighths. Each half-bar uses its own chord.
function rollingBar(bar, shift = 0) {
  const name = shift === 0 ? sharp : flat;
  return chordRuns(bar, BAR, shift).map(({ chord, ticks }) => {
    const root = 48 + chord.pc;
    const fifth = root + chord.iv[2];
    const tenth = root + 12 + chord.iv[1];
    const path = ticks === 2880 ? [root, fifth, tenth, tenth, fifth, root] : [root, fifth, tenth];
    return path.map((n) => `${name(n)}/8`).join(' ');
  }).join(' ');
}

// The bass holds each chord's root for the chord's length, nearest the last one.
let bassPrev = 43;
function bassBar(bar, shift = 0) {
  const name = shift === 0 ? sharp : flat;
  return chordRuns(bar, BAR, shift).map(({ chord, ticks }) => {
    bassPrev = nearestPitch(chord.bass, bassPrev, 33, 48);
    return `${name(bassPrev)}${durationText(ticks)}`;
  }).join(' ');
}

// The pad moves in three voices, with a separate voice leader for the E-flat spelling.
const padSharp = voiceLeader([50, 54, 57], 47, 64, sharp);
const padFlat = voiceLeader([51, 55, 58], 47, 64, flat);
function padBar(bar, shift = 0) {
  return heldBar(bar, shift ? padFlat : padSharp, BAR, shift);
}

// ---------------------------------------------------------------- the arrangement

const KEYS = ['piano', 'cello', 'strings', 'choir', 'pad', 'bass'];
const { tracks, section, block, sections, startOf } = sectionBuilder(KEYS, {
  barTicks: BAR,
  label: (name, start, end) => `${name} (bars ${start}-${end})`,
});

const VERSE_TUNE = TUNE.slice(0, 26);
const REFRAIN_TUNE = TUNE.slice(26);
const VERSE_CH = HARMONY.slice(0, 26);
const REFRAIN_CH = HARMONY.slice(26);

section('Intro: the piano alone', 2, {
  piano: entryVelocity(64, ['D', 'D'].map((b) => rollingBar(b))),
});

section('Verse: cello over the rolling piano, the pad rising', 26, {
  cello: entryVelocity(84, VERSE_TUNE),
  piano: entryVelocity(60, VERSE_CH.map((b) => rollingBar(b))),
  bass: entryVelocity(64, VERSE_CH.map((b) => bassBar(b))),
  pad: [...Array(18).fill('R'), ...entryVelocity(46, VERSE_CH.slice(18).map((b) => padBar(b)))],
});

section('Refrain: strings and choir', 24, {
  strings: entryVelocity(96, REFRAIN_TUNE),
  choir: entryVelocity(78, REFRAIN_TUNE),
  piano: entryVelocity(64, REFRAIN_CH.map((b) => rollingBar(b))),
  pad: entryVelocity(54, REFRAIN_CH.map((b) => padBar(b))),
  bass: entryVelocity(70, REFRAIN_CH.map((b) => bassBar(b))),
});

section('Interlude: the piano turns to B-flat', 2, {
  piano: entryVelocity(54, ['D', 'Bb'].map((b) => rollingBar(b))),
});

const EB_TUNE = transposeBars(REFRAIN_TUNE, 1, flat);
const EB_CELLO = transposeBars(REFRAIN_TUNE, -11, flat);
section('Refrain in E-flat: strings, choir and cello an octave below', 24, {
  strings: entryVelocity(100, EB_TUNE),
  choir: entryVelocity(66, EB_TUNE),
  cello: entryVelocity(78, EB_CELLO),
  piano: entryVelocity(54, REFRAIN_CH.map((b) => rollingBar(b, 1))),
  pad: entryVelocity(58, REFRAIN_CH.map((b) => padBar(b, 1))),
  bass: entryVelocity(74, REFRAIN_CH.map((b) => bassBar(b, 1))),
});

const codaPad = heldBar('Eb', padFlat, BAR);
const codaPianoVoicing = voiceLeader([51, 55, 58], 48, 72, flat);
const codaPiano = heldBar('Eb', codaPianoVoicing, BAR);
const codaBass = `${flat(39)}/2.`;
section('Coda: the E-flat chord held', 2, {
  piano: [entryVelocity(58, [codaPiano])[0], codaPiano],
  pad: [entryVelocity(56, [codaPad])[0], codaPad],
  bass: [entryVelocity(68, [codaBass])[0], codaBass],
});

const total = tracks.piano.length;
const PASSING = 'a passing note in the tune against the chord tone beneath it';
const ok = [
  [startOf('Verse') + 15, 'cello', 'D5'],
  [startOf('Refrain') + 21, 'strings', 'D5'],
  [startOf('Refrain') + 21, 'choir', 'D5'],
  [startOf('Refrain in E-flat') + 21, 'strings', 'Eb5'],
  [startOf('Refrain in E-flat') + 21, 'choir', 'Eb5'],
  [startOf('Refrain in E-flat') + 21, 'cello', 'Eb4'],
].map(([bar, track, note]) => `# ok @${bar} ${track} ${note}: ${PASSING}`).join('\n');
const text = `# O Holy Night, arranged by DeepSeek Flash, Claude Opus 5.5 and SZ for the Cinematic style. Built
# by tools/arranger/o-holy-night.mjs: a rolling piano, the cello verse with a rising pad, the strings
# and choir refrain, a B-flat interlude, the refrain in E-flat with the cello an octave below, and the
# held last chord.
title: O Holy Night
composer: Adolphe Adam
arranger: DeepSeek Flash, Claude Opus 5.5 & SZ
about: ${ABOUT['o-holy-night']}
year: 1847
source: public-domain
category: carols
key: D major
style: cinematic
tempo: 84
time: 6/8

@bars ${total - 3}-${total} tempo=84..60
${ok}

track piano role=arp inst=grand-piano vol=0.6 pan=-0.15
${block('piano')}

track cello role=lead inst=cello vol=0.8 pan=0.1
${block('cello')}

track strings role=lead inst=strings vol=0.85
${block('strings')}

track choir role=lead2 inst=bank:choir-aah vol=0.55 pan=0.2
${block('choir')}

track pad role=pad inst=synth-pad vol=0.55
${block('pad')}

track bass role=bass inst=warm-bass vol=0.27
${block('bass')}
`;
saveSong(out, 'o-holy-night.song', text);
console.log(`wrote ${out}/o-holy-night.song (${total} bars: ${sections.map((s) => s.name.split(':')[0]).join(', ')})`);
