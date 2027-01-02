// Away in a Manger (William J. Kirkpatrick, 1895), arranged by DeepSeek Flash, Claude Opus 5.5 and SZ
// for the Studio style: nylon guitar arpeggios open under a celesta pickup; the celesta sings the
// first verse, the flute the second over a cello counter-line and a warm pad, a guitar and celesta
// interlude leads to the cello's melody an octave below with a held flute descant, then the tune goes
// up to A major on the flute with the celesta an octave above and closes on a held A.
// Built as its own script so the counter-line, descant, key change and held ending are written out.
//   node tools/arranger/away-in-a-manger.mjs [outDir]
import {
  chordBeats, chordRuns, chordTones, durationText, entryVelocity, heldBar, nearestPitch, noteName, outDir,
  R, saveSong, sectionBuilder, SHARPS, transposeBars, voiceLeader,
} from 'toneweft/compose';
import { ABOUT } from './about.mjs';

const out = outDir();
const BAR = 2880; // 3/4
const BEAT = 960;

// The tune, pickup D4 first, then its sixteen bars.
const TUNE = [
  'D4/4', 'G4/4 G4/4 A4/8 B4/8', 'G4/4 G4/4 B4/8 C5/8', 'D5/4 D5/4 E5/4', 'C5/2 A4/8 B4/8',
  'C5/4 C5/4 D5/4', 'B4/4 B4/4 G4/8 B4/8', 'A4/4 E4/4 G4/4', 'F#4/2 D4/4',
  'G4/4 G4/4 A4/8 B4/8', 'G4/4 G4/4 B4/8 C5/8', 'D5/4 D5/4 E5/4', 'C5/2 A4/8 B4/8',
  'C5/4 C5/4 D5/4', 'B4/4 B4/4 G4/8 B4/8', 'A4/4 E4/4 F#4/4', 'G4/2',
];
const HARMONY = [
  'G G D7', 'G G C', 'G G Em', 'Am', 'D7', 'G', 'A7', 'D7',
  'G G D7', 'G G C', 'G G Em', 'Am', 'D7', 'G', 'Am Am D7', 'G',
];
const TUNE_BARS = TUNE.slice(1);
const LINKED = (bars, pickup = 'D4/4') => [...bars.slice(0, 15), `${bars[15]} ${pickup}`];
const FILLED = (bars) => [...bars.slice(0, 15), `${bars[15]} r/4`];

// ---------------------------------------------------------------- this song's parts

const nm = (m) => noteName(m, SHARPS);
const beatChords = (bar, shift = 0) => chordBeats(bar, BAR, BEAT, shift);

// The guitar: two eighths a beat, stepping through the chord tones.
const GUITAR_PAIRS = [[0, 2], [1, 3], [2, 1]];
function guitarBar(bar, shift = 0) {
  return beatChords(bar, shift).map((chord, i) => {
    const tones = chordTones(chord, 50, 71);
    const [a, b] = GUITAR_PAIRS[i];
    return `${nm(tones[a])}/8 ${nm(tones[b])}/8`;
  }).join(' ');
}

// The cello's slow counter-line in verse 2: a chord tone per chord run, nearest the last.
let celloPrev = 55;
function counterBar(bar) {
  return chordRuns(bar, BAR).map(({ chord, ticks }) => {
    const tones = chordTones(chord, 48, 67);
    const pick = tones.reduce((a, n) => (Math.abs(n - celloPrev) <= Math.abs(a - celloPrev) ? n : a));
    celloPrev = pick;
    return `${nm(pick)}${durationText(ticks)}`;
  }).join(' ');
}

// The pad, three voices moving as little as they can.
const padVoicing = voiceLeader([50, 54, 57], 48, 64, nm);
const padBar = (bar, shift = 0) => heldBar(bar, padVoicing, BAR, shift);

// The bass: each chord's root, low and near the last one.
let bassPrev = 43;
function bassBar(bar, shift = 0) {
  return chordRuns(bar, BAR, shift).map(({ chord, ticks }) => {
    bassPrev = nearestPitch(chord.bass, bassPrev, 31, 47);
    return `${nm(bassPrev)}${durationText(ticks)}`;
  }).join(' ');
}

// The flute's held descant in verse 3: a chord tone held over the cello's tune.
let descPrev = 76;
function descantBar(bar) {
  return chordRuns(bar, BAR).map(({ chord, ticks }) => {
    const tones = chordTones(chord, 74, 86);
    const pick = tones.reduce((a, n) => (Math.abs(n - descPrev) <= Math.abs(a - descPrev) ? n : a));
    descPrev = pick;
    return `${nm(pick)}${durationText(ticks)}`;
  }).join(' ');
}

// ---------------------------------------------------------------- the arrangement

const KEYS = ['celesta', 'flute', 'cello', 'guitar', 'pad', 'bass'];
const { tracks, section, block, sections, startOf } = sectionBuilder(KEYS, {
  barTicks: BAR,
  label: (name, start, end) => `${name} (bars ${start}-${end})`,
});

