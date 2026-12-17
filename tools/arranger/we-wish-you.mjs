// We Wish You a Merry Christmas (traditional English), arranged by Claude Opus 5.5 and SZ for the
// Studio style as a waltz in four verses: pizzicato strings and a glockenspiel count in, the vibraphone
// sings the first verse, the oboe the figgy-pudding verse over a cello and a rolling harp, an E-minor
// interlude passes a new tune between music box and celesta, the marimba starts the third verse
// quietly and the band builds back, then the brass takes the last verse up a step with bells over the
// refrain, and "a happy new year" is sung out three times to the end.
// Built as its own script so each verse has its own lineup and the interlude and coda are written out.
//   node tools/arranger/we-wish-you.mjs [outDir]
import {
  chordBeats, chordRuns, chordTones, durationText, entryVelocity, nearestPitch, noteName, outDir,
  R, saveSong, sectionBuilder, SHARPS, transposeBars, voiceLeader,
} from './lib.mjs';
import { ABOUT } from './about.mjs';

const out = outDir();
const BAR = 2880; // 3/4
const BEAT = 960;

// The two strains of the tune. WISH ends with the pickup into TIDINGS; TIDINGS ends on the tonic.
const WISH = [
  'G4/4 G4/8 A4/8 G4/8 F#4/8', 'E4/4 C4/4 E4/4', 'A4/4 A4/8 B4/8 A4/8 G4/8', 'F#4/4 D4/4 F#4/4',
  'B4/4 B4/8 C5/8 B4/8 A4/8', 'G4/4 E4/4 D4/8 D4/8', 'E4/4 A4/4 F#4/4', 'G4/2 D4/4',
];
const TIDINGS = [
  'G4/4 G4/4 G4/4', 'F#4/2 F#4/4', 'G4/4 F#4/4 E4/4', 'D4/2 A4/4',
  'B4/4 A4/4 G4/4', 'D5/4 D4/4 D4/8 D4/8', 'E4/4 A4/4 F#4/4', 'G4/2.',
];
const PICKUP = 'G4/2 D4/4';

// One symbol for the bar, or one a beat.
const WISH_CH = ['G', 'C', 'A7', 'D', 'B7', 'Em', 'C D D', 'G'];
const TIDINGS_CH = ['G', 'D', 'Em D C', 'D', 'G D G', 'D', 'C D D', 'G'];

// The cello's counter-line for the figgy-pudding verse and the last verse: long notes, then sixths
// under the refrain's falling steps.
const CELLO_WISH = ['D4/2.', 'G3/2.', 'C#4/2.', 'A3/2.', 'D#4/2.', 'B3/2.', 'C4/4 A3/2', 'B3/2 r/4'];
const CELLO_TIDINGS = ['D4/2.', 'A3/2.', 'B3/4 A3/4 G3/4', 'F#3/2.', 'G3/4 F#3/4 G3/4', 'A3/2.', 'G3/4 F#3/2', 'G3/2.'];

// The glockenspiel's descant over the last refrains, climbing against the tune's fall.
const DESCANT = ['D5/2.', 'D5/2 A4/4', 'E5/4 F#5/4 G5/4', 'A5/2.', 'G5/4 F#5/4 D5/4', 'F#5/2 A5/4', 'G5/4 A5/2', 'G5/2.'];

// The interlude: a new waltz tune in E minor, the music box calling and the celesta answering.
const INTERLUDE_CH = ['Em', 'C', 'Am', 'B7', 'Em', 'C', 'Am Am D', 'D7'];
const CALL = ['B4/4 E5/8 G5/8 B5/8 G5/8', 'G5/4 E5/4 C5/4', R, R, 'E5/4 B4/8 E5/8 G5/8 B5/8', 'C6/4 G5/4 E5/4', R, R];
const ANSWER = [R, R, 'A4/4 C5/8 E5/8 C5/8 A4/8', 'B4/4 D#5/4 F#5/4', R, R, 'C5/4 A4/4 F#4/4', 'A4/2 r/4'];

// The coda: "and a happy new year" three times, the last broadening onto the final chord (in A).
const CODA_LINE = ['A4/4 F#4/4 E4/8 E4/8', 'F#4/4 B4/4 G#4/4', 'A4/2.'];
const CODA_CH = ['F#m', 'D E E', 'A', 'F#m', 'D E E', 'A', 'D E E', 'A', 'A'];

