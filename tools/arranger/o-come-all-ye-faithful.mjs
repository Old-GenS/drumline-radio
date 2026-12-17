// O Come, All Ye Faithful (Adeste Fideles, John Francis Wade, around 1743), arranged by DeepSeek
// Flash, Claude Opus 5.5 and SZ for the Cinematic style as a hymn: the last line on piano as the
// way in, a first verse on piano over strings, a second with a cello counter-line, harp and
// timpani, then a third a key up with the strings on the tune and tubular bells on a descant over
// the refrain, broadening into the last chord. Built as its own script so the hymn harmony (a chord
// a beat where the tune needs it), the counter-line and the descant are written out by hand.
//   node tools/arranger/o-come-all-ye-faithful.mjs [outDir]
import {
  chordPitchClasses, chordRuns, chordTones, closestVoicing, durationText, entryVelocity, FLATS,
  nearestPitch, noteName, outDir, parseChord, R, saveSong, sectionBuilder, SHARPS, transpose,
} from './lib.mjs';
import { ABOUT } from './about.mjs';

const out = outDir();
const BAR = 3840;

// The tune, bar by bar after its pickup G4. Bar 20 holds the last note; `link` gives it the pickup.
const TUNE = [
  'G4/2 D4/4 G4/4', 'A4/2 D4/2', 'B4/4 A4/4 B4/4 C5/4', 'B4/2 A4/4 G4/4',
  'G4/2 F#4/4 E4/4', 'F#4/4 G4/4 A4/4 B4/4', 'F#4/2 E4/4. D4/8', 'D4/2. r/4',
  'D5/2 C5/4 B4/4', 'C5/2 B4/2', 'A4/4 B4/4 G4/4 A4/4', 'F#4/4. E4/8 D4/4 G4/4',
  'G4/4 F#4/4 G4/4 A4/4', 'G4/2 D4/4 B4/4', 'B4/4 A4/4 B4/4 C5/4', 'B4/2 A4/4 B4/4',
  'C5/4 B4/4 A4/4 G4/4', 'F#4/2 G4/4 C5/4', 'B4/2 A4/4. G4/8', 'G4/2. r/4',
];
const LINK = 'G4/2. G4/4';

// The hymn harmony: one symbol per bar, two per half bar, or four per beat. A slash names the bass.
// Bars 7 and 12 cadence in D; the refrain (13-20) climbs back to G.
const HARMONY = [
  'G', 'D', 'G D/F# G C', 'G/D G/D D7 G',
  'Em Em D/F# C/E', 'D/F# Em D/F# G', 'D/A D/A A7 A7', 'D',
  'G G D7/A G/B', 'C G/D', 'D/F# G C D', 'D/A A D G',
  'G D/F# Em D/F#', 'G', 'G D/F# G C', 'G/D G/D D7 G',
  'C G/B Am G', 'D D G/B C', 'G/D G/D D7 D7', 'G',
];

// The cello's counter-line for verses 2 and 3: chord tones under the tune, often against its motion.
const COUNTER = [
  'B3/2 D4/2', 'A3/2 F#3/2', 'D4/2. E4/4', 'D4/2 C4/4 B3/4',
  'B3/2 A3/4 G3/4', 'A3/4 B3/4 D4/4 D4/4', 'D4/2 C#4/2', 'A3/2. r/4',
  'B3/2 C4/4 D4/4', 'E4/2 D4/2', 'D4/4 D4/4 E4/4 F#4/4', 'A3/4 C#4/4 A3/4 B3/4',
  'B3/4 A3/4 B3/4 A3/4', 'D4/2 G3/2', 'D4/2. E4/4', 'D4/2 C4/4 D4/4',
  'G3/4 B3/4 C4/4 D4/4', 'D4/2 D4/4 E4/4', 'D4/2 C4/2', 'B3/2. r/4',
];

// The bells' descant over the last verse's refrain (bars 13-20), above the tune.
const DESCANT = [
  'D5/2 E5/4 F#5/4', 'G5/1', 'G5/4 A5/4 G5/4 E5/4', 'D5/2 F#5/4 G5/4',
  'G5/4 G5/4 E5/4 D5/4', 'A5/2 G5/4 E5/4', 'D5/2 C5/2', 'G5/1',
];

// Verse 2 ends by turning to A-flat for verse 3: the tune's last G holds over E-flat 7, then the
// pickup rises to A-flat.
const TURN = { harmony: 'G G Eb7 Ab', tune: 'G4/2. Ab4/4', counter: 'B3/2 Bb3/4 C4/4' };

