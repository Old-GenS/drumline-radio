## Goal

Write a composition review of the 13 carols built from recipes in `tools/arranger/songs.mjs`, as one
new Markdown file, `plans/carol-composition-review.md`. The review checks each recipe's melody and
chords against the standard public-domain version of the carol and lists weaknesses in how the
arranger turns it into a song. It is a report only: no song, recipe, or tool changes.

The 13 carols (recipe `file:` names in `tools/arranger/songs.mjs`, under `// ---- Carols ----`):
jingle-bells, deck-the-halls, joy-to-the-world, god-rest-ye, hark-the-herald, good-king-wenceslas,
we-wish-you, o-christmas-tree, silent-night, o-come-all-ye-faithful, angels-we-have-heard-on-high,
the-holly-and-the-ivy, in-the-bleak-midwinter. Greensleeves is not one of them (it has its own script).

## Files to touch

- `plans/carol-composition-review.md` (new; the only file you create)
- `.handoff/report.md` (your run report)

## Steps

1. Read `tools/arranger/songs.mjs` (the recipes: `melody` is one string per bar, `chords` one string
   per bar with a space between chords when a bar has two, plus `pickup`, `link`, `final`,
   `finalChord`, `keyUp`, `passes`, `intro`, `bass`, `drums`, `parts`, `insts`). Read
   `tools/arranger/arranger.mjs` function `arrange()` to see how a recipe becomes a song: the
   harmony track is the melody transposed an octave (passes 2 and later only); the arp is a fixed
   up-down chord arpeggio; every song is intro, the tune `passes` times, the last pass up `keyUp`
   semitones, then one ending bar.
2. Read `docs/composing.md` and `docs/song-format.md` for the note syntax (`G4/4.` is a dotted
   quarter, `r` a rest, `~` a tie).
3. For each of the 13 carols, compare the recipe's melody, bar by bar, with the standard version of
   the tune as printed in common English-language hymnals and carol books (for the key the recipe
   is in; the header `key:` line is in the `head(...)` call). Use your own knowledge of the tune; you
   have no web access. Classify every difference as:
   - **wrong**: a note, rhythm, or bar that is not in any common version;
   - **variant**: a known alternative reading (name the version, e.g. "the American 'Jingle Bells'
     verse");
   - **simplified**: a deliberate rhythmic or melodic simplification;
   - **unsure**: you are not certain of the standard reading.
   Check also: the pickup (anacrusis), bar count against the tune's phrase structure, and whether
   the time signature and tempo suit the tune.
4. For each carol, check the `chords` array: for every bar, does the chord fit the melody notes on
   its strong beats, and does it match the usual hymnal harmony (name the usual chord where it
   differs)? Run `CHECK_DETAIL=1 SONG=<id> npm run check:songs` and include each listed clash with
   its time, track, notes, and whether the cause is a wrong chord, a passing note, or a melody error.
5. For each carol, list arrangement weaknesses that come from the recipe or the `arrange()`
   template, concretely and with bar numbers where they apply. At least consider: harmony that only
   doubles the tune at the octave; the arp pattern against the tune's rhythm; the form (repeats,
   key change, intro and ending fitting the carol); the bass line and drum groove choice for the
   style named in `style:`; and verse/chorus shape that `arrangeForm()` in `arranger.mjs` could
   give. Suggest a fix for each, in one line, without writing notes into any song.
6. Write `plans/carol-composition-review.md` with this layout:
   - `# Carol composition review` and a one-paragraph summary naming the carols with **wrong**
     notes or chords, most serious first.
   - One `## <Carol title>` section per carol, in the order listed in Goal, each with three
     subsections: `### Melody` (a table: bar | recipe | standard | class | note; write "No
     differences found." if none), `### Chords` (a table: bar | recipe chord | usual chord |
     comment, plus the clash list), and `### Arrangement` (a bulleted list of weaknesses and
     one-line fixes).
   - A final `## Priorities` section: a numbered list of the changes most worth making across all
     13 carols, most valuable first.
   Bar numbers are recipe bar indices counted from 1 (bar 1 is the first string in `melody`).
7. Write `.handoff/report.md`.

## Acceptance

- `git status --porcelain -uall -- . ":(exclude).handoff"` prints exactly one line: `?? plans/carol-composition-review.md`
- `git diff --quiet` exits 0 (no tracked file changed)
- `grep -c '^## ' plans/carol-composition-review.md` prints `14` (13 carols plus Priorities)
- `grep -c '^### Melody' plans/carol-composition-review.md` prints `13`
- `npm test` exits 0

## Parallel work

None — do it sequentially.

## Constraints

- Do not commit, push, or switch branches.
- Do not touch files outside **Files to touch** except `.handoff/report.md`.
- Do not change any `.song` file, `tools/arranger/songs.mjs`, `tools/arranger/arranger.mjs`, or
  `src/song-levels.ts`. Do not run `node tools/arranger/songs.mjs` with the default output folder
  (it rewrites `src/songs`).
- Do not run `npm run balance` or `npm run song-levels` (they open a browser and take minutes).
- Do not add any copyrighted music: compare only with public-domain versions of these tunes.
- Write plain Markdown in UTF-8 with LF line endings.

## Out of scope

- Editing songs, recipes, the arranger, docs other than the new review file, or Toneweft.
- Greensleeves and every non-carol song.
- Sound, instruments, volumes, and pans (already done).

## If blocked

If a recipe cannot be matched to a tune you know, write the section with every melody row marked
**unsure** and say so in the summary. If an Acceptance command fails for a reason outside the new
file, stop and describe it in `.handoff/report.md`.