const INTRO_CH = ['G', 'C', 'D7', 'G'];
section('Intro: guitar arpeggios and the celesta pickup', 4, {
  celesta: [...Array(3).fill(R), 'v=72 r/2 D4/4'],
  guitar: entryVelocity(60, INTRO_CH.map((b) => guitarBar(b))),
});

section('Verse 1: celesta melody over guitar and bass', 16, {
  celesta: entryVelocity(84, LINKED(TUNE_BARS)),
  guitar: entryVelocity(56, HARMONY.map((b) => guitarBar(b))),
  bass: entryVelocity(66, HARMONY.map((b) => bassBar(b))),
});

const VERSE2_TUNE = FILLED(TUNE_BARS);
section('Verse 2: flute, cello counter-line and pad', 16, {
  flute: entryVelocity(84, VERSE2_TUNE),
  cello: entryVelocity(96, HARMONY.map(counterBar)),
  guitar: entryVelocity(56, HARMONY.map((b) => guitarBar(b))),
  pad: entryVelocity(48, HARMONY.map((b) => padBar(b))),
  bass: entryVelocity(68, HARMONY.map((b) => bassBar(b))),
});

const INTERLUDE_TUNE = [...transposeBars(TUNE_BARS.slice(12, 15), 12, nm), 'G5/2 r/4'];
section('Interlude: guitar and celesta, bars 13-16 an octave up', 4, {
  celesta: entryVelocity(76, INTERLUDE_TUNE),
  guitar: entryVelocity(56, HARMONY.slice(12).map((b) => guitarBar(b))),
  cello: [...Array(3).fill(R), 'v=62 r/2 D3/4'],
});

const VERSE3_TUNE = [...transposeBars(TUNE_BARS.slice(0, 15), -12, nm), 'G3/2 E3/4'];
const VERSE3_DESCANT = [...HARMONY.slice(0, 15).map(descantBar), 'B4/2 E4/4'];
section('Verse 3: cello melody an octave below, flute descant', 16, {
  cello: entryVelocity(80, VERSE3_TUNE),
  flute: entryVelocity(66, VERSE3_DESCANT),
  guitar: entryVelocity(56, HARMONY.map((b) => guitarBar(b))),
  pad: entryVelocity(48, HARMONY.map((b) => padBar(b))),
  bass: entryVelocity(68, HARMONY.map((b) => bassBar(b))),
});

const UP = 2;
const VERSE4_TUNE = transposeBars(FILLED(TUNE_BARS), UP, nm);
const VERSE4_CELESTA = transposeBars(VERSE4_TUNE, 12, nm);
section('Verse 4 in A major: flute, celesta an octave up', 16, {
  flute: entryVelocity(88, VERSE4_TUNE),
  celesta: entryVelocity(70, VERSE4_CELESTA),
  guitar: entryVelocity(58, HARMONY.map((b) => guitarBar(b, UP))),
  pad: entryVelocity(52, HARMONY.map((b) => padBar(b, UP))),
  bass: entryVelocity(70, HARMONY.map((b) => bassBar(b, UP))),
});

const CODA_TUNE = transposeBars([...TUNE_BARS.slice(12, 15), `${TUNE_BARS[15]} r/4`], UP, nm);
section('Coda: bars 13-16 in A, slowing to a held A', 4, {
  flute: entryVelocity(82, CODA_TUNE),
  celesta: entryVelocity(66, transposeBars(CODA_TUNE, 12, nm)),
  guitar: entryVelocity(56, HARMONY.slice(12).map((b) => guitarBar(b, UP))),
  pad: entryVelocity(50, HARMONY.slice(12).map((b) => padBar(b, UP))),
  bass: entryVelocity(66, HARMONY.slice(12).map((b) => bassBar(b, UP))),
});

const total = tracks.celesta.length;
const text = `# Away in a Manger, arranged by DeepSeek Flash, Claude Opus 5.5 and SZ for the Studio style. Built
# by tools/arranger/away-in-a-manger.mjs: guitar and celesta, the celesta verse, the flute over a
# cello counter-line, a guitar and celesta interlude, the cello with a flute descant, then the tune in
# A major on the flute with celesta an octave up and a held A.
title: Away in a Manger
composer: William J. Kirkpatrick
arranger: DeepSeek Flash, Claude Opus 5.5 & SZ
about: ${ABOUT['away-in-a-manger']}
year: 1895
source: public-domain
category: carols
key: G major
style: studio
tempo: 92
time: 3/4

@bars ${total - 3}-${total} tempo=92..64

track celesta role=lead inst=celesta vol=0.75 pan=0.15
${block('celesta')}

track flute role=lead inst=concert-flute vol=0.7 pan=-0.1
${block('flute')}

track cello role=counter inst=cello vol=0.75 pan=-0.2
${block('cello')}

track guitar role=arp inst=plugged-acoustic vol=0.6 pan=-0.25
${block('guitar')}

track pad role=pad inst=warm-pad vol=0.55
${block('pad')}

track bass role=bass inst=warm-bass vol=0.35
${block('bass')}
`;
saveSong(out, 'away-in-a-manger.song', text);
console.log(`wrote ${out}/away-in-a-manger.song (${total} bars: ${sections.map((s) => s.name.split(':')[0]).join(', ')})`);
