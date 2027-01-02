// O Little Town of Bethlehem (traditional English, tune Forest Green), arranged by DeepSeek Flash,
// Claude Opus 5.5 and SZ for the Lo-fi style: keys, upright bass and brushes open under a muted
// trumpet pickup; the trumpet sings the first verse, the flute the second over a plucked arpeggio,
// the trumpet and flute sing the third in thirds with a pad, and the first line returns once more
// on the trumpet, slowing to the end.
// Built as its own script so the phrase pickups, the third above and the coda are written out.
//   node tools/arranger/o-little-town-of-bethlehem.mjs [outDir]
import {
  chordBeats, chordRuns, chordTones, durationText, entryVelocity, heldBar, noteMidi, noteName, outDir,
  R, saveSong, sectionBuilder, SHARPS, voiceLeader,
} from 'toneweft/compose';
import { ABOUT } from './about.mjs';

const out = outDir();
const BAR = 3840;
const BEAT = 960;

// Phrase A (pickup D4), phrase B (pickup G4 B4), each followed by four bars.
const PHRASE_A = [
  'D4/4', 'G4/4 G4/4 G4/4 A4/4', 'B4/8 A4/8 B4/8 C5/8 D5/4 B4/4',
  'C5/4 B4/8 G4/8 A4/4 A4/4', 'G4/2.',
];
const PHRASE_B = [
  'G4/8 B4/8', 'D5/4. E5/8 D5/8 C5/8 B4/8 A4/8', 'G4/8 A4/8 B4/8 C5/8 D5/4 D4/4',
  'G4/4 B4/4 A4/4 G4/4', 'D4/2 r/4',
];
const A_LAST_BEFORE_A = 'G4/2. D4/4';
const A_LAST_BEFORE_B = 'G4/2. G4/8 B4/8';
const B_LAST_BEFORE_A = 'D4/2 r/4 D4/4';
const A_LAST_END = 'G4/2. r/4';

const A_HARMONY = ['G G Em Em', 'Am Am G G', 'C C D D', 'G'];
const B_HARMONY = ['G G C D', 'G G G D', 'Em Em A7 A7', 'D'];
const STANZA_A = [
  ...PHRASE_A.slice(1, 4), A_LAST_BEFORE_A,
  ...PHRASE_A.slice(1, 4), A_LAST_BEFORE_B,
  ...PHRASE_B.slice(1, 4), B_LAST_BEFORE_A,
  ...PHRASE_A.slice(1, 4), A_LAST_BEFORE_A,
];
const STANZA_HARMONY = [...A_HARMONY, ...A_HARMONY, ...B_HARMONY, ...A_HARMONY];
const CODA_TUNE = [...PHRASE_A.slice(1, 4), A_LAST_END];
const INTRO_CH = ['G', 'C', 'D7', 'G'];

// ---------------------------------------------------------------- this song's parts

const nm = (m) => noteName(m, SHARPS);
const beatChords = (bar) => chordBeats(bar, BAR, BEAT);

// The flute a third above the trumpet along the G-major scale.
const G_SCALE = [7, 9, 11, 0, 2, 4, 6];
function thirdAbove(bar) {
  return bar.replace(/\b[A-G](?:#|b)?\d\b/g, (name) => {
    const midi = noteMidi(name);
    const pc = ((midi % 12) + 12) % 12;
    const step = (G_SCALE.indexOf(pc) + 2) % 7;
    const rise = (G_SCALE[step] - pc + 12) % 12;
    return nm(midi + rise);
  });
}

// The plucked arpeggio in eighths, two notes a beat from the chord tones.
const PLUCK_PAIRS = [[0, 2], [1, 3], [2, 4], [1, 3]];
function pluckBar(bar) {
  return beatChords(bar).map((chord, i) => {
    const tones = chordTones(chord, 55, 81);
    const [a, b] = PLUCK_PAIRS[i];
    return `${nm(tones[a])}/8 ${nm(tones[b])}/8`;
  }).join(' ');
}

// The keys: two short chords on beats one and three, or the chords held in verse 2.
const keysVoicer = voiceLeader([55, 59, 62], 52, 72, nm);
const keysPah = (bar) => beatChords(bar).map((chord, i) =>
  (i % 2 === 0 ? `${keysVoicer(chord)}/4` : 'r/4')).join(' ');
const keysHeld = (bar) => heldBar(bar, keysVoicer, BAR);

// The pad, three voices moving as little as they can.
const padVoicer = voiceLeader([52, 55, 59], 48, 64, nm);
const padBar = (bar) => heldBar(bar, padVoicer, BAR);

// The upright bass (written an octave above where it sounds): each chord's root, held.
let bassPrev = 48;
function bassBar(bar) {
  return chordRuns(bar, BAR).map(({ chord, ticks }) => {
    bassPrev = nearestRoot(chord.bass, bassPrev);
    return `${nm(bassPrev)}${durationText(ticks)}`;
  }).join(' ');
}
function nearestRoot(pc, from) {
  let best = 43;
  for (let n = 43; n <= 55; n += 1) {
    if ((((n % 12) + 12) % 12) !== pc) continue;
    if (Math.abs(n - from) < Math.abs(best - from)) best = n;
  }
  return best;
}

