// Deck the Halls (traditional Welsh, Nos Galan), arranged by Claude Opus 5.5 and SZ for the Orchestral
// style: a pizzicato bounce and glockenspiel fa-la-las to start, the oboe's verse with the bells
// echoing each fa-la-la, the flute and oboe in thirds over a rolling harp, an interlude that passes
// the fa-la-la up through three keys to a brass fanfare, the brass verse under a high string line,
// and the strings and brass together a step up, ending on one broad fa-la-la.
// Built as its own script so each verse has its own lineup and the interlude is written out.
//   node tools/arranger/deck-the-halls.mjs [outDir]
import {
  chordBeats, chordRuns, chordTones, durationText, entryVelocity, heldBar, nearestPitch, noteMidi,
  noteName, outDir, R, saveSong, sectionBuilder, SHARPS, transposeBars, voiceLeader,
} from 'toneweft/compose';
import { ABOUT } from './about.mjs';

const out = outDir();
const BAR = 3840;
const BEAT = 960;

const TUNE = [
  'G5/4. F5/8 E5/4 D5/4', 'C5/4 D5/4 E5/4 C5/4', 'D5/8 E5/8 F5/8 D5/8 E5/4. D5/8', 'C5/4 B4/4 C5/2',
  'G5/4. F5/8 E5/4 D5/4', 'C5/4 D5/4 E5/4 C5/4', 'D5/8 E5/8 F5/8 D5/8 E5/4. D5/8', 'C5/4 B4/4 C5/2',
  'D5/4. E5/8 F5/4 D5/4', 'E5/4. F5/8 G5/4 D5/4', 'E5/8 F#5/8 G5/4 A5/8 B5/8 C6/4', 'B5/4 A5/4 G5/2',
  'G5/4. F5/8 E5/4 D5/4', 'C5/4 D5/4 E5/4 C5/4', 'A5/8 A5/8 A5/8 A5/8 G5/4. F5/8', 'E5/4 D5/4 C5/2',
];
// A chord a beat where the tune moves: the bass walks C, B, C, G under "Deck the halls".
const HARMONY = [
  'C G7/B C G', 'C G/B C C', 'G7 G7 C G', 'C G C C',
  'C G7/B C G', 'C G/B C C', 'G7 G7 C G', 'C G C C',
  'G G G7 G7', 'C C C G', 'D7 G D Am', 'G D G G',
  'C G7/B C G', 'C G/B C C', 'F F C G7', 'C G C C',
];
// The bars that are fa-la-las.
const FA_LA = new Set([2, 3, 6, 7, 14, 15]);

// The interlude: the fa-la-la in C, then F, then G, then a brass call on G7.
const INTERLUDE = [
  'D5/8 E5/8 F5/8 D5/8 E5/4. D5/8', 'C5/4 B4/4 C5/2',
  'G5/8 A5/8 Bb5/8 G5/8 A5/4. G5/8', 'F5/4 E5/4 F5/2',
  'A5/8 B5/8 C6/8 A5/8 B5/4. A5/8', 'G5/4 F#5/4 G5/2',
  'G4/8 G4/8 G4/4 B4/4 D5/4', 'F5/2 G5/4 r/4',
];
const INTERLUDE_CH = ['G7 G7 C G', 'C G C C', 'C7 C7 F C', 'F C F F', 'D7 D7 G D', 'G D G G', 'G7', 'G7'];

// ---------------------------------------------------------------- this song's parts

const nm = (m) => noteName(m, SHARPS);
const up = (bars, by) => transposeBars(bars, by, nm);
const beats = (bar, shift = 0) => chordBeats(bar, BAR, BEAT, shift);

