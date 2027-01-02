# How Drumline Radio works

The short version. Details live in [song-format.md](song-format.md) and [sound.md](https://github.com/Old-GenS/toneweft/blob/main/docs/sound.md).

## The big idea

There are no recordings. Each song is a small text score, and the browser's built-in synthesizer
(Web Audio) plays it live. That's why the app is tiny and why any song can switch styles instantly.

```
.song text file ──► parser ──► timeline of notes ──► engine ──► synth voices ──► mixer ──► speakers
                                        │
                                        └──► score view, meters, dial (the screen)
```

## The pieces

| Folder | What's in it |
|---|---|
| `src/songs/` | One `.song` file per song. Plain text: header, then tracks of notes |
| `toneweft` (npm dependency) | The engine: parser, timing, synth voices, instrument bank, the nine styles, offline render |
| `src/music/` | `library.ts`, which loads the songs |
| `src/ui/` | Everything on screen: the dial, the score view, meters, buttons, CSS |
| `src/pwa/` | Offline support: the service worker template and the build step that lists every file to cache |
| `tests/` | Vitest tests for the parts that don't need a browser |
| `tools/` | Dev scripts: the song arranger and the songs' own generator scripts (`tools/arranger/`, with their shared plumbing in `toneweft/compose`), the song and generator checks, the balance check, browser checks, the icon maker. See [tools/README.md](../tools/README.md) |
| `docs/` | This file, the song format, and the sound engine |

### The engine: Toneweft

The parser and the synth are not in this repo. They are [Toneweft](https://github.com/Old-GenS/toneweft),
which started as this app's engine and is now its own npm package, at an exact version in `package.json`.
Everything is imported from `'toneweft'`; its source ships in `node_modules/toneweft/src/`.

- The score side (`src/music/` in Toneweft): `song.ts` parses a `.song` file into a `Song` and
  rejects mistakes (bars that don't add up, notes out of range, broken ties) with line numbers;
  `timing.ts` turns bars, tempos, and time signatures into seconds (`buildTimeline` lists every note
  with its start time and length); `pitch.ts` has note names and frequencies; `roles.ts` has the
  roles, styles, and drum names.
- The sound side (`src/audio/` in Toneweft): `engine.ts` is the player. It looks 0.5 s ahead on the
  audio clock and books the notes due in that window, so timing is exact, and runs the mixer
  (per-track volume and pan, reverb, delay, then the song's loudness trim, a gentle compressor, a limiter, and volume). `voices.ts`
  builds each note from scratch; `instruments.ts` is the instrument bank; `styles.ts` holds the nine
  styles as recipes that map each **role** to an instrument.

To change the engine, change Toneweft and publish a new version to npm, then run
`npm install --save-exact toneweft@<version>` here.

### `src/music/library.ts`

`library.ts` loads every file in `src/songs/` automatically: drop a file in and it's on the dial.
Songs are sorted by category, then home style (in the order of `STYLES`), then title.

### `src/ui/`: the screen

- `ui.ts` is the player core: engine, tuning, styles, transport, keyboard, the frame loop. The
  system's Media Session controls show the song's title, composer, year and artwork (`songMediaInfo`
  in `view.ts`) and answer play, pause, next and previous.
- `settings.ts` is volume, mute, repeat, dim, flash, the screensaver timer, and the info panel.
- `playlist-view.ts` is the playlist view and the library list.
- `jukebox.ts` is the jukebox view, the wall of coded title strips for the originals, and keeps its codes and grouping as pure exported functions.
- `song-card.ts` is the song card.
- `links.ts` sends a link and reads a link from the address bar.
- `dom.ts` has the storage and element helpers.
- `saver.ts` is the dim and black screensaver overlays, and `wake.ts` keeps the screen awake while music plays.
- `dial.ts` is the tuner strip of stations. `score.ts` draws the scrolling notes. `meters.ts`
  draws the L/R meters. `marquee.ts` scrolls long readout text back and forth. `view.ts` has the
  screen math, kept pure so it can be tested. `playlist.ts` is the playlist logic (saved list,
  reorder, remove, what plays next), kept pure so it can be tested; `playlist-view.ts` draws the playlist view
  and plays its entries. `share.ts` builds and reads share links (`#song=…&style=…&t=…` and
  `#list=…`), kept pure so it can be tested.
- The holiday player is its own page, `xmas/index.html`, started by `src/xmas.ts`. It plays every
  carol in a shuffled loop. `xmas-scene.ts` draws the score as a snowy night, one picture per role:
  the lead is a string of lights, `lead2` stars, `counter` gold tinsel, the pad an aurora, chords
  baubles hanging from the top, the arp snowflakes, the bass a row of cottages whose windows light up,
  and the drums jingle bells in the snow. Each carol also has a painted backdrop behind the music,
  `public/xmas/<song id>.jpg` (made with Krea, about 150 KB each, cached by the service worker the
  first time it is shown rather than precached; the carol list uses 192 px thumbnails from
  `public/xmas/thumbs/`), which fades over from the last one when the song changes; over a backdrop
  the cottages and bells stand
  on a snow bank along the bottom edge. The bulbs, baubles, jingle bells, stars and snowflakes are
  sprites (Krea paintings cut out by `tools/xmas-sprites.mjs` into `public/xmas/sprites/`), loaded,
  coloured and given their glows once by `xmas-sprites.ts`. The scene is drawn to stay smooth in
  Firefox on Windows: no canvas shadows and no gradients made per note, the sky or backdrop drawn into
  a cached layer only when it changes, the canvas capped at 1.25 device pixels per CSS pixel, and the
  vignette and the playhead's beam done in CSS. `xmas-view.ts` holds its pure parts (play order, which
  layer a role draws in, where a pitch sits), so they can be tested. A ☰ button opens a list of the carols in play order (`renderList` in `src/xmas.ts`), where a click plays one and a Shuffle / In order switch sets the order, saved under `drumline-radio-xmas-order`; `reorder` in `xmas-view.ts` keeps the playing carol in place when the order changes. The radio's header shows a
  Holiday link to it from December 1 to January 6. When a carol ends, `onEnded` in `src/xmas.ts` shows the next carol at once and starts it after `CAROL_GAP_MS` (`xmas-view.ts`), so its backdrop fades in during the quiet; next, previous, play/pause and the carol list end the gap at once. The Media Session API gives the system's media controls the carol's title, composer and backdrop (`carolMediaInfo` in `xmas-view.ts`) and answers play, pause, next and previous; on a phone, play from those controls is ignored while the page is hidden. For the last 15 seconds of a carol, `upNextText` in `xmas-view.ts` shows the next carol under the title, with `nextCarol` finding it from the play order. The ☰ panel has a sleep timer (30, 60 or 90 minutes, or after this carol), kept in memory only and not saved: when the time is up, or at the end of the carol for after-this-carol, `stopAfterCarol` in `onEnded` in `src/xmas.ts` moves to the next carol and leaves it paused. An optional clock in the corner uses `clockText` in `xmas-view.ts`, saved under `drumline-radio-xmas-clock`. An Auto / Score / Fireplace / Window / Globe / Tree / Cabin switch picks the `Scene`. On Auto, the default, `sceneForCarol` in `xmas-view.ts` gives each carol its own from `CAROL_SCENES` (a new carol needs a line there), and `showSong` changes to it as the next carol is shown, so the change falls in the quiet gap; `fadeOldScene` in `src/xmas.ts` holds the last frame in a second canvas and fades it out over the new scene. The scenes are `createScene()` (the score) or `createFireplaceScene()` in `fireplace-scene.ts`, the painted hearth `public/xmas/scenes/fireplace.jpg` (made with Krea, then its firebox repainted burning with a Krea 3 regional edit; `scenePath` and `FIREPLACE_FIRE` in `xmas-view.ts` give its file and where its logs sit) drawn into a cached layer, with flame, glow and spark sprites made once and a drawn hearth shown until the painting loads; `fireplace-view.ts` measures each carol once (`fireProfile`: its accent velocity, from the drums or from every part when it has none, and its average loudness), then sizes the fire by how loud the last second or so is against that average (`nextEnergy`, `fireSize`), with a quick swell on bass notes and accents and sparks on accents (`fireResponse`). While the fire plays, every so often a log pops: `nextPopDelay` in `fireplace-view.ts` spaces the pops, each throwing `POP_SPARKS` sparks and flaring the swell, and a pop calls `onPop` (`fireplace-scene.ts`). A Fire crackle switch in the ☰ panel (off by default, saved under `drumline-radio-xmas-crackle`) adds a faint crackle synthesised in `src/ui/crackle.ts` from short noise bursts: `crackleDelay` in `fireplace-view.ts` spaces the small crackles, and it plays only in the Fireplace scene while a carol is playing, with a louder crack on each log pop. `createWindowScene()` in `window-scene.ts` draws `public/xmas/scenes/window.jpg` (`WINDOW_LAYOUT` in `xmas-view.ts` gives its panes and candle) into a cached layer, with snow clipped to the panes (`snowShare` sets how much falls from the music's energy), a frost layer rebuilt only when `frostStage(frostReach(...))` changes, so the frost creeps in over each carol (`window-view.ts`), and a candle flame and glow drawn from sprites made once that flare on accents (`candleFlare`). `createGlobeScene()` in `globe-scene.ts` draws `public/xmas/scenes/globe.jpg` (`GLOBE_LAYOUT` in `xmas-view.ts` gives the ball, its snowy floor and its base) into a cached layer; at the start of each carol (`isNewCarol` in `globe-view.ts`) the globe wobbles (`shakeAngle`, drawn from a cut-out globe layer) and the snow is stirred up, then sinks (`fallSpeed`, slowed by `drag`) and settles into a cached layer that is only added to, so a settled flake costs nothing; halfway through the carol (`isMidShake`, `MID_SHAKE_AT`) a gentler shake (`MID_SHAKE`) stirs it all up again; a flake that reaches the glass in the lower half slides down it to the floor; accents stir what is still falling (`SWIRL`). `createTreeScene()` in `tree-scene.ts` draws `public/xmas/scenes/tree.jpg` (`TREE_BULBS` in `xmas-view.ts` gives its four painted bulbs) into a cached layer, lights the bulbs and about thirty soft bokeh lights from sprites made once, each breathing at its own pace (`breath` in `tree-view.ts`), and makes each melody note (`isMelody`) flash one light picked by its pitch (`twinkleIndex`, `twinklePush`, `nextTwinkle`). `createCabinScene()` in `cabin-scene.ts` draws `public/xmas/scenes/cabin.jpg` (`CABIN_LAYOUT` in `xmas-view.ts` gives its chimney, windows and skyline) into a cached layer, with a second cached layer of only the land, cut out along the skyline, so the aurora and stars stay behind the trees and the roof; its three aurora curtains are drawn into a small fixed-size layer and scaled up, each brightening while the pad holds one of its notes (`auroraRole`, `curtainFor`, `nextGlow` in `cabin-view.ts`; the chords, in a carol without a pad), melody notes twinkle its stars with the Tree's helpers, and chimney smoke is drawn from one soft sprite (`puffAge`, `puffAlpha`). The choice is saved under `drumline-radio-xmas-scene`.

## Roles: why remix works

A track never names a specific instrument. It names a role:

```
track melody role=lead
track bass   role=bass
```

Each style picks its own instrument for each role (lead = Saw lead in Synthwave, Strings in
Orchestral, Acid in Techno...). Pressing a style button swaps the whole set: the notes already booked
ahead are cancelled and booked again with the new patches, so the change is instant.

## Where songs come from

Every song ends up as a `.song` file in `src/songs/`, and the app only ever reads that file. There
are three ways to make one ([composing.md](https://github.com/Old-GenS/toneweft/blob/main/docs/composing.md#pick-how-to-build-it) says which to pick):

```
own script      tools/arranger/<song>.mjs ─┐   (default for new songs; uses lib.mjs)
recipe          tools/arranger/songs.mjs ──┼──► src/songs/<song>.song ──► the app
                  (via arranger.mjs)       │
hand-written    typed straight into ───────┘
                  the .song file
```

- **Own script.** A Node script that writes one song. It holds that song's music (melody, chords,
  parts, form) and builds the file with the shared helpers in `toneweft/compose`.
- **Recipe.** A short entry in `songs.mjs` (a public-domain melody, its chords and a form) that
  `toneweft/compose` turns into a full arrangement.
- **Hand-written.** The `.song` file is the source; there is no script behind it.

`tests/drift.test.ts` reruns every script and recipe and fails if its output differs from the file
in `src/songs/` by a single byte, so a generated song can only change by changing its script.

## What is fixed and what is creative

Each step is either **deterministic**, code that turns the same input into the same output every
time, or **creative**, choices a person or a composing model makes for one song.

| Part | Kind | What it means |
|---|---|---|
| The music: melody, chords, voicings, rhythms, grooves, form | creative | Chosen for each song, in its script, recipe or `.song` file |
| Instrumentation: which roles a song uses and any `inst=` picks | creative | Chosen per song; the role defaults alone make songs in a style sound alike |
| Feel and mix: velocities, micro-timing, tempo ramps, track `vol=` | creative | Chosen per song, guided by the checks below |
| A song's own script, as a program | deterministic | No randomness: running it again writes the identical file (the drift test holds it to that) |
| `toneweft/compose` | deterministic | Plumbing only: note names, chord symbols, writing bars and sections, saving the file. It must never hold a musical choice |
| `toneweft/compose` | deterministic, with shared defaults | Turns a recipe into a song the same way every time. Its accompaniment patterns (`walk`, `oompah`, `waltz`, ...) are a musical vocabulary every recipe song shares on purpose |
| Parser, timing, roles, styles, instrument bank (Toneweft) | deterministic | The same file and style always give the same notes, timing and patches |
| Playback (Toneweft's engine and voices) | deterministic notes, small random noise | Notes and timing are exact; drums, reverb tails, crackle and air use random noise, so two renders differ slightly in level (about 1 dB in the balance table) |

## The checks: gates and reports

A **gate** fails `npm test` (run it before pushing: nothing runs it before a deploy); a **report** prints what it finds and never fails,
because judging it is creative. The user listening is the last check for every song.

| Check | Kind | What it looks at |
|---|---|---|
| `npm test` (with the drift test), `npm run typecheck` | gate | Every song parses, every bar adds up, every generated song matches its script, the code type-checks |
| `npm run check:songs` | gate for parse errors, report for the rest | Half-step clashes and off-chord notes (a song can explain a deliberate one with `# ok`); `-- --siblings <style>` lists a style's songs with key, tempo, kit, bass, lead and parts |
| `npm run check:generators` | report | Plumbing a script copied instead of importing from `toneweft/compose` |
| `npm run check:copies` | gate | Code pasted from Toneweft instead of imported |
| `npm run check:songs -- <song>` | report | One song in full: energy and each track's playing loudness per section, and a list of what to fix with the edit to try. `--detail` adds density, register, and how much the lead moves by step or by leap |

## Writing a song (one-minute version)

```
title: Example
composer: Claude
year: 2026
source: original
category: originals
style: synthwave
key: C major
tempo: 120
time: 4/4

track lead role=lead
| C5/4 E5/4 G5/2 | [C4 E4 G4]/1 |
```

- `C5/4` is C in octave 5 for a quarter note. `/8` is an eighth, `/4.` a dotted quarter, `/8t` a
  triplet.
- `[C4 E4 G4]` is a chord. `r/4` is a rest. `~` ties a note into the next one.
- `|` separates bars, and every bar must add up to the time signature.
- Every track needs the same number of bars. Run `npm test` and the checker shows any mistakes.
- Before writing a real song, read [composing.md](https://github.com/Old-GenS/toneweft/blob/main/docs/composing.md): what to check, which patches to
  avoid, and how to keep a new song from copying an old one.

## Day to day

| Task | Command |
|---|---|
| Run it locally | `npm run dev` |
| Check everything | `npm test` and `npm run typecheck` |
| Check the songs | `npm run check:songs` |
| Check a generator script | `npm run check:generators` |
| Check one song in full | `npm run check:songs -- <song>` |
| Change the engine | change Toneweft and publish it, then `npm install --save-exact toneweft@<version>` |
| Publish | run `npm test`, open a pull request and merge it once its `test` check passes; Cloudflare Pages rebuilds the live site. Then run `node tools/browser/offline.mjs https://radio.ogsapps.cc/` |

Every deploy changes the cache version. An open copy checks for a newer build each time it opens or
comes back, and reloads into it as soon as it has installed, at once if nothing is playing and
otherwise the next time the page is hidden. The reload reopens the share link the page was opened
with (until music plays), or else the song and style tuned, so an update never drops you on the
first song; a link to a song the cached build doesn't know also stays in the address for the new
build.

Live site: https://radio.ogsapps.cc/ (Cloudflare Pages, also at https://drumline-radio.pages.dev/).
GitHub Pages is turned off.

The build serves from `/` on Cloudflare Pages, which sets `CF_PAGES`, and from `/drumline-radio/`
everywhere else (a local `npm run build`). Set `BASE_PATH` to override it for any other host.