// ---------------------------------------------------------------- plumbing for this song's parts

const sharp = (m) => noteName(m, SHARPS);
const flat = (m) => noteName(m, FLATS);
const spellFor = (symbol, shift) => (shift || /^[A-G]b/.test(symbol) ? flat : sharp);
// A bar of chord symbols as runs, each with the spelling its key wants.
const spans = (bar, shift = 0) =>
  chordRuns(bar, BAR, shift).map((run) => ({ ...run, name: spellFor(run.symbol, shift) }));

// The string pad: three voices from C3 to E4 that move as little as they can from the last chord,
// always holding the third (and the seventh of a seventh chord).
let padPrev = [55, 59, 62];
function padVoicing(chord) {
  const pcs = chordPitchClasses(chord);
  padPrev = closestVoicing(chord, padPrev, { lo: 48, hi: 64, must: [pcs[1], ...pcs.slice(3)] });
  return padPrev;
}

// The bass: the chord's bass note between C2 and D3, nearest the last one.
let bassPrev = 43;
const bassNote = (chord) => (bassPrev = nearestPitch(chord.bass, bassPrev, 36, 50));

const padBar = (bar, shift) =>
  spans(bar, shift).map(({ chord, name, ticks }) => `[${padVoicing(chord).map(name).join(' ')}]${durationText(ticks)}`).join(' ');
const bassBar = (bar, shift) =>
  spans(bar, shift).map(({ chord, name, ticks }) => `${name(bassNote(chord))}${durationText(ticks)}`).join(' ');

// The harp ripples up and back through the chord in eighths from G3, starting again at each change.
function harpBar(bar, shift) {
  return spans(bar, shift).map(({ chord, name, ticks }) => {
    const up = chordTones(chord, 55, 76).slice(0, 4);
    const path = [...up, ...up.slice(1, 3).reverse()];
    return Array.from({ length: ticks / 480 }, (_, i) => `${name(path[i % path.length])}/8`).join(' ');
  }).join(' ');
}

const tune = (bars, shift) => bars.map((b) => transpose(b, shift, shift ? flat : sharp));
const verseHarmony = (turn) => (turn ? [...HARMONY.slice(0, 19), TURN.harmony] : HARMONY);

// ---------------------------------------------------------------- the arrangement

const KEYS = ['piano', 'strings', 'cello', 'bells', 'harp', 'pad', 'bass', 'timpani'];
const { tracks, section, block, sections } = sectionBuilder(KEYS, {
  barTicks: BAR,
  label: (name, start, end) => `${name} (bars ${start}-${end})`,
});

// The last line, as a hymn is given out before it is sung.
const introHarmony = HARMONY.slice(16, 20);
section('Intro: the last line on piano', 4, {
  piano: entryVelocity(62, [...TUNE.slice(16, 19), LINK]),
  pad: entryVelocity(44, introHarmony.map((b) => padBar(b, 0))),
});

// Verse 1: piano over the strings; the bass comes in for the refrain.
const v1 = HARMONY;
section('Verse 1: piano over strings', 20, {
  piano: entryVelocity(78, [...TUNE.slice(0, 19), LINK]),
  pad: entryVelocity(52, v1.map((b) => padBar(b, 0))),
  bass: entryVelocity(60, v1.map((b, i) => (i >= 12 ? bassBar(b, 0) : R))),
});

// Verse 2: the cello answers under the tune, the harp ripples, timpani mark the refrain.
const v2 = verseHarmony(true);
section('Verse 2: cello counter-line, harp, timpani', 20, {
  piano: entryVelocity(88, [...TUNE.slice(0, 19), TURN.tune]),
  cello: entryVelocity(72, [...COUNTER.slice(0, 19), TURN.counter]),
  harp: entryVelocity(56, v2.map((b) => harpBar(b, 0))),
  pad: entryVelocity(58, v2.map((b) => padBar(b, 0))),
  bass: entryVelocity(58, v2.map((b) => bassBar(b, 0))),
  timpani: [
    ...Array(12).fill(R),
    'v=58 k/2 r/2', ...Array(6).fill('k/2 r/2'),
    'v=50 k/4 r/4 k/16:46 k/16:52 k/16:58 k/16:64 k/16:70 k/16:76 k/16:82 k/16:88',
  ],
});

