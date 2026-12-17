// Angels We Have Heard on High (traditional French, Les anges dans nos campagnes), arranged by
// DeepSeek Flash, Claude Opus 5.5 and SZ for the Cinematic style: the piano plays the Gloria to begin
// and sings the first verse over strings, a choir sings the second over a cello line and a harp, the
// bells ring the Gloria while D7 lifts it a step, and the strings and choir take the last verse in G
// with the timpani, broadening into the last "in excelsis Deo".
// Built as its own script so each verse has its own lineup and the key change is written out.
//   node tools/arranger/angels-we-have-heard-on-high.mjs [outDir]
import {
  chordBeats, chordTones, entryVelocity, FLATS, heldBar, nearestPitch, noteName, outDir, R, rampHits,
  saveSong, sectionBuilder, SHARPS, transposeBars, voiceLeader,
} from './lib.mjs';
import { ABOUT } from './about.mjs';

const out = outDir();
const BAR = 3840;
const BEAT = 960;

// The verse (bars 1-8) and the Gloria (bars 9-21, its last line twice).
const TUNE = [
  'A4/4 A4/4 A4/4 C5/4', 'C5/4. Bb4/8 A4/2', 'A4/4 G4/4 A4/4 C5/4', 'A4/4. G4/8 F4/2',
  'A4/4 A4/4 A4/4 C5/4', 'C5/4. Bb4/8 A4/2', 'A4/4 G4/4 A4/4 C5/4', 'A4/4. G4/8 F4/2',
  'C5/2 D5/8 C5/8 Bb4/8 A4/8', 'Bb4/2 C5/8 Bb4/8 A4/8 G4/8', 'A4/2 Bb4/8 A4/8 G4/8 F4/8',
  'G4/4. C4/8 C4/2', 'F4/4 G4/4 A4/4 Bb4/4', 'A4/2 G4/2',
  'C5/2 D5/8 C5/8 Bb4/8 A4/8', 'Bb4/2 C5/8 Bb4/8 A4/8 G4/8', 'A4/2 Bb4/8 A4/8 G4/8 F4/8',
  'G4/4. C4/8 C4/2', 'F4/4 G4/4 A4/4 Bb4/4', 'A4/2 G4/2', 'F4/1',
];
// A chord a beat where the tune moves; C7 holds the Gloria's B-flat over C.
const HARMONY = [
  'F', 'F C7 F F', 'F C F F', 'F C F F',
  'F', 'F C7 F F', 'F C F F', 'F C F F',
  'F F Bb F', 'C7', 'F F Bb F', 'C', 'Dm C F Bb', 'F/C C',
  'F F Bb F', 'C7', 'F F Bb F', 'C', 'Dm C F Bb', 'F/C C', 'F',
];
const GLORIA = [8, 9, 10, 11];

// ---------------------------------------------------------------- this song's parts

const flat = (m) => noteName(m, FLATS);
const sharp = (m) => noteName(m, SHARPS);
const G_ = 2; // the last verse in G
const nameFor = (shift) => (shift ? sharp : flat);
const up = (bars, shift) => transposeBars(bars, shift, nameFor(shift));
const beats = (bar, shift = 0) => chordBeats(bar, BAR, BEAT, shift);

const padFlat = voiceLeader([53, 57, 60], 48, 65, flat);
const padSharp = voiceLeader([55, 59, 62], 48, 65, sharp);
const padBar = (bar, shift = 0) => heldBar(bar, shift ? padSharp : padFlat, BAR, shift);

let bassPrev = 41;
const bassBar = (bar, shift = 0) => heldBar(bar, (c) => nameFor(shift)(bassPrev = nearestPitch(c.bass, bassPrev, 36, 48)), BAR, shift);

// The cello: one long chord tone per chord, near the last, between G3 and E4.
let celloPrev = 57;
const celloBar = (bar, shift = 0) => heldBar(bar, (c) => {
  const tones = chordTones(c, 55, 64).filter((t) => t !== celloPrev);
  celloPrev = tones.reduce((a, t) => (Math.abs(t - celloPrev) < Math.abs(a - celloPrev) ? t : a));
  return nameFor(shift)(celloPrev);
}, BAR, shift);

// The harp and the piano's arpeggio: two eighths a beat up through the chord.
const arpBar = (bar, shift = 0) => beats(bar, shift).map((c, i) => {
  const t = chordTones(c, 53, 77);
  return [[0, 2], [1, 3], [2, 4], [3, 1]][i].map((k) => `${nameFor(shift)(t[k])}/8`).join(' ');
}).join(' ');

const TIMP = 'k/4 r/4 k/4 r/4';
const ROLL = (from, n = 16) => rampHits('k', n, 16, from, 2);
const gloriaOnly = (bars) => bars.map((b, i) => (i >= 8 ? b : R));

// ---------------------------------------------------------------- the arrangement

const KEYS = ['piano', 'choir', 'strings', 'bells', 'cello', 'harp', 'arp', 'pad', 'bass', 'timpani'];
const { tracks, section, block, sections } = sectionBuilder(KEYS, {
  barTicks: BAR,
  label: (name, start, end) => `${name} (bars ${start}-${end})`,
});

section('Intro: the Gloria on piano', 4, {
  piano: entryVelocity(66, GLORIA.map((i) => TUNE[i])),
  pad: entryVelocity(48, GLORIA.map((i) => padBar(HARMONY[i]))),
});

section('Verse 1: piano over strings', 21, {
  piano: entryVelocity(80, TUNE),
  pad: entryVelocity(52, HARMONY.map((b) => padBar(b))),
  bass: entryVelocity(64, gloriaOnly(HARMONY.map((b) => bassBar(b)))),
});

