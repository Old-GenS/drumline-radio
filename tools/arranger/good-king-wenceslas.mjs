// Good King Wenceslas (the 1582 Piae Cantiones tune Tempus adest floridum), arranged by Claude Opus 5.5
// and SZ for the Studio style as a procession: a snare roll-in and a march, the flute's first verse,
// a second verse told as the carol's dialogue (the king on cello, the page answering on oboe), a
// snowstorm interlude in E minor with glockenspiel flurries, and the brass a step up for the last.
// Built as its own script so the dialogue, the storm and the ending are written out.
//   node tools/arranger/good-king-wenceslas.mjs [outDir]
import {
  chordBeats, chordTones, entryVelocity, heldBar, nearestPitch, noteName, outDir, R, saveSong,
  sectionBuilder, SHARPS, transposeBars, voiceLeader,
} from 'toneweft/compose';
import { ABOUT } from './about.mjs';

const out = outDir();
const BAR = 3840;
const BEAT = 960;

const TUNE = [
  'G4/4 G4/4 G4/4 A4/4', 'G4/4 G4/4 D4/2', 'E4/4 D4/4 E4/4 F#4/4', 'G4/2 G4/2',
  'G4/4 G4/4 G4/4 A4/4', 'G4/4 G4/4 D4/2', 'E4/4 D4/4 E4/4 F#4/4', 'G4/2 G4/2',
  'D5/4 C5/4 B4/4 A4/4', 'B4/4 A4/4 G4/2', 'E4/4 D4/4 E4/4 F#4/4', 'G4/2 G4/2',
  'D4/4 D4/4 E4/4 F#4/4', 'G4/4 G4/4 A4/2', 'D5/4 C5/4 B4/4 A4/4', 'G4/2 C5/2', 'G4/1',
];
// A chord a beat where the tune steps through it.
const HARMONY = [
  'G G G D', 'G G D D', 'C G C D', 'G',
  'G G G D', 'G G D D', 'C G C D', 'G',
  'G C G D', 'G D G G', 'C G C D', 'G',
  'D D Em D', 'G G D D', 'G C G D', 'G G C C', 'G',
];

// The snowstorm: E minor, the glockenspiel falling through each chord in sixteenths.
const STORM_CH = ['Em', 'C', 'Am', 'B7', 'Em', 'C', 'D', 'D7'];

// ---------------------------------------------------------------- this song's parts

const nm = (m) => noteName(m, SHARPS);
const up = (bars, by) => transposeBars(bars, by, nm);
const beats = (bar, shift = 0) => chordBeats(bar, BAR, BEAT, shift);

// The plucked double bass (written an octave above where it sounds): the bass note on one and three.
let bassPrev = 43;
const bassBar = (bar, shift = 0) => beats(bar, shift).map((c, i) =>
  (i % 2 === 0 ? `${nm(bassPrev = nearestPitch(c.bass, bassPrev, 40, 52))}/4` : 'r/4')).join(' ');

const padChord = voiceLeader([55, 59, 62], 50, 66, nm);
const padBar = (bar, shift = 0) => heldBar(bar, padChord, BAR, shift);

// The harp: two eighths a beat, up through the chord.
const harpBar = (bar, shift = 0) => beats(bar, shift).map((c, i) => {
  const t = chordTones(c, 55, 79);
  return [[0, 2], [1, 3], [2, 4], [1, 3]][i].map((k) => `${nm(t[k])}/8`).join(' ');
}).join(' ');

// Snow: four chord tones falling, four times a bar, from high in the glockenspiel's range.
const snowBar = (bar) => {
  const t = chordTones(chordBeats(bar, BAR, BAR)[0], 74, 88).slice(-4).reverse();
  return Array.from({ length: 16 }, (_, i) => `${nm(t[i % 4])}/16`).join(' ');
};

const ROLL_IN = 's/8 s/16 s/16 s/8 s/8 s/8 s/16 s/16 s/4';
const MARCH = 'k/4 s/8 s/8 k/4 s/4';
const MARCH_FULL = '[k s]/8 s/16 s/16 s/8 s/8 [k s]/8 s/16 s/16 s/4';
const WALK = 'k/4 h/4 k/4 h/4';

// ---------------------------------------------------------------- the arrangement

const KEYS = ['flute', 'cello', 'oboe', 'brass', 'glock', 'harp', 'pad', 'bass', 'drums'];
const { tracks, section, block, sections } = sectionBuilder(KEYS, {
  barTicks: BAR,
  label: (name, start, end) => `${name} (bars ${start}-${end})`,
});

section('Intro: a snare roll-in and the march', 4, {
  bass: [R, R, ...entryVelocity(70, ['G G D D', 'G'].map((b) => bassBar(b)))],
  drums: entryVelocity(70, [ROLL_IN, ROLL_IN, MARCH, MARCH]),
});

section('Verse 1: flute', 17, {
  flute: entryVelocity(84, TUNE),
  pad: entryVelocity(60, HARMONY.map((b) => padBar(b))),
  bass: entryVelocity(72, HARMONY.map((b) => bassBar(b))),
  drums: entryVelocity(64, [...Array(16).fill(MARCH), ROLL_IN]),
});

