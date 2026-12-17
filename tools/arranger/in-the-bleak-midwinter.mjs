// In the Bleak Midwinter (Gustav Holst, "Cranham", 1906), arranged by DeepSeek Flash, Claude Opus 5.5
// and SZ for the Ambient style: a bell and an open pad, then three verses that grow and thin again,
// the piano alone over bare fifths, the music box over Rhodes chords and a humming choir, and the
// flute over a slow piano arpeggio with tubular bells on each line and a heartbeat kick, fading out.
// Built as its own script so each verse has its own lineup and the piano's left hand is written out.
//   node tools/arranger/in-the-bleak-midwinter.mjs [outDir]
import {
  chordBeats, chordRuns, chordTones, durationText, entryVelocity, FLATS, nearestPitch, noteName, outDir,
  R, saveSong, sectionBuilder, voiceLeader,
} from './lib.mjs';
import { ABOUT } from './about.mjs';

const out = outDir();
const BAR = 3840;
const BEAT = 960;

// Holst's tune in F (A A' B A'); each verse is picked up by the A before it.
const PICKUP = 'r/2. A4/4';
const TUNE = [
  'A4/4. Bb4/8 C5/4 A4/4', 'G4/2 F4/2', 'G4/4 A4/4 G4/4. F4/8', 'G4/1',
  'A4/4. Bb4/8 C5/4 A4/4', 'G4/2 F4/2', 'G4/4 A4/4 G4/4. F4/8', 'F4/1',
  'Bb4/4. A4/8 Bb4/4 C5/4', 'D5/4. D5/8 A4/4. A4/8', 'C5/4 A4/4 G4/4 F4/4', 'E4/1',
  'A4/4. Bb4/8 C5/4 A4/4', 'G4/2 F4/2', 'G4/4 A4/4 G4/4. F4/8', 'F4/2. r/4',
];
const LINK = 'F4/2. A4/4';
// A chord a bar, or one a beat under "frosty wind made moan" (G, A, G, F over a rising bass).
const HARMONY = [
  'F', 'C F', 'Gm F/A C Dm', 'C',
  'F', 'C F', 'Gm F/A C F', 'F',
  'Bb', 'Dm', 'F F C F', 'C',
  'F', 'C F', 'Gm F/A C F', 'F',
];

// ---------------------------------------------------------------- this song's parts

const nm = (m) => noteName(m, FLATS);
const beats = (bar) => chordBeats(bar, BAR, BEAT);

// The piano's left hand in verse 1: the chord's bass with a fifth above, held.
let lhPrev = 41;
const leftHand = (bar) => chordRuns(bar, BAR).map(({ chord, ticks }) => {
  lhPrev = nearestPitch(chord.bass, lhPrev, 36, 48);
  return `[${nm(lhPrev)} ${nm(lhPrev + 7)}]${durationText(ticks)}`;
}).join(' ');

// Rhodes chords and the choir's hum, each voiced to move as little as it can.
const rhodesChord = voiceLeader([57, 60, 65], 53, 69, nm);
const choirChord = voiceLeader([53, 57, 60], 48, 64, nm);
const held = (voicer) => (bar) => chordRuns(bar, BAR).map(({ chord, ticks }) => `${voicer(chord)}${durationText(ticks)}`).join(' ');
const padChord = voiceLeader([53, 60, 65], 48, 67, nm);

// The sub bass, the root held.
let subPrev = 41;
const subBar = (bar) => chordRuns(bar, BAR).map(({ chord, ticks }) =>
  `${nm(subPrev = nearestPitch(chord.bass, subPrev, 36, 47))}${durationText(ticks)}`).join(' ');

// The piano arpeggio in verse 3: quarters climbing through each beat's chord from F3.
const arpBar = (bar) => beats(bar).map((c, i) => `${nm(chordTones(c, 53, 77)[[0, 1, 2, 3][i]])}/4`).join(' ');

const HEART = 'k/8 k/8 r/4 r/2';

// ---------------------------------------------------------------- the arrangement

const KEYS = ['piano', 'musicbox', 'flute', 'bells', 'lefthand', 'rhodes', 'arp', 'choir', 'pad', 'sub', 'kick'];
const { tracks, section, block, sections } = sectionBuilder(KEYS, {
  barTicks: BAR,
  label: (name, start, end) => `${name} (bars ${start}-${end})`,
});

section('Intro: a bell over the open pad', 2, {
  bells: entryVelocity(60, ['C6/2 A5/2', 'F5/1']),
  pad: entryVelocity(46, ['F', 'F'].map(held(padChord))),
  piano: [R, 'v=66 ' + PICKUP],
});

