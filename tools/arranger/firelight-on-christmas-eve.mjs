// Firelight on Christmas Eve, an original Christmas-style ambient waltz by Mistral 5 Flash & SZ.
// 54 BPM in Eb major, 144 bars of 3/4: exactly eight minutes, with no drum kit.
//
// Plan, written before the notes:
// - Piano and flute trade a stepwise theme; Rhodes plays a soft beat-two/beat-three waltz,
//   an open washed pad and soft sub hold the harmony, a wordless choir lifts the middle, and
//   tubular bells appear only eleven times. Registers stay low and separated for background play.
// - Each chord lasts two bars. A is Ebadd9 Cm9 Abadd9 Bbsus2 Ebadd9 Fm7 Bbm9 Bbsus2;
//   B turns through Cm9 Fm7 Bb7 Ebadd9 Abadd9 Bbm9 Fm7 Bbsus2. The middle section visits
//   Abadd9 Bbm9 Ebadd9 Cm9 before returning home.
// - Nine 16-bar sections: hearthlight, first snow, window lights, carollers passing, snow at
//   the window, the room grows warm, a song for the tree, embers, and home/round again.
// - The last eight bars use the opening eight bars' harmony and texture. The pad fades only to
//   0.55, the level it swells from at bar 1, so Repeat has no dip to silence. There is deliberately
//   no loop: header; the radio's Repeat control loops the whole song without trapping the dial.
//
// Built by its own script from tools/arranger/lib.mjs. All melodies, chords, voicings, rhythms,
// velocities and microtiming are musical choices in this file; the .song is generated, not edited.
//   node tools/arranger/firelight-on-christmas-eve.mjs [outDir]
import {
  R, barLength, barMarks, chordText, clampVelocity, durationText, FLATS, formHeader, noteName,
  noteText, outDir, saveSong, times, writeBlock,
} from 'toneweft/compose';

const out = outDir();
const BAR = 2880; // 3/4: a dotted half note
const BARS = 144;
const FULL = durationText(BAR);
const DUR = FULL.slice(1);
const nm = (midi) => noteName(midi, FLATS);
const chord = (pitches) => chordText(pitches, nm);

// -------------------------------------------------------------------------------------- harmony
// Eight chord symbols per section, each held for two bars.
const A = ['Ebadd9', 'Cm9', 'Abadd9', 'Bbsus2', 'Ebadd9', 'Fm7', 'Bbm9', 'Bbsus2'];
const B = ['Cm9', 'Fm7', 'Bb7', 'Ebadd9', 'Abadd9', 'Bbm9', 'Fm7', 'Bbsus2'];
const C = ['Abadd9', 'Bbm9', 'Ebadd9', 'Cm9', 'Abadd9', 'Fm7', 'Bbsus2', 'Ebadd9'];
const SECTION_DEFS = [
  ['Hearthlight: pad and piano fragments', A],
  ['First snow: the piano theme', A],
  ['Window lights: flute answers the piano', A],
  ['Carollers passing: the flute theme', B],
  ['Snow at the window: space, then a quiet cadence', C],
  ['The room grows warm: piano and choir', A],
  ['A song for the tree: flute and choir', B],
  ['Embers: the parts thin again', A],
  ['Home, and round again: the opening returns', [...A.slice(4), ...A.slice(0, 4)]],
];
const HARMONY = SECTION_DEFS.flatMap(([, chords]) => chords.flatMap((symbol) => [symbol, symbol]));
if (HARMONY.length !== BARS) throw new Error(`harmony has ${HARMONY.length} bars, not ${BARS}`);
const chordAt = (bar) => HARMONY[bar - 1];
const HEAD = formHeader(SECTION_DEFS.map(([name, chords]) => ({
  name,
  bars: chords.flatMap((symbol) => [symbol, symbol]).join(' '),
})));

// Open root/fifth pad voicings leave the melody's colour tones room. The Rhodes supplies the
// thirds and sevenths in the middle register; the sub stays low and quiet.
const PAD = {
  Ebadd9: [39, 46, 51],
  Cm9: [36, 43, 48],
  Abadd9: [44, 51, 56],
  Bbsus2: [46, 53, 58],
  Fm7: [41, 48, 53],
  Bbm9: [46, 53, 58],
  Bb7: [46, 53, 58],
};
const KEYS = {
  Ebadd9: [55, 58, 65],
  Cm9: [51, 55, 58],
  Abadd9: [56, 60, 63],
  Bbsus2: [53, 58, 60],
  Fm7: [51, 56, 60],
  Bbm9: [53, 56, 61],
  Bb7: [56, 62, 65],
};
const BASS = {
  Ebadd9: 39, Cm9: 36, Abadd9: 32, Bbsus2: 34, Fm7: 41, Bbm9: 34, Bb7: 34,
};