section('Verse 2: a choir over the cello and harp', 21, {
  choir: entryVelocity(90, TUNE),
  cello: entryVelocity(70, HARMONY.map((b) => celloBar(b))),
  harp: entryVelocity(56, HARMONY.map((b) => arpBar(b))),
  pad: entryVelocity(50, HARMONY.map((b) => padBar(b))),
  bass: entryVelocity(66, HARMONY.map((b) => bassBar(b))),
  timpani: [...Array(8).fill(R), ...entryVelocity(58, Array(13).fill(TIMP))],
});

// The bells ring the Gloria, then D7 lifts the music to G.
section('Interlude: the Gloria on bells, and up a step', 8, {
  bells: entryVelocity(80, [...GLORIA.map((i) => TUNE[i]), R, R, R, R]),
  strings: [R, R, R, R, ...entryVelocity(84, ['D4/2 F#4/2', 'A4/2 C5/2', 'D5/1', 'C5/2 r/2'])],
  pad: entryVelocity(54, [...GLORIA.map((i) => padBar(HARMONY[i])), ...['D7', 'D7', 'D7', 'D7'].map((b) => padBar(b, 0).replace(/Gb/g, 'F#'))]),
  bass: entryVelocity(64, [...GLORIA.map((i) => bassBar(HARMONY[i])), 'D2/1', 'D2/1', 'D2/1', 'D2/1']),
  timpani: [R, R, 'v=56 ' + TIMP, TIMP, 'v=58 k/2 r/2', 'k/2 r/2', 'v=60 ' + ROLL(60), 'v=90 ' + ROLL(90, 8) + ' r/2'],
});

section('Verse 3: strings and choir in G, timpani', 21, {
  strings: entryVelocity(100, up(TUNE, G_)),
  choir: entryVelocity(60, up(TUNE, G_ + 12)),
  arp: entryVelocity(54, HARMONY.map((b) => arpBar(b, G_))),
  cello: entryVelocity(70, HARMONY.map((b) => celloBar(b, G_))),
  pad: entryVelocity(58, HARMONY.map((b) => padBar(b, G_))),
  bass: entryVelocity(74, HARMONY.map((b) => bassBar(b, G_))),
  timpani: ['v=94 [k cr]/4 r/4 k/4 r/4', ...entryVelocity(70, Array(7).fill(TIMP)),
    'v=92 [k cr]/4 r/4 k/4 r/4', ...entryVelocity(78, Array(11).fill(TIMP)), 'k/4 k/4 k/8 k/8 k/4'],
});

const CODA = up(['F4/4 G4/4 A4/4 Bb4/4', 'A4/2 G4/2', 'F4/1~', 'F4/1'], G_);
const CODA_CH = ['Dm C F Bb', 'F/C C', 'F', 'F'];
section('Coda: in excelsis Deo', 4, {
  strings: entryVelocity(98, CODA),
  choir: entryVelocity(60, up(['F4/4 G4/4 A4/4 Bb4/4', 'A4/2 G4/2', 'F4/1', R], G_ + 12)),
  bells: [R, R, 'v=74 ' + up(['F5/1'], G_)[0], R],
  harp: [R, R, 'v=62 ' + up(['F3/8 A3/8 C4/8 F4/8 A4/8 C5/8 F5/8 A5/8'], G_)[0], R],
  pad: entryVelocity(58, CODA_CH.map((b) => padBar(b, G_))),
  bass: entryVelocity(72, CODA_CH.map((b) => bassBar(b, G_))),
  timpani: ['v=84 k/4 r/4 k/4 r/4', 'v=60 ' + ROLL(60), 'v=100 [k cr]/1', R],
});

const total = tracks.piano.length;

const text = `# Angels We Have Heard on High, arranged by DeepSeek Flash, Claude Opus 5.5 and SZ for the Cinematic
# style. Built by tools/arranger/angels-we-have-heard-on-high.mjs: the piano's verse over strings, a
# choir over cello and harp, the Gloria on bells lifting a step, then strings and choir in G.
title: Angels We Have Heard on High
composer: Traditional (French)
arranger: DeepSeek Flash, Claude Opus 5.5 & SZ
about: ${ABOUT['angels-we-have-heard-on-high']}
year: traditional
source: public-domain
category: carols
key: F major
style: cinematic
tempo: 112
time: 4/4

@bars ${total - 3}-${total} tempo=112..76

track piano role=lead inst=grand-piano vol=0.8
${block('piano')}

track choir role=lead inst=bank:choir-aah vol=0.8
${block('choir')}

track strings role=lead inst=strings vol=1
${block('strings')}

track bells role=lead2 inst=bank:fm-bells vol=0.5 pan=0.3
${block('bells')}

track cello role=counter inst=cello vol=0.7 pan=-0.2
${block('cello')}

track harp role=arp inst=bank:concert-harp vol=0.6 pan=-0.3
${block('harp')}

track arp role=arp inst=grand-piano vol=0.4 pan=0.25
${block('arp')}

track pad role=pad vol=1
${block('pad')}

track bass role=bass vol=0.2
${block('bass')}

track timpani role=drums inst=bank:orchestra-kit vol=0.45
${block('timpani')}
`;
saveSong(out, 'angels-we-have-heard-on-high.song', text);
console.log(`wrote ${out}/angels-we-have-heard-on-high.song (${total} bars: ${sections.map((s) => s.name.split(':')[0]).join(', ')})`);
