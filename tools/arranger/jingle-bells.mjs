// Jingle Bells (James Lord Pierpont, 1857), arranged by Claude Opus 5.5 and SZ for the Studio style as
// a swung sleigh ride: shuffled sleigh-bell hats and a walking bass count in under a glockenspiel
// hook, the flute takes the first verse, the xylophone and glockenspiel the chorus, a muted trumpet
// the second verse over a four-to-the-bar guitar, the piano a solo break, then the brass the last
// chorus a step up and a tag of "jingle all the way" to the end.
// Built as its own script so each verse has its own lineup and the break and tag are written out.
//   node tools/arranger/jingle-bells.mjs [outDir]
import {
  chordBeats, chordTones, entryVelocity, nearestPitch, noteName, outDir, R, saveSong,
  sectionBuilder, SHARPS, transposeBars, voiceLeader,
} from 'toneweft/compose';
import { ABOUT } from './about.mjs';

const out = outDir();
const BAR = 3840;
const BEAT = 960;

// The verse ("Dashing through the snow") and the chorus, as published.
const VERSE = [
  'G4/4 E5/4 D5/4 C5/4', 'G4/2. G4/8 G4/8', 'G4/4 E5/4 D5/4 C5/4', 'A4/1',
  'A4/4 F5/4 E5/4 D5/4', 'B4/1', 'G5/4 G5/4 F5/4 D5/4', 'E5/1',
  'G4/4 E5/4 D5/4 C5/4', 'G4/1', 'G4/4 E5/4 D5/4 C5/4', 'A4/2. A4/4',
  'A4/4 F5/4 E5/4 D5/4', 'G5/4 G5/4 G5/4 G5/4', 'A5/4 G5/4 F5/4 D5/4', 'C5/2 r/2',
];
const CHORUS = [
  'E5/4 E5/4 E5/2', 'E5/4 E5/4 E5/2', 'E5/4 G5/4 C5/4. D5/8', 'E5/1',
  'F5/4 F5/4 F5/4. F5/8', 'F5/4 E5/4 E5/4 E5/8 E5/8', 'E5/4 D5/4 D5/4 E5/4', 'D5/2 G5/2',
  'E5/4 E5/4 E5/2', 'E5/4 E5/4 E5/2', 'E5/4 G5/4 C5/4. D5/8', 'E5/1',
  'F5/4 F5/4 F5/4 F5/4', 'F5/4 E5/4 E5/4 E5/8 E5/8', 'G5/4 G5/4 F5/4 D5/4', 'C5/1',
];

// One symbol a bar, or one a beat where the tune steps off the chord.
const VERSE_CH = [
  'C', 'C', 'C', 'F', 'F F C G', 'G', 'G7', 'C',
  'C', 'C', 'C', 'F', 'F F C G', 'G', 'G7', 'C',
];
const CHORUS_CH = [
  'C', 'C', 'C', 'C', 'F', 'F C C C', 'D7', 'G7',
  'C', 'C', 'C', 'C', 'F', 'F C C C', 'G7', 'C',
];

// The piano's solo break over the chorus chords, turning to A7 to lift into D major.
const SOLO = [
  'E5/8 G5/8 C6/4 G5/8 E5/8 C5/4', 'D5/8 E5/8 G5/4 E5/4 r/4', 'C6/4 G5/8 A5/8 G5/4 E5/4', 'G5/2. r/4',
  'A5/8 C6/8 F6/4 C6/8 A5/8 F5/4', 'G5/8 E5/8 C5/4 E5/8 G5/8 C6/4', 'B5/8 D6/8 F6/4 D6/8 B5/8 G5/4', 'C6/4 G5/4 r/4 A5/4',
];
const SOLO_CH = ['C', 'C', 'C', 'C', 'F', 'C', 'G7', 'C C A7 A7'];

// The tag: "jingle all the way" twice, then the chorus's last line, in D.
const TAG = ['E5/4 G5/4 C5/4. D5/8', 'E5/1', 'E5/4 G5/4 C5/4. D5/8', 'E5/2 r/2', 'G5/4 G5/4 F5/4 D5/4', 'C5/1'];
const TAG_CH = ['C', 'C', 'C', 'C', 'G7', 'C'];

// ---------------------------------------------------------------- this song's parts

const nm = (m) => noteName(m, SHARPS);
const up = (bars, by) => transposeBars(bars, by, nm);
const beats = (bar, shift = 0) => chordBeats(bar, BAR, BEAT, shift);

