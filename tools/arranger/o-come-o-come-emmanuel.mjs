// O Come, O Come, Emmanuel (traditional, tune Veni Emmanuel), arranged by DeepSeek Flash, Claude
// Opus 5.5 and SZ for the Ambient style: a pad and soft sub hold E minor while the bells call the
// opening four notes and the flute takes the pickup; the flute sings the first verse, the choir the
// second over a held flute descant and piano chords, a bell interlude leads to the refrain in unison
// with bells an octave up, and the last E-minor chord fades away.
// Built as its own script so the descant, the bell calls and the fading coda are written out.
//   node tools/arranger/o-come-o-come-emmanuel.mjs [outDir]
import {
  chordBeats, chordRuns, chordTones, durationText, entryVelocity, heldBar, nearestPitch, noteName, outDir,
  R, saveSong, sectionBuilder, SHARPS, transposeBars, voiceLeader,
} from './lib.mjs';
import { ABOUT } from './about.mjs';

const out = outDir();
const BAR = 3840;
const BEAT = 960;

// The tune: pickup E4, then nineteen bars; bars 13-19 are the refrain.
const TUNE = [
  'E4/4',
  'G4/4 B4/4 B4/4 B4/4', 'A4/4 C5/4 B4/4 A4/4', 'G4/2. A4/4', 'B4/4 G4/4 E4/4 G4/4',
  'A4/4 F#4/4 E4/4 D4/4', 'E4/2. A4/4', 'A4/4 E4/4 E4/4 F#4/4', 'G4/2 F#4/4 E4/4',
  'D4/2. G4/4', 'A4/4 B4/4 B4/4 B4/4', 'A4/4 C5/4 B4/4 A4/4', 'G4/2. D5/4',
  'D5/2. B4/4', 'B4/2. B4/4', 'A4/4 C5/4 B4/4 A4/4', 'G4/2. A4/4',
  'B4/4 G4/4 E4/4 G4/4', 'A4/4 F#4/4 E4/4 D4/4', 'E4/2.',
];
const HARMONY = [
  'Em', 'Am Am D D', 'G', 'Em', 'D', 'Em', 'Am', 'C C D C', 'D D D G', 'Em',
  'Am Am D D', 'G', 'D', 'B7 B7 B7 Em', 'Am Am D D', 'G', 'Em', 'Am Am D D', 'Em',
];

// ---------------------------------------------------------------- this song's parts

const nm = (m) => noteName(m, SHARPS);
const beatChords = (bar) => chordBeats(bar, BAR, BEAT);

// The pad holds three voices that move as little as they can.
const padVoicing = voiceLeader([52, 55, 59], 48, 64, nm);
const padBar = (bar) => heldBar(bar, padVoicing, BAR);

// The sub takes each chord's root low, moving as little as it can.
let subPrev = 40;
function subBar(bar) {
  return chordRuns(bar, BAR).map(({ chord, ticks }) => {
    subPrev = nearestPitch(chord.bass, subPrev, 28, 43);
    return `${nm(subPrev)}${durationText(ticks)}`;
  }).join(' ');
}

// The flute's held descant in verse 2: a chord tone above the tune, moving as little as it can.
let descPrev = 79;
function descantBar(bar) {
  return chordRuns(bar, BAR).map(({ chord, ticks }) => {
    const options = chordTones(chord, 76, 88);
    const pick = options.reduce((a, n) => (Math.abs(n - descPrev) <= Math.abs(a - descPrev) ? n : a));
    descPrev = pick;
    return `${nm(pick)}${durationText(ticks)}`;
  }).join(' ');
}

// The piano's chords on beats one and three.
const pianoVoicing = voiceLeader([55, 59, 62], 50, 70, nm);
function pianoComp(bar) {
  const [first, , third] = beatChords(bar);
  return `${pianoVoicing(first)}/2 ${pianoVoicing(third)}/2`;
}

const verseBars = TUNE.slice(1);
const ending = (linked) => (linked ? 'E4/2. E4/4' : 'E4/2. r/4');
const part = (linked) => [...verseBars.slice(0, 18), ending(linked)];
const refrainPart = [...TUNE.slice(13, 19), 'E4/2. r/4'];