// ---------------------------------------------------------------- this song's parts

const nm = (m) => noteName(m, SHARPS);
const up = (bars, by) => transposeBars(bars, by, nm);
// Each beat's chord, for parts that move on the beat.
const beats = (bar, shift = 0) => chordBeats(bar, BAR, BEAT, shift);

// A chord voicing that moves as little as it can, holding the third, kept per part.
const voicer = (start, lo, hi) => voiceLeader(start, lo, hi, nm);
const harpChord = voicer([59, 62, 67], 55, 69);
const pizzChord = voicer([59, 62, 67], 55, 67);
const padChord = voicer([55, 59, 62], 50, 67);

// The bass, written an octave above where the plucked double bass sounds.
let bassPrev = 43;
const bassNote = (chord) => nm(bassPrev = nearestPitch(chord.bass, bassPrev, 40, 52));

// Oom-pah-pah on pizzicato: the bass note on one, the chord on two and three.
const pizzBar = (bar, shift = 0) => beats(bar, shift).map((c, i) =>
  (i === 0 ? `${nm(nearestPitch(c.bass, 48, 43, 54))}/4` : `${pizzChord(c)}/4`)).join(' ');
// The harp's "pah-pah" on beats two and three.
const harpPahs = (bar, shift = 0) => beats(bar, shift).map((c, i) => (i === 0 ? 'r/4' : `${harpChord(c)}/4`)).join(' ');
// The harp rolling up and back through each beat's chord in eighths.
const harpRoll = (bar, shift = 0) => beats(bar, shift).map((c, i) => {
  const t = chordTones(c, 55, 79);
  return [[0, 2], [3, 4], [2, 1]][i].map((k) => `${nm(t[k])}/8`).join(' ');
}).join(' ');
// The bass on one alone, or on one and three.
const bassOne = (bar, shift = 0) => chordRuns(bar, BAR, shift).map(({ chord, ticks }) =>
  `${bassNote(chord)}/4${ticks > BEAT ? ` r${durationText(ticks - BEAT)}` : ''}`).join(' ');
const bassOneThree = (bar, shift = 0) => {
  const b = beats(bar, shift);
  return b[0] === b[2] && chordRuns(bar, BAR, shift).length === 1
    ? `${bassNote(b[0])}/4 r/4 ${nm(nearestPitch((b[0].pc + 7) % 12, bassPrev, 40, 52))}/4`
    : bassOne(bar, shift);
};
const padBar = (bar, shift = 0) =>
  chordRuns(bar, BAR, shift).map(({ chord, ticks }) => `${padChord(chord)}${durationText(ticks)}`).join(' ');

const WALTZ_LIGHT = 'k/4 h/4 h/4';
const WALTZ_BRUSH = 'k/4 [s h]/4 [s h]/4';
const verseChords = [...WISH_CH, ...TIDINGS_CH];
const map = (list, fn, shift) => list.map((b) => fn(b, shift));

// ---------------------------------------------------------------- the arrangement

const KEYS = ['vibes', 'oboe', 'marimba', 'brass', 'musicbox', 'celesta', 'glock', 'cello', 'harp', 'pizz', 'pad', 'bass', 'drums'];
const { tracks, section, block, sections } = sectionBuilder(KEYS, {
  barTicks: BAR,
  label: (name, start, end) => `${name} (bars ${start}-${end})`,
});

// Intro: pizzicato oom-pah-pah, then the glockenspiel plays the end of the tune; the vibraphone
// takes the pickup.
const INTRO_CH = ['G', 'C', 'D7', 'G', 'B7', 'Em', 'C D D', 'G'];
section('Intro: pizzicato and glockenspiel', 8, {
  pizz: entryVelocity(70, map(INTRO_CH, pizzBar)),
  glock: entryVelocity(70, [R, R, R, R, ...WISH.slice(4, 7), 'G4/2 r/4']),
  vibes: [...Array(7).fill(R), 'v=70 r/2 D4/4'],
  drums: [...Array(4).fill(R), 'v=50 k/4 r/2', 'k/4 r/2', 'k/4 r/2', 'k/4 h/4 h/4'],
});

