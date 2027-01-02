// The First Noel (traditional English), arranged by DeepSeek Flash, Claude Opus 5.5 and SZ for the
// Orchestral style: harp arpeggios and a pad open the carol, the oboe sings the first stanza, the
// strings the second with the oboe in thirds over the refrain, a harp interlude leads to the brass
// and strings an octave apart for the last stanza, and the refrain's last line returns to close.
// Built as its own script so the carol's two tunes, the thirds and the interludes are written out.
//   node tools/arranger/the-first-noel.mjs [outDir]
import {
  chordBeats, chordTones, entryVelocity, heldBar, noteMidi, noteName, outDir, R, rampHits, saveSong,
  sectionBuilder, SHARPS, transposeBars, voiceLeader,
} from 'toneweft/compose';
import { ABOUT } from './about.mjs';

const out = outDir();
const BAR = 2880; // 3/4
const BEAT = 960;

// The verse and refrain, pedal first, then their eight bars.
const VERSE = [
  'F#4/8 E4/8', 'D4/4. E4/8 F#4/8 G4/8', 'A4/2 B4/8 C#5/8', 'D5/4 C#5/4 B4/4',
  'A4/2 B4/8 C#5/8', 'D5/4 C#5/4 B4/4', 'A4/4 B4/4 C#5/4', 'D5/4 A4/4 G4/4', 'F#4/2',
];
const REFRAIN = [
  'F#4/8 E4/8', 'D4/4. E4/8 F#4/8 G4/8', 'A4/2 D5/8 C#5/8', 'B4/2 B4/4',
  'A4/2.', 'D5/4 C#5/4 B4/4', 'A4/4 B4/4 C#5/4', 'D5/4 A4/4 G4/4', 'F#4/2',
];
const VERSE_HARMONY = ['D', 'A', 'Bm A G', 'D D A', 'Bm A G', 'D G A', 'D D A7', 'D D A7'];
const REFRAIN_HARMONY = ['D', 'F#m', 'G', 'D', 'Bm A G', 'D G A', 'D D A7', 'D'];
const PICKUP = 'F#4/8 E4/8';

const verseBars = VERSE.slice(1);
const refrainBars = REFRAIN.slice(1);

// A part's last bar carries the pickup into the next part, or rests when nothing follows it.
const ending = (bars, linked) => (linked ? `${bars[7]} ${PICKUP}` : `${bars[7]} r/4`);
const versePart = (linked) => [...verseBars.slice(0, 7), ending(verseBars, linked)];
const refrainPart = (linked) => [...refrainBars.slice(0, 7), ending(refrainBars, linked)];
const stanza = (refrainLinked) => [...versePart(true), ...versePart(true), ...refrainPart(refrainLinked)];

// ---------------------------------------------------------------- this song's parts

const nm = (m) => noteName(m, SHARPS);
const beats = (bar) => chordBeats(bar, BAR, BEAT);

// The oboe a diatonic third below the tune over the refrain, along the D-major scale.
const D_SCALE = [2, 4, 6, 7, 9, 11, 1];
function thirdUnder(bar) {
  return bar.replace(/\b[A-G](?:#|b)?\d\b/g, (name) => {
    const midi = noteMidi(name);
    const degree = D_SCALE.indexOf(((midi % 12) + 12) % 12);
    const target = D_SCALE[(degree + 5) % 7];
    let lower = midi - 1;
    while ((((lower % 12) + 12) % 12) !== target) lower -= 1;
    return nm(lower);
  });
}

// The harp: two eighths a beat, stepping through the chord in a different pair each beat.
const harpPair = [[0, 2], [1, 2], [1, 3], [2, 4]];
function harpFigure(bar) {
  return beats(bar).map((chord, i) => {
    const tones = chordTones(chord, 50, 79);
    const [a, b] = harpPair[i % harpPair.length];
    return `${nm(tones[a])}/8 ${nm(tones[b])}/8`;
  }).join(' ');
}

// The pad voices each chord as three notes that move as little as they can.
const padVoicing = voiceLeader([50, 54, 57], 48, 65, nm);
const padBar = (bar) => heldBar(bar, padVoicing, BAR);

// The low strings: the root on beat one, then silence.
function lowBar(bar) {
  const { bass } = beats(bar)[0];
  return `${nm(36 + bass)}/4 r/2`;
}

const timpBar = 'k/4 r/2';
const roll = rampHits('k', 12, 16, 60, 3);

// ---------------------------------------------------------------- the arrangement

const KEYS = ['oboe', 'strings', 'brass', 'harp', 'pad', 'low', 'timpani'];
const { tracks, section, block, sections, startOf } = sectionBuilder(KEYS, {
  barTicks: BAR,
  label: (name, start, end) => `${name} (bars ${start}-${end})`,
});

const INTRO_CH = ['D', 'G', 'A7', 'D'];
section('Intro: harp and pad, the oboe pickup', 4, {
  oboe: [...Array(3).fill(R), `v=78 r/2 ${PICKUP}`],
  harp: entryVelocity(62, INTRO_CH.map(harpFigure)),
  pad: entryVelocity(50, INTRO_CH.map(padBar)),
});

