// Carol of the Bells (Mykola Leontovych, 1916), arranged for the Alt rock style: one clean guitar
// carries Leontovych's whole soprano line (the four-note ostinato, its statement in thirds, the
// high tune, the rising scale and back), over a wordless choir's oohs and aahs, a bass and a
// rock kit. The voices enter as the choir does in the original: the figure alone, then the choir
// and the slow bass, then the kit, then the aahs in the fuller passes, and the figure fades on a
// held G minor chord. Nothing but Leontovych's melody and harmony is used.
//   node tools/arranger/carol-of-the-bells.mjs [outDir]
import { entryVelocity, outDir, R, rampHits, saveSong, sectionBuilder } from 'toneweft/compose';
import { ABOUT } from './about.mjs';

const out = outDir();
const BAR = 2880; // 3/4

// The soprano line of Leontovych's score, one bar each (see the SATB edition in G minor).
const OST = 'Bb4/4 A4/8 Bb4/8 G4/4'; // the four-note ostinato: Bb A Bb G
const THIRD = 'D5/4 C5/8 D5/8 Bb4/4'; // the figure a third higher (the second phrase)
const TUNE_A = 'G5/4 G5/8 G5/8 F5/8 Eb5/8'; // the high tune: "G G G F Eb"
const TUNE_B = 'D5/4 D5/8 D5/8 C5/8 Bb4/8';
const TUNE_C = 'C5/4 C5/8 C5/8 D5/8 C5/8';
const TUNE_D = 'G4/4 G4/8 G4/8 G4/4';
const SCALE_A = 'D4/8 E4/8 F#4/8 G4/8 A4/8 Bb4/8'; // the rising scale over the D pedal
const SCALE_B = 'C5/8 D5/8 C5/4 Bb4/4';

// One 33-bar pass of the tune.
const MELODY = [
  ...Array(16).fill(OST),
  ...Array(4).fill(THIRD),
  TUNE_A, TUNE_B, TUNE_C, TUNE_D,
  SCALE_A, SCALE_B, SCALE_A, SCALE_B,
  ...Array(5).fill(OST),
];

// The choir's held harmony: the inner voices' slow notes in the score, a bar at a time.
const C = {
  Gm: '[G3 Bb3 D4]/2.',
  BbF: '[F3 Bb3 D4]/2.', // Bb over an F bass
  Eb: '[Eb3 G3 Bb3]/2.',
  GmD: '[D3 G3 Bb3]/2.', // G minor over a D bass
  Bb: '[Bb3 D4 F4]/2.',
  Cm: '[C3 Eb3 G3]/2.',
  CG: '[E3 G3 C4]/2.', // C major over the G pedal (the score's E natural in the tenor)
  GmBb: '[Bb3 D4 G4]/2.', // G minor over a Bb bass
  D: '[D3 F#3 C4]/2.', // D7: the scale's Bb passes against no A
  DEb: '[D3 F#3 C4]/2 [Eb3 G3 Bb3]/4', // the bass steps to Eb on the last beat of the scale
};
const CHORDS = [
  R, R, R, R,
  C.Gm, C.BbF, C.Eb, C.GmD,
  C.Eb, C.Bb, C.Cm, C.Gm,
  C.Cm, C.Gm, C.Cm, C.Gm,
  C.Gm, C.CG, C.Gm, C.Gm,
  C.GmBb, C.GmBb, C.Cm, C.GmBb,
  C.D, C.D, C.D, C.DEb,
  C.BbF, C.Eb, C.GmD, C.Cm, C.Gm,
];

// The bass roots: the alto's slow G F Eb D line first, the falling F Eb D C line later.
const BASS = [
  R, R, R, R,
  'G2/2.', 'F2/2.', 'Eb2/2.', 'D2/2.',
  'Eb2/2.', 'Bb2/2.', 'C2/2.', 'G2/2.',
  'C2/2.', 'G2/2.', 'C2/2.', 'G2/2.',
  'G2/2.', 'G2/2.', 'G2/2.', 'G2/2.',
  'Bb2/2.', 'Bb2/2.', 'Bb2/2.', 'Bb2/2.',
  'D2/2.', 'D2/2.', 'D2/2.', 'D2/2 Eb2/4',
  'F2/2.', 'Eb2/2.', 'D2/2.', 'C2/2.', 'G2/2.',
];

const HATS = 'h/4 h/4 h/4';
const LIGHT = 'k/4 h/4 h/4';
const FULL = '[k h]/8 h/8 h/8 h/8 [s h]/8 h/8';
const FULL_CR = '[k cr h]/8 h/8 h/8 h/8 [s h]/8 h/8';
const ROLL = rampHits('s', 12, 16, 64, 4);
const CRASH_FOUR = [FULL_CR, FULL, FULL, FULL];