// The oboe's second voice in verse 2: a third below the flute, along the C-major scale.
const SCALE = [0, 2, 4, 5, 7, 9, 11];
function thirdBelow(bar) {
  return bar.replace(/\b([A-G](?:#|b)?)(\d)\b/g, (name) => {
    const m = noteMidi(name);
    const pc = m % 12;
    const degree = SCALE.indexOf(pc === 6 ? 5 : pc); // F# steps down like F
    const target = SCALE[(degree + 5) % 7];
    let n = m - (((pc - target) % 12) + 12) % 12;
    if (n === m) n -= 12;
    return nm(n);
  });
}

// Pizzicato oom-pah: the bass note on one and three, the chord on two and four.
const pizzChord = voiceLeader([60, 64, 67], 55, 69, nm);
let pizzBass = 48;
const pizzBar = (bar, shift = 0) => beats(bar, shift).map((c, i) =>
  (i % 2 === 0 ? `${nm(pizzBass = nearestPitch(c.bass, pizzBass, 41, 52))}/4` : `${pizzChord(c)}/4`)).join(' ');

// The harp rolling through each beat's chord in eighths.
const harpBar = (bar, shift = 0) => beats(bar, shift).map((c, i) => {
  const t = chordTones(c, 55, 79);
  return [[0, 2], [3, 4], [1, 3], [4, 2]][i].map((k) => `${nm(t[k])}/8`).join(' ');
}).join(' ');

// The string pad and the low strings, each run held.
const padChord = voiceLeader([55, 60, 64], 50, 67, nm);
const padBar = (bar, shift = 0) => heldBar(bar, padChord, BAR, shift);
let lowPrev = 43;
const lowBar = (bar, shift = 0) => chordRuns(bar, BAR, shift).map(({ chord, ticks }) =>
  `${nm(lowPrev = nearestPitch(chord.bass, lowPrev, 36, 50))}${durationText(ticks)}`).join(' ');

// A high string line over the brass verse: one long chord tone a bar, a third or fifth, near the last.
let highPrev = 76;
const highBar = (bar, shift = 0) => {
  const c = chordRuns(bar, BAR, shift)[0].chord;
  const pcs = [(c.pc + c.iv[1]) % 12, (c.pc + 7) % 12];
  const options = pcs.map((pc) => nearestPitch(pc, highPrev, 72, 84));
  highPrev = options.reduce((a, n) => (Math.abs(n - highPrev) <= Math.abs(a - highPrev) ? n : a));
  return `${nm(highPrev)}/1`;
};

const bellsFaLa = (bars) => bars.map((b, i) => (FA_LA.has(i) ? b : R));
const TIMP = 'k/4 r/4 k/4 r/4';
const MARCH = 'k/4 r/8 k/8 k/4 r/4';

// ---------------------------------------------------------------- the arrangement

const KEYS = ['oboe', 'flute', 'brass', 'strings', 'bells', 'high', 'harp', 'pizz', 'pad', 'low', 'timpani'];
const { tracks, section, block, sections } = sectionBuilder(KEYS, {
  barTicks: BAR,
  label: (name, start, end) => `${name} (bars ${start}-${end})`,
});

section('Intro: pizzicato and the fa-la-la on bells', 4, {
  bells: entryVelocity(80, [TUNE[2], TUNE[3], TUNE[2], TUNE[3]]),
  pizz: entryVelocity(70, [HARMONY[2], HARMONY[3], HARMONY[2], HARMONY[3]].map((b) => pizzBar(b))),
});

section('Verse 1: oboe, bells on the fa-la-las', 16, {
  oboe: entryVelocity(86, TUNE),
  bells: entryVelocity(62, bellsFaLa(TUNE)),
  pizz: entryVelocity(68, HARMONY.map((b) => pizzBar(b))),
  timpani: entryVelocity(54, [...Array(15).fill('k/4 r/2.'), 'k/4 r/4 k/8 k/8 k/4']),
});

section('Verse 2: flute and oboe in thirds, harp', 16, {
  flute: entryVelocity(84, TUNE),
  oboe: entryVelocity(66, TUNE.map(thirdBelow)),
  harp: entryVelocity(58, HARMONY.map((b) => harpBar(b))),
  pad: entryVelocity(50, HARMONY.map((b) => padBar(b))),
  low: entryVelocity(60, HARMONY.map((b) => lowBar(b))),
  timpani: entryVelocity(58, [...Array(15).fill(TIMP), 'k/8 k/8 k/8 k/8 k/16 k/16 k/16 k/16 k/4']),
});

section('Interlude: the fa-la-la climbs to a brass call', 8, {
  pizz: entryVelocity(72, [...INTERLUDE.slice(0, 2), R, R, R, R, R, R]),
  flute: [R, R, ...entryVelocity(80, INTERLUDE.slice(2, 4)), R, R, R, R],
  bells: [R, R, R, R, ...entryVelocity(84, INTERLUDE.slice(4, 6)), R, R],
  brass: [...Array(6).fill(R), ...entryVelocity(96, INTERLUDE.slice(6))],
  pad: entryVelocity(48, INTERLUDE_CH.map((b) => padBar(b))),
  low: entryVelocity(62, INTERLUDE_CH.map((b) => lowBar(b))),
  timpani: [R, R, R, R, 'v=56 k/2 r/2', 'k/2 r/2',
    'v=60 ' + Array.from({ length: 16 }, (_, i) => `k/16:${60 + i * 2}`).join(' '),
    'v=92 ' + Array.from({ length: 8 }, (_, i) => `k/16:${92 + i}`).join(' ') + ' r/2'],
});

section('Verse 3: brass under a high string line', 16, {
  brass: entryVelocity(98, TUNE),
  high: entryVelocity(86, HARMONY.map((b) => highBar(b))),
  bells: entryVelocity(66, bellsFaLa(TUNE)),
  harp: entryVelocity(58, HARMONY.map((b) => harpBar(b))),
  pad: entryVelocity(56, HARMONY.map((b) => padBar(b))),
  pizz: entryVelocity(70, HARMONY.map((b) => pizzBar(b))),
  timpani: ['v=94 [k cr]/4 r/8 k/8 k/4 r/4', ...entryVelocity(76, Array(14).fill(MARCH)),
    'k/8 k/8 k/8 k/8 k/16 k/16 k/16 k/16 [k cr]/4'],
});

// Verse 4, up a step: strings and brass on the tune together, everyone in.
const D = 2;
section('Verse 4: strings and brass, up a step', 16, {
  strings: entryVelocity(100, up(TUNE, D)),
  brass: entryVelocity(84, up(TUNE, D)),
  bells: entryVelocity(72, bellsFaLa(up(TUNE, D))),
  harp: entryVelocity(62, HARMONY.map((b) => harpBar(b, D))),
  pad: entryVelocity(60, HARMONY.map((b) => padBar(b, D))),
  low: entryVelocity(72, HARMONY.map((b) => lowBar(b, D))),
  timpani: ['v=100 [k cr]/4 r/8 k/8 k/4 r/4', ...entryVelocity(80, Array(14).fill(MARCH)),
    'k/8 k/8 k/8 k/8 k/16 k/16 k/16 k/16 k/4'],
});

// Coda: the last fa-la-la twice, the second time broad, and the last chord.
const CODA = up([TUNE[14], TUNE[15], TUNE[14], 'E5/4 D5/4 C5/2~'], D);
const CODA_CH = ['F F C G7', 'C G C C', 'F F C G7', 'C G C C'];
section('Coda: one broad fa-la-la', 5, {
  strings: entryVelocity(96, [...CODA, transposeBars(['C5/1'], D, nm)[0]]),
  brass: entryVelocity(88, [...CODA.slice(0, 3), up(['E5/4 D5/4 C5/2'], D)[0], R]),
  bells: entryVelocity(76, [...CODA.slice(0, 3), up(['E5/4 D5/4 C5/2'], D)[0], up(['C6/1'], D)[0]]),
  harp: entryVelocity(62, [...CODA_CH.map((b) => harpBar(b, D)), up(['C3/8 G3/8 C4/8 E4/8 G4/8 C5/8 E5/8 G5/8'], D)[0]]),
  pad: entryVelocity(60, [...CODA_CH, 'C'].map((b) => padBar(b, D))),
  low: entryVelocity(74, [...CODA_CH, 'C'].map((b) => lowBar(b, D))),
  timpani: ['v=84 k/4 r/4 k/4 r/4', 'k/4 r/4 k/4 r/4', 'k/4 r/4 k/4 k/4',
    'v=70 ' + Array.from({ length: 16 }, (_, i) => `k/16:${70 + i * 2}`).join(' '),
    'v=104 [k cr]/1'],
});

const total = tracks.oboe.length;
const text = `# Deck the Halls, arranged by Claude Opus 5.5 and SZ for the Orchestral style. Built by
# tools/arranger/deck-the-halls.mjs: oboe, then flute and oboe in thirds, an interlude that climbs to a
# brass call, the brass verse, then strings and brass a step up.
title: Deck the Halls
composer: Traditional (Welsh)
arranger: Claude Opus 5.5 & SZ
about: ${ABOUT['deck-the-halls']}
year: traditional
source: public-domain
category: carols
key: C major
style: orchestral
tempo: 120
time: 4/4

@bars ${total - 2}-${total} tempo=120..92

track oboe role=lead inst=oboe vol=0.7 pan=-0.1
${block('oboe')}

track flute role=lead inst=woodwind vol=0.7 pan=0.1
${block('flute')}

track brass role=lead inst=brass vol=0.7
${block('brass')}

track strings role=lead inst=strings vol=1
${block('strings')}

track bells role=lead2 inst=bells vol=0.6 pan=0.3
${block('bells')}

track high role=counter inst=strings vol=1 pan=-0.25
${block('high')}

track harp role=arp inst=harp vol=0.6 pan=-0.3
${block('harp')}

track pizz role=chords inst=bank:pluck vol=0.9 pan=0.2
${block('pizz')}

track pad role=pad inst=string-pad vol=0.6
${block('pad')}

track low role=bass inst=low-strings vol=0.35
${block('low')}

track timpani role=drums vol=0.45
${block('timpani')}
`;
saveSong(out, 'deck-the-halls.song', text);
console.log(`wrote ${out}/deck-the-halls.song (${total} bars: ${sections.map((s) => s.name.split(':')[0]).join(', ')})`);