section('Stanza 1: oboe over harp and low strings', 24, {
  oboe: entryVelocity(86, stanza(true)),
  harp: entryVelocity(58, [...VERSE_HARMONY, ...VERSE_HARMONY, ...REFRAIN_HARMONY].map(harpFigure)),
  pad: entryVelocity(74, [...VERSE_HARMONY, ...VERSE_HARMONY, ...REFRAIN_HARMONY].map(padBar)),
  low: entryVelocity(62, [...VERSE_HARMONY, ...VERSE_HARMONY, ...REFRAIN_HARMONY].map(lowBar)),
});

const STANZA2 = stanza(false);
const HALF2 = [...VERSE_HARMONY, ...VERSE_HARMONY, ...REFRAIN_HARMONY];
section('Stanza 2: strings, the oboe in thirds over the refrain', 24, {
  strings: entryVelocity(94, STANZA2),
  oboe: [...Array(16).fill(R), ...entryVelocity(70, refrainPart(false).map(thirdUnder))],
  harp: entryVelocity(54, HALF2.map(harpFigure)),
  pad: entryVelocity(64, HALF2.map(padBar)),
  low: entryVelocity(60, HALF2.map(lowBar)),
});

const INTERLUDE_CH = REFRAIN_HARMONY.slice(4);
const INTERLUDE_HARP = [...refrainBars.slice(4, 7), `${refrainBars[7]} r/4`];
section('Interlude: harp on the refrain, the pickup back to the tune', 4, {
  harp: entryVelocity(60, transposeBars(INTERLUDE_HARP, 12, nm)),
  pad: entryVelocity(46, INTERLUDE_CH.map(padBar)),
  low: entryVelocity(58, INTERLUDE_CH.map(lowBar)),
  brass: [...Array(3).fill(R), `v=82 r/2 ${PICKUP}`],
  strings: [...Array(3).fill(R), `v=70 r/2 ${transposeBars([PICKUP], 12, nm)[0]}`],
});

const STANZA3 = stanza(false);
section('Stanza 3: brass, strings an octave up, timpani', 24, {
  brass: entryVelocity(98, STANZA3),
  strings: entryVelocity(86, transposeBars(STANZA3, 12, nm)),
  harp: entryVelocity(58, HALF2.map(harpFigure)),
  pad: entryVelocity(52, HALF2.map(padBar)),
  low: entryVelocity(66, HALF2.map(lowBar)),
  timpani: entryVelocity(62, Array.from({ length: 24 }, (_, i) => (i === 15 ? roll : timpBar))),
});

const CODA_MELODY = [...refrainBars.slice(4, 7), `${refrainBars[7]} r/4`];
const CODA_CH = REFRAIN_HARMONY.slice(4);
section('Coda: the refrain returns, held to the close', 4, {
  brass: entryVelocity(92, CODA_MELODY),
  strings: entryVelocity(78, transposeBars(CODA_MELODY, 12, nm)),
  harp: entryVelocity(56, CODA_CH.map(harpFigure)),
  pad: entryVelocity(54, CODA_CH.map(padBar)),
  low: entryVelocity(64, CODA_CH.map(lowBar)),
  timpani: ['v=72 ' + timpBar, 'v=64 ' + timpBar, 'k/4 r/4 k/8 k/8', 'v=90 k/2.'],
});

const total = tracks.oboe.length;
const PICKUP_REASON = 'a passing eighth in the tune against the pad chord tone';
const ok = [
  [startOf('Stanza 1'), 'oboe', 'G4'],
  [startOf('Stanza 1') + 8, 'oboe', 'G4'],
  [startOf('Stanza 3') + 16, 'strings', 'G5'],
  [startOf('Stanza 3') + 16, 'brass', 'G4'],
  [startOf('Stanza 3') + 17, 'strings', 'D6'],
  [startOf('Stanza 3') + 17, 'brass', 'D5'],
].map(([bar, track, note]) => `# ok @${bar} ${track} ${note}: ${PICKUP_REASON}`).join('\n');
const text = `# The First Noel, arranged by DeepSeek Flash, Claude Opus 5.5 and SZ for the Orchestral style. Built
# by tools/arranger/the-first-noel.mjs: harp and pad, the oboe verse, the strings with the oboe in
# thirds, a harp interlude, and brass with strings an octave up over timpani before the coda.
title: The First Noel
composer: Traditional (English)
arranger: DeepSeek Flash, Claude Opus 5.5 & SZ
about: ${ABOUT['the-first-noel']}
year: traditional
source: public-domain
category: carols
key: D major
style: orchestral
tempo: 100
time: 3/4

@bars ${total - 3}-${total} tempo=100..70
${ok}

track oboe role=lead inst=oboe vol=0.7 pan=-0.1
${block('oboe')}

track strings role=lead inst=strings vol=1
${block('strings')}

track brass role=lead inst=brass vol=0.7
${block('brass')}

track harp role=arp inst=harp vol=0.55 pan=-0.3
${block('harp')}

track pad role=pad inst=string-pad vol=0.6
${block('pad')}

track low role=bass inst=low-strings vol=0.4
${block('low')}

track timpani role=drums vol=0.45
${block('timpani')}
`;
saveSong(out, 'the-first-noel.song', text);
console.log(`wrote ${out}/the-first-noel.song (${total} bars: ${sections.map((s) => s.name.split(':')[0]).join(', ')})`);