const BRUSH = 'k/4 h/8-6 h/8 s/4+18 h/8-6 h/8';
const TURN = 'k/4 s/8 s/8+12 s/8 s/8+8 h/8-6 s/8+16';

// ---------------------------------------------------------------- the arrangement

const KEYS = ['trumpet', 'flute', 'keys', 'pluck', 'pad', 'bass', 'drums'];
const { tracks, section, block, sections, startOf } = sectionBuilder(KEYS, {
  barTicks: BAR,
  label: (name, start, end) => `${name} (bars ${start}-${end})`,
});

section('Intro: keys, bass and brushes, the trumpet pickup', 4, {
  trumpet: [...Array(3).fill(R), 'v=74 r/2. D4/4'],
  keys: entryVelocity(58, INTRO_CH.map(keysPah)),
  bass: entryVelocity(68, INTRO_CH.map(bassBar)),
  drums: entryVelocity(60, [BRUSH, BRUSH, BRUSH, TURN]),
});

section('Verse 1: muted trumpet', 16, {
  trumpet: entryVelocity(84, STANZA_A),
  keys: entryVelocity(56, STANZA_HARMONY.map(keysPah)),
  bass: entryVelocity(70, STANZA_HARMONY.map(bassBar)),
  drums: entryVelocity(62, [...Array(15).fill(BRUSH), TURN]),
});

section('Verse 2: flute over a plucked arpeggio', 16, {
  flute: entryVelocity(84, STANZA_A),
  pluck: entryVelocity(60, STANZA_HARMONY.map(pluckBar)),
  keys: entryVelocity(50, STANZA_HARMONY.map(keysHeld)),
  bass: entryVelocity(72, STANZA_HARMONY.map(bassBar)),
  drums: entryVelocity(64, [...Array(15).fill(BRUSH), TURN]),
});

section('Verse 3: trumpet and flute in thirds, with pad', 16, {
  trumpet: entryVelocity(88, STANZA_A),
  flute: entryVelocity(68, STANZA_A.map(thirdAbove)),
  keys: entryVelocity(56, STANZA_HARMONY.map(keysPah)),
  pluck: entryVelocity(58, STANZA_HARMONY.map(pluckBar)),
  pad: entryVelocity(48, STANZA_HARMONY.map(padBar)),
  bass: entryVelocity(70, STANZA_HARMONY.map(bassBar)),
  drums: entryVelocity(66, [...Array(15).fill(BRUSH), TURN]),
});

section('Coda: the first line once more, slowing', 4, {
  trumpet: entryVelocity(80, CODA_TUNE),
  keys: entryVelocity(54, A_HARMONY.map(keysHeld)),
  pluck: entryVelocity(54, A_HARMONY.map(pluckBar)),
  pad: entryVelocity(48, A_HARMONY.map(padBar)),
  bass: entryVelocity(64, A_HARMONY.map(bassBar)),
  drums: ['v=56 ' + BRUSH, BRUSH, BRUSH, 'v=52 ' + TURN],
});

const total = tracks.trumpet.length;
const PASSING = 'a passing note against the pad chord tone';
const ok = [
  [startOf('Verse 3'), 'flute', 'C5'],
  [startOf('Verse 3') + 4, 'flute', 'C5'],
  [startOf('Verse 3') + 9, 'flute', 'C5'],
  [startOf('Verse 3') + 9, 'trumpet', 'C5'],
  [startOf('Verse 3') + 12, 'flute', 'C5'],
].map(([bar, track, note]) => `# ok @${bar} ${track} ${note}: ${PASSING}`).join('\n');
const text = `# O Little Town of Bethlehem, arranged by DeepSeek Flash, Claude Opus 5.5 and SZ for the Lo-fi style.
# Built by tools/arranger/o-little-town-of-bethlehem.mjs: keys, bass and brushes, the muted trumpet
# verse, the flute over a plucked arpeggio, trumpet and flute in thirds with a pad, and the coda.
title: O Little Town of Bethlehem
composer: Traditional (English, tune Forest Green)
arranger: DeepSeek Flash, Claude Opus 5.5 & SZ
about: ${ABOUT['o-little-town-of-bethlehem']}
year: traditional
source: public-domain
category: carols
key: G major
style: lofi
tempo: 88
time: 4/4

@bars ${total - 3}-${total} tempo=88..62
${ok}

track trumpet role=lead inst=soft-lead vol=0.7
${block('trumpet')}

track flute role=lead inst=soft-flute vol=0.6 pan=0.15
${block('flute')}

track keys role=chords inst=tine-keys vol=0.5 pan=0.2
${block('keys')}

track pluck role=arp inst=muted-pluck vol=0.65 pan=-0.25
${block('pluck')}

track pad role=pad inst=tape-pad vol=0.7
${block('pad')}

track bass role=bass inst=round-bass vol=0.35
${block('bass')}

track drums role=drums vol=0.6
${block('drums')}
`;
saveSong(out, 'o-little-town-of-bethlehem.song', text);
console.log(`wrote ${out}/o-little-town-of-bethlehem.song (${total} bars: ${sections.map((s) => s.name.split(':')[0]).join(', ')})`);