// ---------------------------------------------------------------- the arrangement

const KEYS = ['flute', 'choir', 'bells', 'piano', 'pad', 'sub'];
const { tracks, section, block, sections, startOf } = sectionBuilder(KEYS, {
  barTicks: BAR,
  label: (name, start, end) => `${name} (bars ${start}-${end})`,
});

const BELL_CALL = ['E5/2 G5/2', 'B5/2 B5/2'];
section('Intro: pad and sub, the bells call the opening notes', 4, {
  bells: entryVelocity(56, [...BELL_CALL, ...BELL_CALL]),
  pad: entryVelocity(48, Array(4).fill('Em').map(padBar)),
  sub: entryVelocity(52, Array(4).fill('Em').map(subBar)),
  flute: [...Array(3).fill(R), 'v=70 r/2. E4/4'],
});

section('Verse 1: flute over pad and sub', 19, {
  flute: entryVelocity(84, part(true)),
  pad: entryVelocity(52, HARMONY.map(padBar)),
  sub: entryVelocity(58, HARMONY.map(subBar)),
});

section('Verse 2: choir, a held flute descant, piano chords', 19, {
  choir: entryVelocity(82, part(false)),
  flute: entryVelocity(68, HARMONY.map(descantBar)),
  piano: entryVelocity(58, HARMONY.map(pianoComp)),
  pad: entryVelocity(52, HARMONY.map(padBar)),
  sub: entryVelocity(60, HARMONY.map(subBar)),
});

section('Interlude: the bells over Em', 2, {
  bells: entryVelocity(54, BELL_CALL),
  pad: entryVelocity(46, Array(2).fill('Em').map(padBar)),
});

const REFRAIN_CH = HARMONY.slice(12, 19);
section('Refrain: choir and flute in unison, bells an octave up', 7, {
  choir: entryVelocity(88, refrainPart),
  flute: entryVelocity(86, refrainPart),
  bells: entryVelocity(72, transposeBars(refrainPart, 12, nm)),
  piano: entryVelocity(60, REFRAIN_CH.map(pianoComp)),
  pad: entryVelocity(54, REFRAIN_CH.map(padBar)),
  sub: entryVelocity(64, REFRAIN_CH.map(subBar)),
});

section('Coda: the E-minor chord fades', 2, {
  pad: entryVelocity(52, ['Em', 'Em'].map(padBar)),
  sub: entryVelocity(58, ['Em', 'Em'].map(subBar)),
});

const total = tracks.flute.length;
const text = `# O Come, O Come, Emmanuel, arranged by DeepSeek Flash, Claude Opus 5.5 and SZ for the Ambient
# style. Built by tools/arranger/o-come-o-come-emmanuel.mjs: pad and sub with a bell call, the flute
# verse, the choir over a held flute descant and piano chords, and the refrain with bells an octave up.
title: O Come, O Come, Emmanuel
composer: Traditional (tune Veni Emmanuel)
arranger: DeepSeek Flash, Claude Opus 5.5 & SZ
about: ${ABOUT['o-come-o-come-emmanuel']}
year: traditional
source: public-domain
category: carols
key: E minor
style: ambient
tempo: 76
time: 4/4

@bars ${total - 3}-${total} tempo=76..54

track flute role=lead inst=concert-flute vol=0.7 pan=-0.1
${block('flute')}

track choir role=lead inst=choir-ooh vol=0.7 pan=0.1
${block('choir')}

track bells role=lead2 inst=fm-bells vol=0.5 pan=0.25
${block('bells')}

track piano role=chords inst=grand-piano vol=0.5 pan=-0.2
${block('piano')}

track pad role=pad inst=ambient-pad vol=0.75 vol@${total - 1}-${total}=1..0
${block('pad')}

track sub role=bass inst=ambient-sub vol=0.4 vol@${total - 1}-${total}=1..0
${block('sub')}
`;
saveSong(out, 'o-come-o-come-emmanuel.song', text);
console.log(`wrote ${out}/o-come-o-come-emmanuel.song (${total} bars: ${sections.map((s) => s.name.split(':')[0]).join(', ')})`);
