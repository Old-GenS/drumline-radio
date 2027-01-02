// What Child Is This? (the English ballad tune Greensleeves), arranged by Claude and SZ for the
// Ambient style in D minor. The tune began as a lute song, so a nylon guitar plays it first, nearly
// alone; a cello takes the second verse low over the guitar's picking, with a choir joining the
// refrain; an oboe answers with a line of its own; and the guitar and choir share the last verse.
// The refrain comes back once more on a music box and the last chord turns to D major.
// Built as its own script: the tune, the cello's second voice and the oboe line are written out on an
// eighth-note grid, and the picking, pad and bass are read off the chords.
//   node tools/arranger/what-child-is-this.mjs [outDir]
import {
  chordRuns, chordTones, durationText, entryVelocity, gridBars, heldBar, MIXED, nearestPitch,
  noteName, outDir, R, saveSong, sectionBuilder, transposeBars, voiceLeader,
} from 'toneweft/compose';
import { ABOUT } from './about.mjs';

const out = outDir();
const EIGHTH = 480;
const BAR = 6 * EIGHTH; // 6/8
const nm = (m) => noteName(m, MIXED);
const octaves = (bars, n) => transposeBars(bars, 12 * n, nm);

// The tune in E minor, from the hymn setting in the Mutopia Project, moved down to D minor.
const TUNE = transposeBars([
  'G4*2 A4 B4*1.5 C5*.5 B4', 'A4*2 F#4 D4*1.5 E4*.5 F#4', 'G4*2 E4 E4*1.5 D#4*.5 E4', 'F#4*3 B3*2 E4',
  'G4*2 A4 B4*1.5 C5*.5 B4', 'A4*2 F#4 D4*1.5 E4*.5 F#4', 'G4*1.5 F#4*.5 E4 D#4*1.5 C#4*.5 D#4', 'E4*3 E4*3',
  'D5*3 D5*1.5 C#5*.5 B4', 'A4*2 F#4 D4*1.5 E4*.5 F#4', 'G4*2 E4 E4*1.5 D#4*.5 E4', 'F#4*2 D#4 B3*3',
  'D5*3 D5*1.5 C5*.5 B4', 'A4*2 F#4 D4*1.5 E4*.5 F#4', 'G4*1.5 F#4*.5 E4 D#4*1.5 C#4*.5 D#4', 'E4*3 E4*2 r',
], -2, nm);
const PICKUP = 'r*3 r*2 D4';
const VERSE = TUNE.slice(0, 8);
const REFRAIN = TUNE.slice(8);

const VERSE_CH = ['Dm F', 'C', 'Dm Bb', 'A', 'Dm F', 'C', 'Dm A', 'Dm'];
const REFRAIN_CH = ['F', 'C', 'Dm Bb', 'A', 'F', 'C', 'Dm A', 'Dm'];
const ALL_CH = [...VERSE_CH, ...REFRAIN_CH];

// The cello's second voice, mostly stepping down while the tune climbs.
const SECOND = [
  'F3*3 A3*3', 'G3*6', 'F3*3 D3*3', 'E3*6', 'F3*3 A3*3', 'G3*3 E3*3', 'D3*3 E3*3', 'F3*6',
  'A3*6', 'G3*6', 'F3*3 D3*3', 'C#3*6', 'A3*3 C4*3', 'G3*6', 'F3*3 E3*3', 'D3*6',
];
// The oboe's own line between the verses, over the refrain's chords.
const OBOE = [
  'A4*3 C5*3', 'G4*2 A4 G4*2 E4', 'F4*2 G4 D4*3', 'E4*3 C#4*3',
  'A4*2 Bb4 C5*2 D5', 'C5*3 G4*3', 'F4*2 D4 E4*3', 'D4*3 r*3',
];
// Held notes for the choir's humming under the last verse.
const HUM = ['[F4 A4]*6', '[E4 G4]*6', '[F4 A4]*3 [D4 F4]*3', '[C#4 E4]*6', '[F4 A4]*6', '[E4 G4]*6', '[D4 F4]*3 [C#4 E4]*3', '[D4 F4]*6'];

// Each four-bar phrase swells to its third bar and eases off; long notes sing out a little.
const SWELL = [-3, 1, 5, -1];
const sing = (level, late = 0) => (i) => ({ at, units }) => ({
  vel: level + SWELL[i % 4] + (at === 0 ? 5 : at === 3 ? 2 : -3) + (units >= 3 ? 3 : 0),
  off: at === 0 ? late : 0,
});
const play = (bars, level, late) => gridBars(bars, EIGHTH, sing(level, late));

// Picking: the bass, then two notes climbing, then the top falling back.
const pick = (bars, level, lo, hi) => bars.map((bar, b) => chordRuns(bar, BAR).map(({ chord, ticks }) => {
  const root = nearestPitch(chord.bass, lo + 5, lo, lo + 11);
  const upper = chordTones(chord, root + 6, hi);
  const path = [root, upper[0], upper[1], upper[2], upper[1], upper[0]];
  return path.slice(0, ticks / EIGHTH)
    .map((n, i) => `${nm(n)}/8:${level + SWELL[b % 4] + (i === 0 ? 8 : i === 3 ? 3 : -2)}`).join(' ');
}).join(' '));

const padChord = voiceLeader([50, 53, 57], 48, 65, nm);
const pad = (bars, level) => entryVelocity(level, bars.map((bar) => heldBar(bar, padChord, BAR)));
const bass = (bars, level) => entryVelocity(level, bars.map((bar) => chordRuns(bar, BAR)
  .map(({ chord, ticks }) => `${nm(nearestPitch(chord.bass, 40, 33, 45))}${durationText(ticks)}`).join(' ')));