// Chord voicings that move as little as they can, holding the third and any seventh.
const voicer = (start, lo, hi) => voiceLeader(start, lo, hi, nm);
const pianoChord = voicer([60, 64, 67], 55, 70);
const guitarChord = voicer([55, 60, 64], 52, 67);

// The piano comps on two and four, the guitar four to the bar with the off-beats swung short.
const comp24 = (bar, shift = 0) => beats(bar, shift).map((c, i) => (i % 2 ? `${pianoChord(c)}/4` : 'r/4')).join(' ');
const comp4 = (bar, shift = 0) => beats(bar, shift).map((c) => `${guitarChord(c)}/4t ${'r'}/8t`).join(' ');

// The bass, written an octave above where the plucked double bass sounds: a two-beat feel (root,
// then the fifth) in the verses, and a walk in quarters elsewhere that steps toward the next chord.
let bassPrev = 48;
const bassAt = (pc) => nm(bassPrev = nearestPitch(pc, bassPrev, 40, 55));
const twoFeel = (bar, shift = 0) => {
  const b = beats(bar, shift);
  return [b[0], b[2]].map((c, i) => `${bassAt(i && c === b[0] ? (c.pc + 7) % 12 : c.bass)}/2`).join(' ');
};
const same = (a, b) => a && b && a.pc === b.pc && a.bass === b.bass && a.iv.join() === b.iv.join();
function walkBars(bars, shift = 0) {
  const all = bars.flatMap((bar) => beats(bar, shift));
  return bars.map((_, i) => all.slice(i * 4, i * 4 + 4).map((c, k) => {
    const n = i * 4 + k;
    const next = all[n + 1];
    if (k === 0 || !same(all[n - 1], c)) return `${bassAt(c.bass)}/4`;
    const tones = chordTones(c, 40, 55);
    if (next && !same(next, c)) {
      // The beat before a change steps to the chord tone nearest the next bass note.
      const target = nearestPitch(next.bass, bassPrev, 40, 55);
      const near = tones.filter((t) => t !== target && t !== bassPrev);
      bassPrev = near.reduce((x, t) => (Math.abs(t - target) < Math.abs(x - target) ? t : x));
    } else bassPrev = tones.find((t) => t > bassPrev) ?? tones[0];
    return `${nm(bassPrev)}/4`;
  }).join(' '));
}

// The kit, in a triplet shuffle: the hats are the sleigh bells.
const SLEIGH = 'h/4t h/8t h/4t h/8t h/4t h/8t h/4t h/8t';
const VERSE_KIT = 'k/4t h/8t rim/4t h/8t k/4t h/8t rim/4t h/8t';
const CHORUS_KIT = 'k/4t h/8t [s h]/4t h/8t k/4t k/8t [s h]/4t oh/8t';
const FILL = 's/4t s/8t s/4t s/8t s/8t s/8t s/8t tm/8t tm/8t tl/8t';
const kit = (groove, n, vel) => entryVelocity(vel, [...Array(n - 1).fill(groove), FILL]);

// ---------------------------------------------------------------- the arrangement

const KEYS = ['flute', 'xylo', 'trumpet', 'solo', 'brass', 'glock', 'piano', 'guitar', 'bass', 'drums'];
const { tracks, section, block, sections } = sectionBuilder(KEYS, {
  barTicks: BAR,
  label: (name, start, end) => `${name} (bars ${start}-${end})`,
});

// Intro: sleigh bells and the bass walking, then the glockenspiel rings the hook.
const INTRO_CH = ['C', 'F', 'G7', 'C', 'C', 'C', 'C', 'C'];
section('Intro: sleigh bells, bass, the hook on glockenspiel', 8, {
  glock: entryVelocity(78, [R, R, R, R, ...CHORUS.slice(0, 4)]),
  piano: [R, R, R, R, ...entryVelocity(56, INTRO_CH.slice(4).map((b) => comp24(b)))],
  bass: entryVelocity(56, walkBars(INTRO_CH)),
  drums: entryVelocity(60, [SLEIGH, SLEIGH, SLEIGH, SLEIGH, VERSE_KIT, VERSE_KIT, VERSE_KIT, FILL]),
});

// Verse 1: the flute over piano on two and four and a two-beat bass.
section('Verse 1: flute', 16, {
  flute: entryVelocity(84, VERSE),
  piano: entryVelocity(58, VERSE_CH.map((b) => comp24(b))),
  bass: entryVelocity(72, VERSE_CH.map((b) => twoFeel(b))),
  drums: kit(VERSE_KIT, 16, 62),
});

