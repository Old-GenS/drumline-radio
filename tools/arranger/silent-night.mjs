// Silent Night (Franz Xaver Gruber, 1818), arranged by Claude Opus 5.5 and SZ for the Studio style.
// Gruber wrote it for two voices and a guitar, so a nylon guitar carries it throughout: alone for the
// way in, under the flute for the first verse, under a choir and a cello second voice for the second,
// with a music-box interlude between them and a celesta echoing the last line at the end. No drums.
// Built as its own script so the guitar part, the second voice and the interlude are written out.
//   node tools/arranger/silent-night.mjs [outDir]
import {
  chordPitchClasses, chordRuns, chordTones, closestVoicing, durationText, entryVelocity,
  nearestPitch, noteName, outDir, R, saveSong, sectionBuilder, SHARPS, transposeBars,
} from 'toneweft/compose';
import { ABOUT } from './about.mjs';

const out = outDir();
const BAR = 2880; // 6/8

// The tune, as Gruber wrote it (in C).
const TUNE = [
  'G4/4. A4/8 G4/4', 'E4/2.', 'G4/4. A4/8 G4/4', 'E4/2.', 'D5/2 D5/4', 'B4/2.', 'C5/2 C5/4', 'G4/2.',
  'A4/2 A4/4', 'C5/4. B4/8 A4/4', 'G4/4. A4/8 G4/4', 'E4/2.', 'A4/2 A4/4', 'C5/4. B4/8 A4/4', 'G4/4. A4/8 G4/4', 'E4/2.',
  'D5/2 D5/4', 'F5/4. D5/8 B4/4', 'C5/2.', 'E5/2.', 'C5/4. G4/8 E4/4', 'G4/4. F4/8 D4/4', 'C4/2.', 'C4/2.',
];
// One symbol a bar, or one each half bar. "Mother and child" turns to D minor under its passing B.
const HARMONY = [
  'C', 'C', 'C', 'C', 'G', 'G', 'C', 'C',
  'F', 'F Dm', 'C', 'C', 'F', 'F Dm', 'C', 'C',
  'G', 'G7', 'C', 'C', 'C', 'G7', 'C', 'C',
];

// The second voice for verse 2, on the cello: long chord tones under the tune, moving against it.
const SECOND = [
  'E3/2.', 'G3/2.', 'E3/2.', 'C3/2.', 'B3/2 B3/4', 'G3/2.', 'E3/2 G3/4', 'E3/2.',
  'C4/2 C4/4', 'A3/4. F3/4.', 'E3/2.', 'G3/2.', 'C4/2 C4/4', 'A3/4. F3/4.', 'E3/2.', 'C3/2.',
  'B3/2 B3/4', 'D4/4. B3/8 G3/4', 'G3/2.', 'C4/2.', 'G3/4. E3/8 C3/4', 'B2/4. D3/8 F3/4', 'E3/2.', 'E3/2.',
];

// ---------------------------------------------------------------- this song's parts

const nm = (m) => noteName(m, SHARPS);
const up = (bars, by) => transposeBars(bars, by, nm);

// The guitar: a bass note, then up and back through the chord in eighths, from the chord's bass.
let guitarBass = 48;
function guitarBar(bar) {
  return chordRuns(bar, BAR).map(({ chord, ticks }) => {
    guitarBass = nearestPitch(chord.bass, guitarBass, 40, 52);
    const upper = chordTones(chord, guitarBass + 5, guitarBass + 22).slice(0, 3);
    const path = [guitarBass, upper[0], upper[1], upper[2], upper[1], upper[0]];
    return path.slice(0, ticks / 480).map((n) => `${nm(n)}/8`).join(' ');
  }).join(' ');
}

// The string pad: three voices from C3 to D4, moving as little as they can.
let padPrev = [52, 55, 60];
function padBar(bar) {
  return chordRuns(bar, BAR).map(({ chord, ticks }) => {
    const pcs = chordPitchClasses(chord);
    padPrev = closestVoicing(chord, padPrev, { lo: 48, hi: 62, must: [pcs[1], ...pcs.slice(3)] });
    return `[${padPrev.map(nm).join(' ')}]${durationText(ticks)}`;
  }).join(' ');
}

