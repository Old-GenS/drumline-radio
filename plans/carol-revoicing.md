# Carol re-voicing (draft, 2026-12-16)

An audit of the Christmas carols and a pilot that re-voices four of them with the measured
instruments. Nothing here changes notes or harmony: only `inst=`, `vol=`, `pan=` and, for two songs,
the home style.

## How the old template voices a carol

Thirteen carols are recipes in `tools/arranger/songs.mjs`, built by `arrange()` into the same seven
tracks. Greensleeves has its own script (`tools/arranger/greensleeves.mjs`): Orchestral, flute and
violins trading the tune over harp, strings, cellos and timpani, with pans already set. It is left out
of the pilot.

| Track | Role (default) | What it plays |
| --- | --- | --- |
| melody | lead | the tune, every pass |
| harmony | lead2 | the tune an octave up (down if too high), passes 2 and later only |
| arp | arp | chord arpeggio in passes 2+ (16ths; 8ths in Orchestral; half notes in Bleak Midwinter); a `tease` intro plays the tune here |
| pad | pad | held triads (or root-fifth-octave with `padOpen`) |
| bass | bass | the named bass line |
| drums, cymbals | drums | the named groove; a crash on each fuller pass |

No track had `inst=` or `pan=`, so every part sat in the centre and took its sound from the style's
role map. Default volumes: melody 0.8, harmony 0.45, arp 0.35 (0.4 with a tease intro), pad 0.45,
bass 0.75, drums 0.8, cymbals 0.5.

## Per-song audit (before the pilot)

Patches named are what each role plays in the song's home style. Volumes are melody / harmony / arp /
pad / bass / drums / cymbals.