// Chorus 1: xylophone with the glockenspiel an octave up, walking bass, the full shuffle.
section('Chorus 1: xylophone and glockenspiel', 16, {
  xylo: entryVelocity(90, CHORUS),
  glock: entryVelocity(60, CHORUS),
  piano: entryVelocity(62, CHORUS_CH.map((b) => comp24(b))),
  bass: entryVelocity(78, walkBars(CHORUS_CH)),
  drums: kit(CHORUS_KIT, 16, 74),
});

// Verse 2: a muted trumpet over the guitar's four to the bar.
section('Verse 2: muted trumpet and guitar', 16, {
  trumpet: entryVelocity(88, VERSE),
  guitar: entryVelocity(60, VERSE_CH.map((b) => comp4(b))),
  bass: entryVelocity(74, VERSE_CH.map((b) => twoFeel(b))),
  drums: kit(VERSE_KIT, 16, 64),
});

// The break: the piano solos over the chorus chords; bass walks, the kit keeps the shuffle.
section('Break: piano solo', 8, {
  solo: entryVelocity(78, SOLO),
  guitar: entryVelocity(54, SOLO_CH.map((b) => comp4(b))),
  bass: entryVelocity(76, walkBars(SOLO_CH)),
  drums: kit(CHORUS_KIT, 8, 70),
});

// Chorus 2, up a step: brass on the tune, the xylophone an octave up, everyone in.
const D = 2;
section('Chorus 2: brass, up a step', 16, {
  brass: entryVelocity(96, up(CHORUS, D)),
  xylo: entryVelocity(56, up(CHORUS, D + 12)),
  piano: entryVelocity(66, CHORUS_CH.map((b) => comp24(b, D))),
  guitar: entryVelocity(58, CHORUS_CH.map((b) => comp4(b, D))),
  bass: entryVelocity(82, walkBars(CHORUS_CH, D)),
  drums: ['v=90 [k cr]/4t h/8t [s h]/4t h/8t k/4t k/8t [s h]/4t oh/8t', ...kit(CHORUS_KIT, 15, 80)],
});

// The tag: "jingle all the way" on the brass, answered by the glockenspiel, and the last line.
section('Tag: jingle all the way', 6, {
  brass: entryVelocity(94, up(TAG, D)),
  glock: [R, R, 'v=72 ' + up(TAG, D)[2], up(TAG, D)[3], R, R],
  piano: entryVelocity(64, [...TAG_CH.slice(0, 5).map((b) => comp24(b, D)), `[${[62, 66, 69, 74].map(nm).join(' ')}]/1`]),
  bass: entryVelocity(80, [...walkBars(TAG_CH.slice(0, 5), D), `${nm(38)}/1`]),
  drums: ['v=80 ' + CHORUS_KIT, 'k/4t h/8t [s h]/4t h/8t r/2', 'k/4t h/8t [s h]/4t h/8t k/4t k/8t [s h]/4t oh/8t',
    'k/4t h/8t s/4t s/8t r/2', 'v=84 ' + FILL, 'v=92 [k cr]/1'],
});

const total = tracks.flute.length;
const text = `# Jingle Bells, arranged by Claude Opus 5.5 and SZ for the Studio style. Built by
# tools/arranger/jingle-bells.mjs: a swung sleigh ride with flute, xylophone, muted trumpet, a piano
# break, then brass a step up and a tag.
title: Jingle Bells
composer: James Lord Pierpont
arranger: Claude Opus 5.5 & SZ
about: ${ABOUT['jingle-bells']}
year: 1857
source: public-domain
category: carols
key: C major
style: studio
tempo: 132
time: 4/4

@bars ${total - 2}-${total} tempo=132..112

track flute role=lead inst=concert-flute vol=0.7 pan=-0.1
${block('flute')}

track xylo role=lead inst=xylophone vol=0.7 pan=0.1
${block('xylo')}

track trumpet role=lead inst=soft-lead vol=0.7
${block('trumpet')}

track solo role=lead inst=grand-piano vol=0.8
${block('solo')}

track brass role=lead inst=fm-brass vol=0.8
${block('brass')}

track glock role=lead2 inst=bank:fm-pluck-bright vol=0.6 pan=0.3
${block('glock')}

track piano role=chords inst=bank:poly-stab vol=0.5 pan=-0.2
${block('piano')}

track guitar role=chords inst=clean-electric vol=0.4 pan=0.25
${block('guitar')}

track bass role=bass inst=round-bass vol=0.35
${block('bass')}

track drums role=drums vol=0.6
${block('drums')}
`;
saveSong(out, 'jingle-bells.song', text);
console.log(`wrote ${out}/jingle-bells.song (${total} bars: ${sections.map((s) => s.name.split(':')[0]).join(', ')})`);
