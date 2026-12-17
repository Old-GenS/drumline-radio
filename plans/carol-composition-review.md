# Carol composition review

> **Status (2026-12-16), checked by hand after this review was written:**
> - **Fixed:** O Come, All Ye Faithful now has F♯ in bars 5–7, 12–13 and 18, and the chords in bars 7, 12, 14 and 18 are fixed (bar 18 is D7). In the Bleak Midwinter's bar 4 chord is now C. Both songs now carry their pickup into passes 2 and 3 (`link`).
> - **False alarms, left unchanged:** Jingle Bells (bars 1–16 are the verse, "Dashing through the snow", whose low G4/A4/B4 are correct), Hark! The Herald (bar 4 ends on B, as standard), and O Christmas Tree (the F♯ in bars 3 and 7 is standard).
> - **Doubtful, left unchanged:** Deck the Halls bar 11 and We Wish You bar 14 match the usual versions.
> - The arrangement findings below are about the shared template (octave-doubling harmony, three passes with no form, fast arps, one ending for every song). An `arrangeForm()` recipe was tried for We Wish You and sounded almost the same as before, so every carol is getting its own script instead, about 2:30 long with its own instruments per verse, an interlude and a written ending. Done: O Come, We Wish You, Jingle Bells, Silent Night, Deck the Halls, God Rest Ye (which also gets back its opening pickup, "God"), Hark the Herald, and In the Bleak Midwinter (bars 2 and 6 now match bar 14's "G F" half notes, since lines 1 and 4 share their words).

A composition review of the 13 carols built from recipes in `tools/arranger/songs.mjs`, comparing each recipe's melody and chords with the standard public-domain carol and listing the weaknesses that come from the recipe and the `arrange()` template. The carols with **wrong** melody notes or chords, most serious first, are: **O Come, All Ye Faithful** (F natural instead of F# in bars 5–7, 12–13 and 18, and an F-major chord in bar 18 where the tune is in G major), **Jingle Bells** (the chorus's G4/A4/B4 notes are an octave below the rest of the chorus in bars 1–6 and 9–13), **Deck the Halls** (F# in bar 11 where the tune has F), **Hark! The Herald Angels Sing** (bar 4 ends on B instead of G), **O Christmas Tree** (F# in bars 3 and 7), **We Wish You a Merry Christmas** (bar 14 drops the second D an octave too soon), and **In the Bleak Midwinter** (bar 4 is harmonized with Dm under a held G). The Holly and the Ivy has one unverified rhythm difference between its two strains. No melody or chord errors were found in Joy to the World, God Rest Ye Merry Gentlemen, Good King Wenceslas, Silent Night, or Angels We Have Heard on High.

## Jingle Bells

### Melody

The verse (bars 17–32) matches the common tune. The chorus mixes octaves: its high notes are in the C5–C6 octave (E5 D5 C5, F5 E5 D5, G5), while the sol/la/ti notes that belong in that same octave are written an octave low as G4, A4 and B4. In the lower octave the standard motif is descending sol–mi–re–do; the recipe's G4–E5–D5–C5 is an upward sixth.

| Bar | Recipe | Standard | Class | Note |
| --- | --- | --- | --- | --- |
| 1, 3, 9, 11 | G4/4 E5/4 D5/4 C5/4 | G5/4 E5/4 D5/4 C5/4 | wrong | First G an octave low; breaks the descending sol–mi–re–do motif. |
| 2, 10 | G4/2. G4/8 G4/8 | G5/2. G5/8 G5/8 | wrong | All three Gs an octave low relative to the surrounding C5–G5 octave. |
| 4, 12 | A4/1 (bar 12: A4/2. A4/4) | A5/1 (bar 12: A5/2. A5/4) | wrong | A is a step above G5 in the standard; written A4 it drops below C5. |
| 5, 13 | A4/4 F5/4 E5/4 D5/4 | A5/4 F5/4 E5/4 D5/4 | wrong | A4 is an octave below the following F5–E5–D5; standard la–fa–mi–re descends in one octave. |
| 6 | B4/1 | B5/1 | wrong | Ti belongs in the same octave as A5 and G5; B4 is an octave low. |

No pickup; 32 bars match the usual 16-bar chorus plus 16-bar verse; 4/4 and tempo 132 suit the swung sleigh-ride reading. Bars 2/10 and 21/29 use slightly different note values from some hymnals, but the pitches are standard (rhythmic simplification).

### Chords

| Bar | Recipe chord | Usual chord | Comment |
| --- | --- | --- | --- |
| 1–32 | as written | same | Every chord fits the melody's strong beats and matches the usual progression (C–F–Dm–G–G7 in the chorus, C–F–C–D7–G7 in the verse). The passing F in bars 22 and 30 over C is a melodic 4–3/appoggiatura colour, not a chord error. |

**Clashes:** The checker lists 10 clashes, all from the melody's passing F in bar 22 and bar 30 (and its harmony doubling in passes 2–3), over the pad third of C major (E3; F#3 after the pass-3 transpose). Chord C is the usual chord; the cause is a passing note/appoggiatura in the verse melody, doubled by the octave harmony track.

- 41.8s melody F5 (0.45s) over pad E3 — bar 22, pass 1; passing/appoggiatura 4–3 over C (chord usual).
- 56.4s melody F5 (0.45s) over pad E3 — bar 30, pass 1; same passing/appoggiatura over C.
- 100.0s melody F5 and harmony F6 (0.45s) over pad E3 — bar 22, pass 2; passing note, doubled by octave harmony.
- 114.5s melody F5 and harmony F6 (0.45s) over pad E3 — bar 30, pass 2; passing note, doubled.
- 158.2s melody G5 and harmony G6 (0.45s) over pad F#3 — bar 22 transposed up a step in pass 3; passing/appoggiatura over D.
- 172.7s melody G5 and harmony G6 (0.45s) over pad F#3 — bar 30 transposed in pass 3; passing/appoggiatura over D.

### Arrangement

- **Form:** the 32-bar recipe is chorus (1–16) followed by verse (17–32), so every pass ends on the verse cadence (C5/1 at bar 32); the chorus hook never closes a pass, even though the song is titled for it. Fix: split into chorus and verse sections with `arrangeForm()` and use a chorus final cadence.
- **Intro tease:** `tease: [16, 17]` previews recipe bars 17–18 (the verse's repeated E5 E5 E5), not the chorus hook promised by the heading. Fix: tease bars 1–2 (`[0, 1]`) instead.
- **Harmony:** passes 2–3 only double the tune an octave (and double the F passing clashes in bars 22 and 30). Fix: use a real counter-line or third/sixth harmony (`harm: 'counter'` in `arrangeForm()`).
- **Arp:** the Studio default `arpUnit` is 240 (sixteenths), so the fixed up-down C–E–G–C′ arpeggio runs continuously in passes 2–3 against the shuffle groove and the dotted rhythm of bars 2/10. Fix: `arpUnit: 480` (eighths) or turn the arp off in the verse.
- **Bass and drums:** `root5` alternates C3 and G2 with no low C2 root, and the `shuffle` groove plus 16th arp crowds the texture. Fix: use `octave8`/`walk` or keep `shuffle` with an eighth-note arp.
- **Intro and ending:** the 2-bar tease has no bass or drums, and the ending is one held chord with the template's crash and kick after bar 32. Fix: give the intro pad/bass support and end with the chorus cadence or a short ritard.

## Deck the Halls

### Melody

| Bar | Recipe | Standard | Class | Note |
| --- | --- | --- | --- | --- |
| 11 | E5/8 F#5/8 G5/4 A5/8 B5/8 C6/4 | E5/8 F5/8 G5/4 A5/8 B5/8 C6/4 | wrong | F# is not part of the C-major tune (it is the raised fourth against G); standard rises E–F–G. |

No pickup (the tune starts on the downbeat "Deck"); 16 bars match the standard AABA phrase structure; 4/4 and tempo 120 suit the dance.

### Chords

| Bar | Recipe chord | Usual chord | Comment |
| --- | --- | --- | --- |
| 1–16 | as written | same | All chords fit the melody's strong beats and the usual hymnal progression (C, G7, F cadences); in bar 11 the C6 on beat 4 is a 4–3 suspension over G resolving to B in bar 12. |

**Clashes:** 5 clashes, all the C6 (D6 after the pass-3 transpose) on beat 4 of bar 11 over the pad third of G (A after transpose), a 4–3 suspension/passing note in the melody; chord G is usual, but the octave harmony doubles the suspension in passes 2–3.

- 25.5s melody C6 (0.50s) over pad B3 — bar 11, pass 1; suspension/passing note over G.
- 57.5s melody C6 and harmony C7 (0.50s) over pad B3 — bar 11, pass 2; suspension doubled by the octave harmony.
- 89.5s melody D6 and harmony D5 (0.50s) over pad C#4 — bar 11 transposed up a step in pass 3; suspension doubled (harmony drops an octave because D6+12 would exceed the range).

### Arrangement

- **Harmony:** passes 2–3 only double the tune an octave (strings) and add nothing independent; they also double the bar-11 C6 suspension. Fix: use `harm: 'counter'` or write an inner harmony line.
- **Arp:** with Orchestral's 480-tick unit, the glockenspiel plays a continuous fixed up-down chord arpeggio in passes 2–3, which blurs the dotted "fa-la-la" rhythms (bars 1, 3, 5, 7, 9, 10, 13, 15). Fix: reserve the glockenspiel for the fa-la-la cadences or use `arp: 'off'`/a shaped arp.
- **Form:** three identical 16-bar passes, the last up a whole step, with no breakdown or dynamic shaping; `intro.tease: [2, 3]` previews only the two-bar cadence. Fix: use `arrangeForm()` sections A–B–A with levels, a fuller 4-bar intro, and the key change on a final A section.
- **Bass:** `syncop` (dotted quarter, eighth, rest, fifth) puts a rest on beat 3 of every bar, working against the steady 4/4 dance pulse. Fix: `root5` or `oompah` for a firm beat.
- **Drums and ending:** the `orch` groove is only a kick on beat 1 (half note) in the first pass and kick beats in the later passes, with no fill before the key change; the ending is one held chord with the template crash. Fix: use `arrangeForm()` drum fills and a written final cadence.

## Joy to the World

### Melody

No differences found. The descending scale and dotted rhythms (bars 1–4), the rising sequence (bars 5–8), the "Let every heart" sequence (bars 9–10), and the repeated-note "And heaven and nature sing" phrases (bars 11–19) match the common ANTIOCH reading. No pickup; 19 bars match the phrase structure; 4/4 and tempo 100 suit the broad descending scale (a little steady; a ritard would help the last bars).

### Chords

| Bar | Recipe chord | Usual chord | Comment |
| --- | --- | --- | --- |
| 1–19 | as written | same | Every bar fits the strong beats and the usual harmonization; the split chords in bars 1, 3, 8, 10, 16, 17 and 18 follow the melody across the bar. |

**Clashes:** The checker lists 8 clashes, all a G4 (G5 in harmony; Ab4/Ab5 in pass 3) eighth or quarter passing between A and F# over a D (E-flat after transpose) chord; the cause is a passing/neighbour note, not a wrong chord or melody error.

- 20.1s melody G4 (0.30s) over pad F#3 — bar 9, the G passing between A and F# over D.
- 24.9s melody G4 (0.30s) over pad F#3 — bar 11, same passing note.
- 30.6s melody G4 (0.30s) over pad F#3 — bar 13, same passing note.
- 39.3s melody G4 (0.30s) over pad F#3 — bar 17, same passing note over the D half of the bar.
- 74.1s melody G4 and harmony G5 (0.30s) over pad F#3 — bar 12, the G neighbour after the repeated F#s, doubled by harmony.
- 119.7s melody Ab4 and harmony Ab5 (0.30s) over pad G3 — bar 12 transposed up a step in pass 3.

### Arrangement

- **Form:** the song starts immediately with no intro and repeats the whole 19-bar tune three times, the last up a semitone, with no breakdown or contrast. Fix: use `arrangeForm()` with a pad/brass intro and section levels (e.g., bars 1–8 solo, 9–19 fuller).
- **Harmony:** passes 2–3 only double the tune an octave and also double the passing G clashes. Fix: add a counter-line or third below (`harm: 'counter'`).
- **Arp:** Orchestral's 480-tick unit gives a continuous fixed up-down glockenspiel arpeggio through the repeated eighth-note bars 12–14 and the held chords. Fix: `arpUnit: 960` or `arp: 'off'`/`broken` so the arp does not fight the scale.
- **Bass:** `held` gives one root per bar, static under a melody that moves in half/quarter notes. Fix: `walk` or `root5` in fuller passes, or a simple root–fifth pulse.
- **Drums and ending:** the `orch` groove is sparse (kick on beat 1 in pass 1, quarter kicks later) with no timpani roll or fill; the ending is one held chord with the template crash. Fix: add `arrangeForm()` fills and a written cadence/ritard.

## God Rest Ye Merry Gentlemen

### Melody

No differences found. The 19 bars match the standard E-minor tune: the repeated opening (bars 1–4 and 5–8), the middle rise (bars 9–12), the refrain cadence (bars 13–15), and the closing sequence (bars 16–19). No pickup; 4/4 is the usual meter and tempo 126 is brisk but workable (some hymnals take it closer to 100–110).

### Chords

| Bar | Recipe chord | Usual chord | Comment |
| --- | --- | --- | --- |
| 1–19 | as written | same | All chords fit the strong beats and the usual minor-key harmony; the split `Em D` in bars 2 and 6 and the B7–Em cadence in bars 18–19 are standard. |

**Clashes:** The checker lists 30 clashes (6 per pass, with harmony doubling in passes 2–3) at bars 4, 12, 13, 16, 17 and 18. All are passing notes between chord tones, not wrong chords or melody errors: E over B major's D# (bar 4 anticipation into the next Em), G over D's F# (bars 12 and 16, A–G–A), C over G's B (bars 13 and 17, B–C–B/D), and G over B7's F# (bar 18, A–G–F#).

- 14.8s melody E4 (0.48s) over pad D#4 (printed Eb4) — bar 4 beat 4, anticipation into Em over B.
- 29.5s melody G4 (0.48s) over pad F#3 — bar 12 beat 3, passing A–G–A over D.
- 31.4s melody C5 (0.48s) over pad B3 — bar 13 beat 3, passing B–C–B over G.
- 37.1s melody G4 (0.48s) over pad F#3 — bar 16 beat 3, passing A–G–A over D.
- 38.6s melody C5 (0.48s) over pad B3 — bar 17 beat 2, passing B–C–D over G.
- 41.0s melody G4 (0.48s) over pad F#4 — bar 18 beat 3, passing A–G–F# over B7.
- 51.0s melody E4 and harmony E5 (0.48s) over pad D#4 — bar 4, pass 2; passing note doubled.
- 65.7s melody G4 and harmony G5 (0.48s) over pad F#3 — bar 12, pass 2; passing note doubled.
- 67.6s melody C5 and harmony C6 (0.48s) over pad B3 — bar 13, pass 2; passing note doubled.
- 73.3s melody G4 and harmony G5 (0.48s) over pad F#3 — bar 16, pass 2; passing note doubled.
- 74.8s melody C5 and harmony C6 (0.48s) over pad B3 — bar 17, pass 2; passing note doubled.
- 77.1s melody G4 and harmony G5 (0.48s) over pad F#4 — bar 18, pass 2; passing note doubled.
- 87.1s melody E4 and harmony E5 (0.48s) over pad D#4 — bar 4, pass 3; passing note doubled.
- 101.9s melody G4 and harmony G5 (0.48s) over pad F#3 — bar 12, pass 3; passing note doubled.
- 103.8s melody C5 and harmony C6 (0.48s) over pad B3 — bar 13, pass 3; passing note doubled.
- 109.5s melody G4 and harmony G5 (0.48s) over pad F#3 — bar 16, pass 3; passing note doubled.
- 111.0s melody C5 and harmony C6 (0.48s) over pad B3 — bar 17, pass 3; passing note doubled.
- 113.3s melody G4 and harmony G5 (0.48s) over pad F#4 — bar 18, pass 3; passing note doubled.

### Arrangement

- **Form:** `keyUp: 0` with three passes means all three passes are in E minor with only the arp/harmony entry and busier drums marking the change; there is no breakdown or final lift. Fix: either `keyUp: 2` for the last pass or use `arrangeForm()` for verse/refrain sections with a breakdown.
- **Harmony:** passes 2–3 only double the tune an octave, which doubles every passing clash listed above. Fix: use a counter-line (`harm: 'counter'`) or leave the harmony off in some phrases.
- **Arp:** Orchestral's 480-tick unit gives a continuous straight eighth-note pizzicato up-down arpeggio in passes 2–3, with no relation to the carol's lilt. Fix: `arpUnit: 960` or `arp: 'off'`/`broken`.
- **Intro:** the 4-bar `bassriff` plays only `offbeat8` bass (pad and arp are rests), with drums joining at bar 3; four bars of offbeat bass alone do not establish the minor key. Fix: add a low pad or tease the opening phrase.
- **Bass and drums:** `offbeat8` puts the bass only on offbeats, and the `orch` groove has just a kick pattern with no snare/timpani weight. Fix: `root5`/`held` or a stronger orchestral percussion part.
- **Ending:** one held Em bar follows the whole-note E4 in bar 19 with the template crash and kick, and there is no tempo ramp. Fix: add a short ritard and a written final cadence.

## Hark! The Herald Angels Sing

### Melody

| Bar | Recipe | Standard | Class | Note |
| --- | --- | --- | --- | --- |
| 4 | B4/4 A4/4 B4/2 | B4/4 A4/4 G4/2 | wrong | "Glory to the newborn King" resolves to the tonic G; the recipe leaves the phrase on the third B. |

No pickup; 20 bars match the five four-bar couplets of the tune; 4/4 and tempo 108 suit it.

### Chords

| Bar | Recipe chord | Usual chord | Comment |
| --- | --- | --- | --- |
| 4 | G | G | G is right once the melody resolves to G; as written it holds the third B. |
| 1–20 | as written | same | Every other chord fits the strong beats and the usual harmony, including the C–Am–D7–G and C–Am–D7 cadences (bars 13–20). |

**Clashes:** 0 clashes reported.

### Arrangement

- **Form:** three identical 20-bar passes with `keyUp: 1` on the last; no verse/refrain weighting or breakdown (the tune's five couplets could be shaped). Fix: use `arrangeForm()` with sections and levels, holding the final key change for a full last stanza.
- **Harmony:** passes 2–3 only double the tune an octave, with no independent part. Fix: add a counter-line or inner harmony (`harm: 'counter'`).
- **Intro:** `tease: [0, 1]` previews only the first two bars on the glockenspiel arp over the pad, with no bass or drums. Fix: tease the whole first phrase or add a vamp/light percussion.
- **Arp:** the Orchestral eighth-note up-down glockenspiel arpeggio runs through the dotted rhythms of bars 1, 3, 13, 15, 17 and 19 in passes 2–3. Fix: `arpUnit: 960` or reserve the arp for phrase ends.
- **Bass and drums:** `walk` plays a root–third–fifth–sixth quarter-note figure in every bar of a chorale; the `orch` groove is a sparse kick pattern with the template crash on pass starts and ending. Fix: use `held`/`root5` bass and add `arrangeForm()` fills or timpani at cadences.
- **Ending:** one held G bar follows bar 20's final G4/2, with no ritard. Fix: add a tempo ramp and a written ending.

## Good King Wenceslas

### Melody

No differences found. The 17 bars match the standard tune: the two identical four-bar openings (bars 1–4 and 5–8), the raised second strain (bars 9–12), and the final strain (bars 13–17, ending with the C5–G4 cadence). No pickup; 4/4 and tempo 116 suit the march.

### Chords

| Bar | Recipe chord | Usual chord | Comment |
| --- | --- | --- | --- |
| 1–17 | as written | same | All chords fit the strong beats and the usual harmonization; the `C D` and `G D` split bars follow the melody, and the final `G C` bar leads to G. |

**Clashes:** 10 clashes, all the C5 quarter on beat 2 of bars 9 and 15 (D5 after the pass-3 transpose) over the B3 pad third (C#4 after transpose) of the G (A) chord. The cause is a passing note D–C–B (E–D–C after transpose) in the melody, not a wrong chord; chord G (A) is usual. Harmony doubles the note in passes 2–3.

- 21.2s melody C5 (0.52s) over pad B3 — bar 9 beat 2, pass 1; passing note over G.
- 33.6s melody C5 (0.52s) over pad B3 — bar 15 beat 2, pass 1; passing note over G.
- 56.4s melody C5 and harmony C6 (0.52s) over pad B3 — bar 9, pass 2; passing note doubled.
- 68.8s melody C5 and harmony C6 (0.52s) over pad B3 — bar 15, pass 2; passing note doubled.
- 91.6s melody D5 and harmony D6 (0.52s) over pad C#4 — bar 9 transposed up a step, pass 3; passing note doubled over A.
- 104.0s melody D5 and harmony D6 (0.52s) over pad C#4 — bar 15 transposed, pass 3; passing note doubled over A.

### Arrangement

- **Form:** the odd 17-bar tune is played three times, last up a step, with no section shape or breakdown. Fix: use `arrangeForm()` with A (1–8), B (9–12), C (13–17) sections and levels; the A sections can repeat lightly.
- **Harmony:** passes 2–3 only double the tune an octave and double the passing clashes in bars 9 and 15. Fix: use a counter-line or independent inner part.
- **Arp:** `arpUnit: 480` gives a continuous harp eighth-note up-down arpeggio against a quarter-note march in passes 2–3. Fix: `arpUnit: 960` or `arp: 'broken'`/`off`, or use the harp only on cadences.
- **Bass:** `syncop` (dotted quarter, eighth, rest, fifth) is a pop syncopation, not a march bass. Fix: `oompah` or `root5` with roots on beats 1 and 3.
- **Intro:** the 2-bar `bassriff` uses only the last two bars' chords (16–17) with bass and drums, no pad or melody. Fix: use bars 1–2 or a tease of the opening.
- **Drums and ending:** the `march` groove's second level has busy sixteenth snare figures but no fill into the key change; the ending is one held chord with the template crash and no ritard. Fix: add `arrangeForm()` fills and a short final ritard/cadence.

## We Wish You a Merry Christmas

### Melody

| Bar | Recipe | Standard | Class | Note |
| --- | --- | --- | --- | --- |
| 14 | D5/4 D4/4 D4/8 D4/8 | D5/4 D5/4 D4/8 D4/8 | wrong | The octave drop belongs on "and a", not on the second syllable of "Christmas"; the second D should stay D5. |

The pickup D4 on beat 3 is the standard anacrusis (written in the intro's last bar); 16 bars cover the two eight-bar strains; 3/4 and tempo 150 suit the lively waltz (fast but idiomatic).

### Chords

| Bar | Recipe chord | Usual chord | Comment |
| --- | --- | --- | --- |
| 1–16 | as written | same | All chords fit the strong beats and the usual harmonization, including A7 (bar 3), B7 (bar 5), the `C D` split bars 7 and 15, and the final G. |

**Clashes:** 0 clashes reported.

### Arrangement

- **Form:** each pass plays chorus (1–8) then verse (9–16), ending on the verse's G4/2. (bar 16) and only using the link `G4/2 D4/4` to restore the pickup between passes; the final pass drops the pickup with `final: 'G4/2.'`. Fix: use `arrangeForm()` with chorus/verse sections, e.g. chorus–verse–chorus, and keep the pickup in each link.
- **Harmony:** passes 2–3 only double the tune an octave (music box), with no independent line. Fix: add a counter-line or let the music box answer rather than double.
- **Arp:** `arpUnit: 480` gives six straight eighth notes per 3/4 bar in a fixed up-down pattern, blurring the waltz's 3+3 grouping. Fix: `arpUnit: 960` or a waltz-aware arp pattern.
- **Bass:** `waltz` gives root on beat 1, rest on beat 2, fifth on beat 3, good for 3/4; in the split bars 7 and 15 each half-bar chord gets a held root instead of the waltz pulse. Fix: keep the waltz rhythm through the split bars.
- **Drums and intro:** the `waltz` groove's second level hits snare on beats 2 and 3 every bar at 150 BPM, and the 2-bar drum intro (with the pickup on its last beat) establishes no key. Fix: keep a lighter rim/hat pattern and add a pad or vamp intro.
- **Ending:** after the pass-3 final G4/2. the ending adds one held G (A after transpose) bar with the template crash and kick; there is no ramp. Fix: add a short ritard and a written cadence.

## O Christmas Tree

### Melody

| Bar | Recipe | Standard | Class | Note |
| --- | --- | --- | --- | --- |
| 3, 7 | A4/8 B4/8 C5/4 F#4/4 | A4/8 B4/8 C5/4 A4/4 | wrong | F# is a tritone below C5 and not in the G-major tune; the standard phrase falls back to A (some versions rise to D5 instead). |

Pickup D4 on beat 3 matches the anacrusis; 16 bars match the AABA strain; 3/4 and tempo 92 suit the gentle waltz.

### Chords

| Bar | Recipe chord | Usual chord | Comment |
| --- | --- | --- | --- |
| 3, 7 | D7 | D7 | D7 is usual and fits the standard A4 (fifth) or D5 (root), but not F# (the chord's third was used to justify the wrong melody note). |
| 1–16 | as written | same | Every other bar fits the strong beats and usual harmony; `G C` in bar 9 follows D5–B4 into E5–D5, and bar 12's C5 is a 4–3 suspension over G. |

**Clashes:** 5 clashes, all the C5 eighth on beat 1 of bar 12 over the B3 pad third of G (C6 doubles in the harmony). Cause: passing/suspension 4–3 (C–B–B) in the melody; chord G is usual.

- 25.4s melody C5 (0.33s) over pad B3 — bar 12 beat 1, pass 1; passing/suspension over G.
- 56.7s melody C5 and harmony C6 (0.33s) over pad B3 — bar 12, pass 2; suspension doubled.
- 88.0s melody C5 and harmony C6 (0.33s) over pad B3 — bar 12, pass 3; same key, suspension doubled.

### Arrangement

- **Roles and harmony:** the recipe sets `parts: { lead: 'counter', harm: 'lead' }`, so the tune track is labelled a counter-line and the harmony track a lead, yet the harmony track is still only the tune doubled an octave in passes 2–3. Fix: keep the tune on the lead role and either remove the doubling or write a real counter-line (`harm: 'counter'`).
- **Form:** `keyUp: 0` with three passes means passes 2 and 3 have the same texture and level except for the last-four-bar tempo ramp; the AABA tune is simply repeated. Fix: use `arrangeForm()` with light/full verses, a breakdown for the B strain, and a distinct last pass.
- **Arp:** the Orchestral eighth-note glockenspiel up-down arpeggio runs through the 3/4 dotted rhythms of bars 1, 2, 5, 6, 13 and 14. Fix: `arpUnit: 960` or `arp: 'off'`/`broken`, using the arp mainly on the B strain.
- **Bass and drums:** `waltz` bass is appropriate in 3/4; the `orch` groove is just a kick on beat 1 (half note) in pass 1 and light kicks later, with the template crash on pass starts and ending. Fix: add `arrangeForm()` fills and a more consistent waltz pulse.
- **Intro:** the 2-bar `pad` intro has only the held pad (pickup D on its last beat), no bass or rhythm. Fix: use a vamp or tease the opening on the arp.
- **Ending:** bar 16 is replaced by `link`/`final` and the ending adds one held chord with crash and kick; no written ritard beyond the recipe's ramp. Fix: add a final cadence and slow the ending.

## Silent Night

### Melody

| Bar | Recipe | Standard | Class | Note |
| --- | --- | --- | --- | --- |
| 24 | C4/2. | C4/2. tied/held as the final tonic | simplified | The final tonic is re-articulated as a second whole-bar C4 instead of being sustained from bar 23; minor. |

Otherwise the 24 bars match the standard melody (phrases 1–6, including the F5–D5–B4 in bar 18 and the C5–G4–E4 / G4–F4–D4 cadence). No pickup; 6/8 and tempo 78 suit the lullaby (the recipe's ramp to 60 helps the ending).

### Chords

| Bar | Recipe chord | Usual chord | Comment |
| --- | --- | --- | --- |
| 1–24 | as written | same | Every chord fits the strong beats and the usual harmonization (C, G, F, G7 at bars 17–22); the F bass movement at bars 9–10 and 13–14 and G7 at bar 18 are standard. |

**Clashes:** 0 clashes reported.

### Arrangement

- **Form:** `passes: 2` with `keyUp: 0`: the first pass is light and the second adds the octave harmony, harp arp and busier drums for all 24 bars; there is no further shape in a six-phrase lullaby. Fix: use `arrangeForm()` to shape the phrases (e.g., phrases 1–2 light, 3–4 with arp, 5–6 fuller) or add a breakdown.
- **Harmony:** the second pass only doubles the tune an octave (music box), with no independent part. Fix: let the music box answer or use a counter-line in the last phrases.
- **Arp:** the Studio default `arpUnit` of 240 gives twelve straight sixteenth notes per 6/8 bar on the harp in the second pass, crossing the compound beat and crowding a lullaby. Fix: `arpUnit: 480` (six per bar) or a dotted-quarter arp, or keep the arp only for the last two phrases.
- **Bass:** `held` gives one root per bar and no 6/8 motion. Fix: a soft root–fifth dotted-quarter/half pattern.
- **Drums:** the `ballad` groove's second level (`k/8 h/8 h/8 [s h]/8 h/8 h/8`) adds snare and hats through the whole second verse; the ending adds the template crash and kick. Fix: keep the rim/kick level or use brushes, and drop the crash from the ending.
- **Intro:** the 2-bar `pad` intro has no melody or rhythm; fix: tease the first phrase on the music box or start with the pad swell as is but keep it soft. Bar 24's re-articulated C is noted in the melody table.
- **Pickup/ending:** no pickup is needed; the final F/C bass and held bar are fine, but the ending crash is out of character; fix by removing it or fading with `vol@`.

## O Come, All Ye Faithful

### Melody

The recipe is written in G major but uses F natural throughout the passages that need G major's leading tone F#. The standard Adeste Fideles is diatonic G major here: the descending "O come ye" is G–F#–E, the answer is F#–G–A–B, the cadence is F#–E–D, and the refrain's G–F#–G is a lower-neighbour turn.

| Bar | Recipe | Standard | Class | Note |
| --- | --- | --- | --- | --- |
| 5 | G4/2 F4/4 E4/4 | G4/2 F#4/4 E4/4 | wrong | F natural is the lowered seventh; the standard "O come ye" descends G–F#–E. |
| 6 | F4/4 G4/4 A4/4 B4/4 | F#4/4 G4/4 A4/4 B4/4 | wrong | Same lowered seventh; standard rises F#–G–A–B. |
| 7 | F4/2 E4/4. D4/8 | F#4/2 E4/4. D4/8 | wrong | The leading tone falls to E–D; F natural makes a modal cadence. |
| 12 | F4/4. E4/8 D4/4 G4/4 | F#4/4. E4/8 D4/4 G4/4 | wrong | Same F# leading tone in the "Come and behold Him" phrase. |
| 13 | G4/4 F4/4 G4/4 A4/4 | G4/4 F#4/4 G4/4 A4/4 | wrong | Refrain opening uses F# as a lower neighbour to G. |
| 18 | F4/2 G4/4 C5/4 | F#4/2 G4/4 C5/4 | wrong | Same F# in the refrain; with F natural the written F chord was introduced to accommodate it. |

The pickup G4 on beat 4 matches the standard anacrusis; 20 bars match the verse (12) plus refrain (8) structure; 4/4 and tempo 92 suit the chorale.

### Chords

| Bar | Recipe chord | Usual chord | Comment |
| --- | --- | --- | --- |
| 5 | C | G or Em | With the standard F# melody, F# (beat 3) is the tritone against C; the usual harmonization is G/Em (or a passing chord) rather than C, which only fits the wrong F natural. |
| 6 | G | G | The chord works with the passing F#; as written the F natural makes it a G7 colour. |
| 7 | G | D (or Bm) | F# held for two beats is a major seventh over G; the usual chord under the F#–E–D descent is D major (or Bm). |
| 12 | G | G (or D) | With F# instead of F the passing leading tone fits G better; as written F natural makes a dominant colour. |
| 13 | G | G | G fits the G–F#–G–A neighbour figure once the F is sharpened. |
| 14 | D | G or Bm | The held G over D is a 4th suspension for two beats; G (or Bm) fits G–D–B cleanly. |
| 18 | F | D7 (or G) | F major is not in G major; with the standard F# melody, D7 (D–F#–A–C) fits F#–G–C and resolves to G in bar 19. |
| 1–20 | as written | same | The remaining chords fit the strong beats and the usual verse/refrain progression. |

**Clashes:** 0 clashes reported. The checker does not flag the F natural because the F-major chord in bar 18 and the C/G chords elsewhere avoid a semitone above the pad; the F# correction would expose the chord errors listed above.

### Arrangement

- **Harmony:** `parts: { harm: 'counter' }` labels the harmony part a counter-line, but `arrange()` still writes only the tune transposed up an octave in passes 2–3 (tubular bells), with no independent line. Fix: use `arrangeForm()` with `harm: 'counter'` or write a real inner part.
- **Form:** the 20-bar verse+refrain is repeated three times with `keyUp: 1` only on the last and no breakdown; the recipe's `ramp` slows the last four bars. Fix: use `arrangeForm()` with verse (1–12) and refrain (13–20) sections, levels and a repeat of the refrain.
- **Pickup:** the pickup `r/2. G4/4` is put only in the intro's last bar; bar 20 ends `G4/2. r/4` and there is no link, so passes 2 and 3 begin bar 1 without the "O" pickup. Fix: put the pickup G4 on beat 4 of the last bar of each pass (or add a link).
- **Arp:** Cinematic's default 240-tick unit gives a continuous sixteenth-note harp up-down arpeggio in passes 2–3 under a slow 92 BPM chorale. Fix: `arpUnit: 480` or `arp: 'broken'`/`off`.
- **Bass and drums:** `held` gives one root per bar (static) and the `orch` groove is a sparse kick pattern; `padOpen: true` keeps the harmony open. Fix: use a moving root/fifth bass in fuller passes and add `arrangeForm()` fills or timpani at the refrain.
- **Intro and ending:** the 2-bar `pad` intro has no melody, and the ending adds one held chord after bar 20 with the template crash. Fix: add the pickup cleanly and a written final cadence; the existing ramp is a good start.

## Angels We Have Heard on High

### Melody

No differences found. The 21 bars match the standard F-major tune: the two eight-bar verse phrases (bars 1–4 and 5–8 are the same tune for the two lines, bars 1–8), the Gloria phrase and its answering cadence repeated twice (bars 9–14 and 15–20), and the final F4/1. No pickup; 4/4 and tempo 126 suit the lively refrain.

### Chords

| Bar | Recipe chord | Usual chord | Comment |
| --- | --- | --- | --- |
| 10 | C | C7 | The Bb half note over C asks for the seventh; C7 fits the Bb–C–Bb–A–G figure, while C plain leaves a bare minor seventh. |
| 1–21 | as written | same | All other chords fit the strong beats and usual harmony; Bb at bars 13 and 19 supports F–G–A–Bb, and C at bars 14 and 20 supports A–G. |

**Clashes:** 0 clashes reported.

### Arrangement

- **Form:** each 21-bar pass has the verse (bars 1–8) then two statements of the Gloria (bars 9–14 and 15–20) and a final F; the whole block is repeated three times, last up a whole step. Fix: use `arrangeForm()` with a verse section and a Gloria refrain section, and shape the levels instead of always playing verse then refrain.
- **Harmony:** passes 2–3 only double the tune an octave with the choir (`bank:choir-aah`), with no independent harmony; the `balanceOk` note at bars 65–66 explains the choir swelling over the cadence. Fix: write a real counter-line or sustained choir harmony.
- **Arp:** Cinematic's 240-tick unit gives continuous sixteenth-note piano arpeggios through the eighth-note Gloria melismas (bars 9–12 and 15–18). Fix: `arpUnit: 480` or `arp: 'broken'`/`off`, or let the piano double the Gloria melody instead.
- **Bass:** `walk` plays a quarter-note root–third–fifth–sixth figure in every bar, giving a jazz/swing feel under a carol. Fix: `root5`, `oompah` or `held` for most bars, reserving a walk for a lighter feel.
- **Intro:** `tease: [8, 9]` previews recipe bars 9–10 (the first two bars of Gloria) on the piano arp over the pad, with no bass or drums; it stops mid-phrase. Fix: tease the first four bars of Gloria or use a vamp.
- **Drums and ending:** the `orch` groove is a sparse kick pattern and the ending is one held F (G after transpose) bar after F4/1 with the template crash, no ritard. Fix: add `arrangeForm()` fills and a ramp/ritard into the final chord.

## The Holly and the Ivy

### Melody

| Bar | Recipe | Standard | Class | Note |
| --- | --- | --- | --- | --- |
| 14 | A4/4 D4/8 D4/8 C4/4 | A4/8 A4/8 D4/8 D4/8 C4/4 (as bar 6) | unsure | The two 8-bar strains are otherwise identical; bar 6 has two A4 eighths where bar 14 has one A4 quarter. One is likely a simplification or a variant cadence; I could not verify which is the common hymnal reading. |

The ties in bars 2–3 and 10–11 (A4/4 tied into A4/8) are retained from the standard phrasing. No pickup; 16 bars cover the two strains; 3/4 and tempo 96 suit the lilting carol.

### Chords

| Bar | Recipe chord | Usual chord | Comment |
| --- | --- | --- | --- |
| 1–16 | as written | same | All chords fit the strong beats and the usual harmonization: F, C, Bb, Dm and F cadences, including the Dm bars 6 and 14 (A–D–C) and the final F. |

**Clashes:** 0 clashes reported.

### Arrangement

- **Roles and harmony:** `parts: { lead: 'lead2', harm: 'lead' }` swaps the track roles: the tune track is the lead2 part and the harmony track is the lead part, but the harmony is still only the tune doubled an octave in passes 2–3, at a near-equal level. Fix: keep the tune on the lead role and use a real counter-line (`harm: 'counter'` in `arrangeForm()`) or have the second part answer in the gaps.
- **Form:** the 16 bars are two nearly identical 8-bar strains, repeated three times with `keyUp: 0`; there is no section contrast or breakdown, so six identical 8-bar statements run back to back. Fix: use `arrangeForm()` with verse/refrain levels, a lighter first half, and a fuller second pass.
- **Arp:** Lo-fi's default 240-tick unit gives twelve straight sixteenth notes per 3/4 bar in passes 2–3, against the brushed waltz and the dotted/half-note tune. Fix: `arpUnit: 480` or `960`, or `arp: 'off'` in the first strain.
- **Bass and drums:** `waltz` bass fits 3/4, but the `waltz` drum groove's second level puts snare on beats 2 and 3 of every bar, heavy for a Lo-fi ballad at 96 BPM. Fix: use the lighter rim/hat level longer or a brush pattern.
- **Intro:** the 2-bar `bassriff` plays the last two bars' chords (15–16: Bb–F) on bass and drums only, with no pad or melodic hint. Fix: use a pad or tease the opening phrase.
- **Ending:** the final pass replaces bar 16's `G4/4 F4/2` with `final: 'F4/2.'`, dropping the G4 lead-in; the tempo ramp 96–80 is good, but the ending adds the template crash and kick. Fix: keep the G4 if the cadence needs it and end with a soft cadence instead of a crash.

## In the Bleak Midwinter

### Melody

No differences found. The 16 bars match the standard CRANHAM melody: the two 4-bar phrases (bars 1–4 ending on G4, bars 5–8 on F4), the middle phrase (bars 9–12, including the E4 in bar 12), and the closing phrase (bars 13–16). The pickup A4 on beat 4 matches the anacrusis; 4/4 and tempo 72 suit the slow carol.

### Chords

| Bar | Recipe chord | Usual chord | Comment |
| --- | --- | --- | --- |
| 4 | Dm | C (or Gm) | The melody holds G4 for the whole bar; G is not a Dm chord tone (it is the 11th, a 4th over D). C contains G as its fifth, and Gm as its root; either is the usual harmonization. |
| 2 | C | C (or F) | The held F over C is a 4th/11th suspension colour; C is acceptable, though F also fits G–G–F. |
| 14 | F | F (or C) | The held G over F is a 9th suspension resolving to F; acceptable, though C shares G as its fifth. |
| 1–16 | as written | same | All other chords fit the strong beats; bars 5–8 and 13–16 stay on F for four bars, which is static but fits the melody. |

**Clashes:** 0 clashes reported. `padOpen: true` keeps the pad to root–fifth–octave, so the G-over-Dm 11th in bar 4 does not produce a semitone clash against a pad third; the chord is still a poor fit.

### Arrangement

- **Harmony:** passes 2–3 only double the tune an octave with the FM bells, with no independent line. Fix: use a counter-line (`harm: 'counter'`) or let the bells answer only in the gaps.
- **Form:** three passes with `keyUp: 0`: passes 2 and 3 both play the full texture (arp, octave harmony, heartbeat kick) and are identical except for the last-four-bar ramp and the final bar. Fix: use `arrangeForm()` to give the two 8-bar halves different levels or a breakdown in the middle.
- **Pickup:** `r/2. A4/4` is placed only in the intro's last bar; bar 16 ends `F4/2. r/4` and there is no link, so passes 2 and 3 start bar 1 without the pickup A4. Fix: put the A4 pickup on beat 4 of the last bar of each pass.
- **Arp:** `arpUnit: 960` gives a four-note rising quarter-note arpeggio every bar in passes 2–3, unrelated to the tune's dotted/eighth rhythm and unchanging across the piece. Fix: use a slower broken pattern or enter the arp only in the second half.
- **Bass:** `held` gives one root per bar for all 16 bars, very static; fix with a slow root–fifth/octave pulse in fuller passes.
- **Drums and ending:** `canon` has no drums in the first pass and a `k/2 r/2` heartbeat in passes 2–3, which suits the ambient mood, but the template adds a crash on pass-2/pass-3 starts and on the ending, and a full-bar kick in the ending. Fix: remove the crash from this ambient recipe or fade with `vol@`; keep the heartbeat pulse. The 72→56 tempo ramp is a good ending.

## Priorities

1. **Fix the wrong melody notes.** Correct O Come, All Ye Faithful's F naturals to F# in bars 5–7, 12–13 and 18; Jingle Bells' chorus octaves (G4/A4/B4 an octave low in bars 1–6 and 9–13); Deck the Halls bar 11 F# to F; Hark the Herald bar 4's final B to G; O Christmas Tree bars 3 and 7 F# to A; and We Wish You bar 14's second D4 to D5. These are the audible errors in otherwise standard tunes.
2. **Fix the chords that were bent around wrong notes or miss the melody.** O Come bars 5, 7, 14 and especially 18 (F → D7; C/G → G or Em under the corrected F#); and In the Bleak Midwinter bar 4 Dm → C or Gm under the held G. Also add the C7 colour in Angels bar 10 where the Bb is held over C.
3. **Replace octave-doubling harmony with real inner parts.** Across all 13 recipes the `harmony` track is only the tune transposed an octave in passes 2–3 (and doubles every clash). Use `arrangeForm()` with `harm: 'counter'` or write genuine counter-lines/third-and-sixth harmony; in O Christmas Tree and The Holly and the Ivy the swapped `parts` roles do not create a counter-line.
4. **Give the carols real form.** Use `arrangeForm()` for verse/refrain sections, breakdowns, dynamic levels, drum fills and final cadences instead of three identical `arrange()` passes. Start with Jingle Bells (chorus/verse), We Wish You (chorus/verse), Angels (verse/Gloria), O Come (verse/refrain), Good King Wenceslas (A/B/C), and O Christmas Tree / In the Bleak Midwinter (two halves with contrast).
5. **Fix pickups between passes.** O Come, All Ye Faithful and In the Bleak Midwinter put the pickup only in the intro's last bar and leave a rest at the end of bar 20/16, so passes 2 and 3 start without the anacrusis. Add the pickup to the last bar or a link.
6. **Fix the arrangement template's endings and intros.** Every song ends with a held chord plus a crash and a full-bar kick, which is wrong for Silent Night, In the Bleak Midwinter and The Holly and the Ivy; add per-recipe endings/fades (or `arrangeForm()` endings) and make the intro supply the key/bass instead of a bare tease or 2-bar pad.
7. **Slow or simplify the arps.** Most carols use the 240-tick sixteenth-note up-down arp in passes 2–3 (Jingle Bells, Silent Night, O Come, Angels, Holly, Bleak Midwinter); the Orchestral recipes use 480 or a fixed arp through dotted/3–4 rhythms. Set `arpUnit` to 480/960, use `arp: 'off'`/`broken`, or write a rhythm-aware arp.
8. **Choose carol-appropriate bass and drum grooves.** Replace `walk` (Hark, Angels, and O Come's static `held`), `syncop` (Deck, Good King), and over-busy waltz/ballad second levels (We Wish You, Silent Night, Holly) with roots/fifths or oompah/waltz pulses that fit each tune; add fills and timpani/rim weight where the `orch` groove is only a kick.
9. **Clean up small notation/recipe details.** Verify The Holly and the Ivy's bar 6/14 A rhythm; re-articulated final C in Silent Night bars 23–24; and the `parts` role labels in O Christmas Tree/O Come. These are minor compared with the melody and form fixes above.