// The plucked double bass, written an octave above where it sounds: the root, held.
let bassPrev = 48;
const bassBar = (bar) => chordRuns(bar, BAR).map(({ chord, ticks }) =>
  `${nm(bassPrev = nearestPitch(chord.bass, bassPrev, 43, 55))}${durationText(ticks)}`).join(' ');

// ---------------------------------------------------------------- the arrangement

const KEYS = ['flute', 'choir', 'musicbox', 'celesta', 'cello', 'guitar', 'pad', 'bass'];
const { tracks, section, block, sections } = sectionBuilder(KEYS, {
  barTicks: BAR,
  label: (name, start, end) => `${name} (bars ${start}-${end})`,
});

section('Intro: the guitar alone', 4, {
  guitar: entryVelocity(62, ['C', 'F', 'G7', 'C'].map(guitarBar)),
});

section('Verse 1: flute and guitar', 24, {
  flute: entryVelocity(76, TUNE),
  guitar: entryVelocity(58, HARMONY.map(guitarBar)),
});

// Interlude: the music box rings "all is calm, all is bright" high over the guitar.
section('Interlude: music box', 4, {
  musicbox: entryVelocity(74, up(TUNE.slice(4, 8), 12)),
  guitar: entryVelocity(54, HARMONY.slice(4, 8).map(guitarBar)),
  pad: entryVelocity(52, HARMONY.slice(4, 8).map(padBar)),
});

// Verse 2: a choir sings the tune with the cello as the second voice, strings and bass under them.
section('Verse 2: choir and cello, two voices', 24, {
  choir: entryVelocity(84, TUNE),
  cello: entryVelocity(60, SECOND),
  guitar: entryVelocity(56, HARMONY.map(guitarBar)),
  pad: entryVelocity(46, HARMONY.map(padBar)),
  bass: entryVelocity(60, HARMONY.map(bassBar)),
});

// Coda: the celesta echoes "sleep in heavenly peace" and the guitar rolls the last chord.
section('Coda: sleep in heavenly peace', 6, {
  celesta: entryVelocity(70, [...TUNE.slice(20, 23), 'C4/2.', R, R]),
  guitar: entryVelocity(52, [...['C', 'G7', 'C', 'C'].map(guitarBar), `${nm(48)}/8 ${nm(55)}/8 ${nm(60)}/8 ${nm(64)}/8 ${nm(67)}/8 ${nm(72)}/8`, `[${[48, 55, 60, 64, 67].map(nm).join(' ')}]/2.`]),
  pad: entryVelocity(42, [...['C', 'G7', 'C', 'C', 'C', 'C'].map(padBar)]),
  bass: [R, R, 'v=54 ' + bassBar('C'), bassBar('C'), bassBar('C'), bassBar('C')],
});

const total = tracks.flute.length;
const text = `# Silent Night, arranged by Claude Opus 5.5 and SZ for the Studio style. Built by
# tools/arranger/silent-night.mjs: a nylon guitar throughout, as Gruber wrote it; the flute in verse 1,
# a choir and a cello second voice in verse 2, a music-box interlude and a celesta coda. No drums.
title: Silent Night
composer: Franz Xaver Gruber
arranger: Claude Opus 5.5 & SZ
about: ${ABOUT['silent-night']}
year: 1818
source: public-domain
category: carols
key: C major
style: studio
tempo: 76
time: 6/8

@bars ${total - 3}-${total} tempo=76..54

track flute role=lead inst=concert-flute vol=0.7
${block('flute')}

track choir role=lead inst=choir-ooh vol=0.7
${block('choir')}

track musicbox role=lead inst=music-box vol=0.8 pan=0.2
${block('musicbox')}

track celesta role=lead inst=bank:fm-pluck-bright vol=0.8 pan=0.15
${block('celesta')}

track cello role=counter inst=cello vol=0.8 pan=-0.2
${block('cello')}

track guitar role=arp inst=plugged-acoustic vol=0.6 pan=-0.15
${block('guitar')}

track pad role=pad inst=string-pad vol=0.6
${block('pad')}

track bass role=bass inst=round-bass vol=0.3
${block('bass')}
`;
saveSong(out, 'silent-night.song', text);
console.log(`wrote ${out}/silent-night.song (${total} bars: ${sections.map((s) => s.name.split(':')[0]).join(', ')})`);