| Song | Style | melody | harmony | arp | pad | bass | drums | Volumes | Suggested re-voicing |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Jingle Bells | Chiptune | Pulse lead | Square | Pulse arp | Square pad | Triangle bass | Noise kit | .8/.45/.4/.45/.75/.8/.5 | **Pilot.** Studio: celesta tune, marimba doubling, pizzicato arp, string bass |
| Deck the Halls | Synthwave | Saw lead | Square lead | Pluck | Warm pad | Synth bass | Gated kit | .8/.45/.4/.45/.75/.8/.5 | Keep the synth carol; maybe arp `bank:celesta` for sparkle, pan harmony/arp apart |
| Joy to the World | Orchestral | Strings | FM brass | Glockenspiel | String pad | Low strings | Timpani | .8/.45/.35/.45/.75/.8/.5 | arp `inst=harp` (concert harp, local); brass stays (the note says brass joins) |
| God Rest Ye | Techno | Acid | Square stab | Acid arp | Dark pad | Sub bass | 909 kit | .8/.45/.35/.45/.75/.8/.5 | Leave: the techno take is the point; at most pans |
| Hark! The Herald | Orchestral | Strings | FM brass | Glockenspiel | String pad | Low strings | Timpani | .8/.45/.4/.45/.75/.8/.5 | Intro "bells" are the glockenspiel arp; `inst=tubular-bells` would suit the intro but rings long under the 8th-note arp later, so try it quieter or leave |
| Good King Wenceslas | Chiptune | Pulse lead | Square | Pulse arp | Square pad | Triangle bass | Noise kit | .8/.45/.35/.45/.75/.8/.5 | Leave chip (the triangle bass riff is the hook) |
| We Wish You | Synthwave | Saw lead | Square lead | Pluck | Warm pad | Synth bass | Gated kit | .8/.45/.35/.45/.75/.8/.5 | Studio waltz: vibraphone tune, music-box doubling, concert-harp arp, string bass |
| O Christmas Tree | Orchestral | Concert flute (counter) | Strings (lead) | Glockenspiel | String pad | Low strings | Timpani | .8/.45/.35/.45/.75/.8/.5 | arp `inst=harp`; waltz bass `inst=pizzicato` (measured cello pizz) |
| Silent Night | Synthwave | Saw lead | Square lead | Pluck | Warm pad | Synth bass | Gated kit | .8/.45/.35/.45/.75/.8/.5 | **Pilot.** Studio: piano tune, music-box doubling, harp arp, string bass |
| O Come, All Ye Faithful | Cinematic | Grand piano (lead2) | Overdriven guitar (lead) | Analog synth | String section | Warm bass | Studio kit | .8/.5/.35/.45/.25/.8/.5 | **Pilot.** Tubular bells for the doubling, harp for the arp |
| Angels We Have Heard | Chiptune | Pulse lead | Square | Pulse arp | Square pad | Triangle bass | Noise kit | .95/.6/.4/.45/.18/.8/.5 | Leave chip (has a balance-ok on the bass) |
| The Holly and the Ivy | Lo-fi | FM Rhodes (lead2) | Muted trumpet (lead) | Muted pluck | Tape pad | Round bass | Dusty kit | .65/.6/.35/.45/.23/.8/.5 | waltz bass `inst=upright-bass` (Lo-fi's local name for string-bass) |
| In the Bleak Midwinter | Ambient | Music box | FM Rhodes | Music box | Washed pad | Soft sub | Dusty kit | .8/.45/.35/.45/.11/.8/.5 | **Pilot.** Tubular bells doubling, piano on the slow arp |
| Greensleeves | Orchestral | own script: flute + violins, harp, strings, cellos, timpani, pans set | | | | | | | Leave |

Where a style has no local name for an instrument, there are two ways in: move the song's home style
to Studio (every bank instrument by plain `inst=`; remixes still fall back to each style's role
patch), or use `inst=bank:<id>` (keeps that sound in every remix, so only where the sound is the
point of the part). Celesta and glockenspiel sound an octave above the written note, and the harmony
track is already written an octave up, so neither suits the harmony track (it would sound two
octaves up); they suit the melody or arp.

## Pilot (in `songs.mjs`, regenerated)

The arranger gained opt-in `insts` and `pans` recipe options; songs without them are byte-identical.

| Song | Home style | melody | harmony | arp | pad | bass | drums / cym | Volumes | Pans |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Jingle Bells | Chiptune → Studio | celesta | marimba | pizzicato | warm pad (role) | string-bass | studio kit (role) | 1/.4/.7/.3/.36/.6/.35 | harm -0.3, arp 0.3, cym 0.2 |
| Silent Night | Synthwave → Studio | grand-piano | music-box | concert-harp | warm pad (role) | string-bass | studio kit (role) | .8/.35/.45/.35/.6/.5/.3 | harm 0.25, arp -0.25 |
| O Come, All Ye Faithful | Cinematic | grand-piano (role now `lead`) | `bank:fm-bells` (role now `counter`) | `bank:concert-harp` | strings (role) | warm bass (role) | studio kit (role) | .8/.42/.45/.45/.25/.8/.5 | harm 0.2, arp -0.3 |
| In the Bleak Midwinter | Ambient | music box (role) | fm-bells | grand-piano | washed pad (role) | soft sub (role) | dusty kit (role) | .8/.25/.28/.45/.11/.8/.5 | harm 0.25, arp -0.25 |

O Come's melody moved from role `lead2` to role `lead` with `inst=grand-piano`, and its harmony from
`lead` to `counter`, so the balance check treats the piano as the lead and remixes play the tune on
each style's lead.

## Second round: new home styles for the five genre carols

The five carols still on Synthwave, Chiptune and Techno move to a style that fits a classic carol.
Their genre takes still play from the style buttons. Notes and chords are unchanged. The drum
grooves and arp speeds changed to fit the new styles.

| Song | Home style | melody | harmony | arp | pad | bass | drums | Volumes changed | Pans |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Deck the Halls | Synthwave → Orchestral | brass | strings | glockenspiel (role) | string pad (role) | low strings (role) | timpani, `orch` groove | drums .55, cym .4 | harm -0.25, arp 0.3 |
| God Rest Ye | Techno → Orchestral | strings (role) | woodwind (concert flute) | pizzicato | string pad (role) | low strings, off-beat (role) | timpani, `orch` groove | melody 1, harm .3, bass .45, drums .6 | harm 0.25, arp -0.3 |
| Good King Wenceslas | Chiptune → Studio | oboe | concert-flute | concert-harp (8ths) | string-pad | string-bass | studio kit, `march` groove | bass .45 | harm 0.25, arp -0.3, cym 0.2 |
| We Wish You | Synthwave → Studio | vibraphone | music-box | concert-harp (8ths) | warm pad (role) | string-bass, waltz | studio kit, waltz | bass .5 | harm 0.25, arp -0.3 |
| Angels We Have Heard | Chiptune → Cinematic | strings | `bank:choir-aah` | grand-piano | synth-pad (glass pad) | warm bass, walking (role) | studio kit, `orch` groove | melody 1, harm .25, arp .2, bass .2, drums .55 | harm 0.2, arp -0.3 |

Angels' old `# balance-ok` on the chip bass is gone, and a new one explains the choir swelling over
the final cadence (bars 65-66). Home styles across the 14 carols are now: Orchestral 6 (with
Greensleeves), Studio 4, Cinematic 2, Ambient 1, Lo-fi 1.