// --------------------------------------------------------------------------------------- melodies
// One bar per string. Long on-beat notes and short eighth-note neighbours all belong to the
// declared chords. The opening motif is G-F-Eb, answered by F-G, in a low, hummable register.
const THEME_A = [
  'G4/4. F4/8 Eb4/4', 'F4/2 G4/4',
  'Bb4/4 C5/4 Bb4/4', 'G4/2 Eb4/4',
  'C5/4 Bb4/8 Ab4/8 Eb4/4', 'C4/2 Eb4/4',
  'F4/4 C5/8 Bb4/8 C5/4', 'Bb4/2 F4/4',
  'G4/4. Ab4/8 G4/4', 'G4/4 F4/4 Eb4/4',
  'Ab4/4 Eb4/8 F4/8 Eb4/4', 'C4/2 Ab3/4',
  'F4/4 Ab4/4 C5/4', 'F4/4 Db4/8 C4/8 Db4/4',
  'F4/4 C5/8 Bb4/8 C5/4', 'Bb4/2 F4/4',
];
const THEME_A_RETURN = [
  'Bb4/4 G4/4 F4/4', 'Eb4/2 G4/4',
];
const THEME_A_CADENCE = [
  'F4/4 C5/4 Bb4/4', 'C5/2 F4/4',
];
const THEME_B = [
  'C5/4. Bb4/8 G4/4', 'Eb4/2 D4/4',
  'Ab4/4 Eb4/8 F4/8 Eb4/4', 'C4/2 F4/4',
  'F4/4 D4/4 F4/4', 'Ab4/2 D4/4',
  'G4/4 F4/4 Eb4/4', 'G4/2 Bb4/4',
  'C5/4 Bb4/4 Ab4/4', 'Eb4/2 C4/4',
  'F4/4 Db4/8 C4/8 Db4/4', 'Ab4/2 F4/4',
  'Ab4/4 C5/4 Eb5/4', 'C5/4 Ab4/4 F4/4',
  'C5/4 Bb4/4 F4/4', 'C5/2 Bb4/4',
];
const ANSWER_OPEN = [
  'r/4 G4/4 Bb4/4', 'Bb4/2 G4/4',
  'Ab4/4 C5/4 Eb5/4', 'C5/2 Ab4/4',
];
const ANSWER_CLOSE = [
  'Bb4/4 G4/4 F4/4', 'Eb4/2 G4/4',
  'C5/4 Ab4/4 F4/4', 'Eb4/2 C4/4',
];
const CADENCE = ['G4/2 Eb4/4', 'F4/2 Eb4/4'];
const BREAK_MELODY = [
  ...THEME_A.slice(4, 6), ...THEME_A.slice(10, 12), ...THEME_A.slice(14, 16), ...CADENCE,
];