// ---------------------------------------------------------------- the arrangement

const KEYS = ['lead', 'choir', 'aah', 'bass', 'drums'];
const { tracks, section, block, sections } = sectionBuilder(KEYS, {
  barTicks: BAR,
  label: (name, start, end) => `${name} (bars ${start}-${end})`,
});

const part = (from, to) => MELODY.slice(from, to);
const chords = (from, to) => CHORDS.slice(from, to);
const bass = (from, to) => BASS.slice(from, to);

// ---- Pass 1: the figure alone, then choir, bass and a light kit.
section('Intro: the figure alone', 4, {
  lead: entryVelocity(76, part(0, 4)),
});

section('Verse 1: the oohs and the slow bass', 8, {
  lead: entryVelocity(78, part(4, 12)),
  choir: entryVelocity(50, chords(4, 12)),
  bass: entryVelocity(62, bass(4, 12)),
  drums: [R, R, R, R, ...entryVelocity(54, Array(4).fill(HATS))],
});

section('Verse 1: the chord moves, light kit', 4, {
  lead: entryVelocity(80, part(12, 16)),
  choir: entryVelocity(52, chords(12, 16)),
  bass: entryVelocity(68, bass(12, 16)),
  drums: entryVelocity(60, Array(4).fill(LIGHT)),
});

section('Pass 1: the figure in thirds', 4, {
  lead: entryVelocity(82, part(16, 20)),
  choir: entryVelocity(54, chords(16, 20)),
  bass: entryVelocity(72, bass(16, 20)),
  drums: entryVelocity(64, Array(4).fill(LIGHT)),
});

section('Pass 1: the high tune', 4, {
  lead: entryVelocity(86, part(20, 24)),
  choir: entryVelocity(56, chords(20, 24)),
  bass: entryVelocity(78, bass(20, 24)),
  drums: entryVelocity(70, [FULL_CR, FULL, FULL, FULL]),
});

section('Pass 1: the rising scale', 4, {
  lead: entryVelocity(88, part(24, 28)),
  choir: entryVelocity(56, chords(24, 28)),
  bass: entryVelocity(80, bass(24, 28)),
  drums: entryVelocity(74, [FULL_CR, FULL, FULL, FULL]),
});

section('Pass 1: the falling bass and the roll', 5, {
  lead: entryVelocity(86, part(28, 33)),
  choir: entryVelocity(56, chords(28, 33)),
  bass: entryVelocity(80, bass(28, 33)),
  drums: entryVelocity(76, [FULL_CR, FULL, FULL, FULL, ROLL]),
});

// ---- Pass 2: choir from the top, the aahs join at the figure in thirds.
section('Pass 2 intro: oohs from the top', 4, {
  lead: entryVelocity(82, part(0, 4)),
  choir: entryVelocity(52, chords(0, 4)),
  bass: entryVelocity(70, bass(0, 4)),
  drums: entryVelocity(60, Array(4).fill(HATS)),
});

section('Pass 2: the oohs and the slow bass', 8, {
  lead: entryVelocity(84, part(4, 12)),
  choir: entryVelocity(54, chords(4, 12)),
  bass: entryVelocity(72, bass(4, 12)),
  drums: entryVelocity(66, Array(8).fill(LIGHT)),
});

section('Pass 2: the chord moves', 4, {
  lead: entryVelocity(86, part(12, 16)),
  choir: entryVelocity(56, chords(12, 16)),
  bass: entryVelocity(78, bass(12, 16)),
  drums: entryVelocity(72, [FULL_CR, FULL, FULL, FULL]),
});

section('Pass 2: the figure in thirds, the aahs enter', 4, {
  lead: entryVelocity(88, part(16, 20)),
  choir: entryVelocity(56, chords(16, 20)),
  aah: entryVelocity(48, chords(16, 20)),
  bass: entryVelocity(80, bass(16, 20)),
  drums: entryVelocity(76, [FULL_CR, FULL, FULL, FULL]),
});

section('Pass 2: the high tune', 4, {
  lead: entryVelocity(90, part(20, 24)),
  choir: entryVelocity(58, chords(20, 24)),
  aah: entryVelocity(50, chords(20, 24)),
  bass: entryVelocity(82, bass(20, 24)),
  drums: entryVelocity(80, [FULL_CR, FULL, FULL, FULL]),
});

section('Pass 2: the rising scale', 4, {
  lead: entryVelocity(92, part(24, 28)),
  choir: entryVelocity(58, chords(24, 28)),
  aah: entryVelocity(50, chords(24, 28)),
  bass: entryVelocity(84, bass(24, 28)),
  drums: entryVelocity(82, [FULL_CR, FULL, FULL, FULL]),
});