section('Verse 1: piano alone over bare fifths', 16, {
  piano: entryVelocity(70, [...TUNE.slice(0, 15), LINK]),
  lefthand: entryVelocity(54, HARMONY.map(leftHand)),
  pad: entryVelocity(44, HARMONY.map(held(padChord))),
});

section('Verse 2: music box, Rhodes and a humming choir', 16, {
  musicbox: entryVelocity(84, [...TUNE.slice(0, 15), LINK]),
  rhodes: entryVelocity(54, HARMONY.map(held(rhodesChord))),
  choir: entryVelocity(50, HARMONY.map(held(choirChord))),
  sub: [...Array(8).fill(R), ...entryVelocity(60, HARMONY.slice(8).map(subBar))],
});

section('Verse 3: flute, piano arpeggio, bells and a heartbeat', 16, {
  flute: entryVelocity(80, [...TUNE.slice(0, 15), 'F4/1']),
  arp: entryVelocity(52, HARMONY.map(arpBar)),
  bells: [0, 4, 8, 12].reduce((bars, i) => { bars[i] = `v=58 ${nm(77)}/1`; return bars; }, Array(16).fill(R)),
  choir: entryVelocity(54, HARMONY.map(held(choirChord))),
  sub: entryVelocity(52, HARMONY.map(subBar)),
  kick: [...entryVelocity(50, Array(15).fill(HEART)), 'k/8 k/8 r/2.'],
});

section('Coda: fading out', 3, {
  bells: ['v=54 A5/2 F5/2', 'C5/1', R],
  pad: entryVelocity(60, ['F', 'Bb/F', 'F'].map(held(padChord))),
  lefthand: entryVelocity(46, ['F', 'Bb/F', 'F'].map(leftHand)),
  sub: entryVelocity(54, [`${nm(41)}/1`, `${nm(41)}/1`, `${nm(41)}/1`]),
});

const total = tracks.piano.length;

// The tune's passing B-flat in "In the bleak" brushes the held A of the F chord, as Holst wrote it.
const startOf = (name) => sections.find((x) => x.name.startsWith(name)).start;
const ok = [['Verse 1', 'piano'], ['Verse 2', 'musicbox'], ['Verse 3', 'flute']].flatMap(([name, track]) =>
  [0, 4, 12].map((b) => `# ok @${startOf(name) + b} ${track} Bb4: the tune's passing note over the F chord, as Holst wrote it`)).join('\n');
const fade = `vol@${total - 1}-${total}=1..0`;
const text = `# In the Bleak Midwinter, arranged by DeepSeek Flash, Claude Opus 5.5 and SZ for the Ambient style.
# Built by tools/arranger/in-the-bleak-midwinter.mjs: the piano alone, the music box with Rhodes and a
# humming choir, then the flute over a piano arpeggio, bells and a heartbeat, fading out.
title: In the Bleak Midwinter
composer: Gustav Holst
arranger: DeepSeek Flash, Claude Opus 5.5 & SZ
about: ${ABOUT['in-the-bleak-midwinter']}
year: 1906
source: public-domain
category: carols
key: F major
style: ambient
tempo: 72
time: 4/4

@bars ${total - 3}-${total} tempo=72..54
${ok}

track piano role=lead inst=grand-piano vol=0.7
${block('piano')}

track musicbox role=lead inst=music-box vol=0.9 pan=0.15
${block('musicbox')}

track flute role=lead inst=concert-flute vol=0.6
${block('flute')}

track bells role=lead2 inst=fm-bells vol=0.55 pan=0.3
${block('bells')}

track lefthand role=chords inst=grand-piano vol=0.6 pan=-0.1 ${fade}
${block('lefthand')}

track rhodes role=chords inst=fm-rhodes vol=0.5 pan=-0.2
${block('rhodes')}

track arp role=arp inst=grand-piano vol=0.5 pan=-0.25
${block('arp')}

track choir role=pad inst=choir-ooh vol=0.5
${block('choir')}

track pad role=pad vol=0.6 ${fade}
${block('pad')}

track sub role=bass vol=0.15 ${fade}
${block('sub')}

track kick role=drums vol=0.5
${block('kick')}
`;
saveSong(out, 'in-the-bleak-midwinter.song', text);
console.log(`wrote ${out}/in-the-bleak-midwinter.song (${total} bars: ${sections.map((s) => s.name.split(':')[0]).join(', ')})`);