// Verse 1: the vibraphone over the harp's pahs, a plucked bass and a light waltz.
section('Verse 1: vibraphone', 16, {
  vibes: entryVelocity(84, [...WISH, ...TIDINGS.slice(0, 7), PICKUP]),
  harp: entryVelocity(58, map(verseChords, harpPahs)),
  bass: entryVelocity(72, map(verseChords, bassOne)),
  drums: entryVelocity(56, Array(16).fill(WALTZ_LIGHT)),
});

// Verse 2, the figgy pudding: the oboe sings, the cello answers under it, the harp rolls.
section('Verse 2: oboe and cello', 16, {
  oboe: entryVelocity(80, [...WISH, ...TIDINGS]),
  cello: entryVelocity(66, [...CELLO_WISH, ...CELLO_TIDINGS]),
  harp: entryVelocity(54, map(verseChords, harpRoll)),
  pad: entryVelocity(44, map(verseChords, padBar)),
  bass: entryVelocity(74, map(verseChords, bassOneThree)),
  drums: entryVelocity(60, [...Array(15).fill(WALTZ_BRUSH), 'k/4 s/8 s/8 s/4']),
});

// Interlude in E minor: music box and celesta trade a new tune over the strings and pizzicato.
section('Interlude: music box and celesta, in E minor', 8, {
  musicbox: entryVelocity(84, CALL),
  celesta: entryVelocity(80, ANSWER),
  pizz: entryVelocity(58, map(INTERLUDE_CH, pizzBar)),
  pad: entryVelocity(46, map(INTERLUDE_CH, padBar)),
  marimba: [...Array(7).fill(R), 'v=60 r/2 D4/4'],
});

// Verse 3: the marimba alone over pizzicato, then bass and drums come back for the refrain.
section('Verse 3: marimba, building', 16, {
  marimba: entryVelocity(66, [...WISH, ...TIDINGS.slice(0, 7), 'G4/2.']),
  pizz: entryVelocity(56, map(verseChords, pizzBar)),
  musicbox: entryVelocity(50, [R, R, R, R, R, R, R, R, ...up(TIDINGS, 12).slice(0, 4), R, R, R, R]),
  bass: entryVelocity(64, [...Array(8).fill(R), ...map(TIDINGS_CH, bassOne)]),
  drums: [...Array(8).fill(R), 'v=52 k/4 h/4 h/4', 'k/4 h/4 h/4', 'k/4 h/4 h/4', 'k/4 h/4 h/4',
    'v=62 ' + WALTZ_BRUSH, WALTZ_BRUSH, WALTZ_BRUSH, 'k/4 s/8 s/8 s/8 s/8'],
});

// The turn to A major: an E7 bar with the brass's pickup and a snare roll.
section('Turn to A major', 1, {
  brass: ['v=86 r/2 E4/4'],
  pad: [`v=60 ${padBar('E7')}`],
  bass: [`v=76 ${bassOne('E7')}`],
  drums: ['v=70 k/4 s/16:60 s/16:66 s/16:72 s/16:78 s/16:84 s/16:90 s/16:96 s/16:102'],
});

// Verse 4, up a step: brass with the vibraphone under it, the cello, harp, strings and the full waltz.
const A_UP = 2;
const v4Ch = verseChords;
section('Verse 4: brass, up a step', 16, {
  brass: entryVelocity(96, up([...WISH, ...TIDINGS], A_UP)),
  vibes: entryVelocity(64, up([...WISH, ...TIDINGS], A_UP)),
  cello: entryVelocity(72, up([...CELLO_WISH, ...CELLO_TIDINGS], A_UP)),
  glock: entryVelocity(72, [...Array(8).fill(R), ...up(DESCANT, A_UP)]),
  harp: entryVelocity(60, map(v4Ch, harpRoll, A_UP)),
  pad: entryVelocity(54, map(v4Ch, padBar, A_UP)),
  bass: entryVelocity(84, map(v4Ch, bassOneThree, A_UP)),
  drums: ['v=86 [k cr]/4 [s h]/4 [s h]/4', ...Array(7).fill('v=76 ' + WALTZ_BRUSH),
    'v=86 [k cr]/4 [s h]/4 [s h]/4', ...Array(6).fill('v=78 ' + WALTZ_BRUSH), 'k/4 s/8 s/8 s/8 s/8'],
});

