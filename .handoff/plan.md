## Goal

Add six public-domain carols to Drumline Radio, each built by its own generator script in `tools/arranger/`, the same way as the existing carol scripts (model: `tools/arranger/the-holly-and-the-ivy.mjs`). Each song is 2:20 to 3:00 long, has 0 unexplained clashes in the song checker, and plays in Holiday Radio (its backdrop `public/xmas/<id>.jpg` already exists). Song ids:

- `the-first-noel`, `o-holy-night`, `o-come-o-come-emmanuel`, `o-little-town-of-bethlehem`, `away-in-a-manger`, `carol-of-the-bells`

## Files to touch

- `tools/arranger/the-first-noel.mjs`, `tools/arranger/o-holy-night.mjs`, `tools/arranger/o-come-o-come-emmanuel.mjs`, `tools/arranger/o-little-town-of-bethlehem.mjs`, `tools/arranger/away-in-a-manger.mjs`, `tools/arranger/carol-of-the-bells.mjs` (new)
- `src/songs/<id>.song` for the six ids (new, written only by running the scripts)
- `tools/arranger/about.mjs`
- `tests/drift.test.ts`
- `README.md`
- `tools/README.md`
- `.handoff/report.md`

## Steps

### Rules for every script

1. Copy the shape of `tools/arranger/the-holly-and-the-ivy.mjs`: a header comment (what the arrangement is, and the run line `node tools/arranger/<id>.mjs [outDir]`), imports only from `./lib.mjs` and `./about.mjs`, `const out = outDir();`, the tune and harmony as constants, small part-writing functions, `sectionBuilder(...)` with `section(...)` calls, then the song text with `saveSong(out, '<id>.song', text)` and a `console.log` line. Use only functions that `tools/arranger/lib.mjs` already exports (`chordBeats`, `chordRuns`, `chordTones`, `entryVelocity`, `FLATS`, `SHARPS`, `MIXED`, `heldBar`, `nearestPitch`, `noteMidi`, `noteName`, `outDir`, `R`, `saveSong`, `sectionBuilder`, `voiceLeader`, `transposeBars`, `rampHits`, and the others it exports). Do not change `lib.mjs`. Do not copy a helper function from another song's script (`npm run check:generators`, part of `npm test`, fails on copied helpers); write each song's own part functions.
2. Song header lines, in this order: `title`, `composer`, `arranger: DeepSeek Flash, Claude Opus 5.5 & SZ`, `about: ${ABOUT['<id>']}`, `year`, `source: public-domain`, `category: carols`, `key`, `style`, `tempo`, `time`, then an `@bars <last-3>-<last> tempo=<tempo>..<about 70% of tempo>` ritardando line, then the tracks. Header comment lines start with `# <Title>, arranged by DeepSeek Flash, Claude Opus 5.5 and SZ for the <Style> style. Built by tools/arranger/<id>.mjs: ...`.
3. Each song has **at most 8 tracks** and **at most 2 tracks on measured instruments** (measured: `grand-piano`, `concert-harp`, `harp`, `celesta`, `glockenspiel`, `tubular-bells`, `bells`, `music-box`, `nylon-guitar`, `string-bass`, `upright-bass`, `pizzicato`, `tine-keys`, `fm-rhodes`, `xylophone`, `marimba`, `vibraphone`). Synth instruments (`strings`, `string-pad`, `cello`, `concert-flute`, `oboe`, `woodwind`, `brass`, `choir-ooh`, `fm-bells`, `synth-pad`, `warm-pad`, `warm-bass`, guitars, pads, subs) are free.
4. The melody bars below are verified against a published transcription. Use them exactly: do not change a note or a rhythm. Durations use the song format (`/4.` dotted quarter, `~` tie). Each song's first list entry is its pickup; put the pickup at the end of the bar before the melody starts (its rest fills the rest of that bar), as `the-holly-and-the-ivy.mjs` and the other carol scripts do.
5. The bass role is written as it should sound, except `string-bass` and `upright-bass`, which sound an octave below the written note (write them an octave up). Keep bass notes in MIDI 28 to 52 as sounding pitch.
6. Harmony: one chord symbol per bar, or one per beat (3/4: three names; 4/4: four names; 6/8: two names, one per dotted quarter), as given below. Pad and chord voicings use `voiceLeader` and `heldBar`/`chordBeats` as in the model script.
7. After writing each script: run `node tools/arranger/<id>.mjs`, then `SONG=<id> CHECK_DETAIL=1 npm run -s check:songs`. The report line must say `0 clashes` and a length from 2:20 to 3:00. A clash is a supporting part a half step from the pad or bass. Fix clashes by changing the clashing pad/chord/bass/counter notes (or the chord of that beat), never the melody bars. Only a passing melody note that cannot be harmonized better may be explained with a song-text line `# ok @<bar> <track> <note>: <reason>`, written by the script into the song text (as `o-come-all-ye-faithful.mjs` does); at most 6 such lines per song.

