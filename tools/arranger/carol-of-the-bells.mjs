// Carol of the Bells (Mykola Leontovych, 1916), arranged by DeepSeek Flash, Claude Opus 5.5 and SZ
// for the Alt rock style: an original rock arrangement on Leontovych's four-note figure, which never
// stops under the guitars. A clean guitar repeats the figure alone, bass and a light kit come in, the
// shimmer guitar adds its own line, power chords and the fuzz lead enter, a break leaves bells, bass
// and shimmer, everyone returns for a full run, the chorus comes back with a snare roll, and the
// figure alone fades before a held G power chord. Uses no later lyrics or arrangement.
// Built as its own script so the two guitar lines and the section build are written out.
//   node tools/arranger/carol-of-the-bells.mjs [outDir]
import {
  cycle, entryVelocity, FLATS, heldBar, noteName, outDir, rampHits, saveSong, sectionBuilder,
  transposeBars, voiceLeader,
} from './lib.mjs';
import { ABOUT } from './about.mjs';

const out = outDir();
const BAR = 2880; // 3/4

// Leontovych's four-note figure, one bar, in every bar except the last.
const OSTINATO = 'Bb4/4 A4/8 Bb4/8 G4/4';

// The bass cycle and the power chords that follow it.
const BASS_CYCLE = ['G2/2.', 'F2/2.', 'Eb2/2.', 'D2/2.'];
const POWER_CYCLE = ['[G3 D4]/2.', '[F3 C4]/2.', '[Eb3 Bb3]/2.', '[D3 A3]/2.'];

// LINE_A: the figure's shape a third higher over each bass note, kept clear of the bass.
const LINE_A = [
  'D5/4 C5/8 D5/8 Bb4/4',
  'A4/4 G4/8 A4/8 F4/4',
  'G4/4 F4/8 G4/8 Eb4/4',
  'F#4/4 F4/8 F#4/8 D4/4',
];
// LINE_B: falling eighth-note runs, each ending on a chord tone of its bar's bass.
const LINE_B = [
  'G5/8 F5/8 Eb5/8 D5/8 C5/8 G4/8',
  'C5/8 Bb4/8 A4/8 G4/8 F4/8 C4/8',
  'Bb5/8 G5/8 F5/8 Eb5/8 C5/8 Bb4/8',
  'A5/8 G5/8 F#5/8 D5/8 C5/8 A4/8',
];

// ---------------------------------------------------------------- this song's parts

const flat = (m) => noteName(m, FLATS);
const LINE_A_UP = transposeBars(LINE_A, 12, flat);
const LINE_B_UP = transposeBars(LINE_B, 12, flat);

// The pad holds G minor in two voices, root and third, leaving the fifth to the power chords.
const wallVoicing = voiceLeader([55, 58], 50, 67, flat);
const WALL_BAR = heldBar('Gm', wallVoicing, BAR);

const LIGHT = 'k/4 h/4 h/4';
const FULL = '[k h]/8 h/8 h/8 h/8 [s h]/8 h/8';
const FULL_CR = '[k cr h]/8 h/8 h/8 h/8 [s h]/8 h/8';
const CRASH_FOUR = Array.from({ length: 16 }, (_, i) => (i % 4 === 0 ? FULL_CR : FULL));
const ROLL = rampHits('s', 12, 16, 64, 4);
const FOUR = (line) => Array.from({ length: 4 }, () => line).flat();
const TWO = (line) => Array.from({ length: 2 }, () => line).flat();

// ---------------------------------------------------------------- the arrangement

const KEYS = ['bells', 'shimmer', 'fuzz', 'power', 'wall', 'bass', 'drums'];
const { tracks, section, block, sections, startOf } = sectionBuilder(KEYS, {
  barTicks: BAR,
  label: (name, start, end) => `${name} (bars ${start}-${end})`,
});

section('Intro: the figure alone', 8, {
  bells: entryVelocity(78, Array(8).fill(OSTINATO)),
});

section('A: bass cycle and light drums', 16, {
  bells: entryVelocity(80, Array(16).fill(OSTINATO)),
  bass: entryVelocity(64, cycle(BASS_CYCLE, 16)),
  drums: entryVelocity(64, Array(16).fill(LIGHT)),
});

section('B: shimmer guitar line and wall', 16, {
  bells: entryVelocity(80, Array(16).fill(OSTINATO)),
  shimmer: entryVelocity(104, FOUR(LINE_A)),
  wall: entryVelocity(54, Array(16).fill(WALL_BAR)),
  bass: entryVelocity(78, cycle(BASS_CYCLE, 16)),
  drums: entryVelocity(66, Array(16).fill(LIGHT)),
});

