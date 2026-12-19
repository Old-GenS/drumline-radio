# Ideas

Ideas that were discussed but not built. Nothing here describes the app as it is now. When one is
built, move what it does into the right doc and delete it from here.

## Jukebox: a 90s dive-bar theme

The Jukebox view currently takes the colours of the style that's playing. It could have its own
fixed look instead: a 90s CD jukebox in a dive bar. Keep it generic and don't copy any real brand's
cabinet.

- **Cabinet:** dark wood and black, a chrome rim, and a neon tube round the edge that slowly
  shifts colour. It stays the same whatever's playing.
- **LED display:** a red and amber dot display across the top: `NOW PLAYING B2 SAVE POINT`,
  `FREE PLAY`, and the selection as it's keyed in.
- **Title strips:** cream paper cards behind glass, each with a coloured code tab for its style,
  like printed jukebox title cards. The song now playing lights up yellow.
- **Pages:** two pages of strips side by side with big ◀ ▶ flip buttons instead of scrolling; one
  page at a time with a swipe on phones.
- **Keypad:** letter, number, PLAY (B, 2, PLAY). Tapping a strip still plays it too.

The cabinet, display and strips are CSS only, so they're a cheap first step. The pages and the
keypad are new code in `src/ui/jukebox.ts`.

## A mixer and composing GUI (a "Studio" or "Pro" tab)

A separate tab where the listener shapes a song themselves, instead of asking Claude to change
instruments and levels in the song files. A first version:

- **Per-track instrument:** pick any bank instrument for any track, from the same list as the
  instrument page, and hear it straight away.
- **Per-track volume** (and maybe pan and mute or solo), with the meters showing each track.
- **Save:** keep the changes as the listener's own version of the song.

Later, it could grow into writing tracks too: editing notes, adding tracks, and building a song from
scratch, turning the app into a small DAW.

What it can build on: song files already set each track's instrument and volume (`inst=` and
`vol=` on the track line), the bank lists every instrument, the engine has a channel per track,
and `npm run balance` measures the levels a mixer would show.

Open questions:

- Where a saved version lives: on the device only, as a share link, or exported as `.song` text
  that can be committed as the song's new mix.
- Whether a saved version replaces the original in Radio and Jukebox or sits beside it.
- How it relates to Drumline Studio, the sibling step-sequencer app, which is already a grid
  editor.

## A DJ mode

The songs are scores, not audio files, so some DJ tricks come almost free. Save as WAV already
exports any song in any style for a normal DJ setup; a DJ mode inside the app would add:

- **Tempo:** a tempo control and a BPM display. Changing tempo just plays the notes faster, so there
  is no pitch shift or time-stretch warble.
- **Stems:** mute and solo per track. Every track already has its own channel in the engine.
- **Loops:** hold a section (a drum intro, a breakdown) while mixing the next song in. Toneweft's
  `Engine.setLoop({ fromBar, toBar })` already loops bars; the radio doesn't use it yet.
- **Live remix:** style changes already work mid-song, so a set can fade a track from Techno into
  Ambient in a breakdown.
- **Two decks and a crossfader:** the biggest piece: two engines playing at once, beat-matched.
  Toneweft's `EngineOptions.destination` can route each engine into its own deck gain.

The first three are small; the two decks are a real project.

## Fix the mixes `npm run balance` flags

A run of `npm run balance` over all 56 songs (November 2026) passed 21 and flagged 35. Listen to
each flagged song before changing it: a flag is either a real mix problem (fix the track's
`vol=`, in its generator too if the song is generated) or a deliberate choice (explain it with a
`# balance-ok` line), and a few may be a track named for the wrong role.

- **The bass rules (22 songs):** bass louder than the lead, or its low end over the kick. The
  check flagged these before the playing-loudness rules too. Some suggestions look wrong (Can-Can:
  turn the bass down 27 dB), so check the bass rule itself before changing songs for it. Flagged:
  Can-Can, Canon in D, Cartographer, Eine Kleine Nachtmusik, Exit Sign, Ivory and
  Ash (both), Korobeiniki, Lantern Ward, Midnight Underpass, Mountain King, Night
  Shift, Nocturne, Ode to Joy, Porch Light, Save Point, Shortwave, Swan Lake,
  Third Rail, Underpass, Valkyries, When the Saints. (God Rest Ye, Good King Wenceslas, Jingle
  Bells and Silent Night were cleared by the carol re-voicing, `plans/carol-revoicing.md`; Hark the
  Herald, Joy to the World and O Christmas Tree by their rebuilds as scripts.)