### The songs

8. **`the-first-noel.mjs`** — title `The First Noel`, composer `Traditional (English)`, year `traditional`, key `D major`, style `orchestral`, tempo `100`, time `3/4`, names `SHARPS`.
   - Verse bars (pickup first):
     `VERSE = ["F#4/8 E4/8","D4/4. E4/8 F#4/8 G4/8","A4/2 B4/8 C#5/8","D5/4 C#5/4 B4/4","A4/2 B4/8 C#5/8","D5/4 C#5/4 B4/4","A4/4 B4/4 C#5/4","D5/4 A4/4 G4/4","F#4/2"]`
     Refrain bars (pickup first):
     `REFRAIN = ["F#4/8 E4/8","D4/4. E4/8 F#4/8 G4/8","A4/2 D5/8 C#5/8","B4/2 B4/4","A4/2.","D5/4 C#5/4 B4/4","A4/4 B4/4 C#5/4","D5/4 A4/4 G4/4","F#4/2"]`
   - A stanza is the 8 verse bars twice, then the 8 refrain bars (24 bars). Where a stanza part is followed by another, its last bar is `F#4/2 F#4/8 E4/8` (the next pickup).
   - Verse harmony (bars 1-8): `["D","A","Bm A G","D D A","Bm A G","D G A","D D A7","D D A7"]`. Refrain harmony: `["D","F#m","G","D","Bm A G","D G A","D D A7","D"]`.
   - Tracks: `oboe role=lead inst=oboe`, `strings role=lead inst=strings`, `brass role=lead inst=brass`, `harp role=arp inst=harp`, `pad role=pad inst=string-pad`, `low role=bass inst=low-strings`, `timpani role=drums` (orchestral kit; `k` is the timpani).
   - Sections: Intro 4 bars (harp arpeggios and pad on `D`, `G`, `A7`, `D`; the oboe's pickup at the end of bar 4); Stanza 1 (oboe melody, harp eighth-note arpeggios, pad, low strings root on beat 1); Stanza 2 (strings melody, oboe a third below the melody in the refrain only, harp, pad, low strings); Interlude 4 bars (harp plays refrain bars 5-8 an octave up, pad); Stanza 3 (brass melody, strings the melody an octave up, harp, pad, low strings, timpani `k` on beat 1 of every bar and a `rampHits` roll into the last refrain); Coda 4 bars (refrain bars 5-8 again, brass and strings, held last chord).
9. **`o-holy-night.mjs`** — title `O Holy Night`, composer `Adolphe Adam`, year `1847`, key `D major`, style `cinematic`, tempo `84`, time `6/8` (bar 2880 ticks, beat 1440), names `SHARPS`, and the Eb section spelled with `FLATS`.
   - Melody, 50 bars (no pickup):
     `TUNE = ["F#4/4. F#4/4 F#4/8","A4/4.~ A4/4 A4/8","B4/4 B4/8 G4/4 B4/8","D5/2.","A4/4 A4/8 F#4/4 E4/8","D4/4. F#4/4 G4/8","A4/4. G4/4 E4/8","D4/2.~","D4/2 r/4","F#4/4. F#4/4 F#4/8","A4/4.~ A4/4 A4/8","B4/4 B4/8 G4/4 B4/8","D5/2.","A4/4 A4/8 G#4/4 F#4/8","C#5/4. A4/4 B4/8","C#5/4. D5/4 C#5/8","F#4/2.~","F#4/4. r/4 A4/8","A4/4. B4/4.","E4/4. A4/4.","B4/4 A4/8 D5/4 F#4/8","B4/4. A4/4 A4/8","A4/4. B4/4.","E4/4. A4/4.","B4/4 A4/8 D5/4 F#4/8","A4/4.~ A4/4 r/8","D5/2.~","D5/4 r/8 C#5/4 B4/8","C#5/2.~","C#5/4 r/8 C#5/4.","E5/2.~","E5/8 r/8 B4/8 B4/4 B4/8","D5/2.~","D5/4. r/4 D5/8","F#5/2.","E5/4.~ E5/4 A4/8","D5/2.~","D5/4 r/8 C#5/4 B4/8","A4/2.~","A4/8 r/8 A4/8 B4/4 A4/8","A4/2.~","A4/4 r/8 D5/4.","E5/2.~","E5/4 r/8 A4/4.","F#5/2.~","F#5/4. E5/4.","D5/4.~ D5/4 r/8","C#5/4. D5/4 E5/8","D5/2.~","D5/2 r/4"]`
     Bars 1-26 are the verse; bars 27-50 are the refrain ("Fall on your knees").
   - Harmony, 50 bars: `["D","D","G","D","D","D","A","D","D", "D","D","G","D","D C#","F#m","C#","F#m","F#m A", "A","A","D","G D","A","A","D","D", "Bm","Bm","F#m","F#m","Em","Em","Bm","Bm", "D","A","D","G","D","A","D","D", "A","A","D","D A","D","A","D","D"]`
   - Tracks: `piano role=arp inst=grand-piano` (the rolling 6/8 accompaniment: six eighths per bar, root-fifth-tenth up and back down, per half-bar chord), `cello role=lead inst=cello`, `strings role=lead inst=strings`, `choir role=lead2 inst=bank:choir-aah`, `pad role=pad inst=synth-pad`, `bass role=bass inst=warm-bass` (root as a dotted half per half-bar chord change, else one per bar).
   - Sections: Intro 2 bars (piano alone on `D`); Verse (bars 1-26: cello melody, piano, bass; pad from bar 19); Refrain (bars 27-50: strings melody, choir doubling the melody, piano, pad, bass); Interlude 2 bars (piano alone on `D`, then on `Bb`); Refrain in E-flat (bars 27-50 and their harmony transposed up 1 semitone with `transposeBars`, spelled with `FLATS`: strings melody, choir, cello an octave below the melody, piano, pad, bass); Coda 2 bars (Eb held: pad, piano, bass).
10. **`o-come-o-come-emmanuel.mjs`** — title `O Come, O Come, Emmanuel`, composer `Traditional (tune Veni Emmanuel)`, year `traditional`, key `E minor`, style `ambient`, tempo `76`, time `4/4`, names `SHARPS`.
    - Melody (pickup first, then 19 bars):
      `TUNE = ["E4/4","G4/4 B4/4 B4/4 B4/4","A4/4 C5/4 B4/4 A4/4","G4/2. A4/4","B4/4 G4/4 E4/4 G4/4","A4/4 F#4/4 E4/4 D4/4","E4/2. A4/4","A4/4 E4/4 E4/4 F#4/4","G4/2 F#4/4 E4/4","D4/2. G4/4","A4/4 B4/4 B4/4 B4/4","A4/4 C5/4 B4/4 A4/4","G4/2. D5/4","D5/2. B4/4","B4/2. B4/4","A4/4 C5/4 B4/4 A4/4","G4/2. A4/4","B4/4 G4/4 E4/4 G4/4","A4/4 F#4/4 E4/4 D4/4","E4/2."]`
      Bars 13-19 are the refrain ("Rejoice! Rejoice!"). Where a verse is followed by another, its last bar is `E4/2. E4/4` (the next pickup).
    - Harmony, bars 1-19: `["Em","Am Am D D","G","Em","D","Em","Am","C C D C","D D D G","Em","Am Am D D","G","D","B7 B7 B7 Em","Am Am D D","G","Em","Am Am D D","Em"]`
    - Tracks: `flute role=lead inst=concert-flute`, `choir role=lead inst=choir-ooh`, `bells role=lead2 inst=fm-bells`, `piano role=chords inst=grand-piano`, `pad role=pad inst=ambient-pad`, `sub role=bass inst=ambient-sub`.
    - Sections: Intro 4 bars (pad and sub on `Em`; bells play the opening four notes of the tune, `E5 G5 B5 B5`, softly, once per two bars; the flute pickup `E4/4` at the end of bar 4); Verse 1 (19 bars: flute melody, pad, sub roots); Verse 2 (19 bars: choir melody, flute a held descant on chord tones above it, piano chords on beat 1 and 3, pad, sub); Interlude 2 bars (bells, pad on `Em`); Refrain (bars 13-19 again: choir and flute in unison, bells doubling the melody an octave up, piano, pad, sub); Coda 2 bars (`Em` held, fading with `vol@` ramps on pad and sub).
11. **`o-little-town-of-bethlehem.mjs`** — title `O Little Town of Bethlehem`, composer `Traditional (English, tune Forest Green)`, year `traditional`, key `G major`, style `lofi`, tempo `88`, time `4/4`, names `SHARPS`.
    - Phrase A (pickup first, then 4 bars): `A = ["D4/4","G4/4 G4/4 G4/4 A4/4","B4/8 A4/8 B4/8 C5/8 D5/4 B4/4","C5/4 B4/8 G4/8 A4/4 A4/4","G4/2."]`
      Phrase B (pickup first, then 4 bars): `B = ["G4/8 B4/8","D5/4. E5/8 D5/8 C5/8 B4/8 A4/8","G4/8 A4/8 B4/8 C5/8 D5/4 D4/4","G4/4 B4/4 A4/4 G4/4","D4/2 r/4"]`
      A stanza is A, A, B, A (16 bars). Fill each phrase's last beat with the next phrase's pickup: A's last bar becomes `G4/2. D4/4` before an A, `G4/2. G4/8 B4/8` before B; B's last bar becomes `D4/2 r/4 D4/4` before A.
    - Harmony: A bars `["G G Em Em","Am Am G G","C C D D","G"]`; B bars `["G G C D","G G G D","Em Em A7 A7","D"]`.
    - Tracks: `trumpet role=lead inst=soft-lead`, `flute role=lead inst=soft-flute`, `keys role=chords inst=tine-keys`, `pluck role=arp inst=muted-pluck`, `pad role=pad inst=tape-pad`, `bass role=bass inst=upright-bass`, `drums role=drums` (brushes: `k`, `h`, `s` with offsets, as in the model).
    - Sections: Intro 4 bars (keys, bass, brushes; trumpet pickup at the end of bar 4); Verse 1 (trumpet melody over keys, bass, brushes); Verse 2 (flute melody over a plucked eighth-note arpeggio, keys held, bass, brushes); Verse 3 (trumpet melody and flute a third above it along the G-major scale, keys, pluck, pad, bass, brushes); Coda 4 bars (A phrase bars 1-4 once more, trumpet, slowing).
12. **`away-in-a-manger.mjs`** — title `Away in a Manger`, composer `William J. Kirkpatrick`, year `1895`, key `G major`, style `studio`, tempo `92`, time `3/4`, names `SHARPS`.
    - Melody (pickup first, then 16 bars):
      `TUNE = ["D4/4","G4/4 G4/4 A4/8 B4/8","G4/4 G4/4 B4/8 C5/8","D5/4 D5/4 E5/4","C5/2 A4/8 B4/8","C5/4 C5/4 D5/4","B4/4 B4/4 G4/8 B4/8","A4/4 E4/4 G4/4","F#4/2 D4/4","G4/4 G4/4 A4/8 B4/8","G4/4 G4/4 B4/8 C5/8","D5/4 D5/4 E5/4","C5/2 A4/8 B4/8","C5/4 C5/4 D5/4","B4/4 B4/4 G4/8 B4/8","A4/4 E4/4 F#4/4","G4/2"]`
      Where a stanza is followed by another, its last bar is `G4/2 D4/4`.
    - Harmony, bars 1-16: `["G G D7","G","G G Em","Am","D7","G","A7","D7","G G D7","G","G G Em","Am","D7","G","Am Am D7","G"]`
    - Tracks: `celesta role=lead inst=celesta`, `flute role=lead inst=concert-flute`, `cello role=counter inst=cello`, `guitar role=arp inst=nylon-guitar`, `pad role=pad inst=warm-pad`, `bass role=bass inst=warm-bass`. No drums.
    - Sections: Intro 4 bars (guitar arpeggios on `G`, `C`, `D7`, `G`; celesta pickup at the end of bar 4); Verse 1 (celesta melody, guitar, bass); Verse 2 (flute melody, cello a slow counter-line in half notes on chord tones, guitar, pad, bass); Interlude 4 bars (guitar and celesta, bars 13-16 of the tune an octave up); Verse 3 (cello melody an octave below, flute a held descant, guitar, pad, bass); Verse 4 in A major (melody and harmony transposed up 2 semitones with `transposeBars`: flute melody, celesta doubling an octave up, guitar, pad, bass; the bar before it ends with the transposed pickup `E4/4`); Coda 4 bars (bars 13-16 in A, slowing, ending on a held `A`).
13. **`carol-of-the-bells.mjs`** — title `Carol of the Bells`, composer `Mykola Leontovych`, year `1916`, key `G minor`, style `altrock`, tempo `132`, time `3/4`, names `FLATS`. An original rock arrangement built on Leontovych's four-note figure; it uses no later lyrics or arrangement.
    - The figure (one bar): `OSTINATO = 'Bb4/4 A4/8 Bb4/8 G4/4'`. It plays in every bar of the song except the last, on the `bells` track, unchanged.
    - The bass cycle, one note per bar, 4 bars: G, F, Eb, D (dotted halves). The pad holds `Gm` throughout; the power chords follow the bass (`G5`, `F5`, `Eb5`, `D5` as two-note root-fifth chords).
    - Write two lines of your own in G minor (G A Bb C D Eb F, plus F# only over a `D` bass bar): `LINE_A`, 4 bars, the figure's shape a third higher, adjusted so no note is a half step from that bar's bass note; and `LINE_B`, 4 bars of falling eighth-note runs (six eighths per bar) ending each bar on a chord tone of that bar's bass. Check them with the clash checker.
    - Tracks: `bells role=arp inst=clean-guitar`, `shimmer role=counter inst=shimmer-guitar`, `fuzz role=lead inst=fuzz-lead`, `power role=chords inst=power-chords`, `wall role=pad inst=guitar-wall`, `bass role=bass inst=pick-bass`, `drums role=drums inst=rock-kit`.
    - Sections (bars): Intro 8 (the figure alone); A 16 (+ bass cycle, + light drums: `k` on beat 1, `h` on 2 and 3); B 16 (+ shimmer playing LINE_A, + wall); C 16 (+ power chords, + fuzz playing LINE_B, full drums: `k` on 1, `s` on 3, `h` eighths, `cr` on bar 1 of each 4); Break 8 (drums and power chords out; bells, bass, shimmer only); D 16 (everything; fuzz plays LINE_A an octave up, shimmer plays LINE_B); E 16 (as C, with a `rampHits` snare roll in the last bar); Outro 8 (the figure alone with `vol@` fading on its track), then 1 final bar: a `G` power chord, bass `G`, and `k` + `cr`, held.

### Registration and docs

14. In `tools/arranger/about.mjs`, add six entries to `ABOUT` (keep the existing entries unchanged):
    - `'the-first-noel'`: "A traditional English carol, first printed in 1823. Nowell, from the French Noël, is an old word for Christmas, and the carol tells of the shepherds and the star."
    - `'o-holy-night'`: "Adolphe Adam set Placide Cappeau's poem Minuit, chrétiens in 1847 for Christmas Eve in the French town of Roquemaure. John Sullivan Dwight wrote the English words in 1855."
    - `'o-come-o-come-emmanuel'`: "The words come from the O Antiphons, sung in the last days of Advent since the Middle Ages. John Mason Neale translated them in 1851, and Thomas Helmore published this tune, Veni Emmanuel, the same year from a 15th-century French source."
    - `'o-little-town-of-bethlehem'`: "Phillips Brooks wrote the words in 1868 after visiting Bethlehem. This is the English folk tune Forest Green, which Ralph Vaughan Williams collected in Surrey and paired with the words in 1906."
    - `'away-in-a-manger'`: "The words first appeared in an American collection in 1885. This tune, Cradle Song, is by William J. Kirkpatrick (1895) and is the one sung in Britain; in the United States the words are usually sung to James R. Murray's tune."
    - `'carol-of-the-bells'`: "Mykola Leontovych wrote Shchedryk in 1916 from a Ukrainian New Year's chant in which a swallow promises a family a good year. Its four-note figure never stops. This arrangement uses only Leontovych's tune."
15. In `tests/drift.test.ts`, add the six script paths to the list, after `'tools/arranger/the-holly-and-the-ivy.mjs',`.
16. In `README.md`, in the carols list under "## Songs" (alphabetical order), add:
    - `- **Away in a Manger** (William J. Kirkpatrick, 1895). Studio.`
    - `- **Carol of the Bells** (Mykola Leontovych, 1916). Alt rock.`
    - `- **O Come, O Come, Emmanuel** (traditional, tune Veni Emmanuel). Ambient.`
    - `- **O Holy Night** (Adolphe Adam, 1847). Cinematic.`
    - `- **O Little Town of Bethlehem** (traditional English tune Forest Green). Lo-fi.`
    - `- **The First Noel** (traditional English). Orchestral.`
17. In `tools/README.md`, after the paragraph that mentions `the-holly-and-the-ivy.mjs`, add one sentence per new script saying what its arrangement is (style and lineup), in the same style as that paragraph.
18. Run the Acceptance commands and write `.handoff/report.md`, including the `check:songs` report line for each song and every `# ok` line you added.

## Acceptance

- `for s in the-first-noel o-holy-night o-come-o-come-emmanuel o-little-town-of-bethlehem away-in-a-manger carol-of-the-bells; do node tools/arranger/$s.mjs || echo FAIL $s; done` prints six `wrote ...` lines and no `FAIL`.
- `for s in the-first-noel o-holy-night o-come-o-come-emmanuel o-little-town-of-bethlehem away-in-a-manger carol-of-the-bells; do SONG=$s CHECK_DETAIL=1 npm run -s check:songs 2>&1 | grep "\.song"; done` prints six lines, each with `0 clashes` and a length from `2:20` to `3:00`.
- `npm test` exits 0 (this includes the drift test, every song parsing, every carol having a backdrop, and the generator copy check).
- `npm run typecheck` exits 0.
- `npm run build` exits 0.
- `git status --porcelain` lists only the files in **Files to touch** (plus `.handoff/`).

## Parallel work

None — do it sequentially.

## Constraints

- Do not commit, push, or switch branches.
- Do not touch files outside **Files to touch** except `.handoff/report.md`.
- Do not edit any existing song in `src/songs/`, `tools/arranger/lib.mjs`, `tools/arranger/arranger.mjs`, `tools/arranger/songs.mjs`, anything in `src/` other than the six new song files, `public/`, `vite.config.ts`, or `.github/`.
- Write the six `.song` files only by running their scripts; never edit a generated song by hand.
- Do not start a dev server or open a browser. Do not run `npm run balance` or `npm run song-levels` (they need a browser; the owner runs them).
- Melody bars are fixed: never change a note, octave or rhythm in them.
- 2-space indents, LF line endings, single quotes, matching the existing scripts.

## Out of scope

- Loudness levels (`src/song-levels.ts`), the balance check, backdrops, Holiday Radio code, and any other song.

## If blocked

If a step cannot be done as written (a clash that can't be fixed without changing the melody, a song that can't reach 2:20 with the given sections, a missing lib export), stop work on that song, leave the others done, and write in `.handoff/report.md` which song, what failed, the exact checker output, and what you would need.