// Verse 3: up to A-flat, the strings take the tune with the piano under them, the bells add a descant over the refrain.
const v3 = HARMONY;
const up = 1;
section('Verse 3: up a key, strings and bells', 20, {
  strings: entryVelocity(100, tune([...TUNE.slice(0, 19), 'G4/1~'], up)),
  piano: entryVelocity(64, tune([...TUNE.slice(0, 19), 'G4/1'], up)),
  cello: entryVelocity(62, tune([...COUNTER.slice(0, 19), 'B3/1'], up)),
  bells: entryVelocity(76, [...Array(12).fill(R), ...tune(DESCANT, up)]),
  harp: entryVelocity(64, v3.map((b) => harpBar(b, up))),
  pad: entryVelocity(66, v3.map((b) => padBar(b, up))),
  bass: entryVelocity(80, v3.map((b) => bassBar(b, up))),
  timpani: [
    'v=86 [k cr]/2 r/2', ...Array(10).fill('v=54 k/2 r/2'),
    'v=54 k/2 k/16:50 k/16:56 k/16:62 k/16:68 k/16:74 k/16:80 k/16:86 k/16:92',
    'v=90 [k cr]/4 r/4 k/4 r/4', ...Array(6).fill('v=72 k/4 r/4 k/4 r/4'),
    'v=60 ' + Array.from({ length: 16 }, (_, i) => `k/16:${60 + i * 3}`).join(' '),
  ],
});

// The last chord, held while the timpani roll dies away.
const lastChord = parseChord('G', up);
section('Ending', 1, {
  strings: ['Ab4/1'],
  bells: ['v=70 Ab5/1'],
  pad: [`v=62 [${padVoicing(lastChord).map(flat).join(' ')}]/1`],
  bass: [`v=78 ${flat(bassNote(lastChord))}/1`],
  harp: ['v=60 Ab2/8 Eb3/8 Ab3/8 C4/8 Eb4/8 Ab4/8 C5/8 Eb5/8'],
  timpani: ['v=96 [k cr]/16 ' + Array.from({ length: 15 }, (_, i) => `k/16:${88 - i * 5}`).join(' ')],
});

const total = tracks.piano.length;

// The eighth-note anticipations before the cadences in tune bars 7 and 19 sound over the dominant
// seventh's leading note, as in the hymnal; each is marked as explained for the clash check.
const startOf = (name) => sections.find((s) => s.name.startsWith(name)).start;
const ANTICIPATE = 'the tune anticipates the cadence note over the dominant chord, as the hymn does';
const ok = [
  [startOf('Intro') + 2, 'piano', 'G4'],
  [startOf('Verse 1') + 6, 'piano', 'D4'], [startOf('Verse 1') + 18, 'piano', 'G4'],
  [startOf('Verse 2') + 6, 'piano', 'D4'], [startOf('Verse 2') + 18, 'piano', 'G4'],
  [startOf('Verse 3') + 6, 'strings', 'Eb4'], [startOf('Verse 3') + 18, 'strings', 'Ab4'],
].map(([bar, track, note]) => `# ok @${bar} ${track} ${note}: ${ANTICIPATE}`).join('\n');
const text = `# O Come, All Ye Faithful, arranged by DeepSeek Flash, Claude Opus 5.5 and SZ as a hymn for the Cinematic
# style. Built by tools/arranger/o-come-all-ye-faithful.mjs: the last line on piano, a verse on piano
# over strings, a verse with a cello counter-line, harp and timpani, then the strings up a key with a
# bell descant over the refrain.
title: O Come, All Ye Faithful
composer: John Francis Wade
arranger: DeepSeek Flash, Claude Opus 5.5 & SZ
about: ${ABOUT['o-come-all-ye-faithful']}
year: around 1743
source: public-domain
category: carols
key: G major
style: cinematic
tempo: 92
time: 4/4

@bars ${total - 3}-${total} tempo=92..66
${ok}

track piano role=lead inst=grand-piano vol=0.8
${block('piano')}

track strings role=lead inst=strings vol=1
${block('strings')}

track cello role=counter inst=cello vol=0.9 pan=-0.2
${block('cello')}

track bells role=lead2 inst=bank:fm-bells vol=0.4 pan=0.3
${block('bells')}

track harp role=arp inst=bank:concert-harp vol=0.45 pan=-0.35
${block('harp')}

track pad role=pad vol=0.85
${block('pad')}

track bass role=bass vol=0.25
${block('bass')}

track timpani role=drums inst=bank:orchestra-kit vol=0.6
${block('timpani')}
`;
saveSong(out, 'o-come-all-ye-faithful.song', text);
console.log(`wrote ${out}/o-come-all-ye-faithful.song (${total} bars: ${sections.map((s) => s.name.split(':')[0]).join(', ')})`);