- **The playing-loudness rules (16 songs), parts buried under the lead:**
  - Ivory and Ash: strings, synth, cello, arp and piano under the guitar. The guitar is probably
    too loud.
  - The Silent Keep: the strings pad under the lead in 16 sections, the cello in 4.
  - Midnight Arcade: echo, in 6 sections. Shortwave: sample, in 4. Exit Sign: clean, in 3.
  - Eine Kleine Nachtmusik: harmony, in 1 section. (God Rest Ye's was cleared by its rebuild.)
- **The playing-loudness rules, parts louder than the lead:**
  - Valkyries: brass and winds over the strings.
  - The Black Coach: flute and horns over the violins.
  - One section each: Confetti Cannon (pad), Hot Wire (vox), Midnight Underpass (hook), The
    Gilded Hour (musicbox), Third Rail (keys), Underpass (hook).

Start with The Silent Keep and Ivory and Ash, which have the most buried parts.

## Holiday Radio: quick wins and ambient scenes

Ideas for the holiday page (`xmas/`, `src/xmas.ts`, `src/ui/xmas-*.ts`), discussed in December 2026.
Suggested order: the gap between carols and the media controls first, then the Fireplace scene.

### Quick wins

- **A gap between carols:** `onEnded` in `src/xmas.ts` starts the next carol on the very next frame,
  while its backdrop is still fading in (`BACKDROP_FADE`, 2.5 s, in `src/ui/xmas-scene.ts`). Leave
  2 to 3 seconds of silence and let the new backdrop fade in during it, as a radio would.
- **Media controls:** neither page uses the Media Session API. Set the title and composer, and answer
  play, pause, next and previous, so the keyboard's media keys and the system's media pop-up work.
- **A sleep timer:** 30, 60 or 90 minutes, or "after this carol". When the time is up it finishes the
  carol that's playing and stops, rather than cutting off mid-phrase.
- **Up next:** show the next carol's name under the title for the last 15 seconds or so of each carol.
- **A clock:** an optional small clock in a corner, for a TV left on all evening.

### Ambient scenes

A second way to show the page: instead of the score scrolling past as lights and cottages, a calm
scene plays while the carols go on as now. The scene is already its own piece (`createScene()`
returns a `Scene` with `draw(timeline, position, playing)` and `setBackdrop()`), so an ambient scene
is another `Scene`. A switch next to the ☰ button (Score / Fireplace / …) picks one and is
remembered on the device (a `drumline-radio-` key, with `localStorage` in `try`/`catch`). The player,
controls, carol list and play order stay the same.

- **Ambient, but listening:** no score, but the scene still reacts a little to the music: the fire
  swells slightly on bass notes and throws a few more sparks on loud drum hits. It gets the notes
  from the timeline it is already given.
- **Light to load:** one painted background per scene (made with Krea, as the carol backdrops are),
  with the motion drawn on the canvas over it: flames, embers, snow, candlelight. No video loops:
  the service worker precaches every file in `public/`, so a video would add tens of megabytes to
  the installed app. The holiday images are 2.7 MB now.
- **Keep it smooth:** the same rules as the score scene: sprites made once, no canvas shadows or
  gradients made per frame, and nothing redrawn while paused.
- **Crackle sound (maybe):** a faint fire crackle made in the browser with no audio file, with its
  own switch, off by default, since it would sit under every carol.

Scene ideas, the first one first:

1. **Fireplace:** a stone hearth with stockings and a mantel clock, the flames drawn live, embers
   drifting up, an occasional log pop.
2. **Frosted window:** looking out from a dark room at a snowy street. Snow falls outside, frost
   slowly creeps in at the corners of the glass, a candle on the sill flickers.
3. **Snow globe:** the village inside a glass globe. The snow settles over time, and the globe gets
   a gentle shake at the start of each carol.
4. **Tree close-up:** soft, out-of-focus tree lights that breathe slowly, with brighter twinkles on
   the melody notes.
5. **Cabin under the northern lights:** reuses the aurora the score scene already draws for the pad.
6. **Model train round the tree:** a small train circles the base of the tree, with steam puffs on
   the beat. Charming, but the most work.

Until a scene's painting is made, the scene can draw a simple placeholder of its own on the canvas.

## Smaller ideas

- **Safe-notes helper for composers:** list the notes that fit each chord of a song's `# chords:`
  map, so model-written songs clash less.
- **Instrument page link:** link the instrument page (`instruments.html`) from the ⓘ panel.