// The refrain once more: stop-time drums, the bells and brass on their own above the strings.
section('Good tidings once more', 8, {
  brass: entryVelocity(90, up([...TIDINGS.slice(0, 7), 'G4/2 r/4'], A_UP)),
  glock: entryVelocity(76, up(DESCANT, A_UP)),
  cello: entryVelocity(68, up(CELLO_TIDINGS, A_UP)),
  pad: entryVelocity(56, map(TIDINGS_CH, padBar, A_UP)),
  pizz: entryVelocity(62, map(TIDINGS_CH, pizzBar, A_UP)),
  bass: entryVelocity(80, map(TIDINGS_CH, bassOne, A_UP)),
  drums: entryVelocity(74, [...Array(7).fill('k/4 r/2'), 'k/4 s/8 s/8 s/4']),
});

// Coda: "and a happy new year" on the brass, echoed on the music box, then broadened by everyone.
section('Coda: a happy new year', 9, {
  brass: entryVelocity(92, [...CODA_LINE, R, R, R, 'v=96 F#4/4 B4/4 G#4/4', 'A4/2.~', 'A4/2.']),
  musicbox: entryVelocity(70, [R, R, R, ...up(CODA_LINE, 12), R, R, R]),
  glock: entryVelocity(70, [R, R, R, R, R, R, R, 'A5/2.~', 'A5/2.']),
  harp: [...Array(7).fill(R), 'v=66 A3/8 C#4/8 E4/8 A4/8 C#5/8 E5/8', 'v=60 A5/2.'],
  pad: entryVelocity(54, map(CODA_CH, padBar)),
  pizz: [R, R, R, ...entryVelocity(54, map(CODA_CH.slice(3, 6), pizzBar)), R, R, R],
  bass: entryVelocity(80, [...map(CODA_CH.slice(0, 3), bassOne), R, R, R, ...map(CODA_CH.slice(6), bassOne)]),
  drums: ['v=70 k/4 [s h]/4 [s h]/4', 'k/4 [s h]/4 [s h]/4', 'k/4 r/2', R, R, R,
    'v=72 k/4 s/8 s/8 s/4', 'v=90 [k cr]/2.', 'R'],
});

const total = tracks.vibes.length;
const text = `# We Wish You a Merry Christmas, arranged by Claude Opus 5.5 and SZ for the Studio style. Built by
# tools/arranger/we-wish-you.mjs: a waltz in four verses (vibraphone, oboe, marimba, brass up a step),
# an E-minor interlude for music box and celesta, and a coda on "a happy new year".
title: We Wish You a Merry Christmas
composer: Traditional (English)
arranger: Claude Opus 5.5 & SZ
about: ${ABOUT['we-wish-you']}
year: traditional
source: public-domain
category: carols
key: G major
style: studio
tempo: 120
time: 3/4

@bars ${total - 3}-${total} tempo=120..88

track vibes role=lead inst=vibraphone vol=0.8 pan=0.1
${block('vibes')}

track oboe role=lead inst=oboe vol=0.6 pan=-0.1
${block('oboe')}

track marimba role=lead inst=marimba vol=0.8
${block('marimba')}

track brass role=lead inst=fm-brass vol=0.7
${block('brass')}

track musicbox role=lead inst=music-box vol=0.8 pan=0.25
${block('musicbox')}

track celesta role=lead2 inst=celesta vol=0.8 pan=-0.25
${block('celesta')}

track glock role=lead2 inst=glockenspiel vol=0.6 pan=0.3
${block('glock')}

track cello role=counter inst=cello vol=0.8 pan=-0.2
${block('cello')}

track harp role=arp inst=concert-harp vol=0.6 pan=-0.3
${block('harp')}

track pizz role=chords inst=pizzicato vol=0.9 pan=0.2
${block('pizz')}

track pad role=pad inst=string-pad vol=0.7
${block('pad')}

track bass role=bass inst=string-bass vol=0.3
${block('bass')}

track drums role=drums vol=0.6
${block('drums')}
`;
saveSong(out, 'we-wish-you.song', text);
console.log(`wrote ${out}/we-wish-you.song (${total} bars: ${sections.map((s) => s.name.split(':')[0]).join(', ')})`);