const KEYS = ['guitar', 'cello', 'oboe', 'choir', 'musicbox', 'picking', 'harp', 'pad', 'bass'];
const { tracks, section, block, sections, startOf } = sectionBuilder(KEYS, {
  barTicks: BAR, label: (name, start, end) => `${name} (bars ${start}-${end})`,
});

section('Intro: the harp', 4, {
  harp: pick(['Dm', 'C', 'Bb', 'A'], 58, 45, 76),
  guitar: [R, R, R, ...play(octaves([PICKUP], 1), 84)],
});
section('Verse 1: the guitar, as a lute song', 16, {
  guitar: play(octaves([...VERSE.slice(0, 7), 'D4*3 D4*3', ...REFRAIN], 1), 90, 8),
  harp: [...Array(8).fill(R), ...pick(REFRAIN_CH, 50, 45, 76)],
  cello: [...Array(8).fill(R), ...play([...SECOND.slice(8, 15), 'D3*3 r*2 D3'], 66)],
  pad: [...Array(8).fill(R), ...pad(REFRAIN_CH, 54)],
});
section('Verse 2: the cello, the choir in the refrain', 16, {
  cello: play(octaves([...VERSE, ...REFRAIN], -1), 88, 10),
  picking: pick(ALL_CH, 66, 52, 84),
  choir: [...Array(8).fill(R), ...play(REFRAIN, 84)],
  pad: pad(ALL_CH, 58),
  bass: bass(ALL_CH, 62),
});
section('Interlude: the oboe answers', 8, {
  oboe: play(OBOE, 82, 8),
  harp: pick(REFRAIN_CH, 56, 45, 76),
  pad: pad(REFRAIN_CH, 54),
  guitar: [...Array(7).fill(R), ...play(octaves([PICKUP], 1), 84)],
});
section('Verse 3: guitar, choir and cello', 16, {
  guitar: play(octaves([...VERSE, ...REFRAIN], 1), 98, 6),
  choir: [...play(HUM, 70), ...play(REFRAIN, 92)],
  cello: play(SECOND, 82, 6),
  oboe: [...Array(12).fill(R), ...play(['A4*6', 'G4*6', 'F4*3 E4*3', 'D4*6'], 66)],
  harp: pick(ALL_CH, 58, 45, 76),
  pad: pad(ALL_CH, 62),
  bass: bass(ALL_CH, 68),
});
section('The refrain once more: music box', 8, {
  musicbox: play(octaves(REFRAIN, 1), 78),
  picking: pick([...REFRAIN_CH.slice(0, 7), 'Dm'], 54, 52, 84),
  pad: pad(REFRAIN_CH, 50),
  cello: [...Array(4).fill(R), ...play(SECOND.slice(12), 62)],
});
section('Close: D major', 4, {
  harp: [...pick(['Gm', 'A', 'D'], 52, 45, 78), 'v=56 D3/8 A3/8 D4/8 F#4/8 A4/8 D5/8'],
  choir: play(['[D4 G4]*6', '[C#4 E4]*6', '[D4 F#4]*6~', '[D4 F#4]*6'], 66),
  pad: pad(['Gm', 'A', 'D', 'D'], 50),
  bass: bass(['Gm', 'A', 'D', 'D'], 58),
});

const total = tracks.guitar.length;
const OK = [
  [startOf('Verse 2') + 3, 'cello', 'D3', 'the pickup into the next line, before the chord moves'],
  [startOf('Interlude') + 4, 'oboe', 'Bb4', 'a passing eighth between A and C'],
  [startOf('Verse 3') + 3, 'guitar', 'D5', 'the pickup into the next line, before the chord moves'],
].map(([bar, track, note, why]) => `# ok @${bar} ${track} ${note}: ${why}`).join('\n');
const text = `# What Child Is This?, arranged by Claude and SZ for the Ambient style. Built by
# tools/arranger/what-child-is-this.mjs: a nylon guitar, then a cello and a choir, an oboe interlude,
# and a last verse for all of them that closes in D major.
${OK}
title: What Child Is This?
composer: Traditional (English)
arranger: Claude & SZ
about: ${ABOUT['what-child-is-this']}
year: traditional
source: public-domain
category: carols
key: D minor
style: ambient
tempo: 84
time: 6/8

@bars ${total - 5}-${total} tempo=84..54

track guitar role=lead inst=bank:nylon-guitar vol=0.8 pan=-0.05
${block('guitar')}

track cello role=counter inst=bank:cello vol=0.7 pan=-0.2
${block('cello')}

track oboe role=lead2 inst=bank:oboe vol=0.45 pan=0.2
${block('oboe')}

track choir role=counter inst=choir-ooh vol=0.6 pan=0.1
${block('choir')}

track musicbox role=lead inst=music-box vol=0.8 pan=0.15
${block('musicbox')}

track picking role=chords inst=bank:nylon-guitar vol=0.6 pan=0.2
${block('picking')}

track harp role=arp inst=bank:concert-harp vol=0.7 pan=-0.3
${block('harp')}

track pad role=pad inst=ambient-pad vol=0.7
${block('pad')}

track bass role=bass inst=ambient-sub vol=0.2
${block('bass')}
`;
saveSong(out, 'what-child-is-this.song', text);
console.log(`wrote ${out}/what-child-is-this.song (${total} bars: ${sections.map((s) => s.name.split(':')[0]).join(', ')})`);