// Late, varied attacks rather than one uniform delay. Every offset is non-negative so a note never
// starts early underneath the previous chord. Velocity and timing patterns are deterministic.
const NOTE_TOKEN = /\b([A-G](?:#|b)?\d)(\/\d+(?:\.\.|\.|t)?)/g;
function humanize(bar, barNumber, base, flavour) {
  let index = 0;
  return bar.replace(NOTE_TOKEN, (_match, pitch, duration) => {
    const i = index++;
    const off = i === 0
      ? [10, 14, 8, 12][(barNumber + flavour) % 4]
      : [0, 4, 2, 6, 3, 5][(barNumber + i + flavour) % 6];
    const velocity = clampVelocity(base + [0, 4, -2, 6, -4, 2][(barNumber + i + flavour) % 6]);
    return noteText(pitch, duration.slice(1), velocity, off);
  });
}
function place(track, start, bars, base, flavour = 0) {
  bars.forEach((bar, i) => {
    track[start - 1 + i] = humanize(bar, start + i, base, flavour);
  });
}

const piano = times(BARS, () => R);
const flute = times(BARS, () => R);
// 1-16: two short piano statements, then space.
place(piano, 5, THEME_A.slice(4, 8), 72);
place(piano, 13, THEME_A.slice(12, 16), 70);
// 17-32: the whole A theme.
place(piano, 17, THEME_A, 82);
// 33-48: A, a four-bar flute answer, then the varied cadence.
place(piano, 33, THEME_A.slice(0, 8), 82);
place(flute, 41, ANSWER_OPEN, 78, 3);
place(piano, 45, THEME_A_CADENCE, 84);
// 49-64 and 97-112: the flute carries B while the piano leaves the room.
place(flute, 49, THEME_B, 82, 3);
place(flute, 97, THEME_B, 86, 3);
// 65-80: eight bars of space, then a quiet cadence back to Eb.
place(piano, 73, BREAK_MELODY, 74);
// 81-96: A at its warmest, under the choir.
place(piano, 81, THEME_A, 86);
// 113-128: another answer, with a softer final cadence.
place(piano, 113, THEME_A.slice(0, 8), 76);
place(flute, 121, ANSWER_CLOSE, 72, 3);
place(piano, 125, THEME_A_CADENCE, 72);
// 129-144: fragments unwind; the last eight bars mirror the opening texture.
place(piano, 129, THEME_A_RETURN, 72);
place(piano, 133, THEME_A.slice(12, 14), 70);
place(piano, 141, THEME_A.slice(4, 8), 70);

// ---------------------------------------------------------------------------------- waltz chords
const KEY_RANGES = [
  [5, 64, 'waltz'],
  [65, 72, 'sparse'],
  [73, 120, 'waltz'],
  [121, 128, 'sparse'],
  [129, 132, 'waltz'],
  [141, 144, 'waltz'],
];
function keyMode(bar) {
  return KEY_RANGES.find(([from, to]) => bar >= from && bar <= to)?.[2] ?? 'rest';
}
const keys = times(BARS, (i) => {
  const bar = i + 1;
  const mode = keyMode(bar);
  if (mode === 'rest') return R;
  const name = chord(KEYS[chordAt(bar)]);
  if (mode === 'sparse') {
    return bar % 2 === 1 ? noteText(name, DUR, 70 + [0, 3, -2, 4][bar % 4], 6) : R;
  }
  const first = 78 + [0, 4, -2, 5, -3, 2][bar % 6];
  return `r/4 ${noteText(name, '4', first, 4)} ${noteText(name, '4', first - 5, 9)}`;
});

// ------------------------------------------------------------- held pad, choir and bass
// Every chord span is two bars. Active spans tie across the bar line; inactive spans stay silent.
function heldBars(voicingAt, activeAt, velocityAt, offsetAt) {
  const bars = times(BARS, () => R);
  for (let bar = 1; bar <= BARS; bar += 2) {
    const firstActive = activeAt(bar);
    const secondActive = activeAt(bar + 1);
    if (!firstActive && !secondActive) continue;
    const pitches = voicingAt(bar);
    const name = pitches.length === 1 ? nm(pitches[0]) : chord(pitches);
    const tied = firstActive && secondActive;
    if (firstActive) {
      bars[bar - 1] = `${noteText(name, DUR, velocityAt(bar), offsetAt(bar))}${tied ? '~' : ''}`;
    }
    if (secondActive) {
      bars[bar] = tied ? `${name}${FULL}` : noteText(name, DUR, velocityAt(bar + 1), offsetAt(bar + 1));
    }
  }
  return bars;
}
const span = (bar) => Math.floor((bar - 1) / 2);
const pad = heldBars(
  (bar) => PAD[chordAt(bar)],
  () => true,
  (bar) => clampVelocity(120 + [0, -3, 2, -5, 4, -2][span(bar) % 6], 127),
  (bar) => [4, 8, 2, 6][span(bar) % 4],
);
const choir = heldBars(
  (bar) => PAD[chordAt(bar)].slice(1).map((pitch) => pitch + 12),
  (bar) => bar >= 81 && bar <= 112,
  (bar) => 92 + [0, 3, -2, 4, -3, 2][span(bar) % 6],
  (bar) => [8, 12, 6, 10][span(bar) % 4],
);
const bassActive = (bar) => (bar >= 9 && bar <= 64) || (bar >= 81 && bar <= 120) || (bar >= 129 && bar <= 132);
const bass = heldBars(
  (bar) => [BASS[chordAt(bar)]],
  bassActive,
  (bar) => 86 + [0, -3, 4, -2, 3, -4][span(bar) % 6],
  (bar) => [0, 3, 1, 2][span(bar) % 4],
);

// Eleven single bell strokes in eight minutes: colour at turns, never a continuous sparkle track.
const BELL_NOTES = [
  [9, 79, 54], [19, 79, 50], [27, 77, 52], [33, 79, 56], [53, 74, 52], [65, 75, 48],
  [79, 79, 50], [81, 79, 56], [93, 73, 50], [97, 79, 54], [113, 79, 48],
];
const bells = times(BARS, () => R);
for (const [bar, midi, velocity] of BELL_NOTES) {
  bells[bar - 1] = noteText(nm(midi), DUR, velocity, 12 + (bar % 3) * 2);
}

// -------------------------------------------------------------------------------------- assemble
const tracks = [
  { id: 'piano', head: 'role=lead inst=grand-piano vol=0.9 pan=-0.12', bars: piano },
  { id: 'flute', head: 'role=lead inst=concert-flute vol=0.75 pan=0.18', bars: flute },
  { id: 'keys', head: 'role=chords inst=fm-rhodes vol=0.6 pan=-0.2', bars: keys },
  { id: 'pad', head: 'role=pad inst=ambient-pad vol=1 pan=0 vol@1-8=0.55..1 vol@137-144=1..0.55', bars: pad },
  { id: 'choir', head: 'role=pad inst=choir-ooh vol=0.32 pan=0.12', bars: choir },
  { id: 'bass', head: 'role=bass inst=ambient-sub vol=0.14 pan=0', bars: bass },
  { id: 'bells', head: 'role=arp inst=fm-bells vol=0.3 pan=0.28', bars: bells },
];
for (const track of tracks) {
  if (track.bars.length !== BARS) throw new Error(`${track.id} has ${track.bars.length} bars`);
  track.bars.forEach((bar, i) => {
    const got = barLength(bar, BAR);
    if (got !== BAR) throw new Error(`${track.id} bar ${i + 1} is ${got} ticks, not ${BAR}: ${bar}`);
  });
}
// The seam is intentional: bars 137-144 have the same harmony as bars 1-8.
if (HEAD.chords.slice(136).join(' ') !== HEAD.chords.slice(0, 8).join(' ')) {
  throw new Error('the last eight bars do not mirror the opening harmony');
}

const comment = [
  '# Firelight on Christmas Eve, by Mistral 5 Flash & SZ. An original Christmas-style ambient',
  '# waltz for a quiet living room: 54 BPM in Eb major, 144 bars of 3/4, exactly 8:00, no drums.',
  '# Piano and flute trade a mostly stepwise theme over soft Rhodes waltz chords, an open washed',
  '# pad and a quiet sub. A wordless choir lifts bars 81-112; tubular bells sound only eleven times.',
  '# Each chord lasts two bars. Nine 16-bar sections move from hearthlight and first snow through',
  '# a flute-led carol, a bassless snow breakdown, a warm choir return, embers, and home again.',
  '# Made for Repeat: bars 137-144 mirror the opening harmony and texture, ending on Bbsus2 into',
  '# Ebadd9. The pad fades only to 0.55, its bar-1 starting level, so the seam has no silent dip.',
  '# No loop: header is intentional; Repeat loops the whole song while the radio can still move on.',
  '# Built by tools/arranger/firelight-on-christmas-eve.mjs from tools/arranger/lib.mjs.',
];
const meta = [
  'title: Firelight on Christmas Eve',
  'composer: Mistral 5 Flash & SZ',
  'year: 2026',
  'source: original',
  'category: originals',
  'style: ambient',
  'key: Eb major',
  'tempo: 54',
  'time: 3/4',
  'about: A slow Christmas Eve waltz by the fire: soft piano and flute, Rhodes chords, a washed pad and eleven distant bell strokes. Eight minutes, no drums; turn on Repeat for a seamless living-room loop.',
];
const marks = barMarks(HEAD.starts.map((start, i) => [start, HEAD.formLines[i].slice(2)]));
const text = [
  ...comment,
  ...HEAD.chordLines,
  ...HEAD.formLines,
  ...meta,
  '',
  ...tracks.flatMap((track) => [
    `track ${track.id} ${track.head}`,
    writeBlock(track.bars, marks, { collapseRests: true }),
    '',
  ]),
].join('\n');
console.log(saveSong(out, 'firelight-on-christmas-eve.song', text));