section('Pass 2: the falling bass and the roll', 5, {
  lead: entryVelocity(90, part(28, 33)),
  choir: entryVelocity(58, chords(28, 33)),
  aah: entryVelocity(50, chords(28, 33)),
  bass: entryVelocity(84, bass(28, 33)),
  drums: entryVelocity(84, [FULL_CR, FULL, FULL, FULL, ROLL]),
});

// ---- Pass 3: everyone, oohs and aahs throughout.
section('Pass 3 intro: everyone', 4, {
  lead: entryVelocity(88, part(0, 4)),
  choir: entryVelocity(56, chords(0, 4)),
  aah: entryVelocity(50, chords(0, 4)),
  bass: entryVelocity(78, bass(0, 4)),
  drums: entryVelocity(76, CRASH_FOUR),
});

section('Pass 3: the oohs and the slow bass', 8, {
  lead: entryVelocity(90, part(4, 12)),
  choir: entryVelocity(58, chords(4, 12)),
  aah: entryVelocity(52, chords(4, 12)),
  bass: entryVelocity(80, bass(4, 12)),
  drums: entryVelocity(80, [...CRASH_FOUR, ...CRASH_FOUR]),
});

section('Pass 3: the chord moves', 4, {
  lead: entryVelocity(92, part(12, 16)),
  choir: entryVelocity(60, chords(12, 16)),
  aah: entryVelocity(54, chords(12, 16)),
  bass: entryVelocity(84, bass(12, 16)),
  drums: entryVelocity(84, CRASH_FOUR),
});

section('Pass 3: the figure in thirds', 4, {
  lead: entryVelocity(94, part(16, 20)),
  choir: entryVelocity(60, chords(16, 20)),
  aah: entryVelocity(56, chords(16, 20)),
  bass: entryVelocity(86, bass(16, 20)),
  drums: entryVelocity(86, CRASH_FOUR),
});

section('Pass 3: the high tune', 4, {
  lead: entryVelocity(96, part(20, 24)),
  choir: entryVelocity(62, chords(20, 24)),
  aah: entryVelocity(58, chords(20, 24)),
  bass: entryVelocity(88, bass(20, 24)),
  drums: entryVelocity(88, CRASH_FOUR),
});

section('Pass 3: the rising scale', 4, {
  lead: entryVelocity(98, part(24, 28)),
  choir: entryVelocity(62, chords(24, 28)),
  aah: entryVelocity(58, chords(24, 28)),
  bass: entryVelocity(88, bass(24, 28)),
  drums: entryVelocity(88, CRASH_FOUR),
});

section('Pass 3: the falling bass and the roll', 5, {
  lead: entryVelocity(96, part(28, 33)),
  choir: entryVelocity(62, chords(28, 33)),
  aah: entryVelocity(58, chords(28, 33)),
  bass: entryVelocity(88, bass(28, 33)),
  drums: entryVelocity(88, [FULL_CR, FULL, FULL, FULL, ROLL]),
});

// ---- Coda: the figure fades over a held G minor, and the last chord.
section('Coda: the figure fades on G minor', 4, {
  lead: entryVelocity(78, [OST, OST, OST, 'G4/2.']),
  choir: entryVelocity(50, [C.Gm, C.Gm, C.Gm, C.Gm]),
  aah: entryVelocity(46, [C.Gm, C.Gm, C.Gm, C.Gm]),
  bass: entryVelocity(62, ['G2/2.', 'G2/2.', 'G2/2.', 'G2/2.']),
  drums: [LIGHT, LIGHT, LIGHT, '[k cr]/4 r/2'],
});

const total = tracks.lead.length;
const text = `# Carol of the Bells, arranged for the Alt rock style. Built by
# tools/arranger/carol-of-the-bells.mjs: Leontovych's soprano line on one clean guitar—the four-note
# ostinato, its statement in thirds, the high tune, the rising scale—over a wordless choir's oohs
# and aahs, a bass and a rock kit, three passes growing louder and ending on a held G minor chord.
title: Carol of the Bells
composer: Mykola Leontovych
arranger: SZ
about: ${ABOUT['carol-of-the-bells']}
year: 1916
source: public-domain
category: carols
key: G minor
style: altrock
tempo: 120
time: 3/4

@bars ${total - 3}-${total} tempo=120..92

track lead role=lead inst=clean-guitar vol=0.8 pan=-0.15
${block('lead')}

track choir role=pad inst=bank:choir-ooh vol=0.62
${block('choir')}

track aah role=pad inst=bank:choir-aah vol=0.6
${block('aah')}

track bass role=bass inst=bank:synth-bass vol=0.4
${block('bass')}

track drums role=drums inst=rock-kit vol=0.55
${block('drums')}
`;
saveSong(out, 'carol-of-the-bells.song', text);
console.log(`wrote ${out}/carol-of-the-bells.song (${total} bars: ${sections.map((s) => s.name.split(':')[0]).join(', ')})`);