section('C: power chords, fuzz lead, full drums', 16, {
  bells: entryVelocity(82, Array(16).fill(OSTINATO)),
  shimmer: entryVelocity(104, FOUR(LINE_A)),
  fuzz: entryVelocity(92, FOUR(LINE_B)),
  power: entryVelocity(84, cycle(POWER_CYCLE, 16)),
  wall: entryVelocity(56, Array(16).fill(WALL_BAR)),
  bass: entryVelocity(82, cycle(BASS_CYCLE, 16)),
  drums: entryVelocity(78, CRASH_FOUR),
});

section('Break: bells, bass and shimmer only', 8, {
  bells: entryVelocity(78, Array(8).fill(OSTINATO)),
  shimmer: entryVelocity(98, TWO(LINE_A)),
  bass: entryVelocity(80, cycle(BASS_CYCLE, 8)),
});

section('D: everything, fuzz on LINE_A an octave up, shimmer on LINE_B', 16, {
  bells: entryVelocity(84, Array(16).fill(OSTINATO)),
  shimmer: entryVelocity(106, FOUR(LINE_B)),
  fuzz: entryVelocity(98, FOUR(LINE_A_UP)),
  power: entryVelocity(88, cycle(POWER_CYCLE, 16)),
  wall: entryVelocity(58, Array(16).fill(WALL_BAR)),
  bass: entryVelocity(86, cycle(BASS_CYCLE, 16)),
  drums: entryVelocity(84, CRASH_FOUR),
});

section('E: as C, with a snare roll in the last bar', 16, {
  bells: entryVelocity(84, Array(16).fill(OSTINATO)),
  shimmer: entryVelocity(106, FOUR(LINE_A)),
  fuzz: entryVelocity(96, FOUR(LINE_B)),
  power: entryVelocity(88, cycle(POWER_CYCLE, 16)),
  wall: entryVelocity(58, Array(16).fill(WALL_BAR)),
  bass: entryVelocity(86, cycle(BASS_CYCLE, 16)),
  drums: entryVelocity(86, [...Array.from({ length: 15 }, (_, i) => (i % 4 === 0 ? FULL_CR : FULL)), ROLL]),
});

section('Outro: the figure alone, fading', 8, {
  bells: entryVelocity(80, Array(8).fill(OSTINATO)),
});

section('Final G power chord', 1, {
  power: ['v=92 [G3 D4]/2.'],
  bass: ['v=60 G2/2.'],
  drums: ['v=94 [k cr]/2.'],
});

const total = tracks.bells.length;
const outroStart = startOf('Outro');
const outroEnd = total - 1;
const text = `# Carol of the Bells, arranged by DeepSeek Flash, Claude Opus 5.5 and SZ for the Alt rock style.
# Built by tools/arranger/carol-of-the-bells.mjs: an original rock arrangement on Leontovych's
# four-note figure, with clean and shimmer guitars, fuzz lead, power chords, a guitar wall, pick bass
# and rock drums, building through eight sections and fading to a held G power chord.
title: Carol of the Bells
composer: Mykola Leontovych
arranger: DeepSeek Flash, Claude Opus 5.5 & SZ
about: ${ABOUT['carol-of-the-bells']}
year: 1916
source: public-domain
category: carols
key: G minor
style: altrock
tempo: 132
time: 3/4

@bars ${total - 3}-${total} tempo=132..92
# balance-ok @57-64 bass: the break drops the lead; the bass carries the cycle under the figure
# balance-ok @57-64 shimmer: the break drops the lead; the shimmer guitar sings the line

track bells role=arp inst=clean-guitar vol=0.7 pan=-0.2 vol@${outroStart}-${outroEnd}=1..0
${block('bells')}

track shimmer role=counter inst=shimmer-guitar vol=1 pan=0.25
${block('shimmer')}

track fuzz role=lead inst=fuzz-lead vol=0.75
${block('fuzz')}

track power role=chords inst=power-chords vol=0.7 pan=0.15
${block('power')}

track wall role=pad inst=bank:string-pad vol=0.6
${block('wall')}

track bass role=bass inst=bank:synth-bass vol=0.25
${block('bass')}

track drums role=drums inst=rock-kit vol=0.65
${block('drums')}
`;
saveSong(out, 'carol-of-the-bells.song', text);
console.log(`wrote ${out}/carol-of-the-bells.song (${total} bars: ${sections.map((s) => s.name.split(':')[0]).join(', ')})`);