// Verse 2, the dialogue: the king (cello, an octave down) sings the first half, the page (oboe) the rest.
section('Verse 2: the king on cello, the page on oboe', 17, {
  cello: entryVelocity(84, [...transposeBars(TUNE.slice(0, 8), -12, nm), ...Array(9).fill(R)]),
  oboe: [...Array(8).fill(R), ...entryVelocity(84, TUNE.slice(8))],
  harp: entryVelocity(56, HARMONY.map((b) => harpBar(b))),
  pad: entryVelocity(60, HARMONY.map((b) => padBar(b))),
  bass: entryVelocity(68, HARMONY.map((b) => bassBar(b))),
  drums: entryVelocity(56, [...Array(16).fill(WALK), 'k/4 s/8 s/8 s/8 s/8 s/4']),
});

section('Interlude: the snowstorm, in E minor', 8, {
  glock: entryVelocity(56, STORM_CH.map(snowBar)),
  pad: entryVelocity(56, STORM_CH.map((b) => padBar(b))),
  cello: entryVelocity(70, ['E3/1', 'E3/1', 'E3/1', 'D#3/1', 'E3/1', 'E3/1', 'F#3/1', 'F#3/2 A3/2']),
  bass: entryVelocity(60, STORM_CH.map((b) => bassBar(b))),
  drums: [R, R, R, R, 'v=48 k/2 k/2', 'k/2 k/2', 'v=56 ' + ROLL_IN, 'v=70 s/16 s/16 s/16 s/16 s/16 s/16 s/16 s/16 s/16 s/16 s/16 s/16 s/16 s/16 s/16 s/16'],
});

// Verse 3, up a step: brass on the tune, the flute an octave up, the full march.
const A_ = 2;
section('Verse 3: brass, up a step', 17, {
  brass: entryVelocity(96, up(TUNE, A_)),
  flute: entryVelocity(70, up(TUNE, A_ + 12)),
  glock: [...Array(8).fill(R), ...entryVelocity(64, up(TUNE.slice(8), A_))],
  harp: entryVelocity(60, HARMONY.map((b) => harpBar(b, A_))),
  pad: entryVelocity(56, HARMONY.map((b) => padBar(b, A_))),
  bass: entryVelocity(78, HARMONY.map((b) => bassBar(b, A_))),
  drums: ['v=88 [k cr]/8 s/16 s/16 s/8 s/8 [k s]/8 s/16 s/16 s/4', ...entryVelocity(76, Array(15).fill(MARCH_FULL)), ROLL_IN],
});

// The last line once more, broad, onto a held chord.
section('Coda: the last line, broad', 3, {
  brass: entryVelocity(94, up(['G4/2 C5/2', 'G4/1~', 'G4/1'], A_)),
  flute: entryVelocity(72, up(['G5/2 C6/2', 'G5/1~', 'G5/1'], A_)),
  pad: entryVelocity(56, ['G G C C', 'G', 'G'].map((b) => padBar(b, A_))),
  harp: [R, 'v=62 ' + up(['G3/8 B3/8 D4/8 G4/8 B4/8 D5/8 G5/8 B5/8'], A_)[0], R],
  bass: entryVelocity(76, up(['G2/2 C3/2', 'G2/1', 'G2/1'], A_)),
  drums: ['v=80 ' + MARCH, ROLL_IN, 'v=96 [k cr]/1'],
});

const total = tracks.flute.length;
const text = `# Good King Wenceslas, arranged by Claude Opus 5.5 and SZ for the Studio style. Built by
# tools/arranger/good-king-wenceslas.mjs: a march; the flute, then the king (cello) and the page (oboe)
# in turn, a snowstorm interlude, and the brass a step up.
title: Good King Wenceslas
composer: Traditional (Piae Cantiones)
arranger: Claude Opus 5.5 & SZ
about: ${ABOUT['good-king-wenceslas']}
year: 1582
source: public-domain
category: carols
key: G major
style: studio
tempo: 108
time: 4/4

@bars ${total - 2}-${total} tempo=108..80

track flute role=lead inst=concert-flute vol=0.7
${block('flute')}

track cello role=lead inst=cello vol=0.9 pan=-0.15
${block('cello')}

track oboe role=lead inst=oboe vol=0.7 pan=0.15
${block('oboe')}

track brass role=lead inst=fm-brass vol=0.8
${block('brass')}

track glock role=lead2 inst=glockenspiel vol=0.5 pan=0.3
${block('glock')}

track harp role=arp inst=concert-harp vol=0.6 pan=-0.3
${block('harp')}

track pad role=pad inst=string-pad vol=0.6
${block('pad')}

track bass role=bass inst=round-bass vol=0.35
${block('bass')}

track drums role=drums vol=0.55
${block('drums')}
`;
saveSong(out, 'good-king-wenceslas.song', text);
console.log(`wrote ${out}/good-king-wenceslas.song (${total} bars: ${sections.map((s) => s.name.split(':')[0]).join(', ')})`);
