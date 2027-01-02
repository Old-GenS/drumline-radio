# AGENTS.md

Drumline Radio is a browser jukebox that plays full songs written as text scores. It uses
TypeScript, Vite, and Web Audio, with no framework. Its one runtime dependency is its engine,
[Toneweft](https://github.com/Old-GenS/toneweft). Its sibling project is
Drumline Studio (`stansz/drumline-studio`).

Commands: `npm run dev`, `npm test`, `npm run test:sandbox`, `npm run typecheck`,
`npm run build`. The live site is https://radio.ogsapps.cc/, on Cloudflare Pages, which rebuilds
from `main` on every push. It is the only site: GitHub Pages is turned off, and so is its deploy
workflow (`.github/workflows/deploy.yml`). `CLAUDE.md` only imports this file.

## Getting work onto `main`

GitHub refuses direct pushes to `main`. At the end of every session, without waiting to be asked,
and never leaving the repo dirty:

1. Run `npm test`, commit on a branch, push it, and open a pull request.
2. Wait for the `test` check (`.github/workflows/ci.yml`: the tests, the type check and the build).
   If it fails, fix the cause.
3. If the pull request is behind `main`, update its branch and wait for the check again.
4. Merge it with a merge commit once the check passes. The merge goes live, and GitHub deletes the
   branch.

## Read before changing

- The big picture: [docs/how-it-works.md](docs/how-it-works.md)
- Song files, the parser, or timing: [docs/song-format.md](docs/song-format.md)
- Writing or reworking a song: [docs/composing.md](https://github.com/Old-GenS/toneweft/blob/main/docs/composing.md), including its checks before committing
- Asking another model for a song: the prompt template in [docs/song-prompt.md](https://github.com/Old-GenS/toneweft/blob/main/docs/song-prompt.md),
  and the record of past model songs in [docs/model-notes.md](docs/model-notes.md)
- Ideas discussed but not built yet: [docs/ideas.md](docs/ideas.md)
- Sound, styles, or patches, including building a new patch with FM or a plucked string: [docs/sound.md](https://github.com/Old-GenS/toneweft/blob/main/docs/sound.md)

## When someone just wants an audio file

If the person asks for a song as an MP3 or WAV, not for a new station on the radio, deliver files and
leave the library alone:

1. Read [docs/song-format.md](docs/song-format.md) and the musical advice in
   [docs/composing.md](https://github.com/Old-GenS/toneweft/blob/main/docs/composing.md), then write the song as `tmp/<song>.song` (`tmp/` is
   ignored by git). For a song already in the library, skip to step 3 with its file in `src/songs/`.
2. Check it: `npx toneweft check tmp/<song>.song`. Fix what it lists, and run it again.
3. Render it: `npx toneweft render tmp/<song>.song --out tmp/<song>.mp3` (or `.wav`; add
   `--style <id>` for another style). It needs a Chromium-family browser, and `ffmpeg` for MP3;
   without `ffmpeg` it saves a WAV and says so. A full song can take minutes, so run it in the
   background or with a long timeout.
4. Give the person the audio **and** the `.song` file. The `.song` is the source: change it and
   render again when they want something different.

Skip the library steps: no generator script, README entry, song levels, commit or push. The rule
against copyrighted songs still applies. If they then want the song on the radio, follow
[docs/composing.md](https://github.com/Old-GenS/toneweft/blob/main/docs/composing.md) from "Pick how to build it".

If you can't run commands or a browser, say that you can't make the audio file, and give them the
`.song` text instead.

## Rules

- The engine (parser, timing, voices, instrument bank, styles, offline render) is the
  [Toneweft](https://github.com/Old-GenS/toneweft) package from npm, at an exact version in
  `package.json`, and imported from `'toneweft'`. Its source ships in `node_modules/toneweft/src/`.
  Don't copy engine code back into this repo: change Toneweft (`/home/sz/code/toneweft`), publish a
  new version, then set that version here with `npm install --save-exact toneweft@<version>`. An instrument, patch, style or song-format change
  is a Toneweft change.
- Before writing any function about notes, chords, durations, instruments, loudness, rendering or
  checking songs, look for it in Toneweft (`node_modules/toneweft/README.md`). If it is missing and
  another app could use it, add it there. `npm test` runs `toneweft copies`, which fails on pasted code.
- This repo holds the app: `src/music/library.ts` (loads the songs), `src/ui/` (page, dial,
  score, meters, CSS), `src/pwa/`, and the songs in `src/songs/`.
  [docs/how-it-works.md](docs/how-it-works.md) is the short overview.
- Keep `src/music/`, `src/ui/view.ts`, and `src/ui/audition.ts` free of the DOM and audio, so
  Vitest can test them.
- `tsconfig.json` type-checks `src/` with browser types only; `tsconfig.node.json` adds Node
  types for `tests/` and `vite.config.ts`. Don't add Node types to `src/`. `npm run typecheck`
  runs both.
- Every song in `src/songs/` must parse with no errors; `tests/library.test.ts` checks this.
- Dev scripts live in `tools/` (see `tools/README.md`): the arranger that builds the arranged
  songs, `npm run check:songs` (add `-- <song>` to check one in full: clashes, levels and what to
  fix), and headless-Edge checks. When a generated song changes, change its
  recipe in `tools/arranger/songs.mjs` or its own script in `tools/arranger/` too, so a rebuild
  keeps the change; `tests/drift.test.ts`
  fails when a generated song in `src/songs/` doesn't match its generator. Browser checks run Edge
  muted.
- Song generators in `tools/arranger/` take all their
  plumbing from `toneweft/compose` (see `tools/README.md`) and never define their own
  copy. A new generator starts from `toneweft/compose`, not from another song's script. When a helper
  that turns music into song text is needed by a second generator, it moves into `toneweft/compose` in
  the same change; `npm run check:generators` lists copies (a report, never a failure). Only
  plumbing goes in `toneweft/compose`: melodies, chords, voicings, grooves,
  drum and stab patterns, velocities, velocity caps and note spelling stay in each song's own
  script, so songs don't start to sound alike.
- Start your own dev or preview server on a free port, note its process ID, and stop it as soon as
  your check is done, including its child processes (on Windows, `taskkill /F /T /PID <pid>`).
  Never leave one running when you finish. Don't reuse or stop a server you didn't start; if you
  find one left running, tell the user.
- A song is hidden with a `hidden: true` header, set in its recipe when it has one. Hidden songs
  are still parsed and checked, but they stay out of the library.
- The arranger is a starting point, not a rule. Fit each song's form, grooves, and textures to its
  genre and mood (`arrangeForm()` for verse/chorus/breakdown shape). A new song is built as its own
  script in `tools/arranger/` by default, as a recipe or a hand-written file only when
  [docs/composing.md](https://github.com/Old-GenS/toneweft/blob/main/docs/composing.md) ("Pick how to build it") says so. Extend the arranger
  with opt-in options when it falls short.
- Songs are public-domain melodies (composer long dead and published before 1930, or traditional)
  arranged by SZ and AI, or their own originals. Never add copyrighted songs. Credit every
  public-domain piece in `README.md`.
- A test for one song (like `tests/exit-sign.test.ts`) checks only that song's own notes, form,
  and header. It must not assert anything about shared code (style patches, patch names, the
  arranger), so changes elsewhere never fail it. Most songs need no test of their own.
- Song data is written by the composing AI assistant and pasted verbatim. Don't change notes in a
  song file to make a test pass; report the failing check instead.
- `npm run check:songs` reports half-step clashes between every pitched part and the pad or bass.
  The count is a report, not a failure. Aim for 0 in a new song and explain any that stay; older
  songs' counts are a record, not a to-do list. Songs with `# chords:` lines also get an off-chord
  count, which is a report too. A deliberate clash or off-chord note can be explained in the song
  with an `# ok @<bar> <track> <note>: <reason>` line, which makes the checker count it as explained.
- The player's `AudioContext` uses the browser's default latency. `latencyHint: 'playback'` was tried
  (2026-12-14) to ride out throttled pages on Windows; it did not help there and made every song
  stutter on Android, so it was reverted. Don't set it again.
- Background playback on phones and tablets (screen off, app in the background) is not a feature.
  There the radio pauses when the page is hidden and carries on from the same spot when it returns
  (`visibilitychange` in `src/ui/ui.ts`, `isMobileDevice` in `src/ui/view.ts`). A desktop browser
  plays on when the window is minimized or the tab is in the background. Keeping it playing was tried and reverted (see `plans/prerender.md`: choppy and
  stopping at random on a Pixel 9a), and a later attempt in Toneweft was removed too. Don't add
  background playback, or engine work for it, unless the owner asks.
- Songs play at the same loudness through a per-song, per-style trim (`src/song-levels.ts`, applied
  with `engine.setTrim()` in `src/ui/ui.ts`), not a heavy master compressor. After adding or
  rearranging a song, or moving to a Toneweft version that changes the sound, run
  `npm run song-levels -- --write` (Toneweft's `toneweft song-levels` command; for one song:
  `-- --songs <id> --write`) and commit the table.
  For a full run, start the **Song levels** workflow on GitHub (manual only) and merge the
  `song-levels` branch it pushes, instead of rendering for an hour on a laptop.
- Any tool or job that runs longer than a few minutes (renders over many songs or notes, scans,
  measuring runs) saves and prints its result after every item, can restart where it stopped, and
  is first run on two items, including the step from one item to the next, before the full run.
  Start a new long tool from one that already does this (Toneweft's `song-levels`, in
  `node_modules/toneweft/tools/browser/song-levels.mjs`), not from scratch: a job that
  keeps its results until the end loses them all when it is stopped.
- `npm run check:songs -- <song>` flags any supporting part buried under or louder than the lead by playing
  loudness; a deliberate one is explained with a `# balance-ok @<from>-<to> <track>: <reason>` line.
- Don't put `share` (or other social-button words) in element ids or classes: content blockers such
  as uBlock Origin hide them, which hid the Share buttons in Firefox.
- Wrap every `localStorage` call in `try`/`catch`, and make the app work without it. Keys start
  with `drumline-radio-`.
- The service worker (src/pwa/sw.js) precaches every built file, and its list is generated in
  vite.config.ts. Don't hand-edit cache lists. Files in public/ are cached too.
- Vitest has no Web Audio or DOM, so test audio logic through exported pure functions. Check UI
  and audio changes in a browser.
- On Windows, `npm test` and `npm run build` fail with `spawn EPERM` inside the
  `dsh --profile headless` sandbox. Use `npm run test:sandbox` there, and still run `npm test`
  outside the sandbox before committing. Don't widen the sandbox, set `NODE_OPTIONS`, or stub
  modules.
- Docs describe only what the code does now. When a change makes a doc statement false, fix the
  doc in the same change.
- Update `README.md` for features or commands, `docs/song-format.md` for the song format, and
  this file for rules.
- After a change to the pages, `vite.config.ts`, `public/`, or `src/pwa/` reaches the live site, run
  `node tools/browser/offline.mjs https://radio.ogsapps.cc/` and see it print `ok`: it installs the
  app and plays the radio and the holiday page offline. Unit tests never install the service worker,
  and Cloudflare redirects `<page>/index.html` to `<page>/`, so only this check on the real site
  shows that the installed app still opens. Test there, never on another host.
- Files use LF line endings, UTF-8, and 2-space indents (`.gitattributes`, `.editorconfig`).
