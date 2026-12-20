## Goal

Add a third ambient scene, **Window**, to the Holiday Radio page (`xmas/`): item 2 ("Frosted window") of the
"Ambient scenes" list in `docs/ideas.md`. The painting already exists at `public/xmas/scenes/window.jpg`
(1376 × 768, made with Krea): a dark wood-panelled room looking out through a two-sash window at a snowy
village street at dusk, with a lit candle in a brass holder and a sprig of holly on the sill. Draw live over it:

1. **Snow** falling outside, seen only through the glass.
2. **Frost** creeping in from the edges and corners of each sash as the carol plays.
3. **Candle** flame flicker and a soft warm glow on the sill, flaring a little on the carol's accents.

The scene is picked from the Score / Fireplace switch, which gets a third option, "Window".

Read `AGENTS.md` first and follow its rules. Model the new scene on the Fireplace scene
(`src/ui/fireplace-scene.ts`, `src/ui/fireplace-view.ts`): same backdrop loading, cover-fit placement, cached
background layer, sprite approach and performance rules.

## Files to touch

- `src/ui/window-view.ts` (new)
- `tests/window-view.test.ts` (new)
- `src/ui/window-scene.ts` (new)
- `src/ui/xmas-view.ts`
- `tests/xmas-view.test.ts`
- `src/xmas.ts`
- `xmas/index.html`
- `src/ui/xmas.css`
- `docs/ideas.md`
- `docs/how-it-works.md`
- `README.md`

## Steps

### 1. Scene name and painting layout (`src/ui/xmas-view.ts`)

1. Change `SceneName` to `'score' | 'fireplace' | 'window'`.
2. `parseSceneName(stored)` returns `'fireplace'` for `'fireplace'`, `'window'` for `'window'`, otherwise
   `'score'`.
3. `scenePath` stays as it is (`${base}xmas/scenes/${name}.jpg`), so `'window'` maps to
   `public/xmas/scenes/window.jpg`.
4. Next to `FIREPLACE_FIRE`, add and export, as fractions of the painting's width and height:

   ```ts
   /** Where the glass and the candle sit in the window painting (fractions of its width and height). */
   export const WINDOW_LAYOUT = {
     panes: [
       { left: 0.175, right: 0.461, top: 0, bottom: 0.765 },
       { left: 0.544, right: 0.828, top: 0, bottom: 0.765 },
     ],
     candle: { cx: 0.272, tip: 0.612, wick: 0.697 },
   } as const;
   ```

5. In `tests/xmas-view.test.ts`:
   - extend the `parseSceneName` test: `'window'` → `'window'`;
   - add `scenePath('/drumline-radio/', 'window')` → `'/drumline-radio/xmas/scenes/window.jpg'`;
   - add the same `existsSync(...)` check the fireplace test uses, for `scenePath('', 'window')`.

### 2. Pure helpers (`src/ui/window-view.ts`, new; no DOM, no audio)

Export:

- `FROST_REACH = { start: 0.06, end: 0.42 }`: how far frost reaches in from a sash's edges, as a fraction of
  the sash's half-width, at the start and the end of a carol.
- `FROST_STAGES = 16`.
- `frostReach(position: number, duration: number): number`: with `t = duration > 0 ? clamp(position / duration,
  0, 1) : 0`, returns `FROST_REACH.start + (FROST_REACH.end - FROST_REACH.start) * (1 - (1 - t) ** 2)`.
- `frostStage(reach: number): number`: `Math.round(clamp((reach - FROST_REACH.start) / (FROST_REACH.end -
  FROST_REACH.start), 0, 1) * FROST_STAGES)`, an integer `0..FROST_STAGES`.
- `stageReach(stage: number): number`: the inverse, `FROST_REACH.start + (stage / FROST_STAGES) *
  (FROST_REACH.end - FROST_REACH.start)`.
- `edgeDepth(u: number, v: number): number` for a point in a sash, `u` and `v` each in `0..1` across the sash:
  the distance to the nearest edge as a fraction of half the shorter side,
  `Math.min(u, 1 - u, v, 1 - v) * 2`, then reduced near corners:
  `Math.max(0, depth - 0.35 * (1 - Math.min(1, Math.hypot(Math.min(u, 1 - u), Math.min(v, 1 - v)) * 2.5)))`.
  The result is in `0..1`; 0 is on an edge. Frost crystals with `edgeDepth <= reach` are drawn.
- `MAX_FLAKES = 160`.
- `snowShare(energy: number): number`: the share of `MAX_FLAKES` that falls, `0.55 + 0.45 * clamp(energy / 2,
  0, 1)`. `energy` is the running value from `nextEnergy` in `fireplace-view.ts` (0 silence, 1 the carol's
  average, 2 loud).
- `CANDLE_FLARE = 0.35`: the flare an accent gives the candle.
- `candleFlare(flare: number, push: number, dt: number): number`: `clamp(flare * Math.exp(-Math.max(0, dt) /
  0.35) + push, 0, 0.6)`.

`clamp` is a local, unexported helper. Write a short doc comment on each export.

### 3. Tests (`tests/window-view.test.ts`, new)

- `frostReach`: `(0, 100)` → `FROST_REACH.start`; `(100, 100)` → `FROST_REACH.end`; `(50, 100)` lies strictly
  between them; `(10, 0)` → `FROST_REACH.start`; `(200, 100)` → `FROST_REACH.end`.
- `frostStage` / `stageReach`: `frostStage(FROST_REACH.start)` is 0, `frostStage(FROST_REACH.end)` is
  `FROST_STAGES`, and `frostStage(stageReach(k)) === k` for every `k` from 0 to `FROST_STAGES`.
- `edgeDepth`: `(0, 0.5)` is 0; `(0.5, 0.5)` is 1; `(0.05, 0.05)` is less than `(0.05, 0.5)`; every value for
  `u, v` in `{0, 0.1, …, 1}` lies in `0..1`.
- `snowShare`: `(0)` is 0.55, `(2)` is 1, `(5)` is 1, and `(1)` lies between.
- `candleFlare`: `(0, CANDLE_FLARE, 0)` is `CANDLE_FLARE`; `(0.5, 0, 10)` is below 0.001; `(0.5, 0.5, 0)` is 0.6.

### 4. The scene (`src/ui/window-scene.ts`, new)

Export `createWindowScene(canvas: HTMLCanvasElement): Scene` (`Scene` from `./xmas-scene`). Follow
`createFireplaceScene` for structure:

1. **Backdrop:** `setBackdrop(url, onReady)` exactly as in `fireplace-scene.ts` (load the image, keep only the
   latest wanted URL, call `onReady` on load, reset the layer key). `paintingPlacement(width, height)` is the
   same cover-fit as in `fireplace-scene.ts`, keeping the painting's bottom in view.
2. **Canvas size:** the same `sceneRatio(window.devicePixelRatio || 1)` sizing and `dt` handling (capped at
   0.1 s) as `fireplace-scene.ts`.
3. **Room layer:** a cached offscreen canvas, rebuilt only when the pixel size changes or the painting loads,
   holding the painting cover-fitted on a `#07060a` fill. Until the painting loads, paint a simple placeholder
   into it instead: a dark brown room fill, two dark blue rectangles where the panes sit (use `WINDOW_LAYOUT`
   on a 1376 × 768 box cover-fitted the same way), and a lighter strip for the sill.
4. **Frost layer:** a second cached offscreen canvas at the same pixel size, rebuilt only when the pixel size
   changes, the painting loads, or `frostStage(frostReach(position, duration))` changes (at most
   `FROST_STAGES + 1` rebuilds per carol). Build it from a crystal list made once with a seeded random
   (`seeded()` as in `fireplace-scene.ts`, seed 1225): 700 crystals per pane, each `{ u, v, size, angle,
   alpha }` with `u, v` in `0..1`, `size` 0.006–0.02 of the pane's height, `angle` random, and `alpha`
   0.25–0.6. On rebuild, clear the layer, then for each pane and each crystal with `edgeDepth(u, v) <=
   stageReach(stage)` draw the crystal sprite at the pane position `(left + u * (right - left), top + v *
   (bottom - top))` in placement coordinates, rotated by `angle`, at `globalAlpha = alpha * (1 -
   edgeDepth(u, v) / stageReach(stage)) ** 0.5`. The crystal sprite is made once: a small offscreen canvas
   (32 × 32) with six thin pale blue-white strokes (`rgba(225, 240, 255, 0.9)`) radiating from the centre,
   each with two short side branches. After the crystals, fill a faint even haze over each pane with
   `rgba(220, 235, 255, 0.05)`, clipped to the panes, and keep it within the frosted depth only: draw it
   as four edge strips each `stageReach(stage) * 0.5 * min(paneWidth, paneHeight)` thick.
   When no timeline is playing (`timeline === null`), use stage 0.
5. **Draw order each frame:** room layer → snow (clipped to the panes) → frost layer → candle glow and flame.
6. **Snow:** a fixed pool of `MAX_FLAKES` flakes made once, in pane-space coordinates across the whole window
   span (`x` from the left pane's left to the right pane's right, `y` from the panes' top to bottom), each with
   a size of 2.5–5.5 CSS px, a fall speed of 18–45 px/s, a sway phase, and a depth in `0..1` (bigger and faster
   when nearer). Only the first `Math.round(MAX_FLAKES * snowShare(energy))` flakes are drawn and moved. A
   flake that falls below the panes' bottom wraps to the top at a new random `x`. Draw them with a flake
   sprite made once: a soft round dot, white at the centre fading to `rgba(200, 220, 255, 0)`, drawn at
   `globalAlpha` 0.55–0.95 (by depth), slightly bluish so it shows against the bright snowy street. Clip to the
   two pane rectangles with one `ctx.save()`, one path of two `rect()`s, `ctx.clip()`, then `ctx.restore()`
   after the flakes. The flakes move only while `playing` is true.
7. **Music link:** measure the carol once with `fireProfile` and keep `energy` with `nextEnergy`, exactly as
   `fireplace-scene.ts` does (import both from `./fireplace-view`, plus `fireResponse` and the `FireNote`
   type). Each frame, from the notes that just started (collected the same way as in `fireplace-scene.ts`),
   take `fireResponse(started, profile)`; feed its `loudness` to `nextEnergy`, and when its `sparks` is above
   0, push the candle by `CANDLE_FLARE`. Keep `flare = candleFlare(flare, push, dt)`.
8. **Candle:** at `WINDOW_LAYOUT.candle` mapped through the placement (`cx`, `tip`, `wick` give the flame's
   x, its top and its base; `unit = place.h`). Sprites made once: a flame sprite (a narrow teardrop, white-gold
   core to orange edge to transparent) and a glow sprite (a round soft warm orange glow), each built once with
   gradients at creation, as `makeFlameSprite`/`makeGlowSprite` do in `fireplace-scene.ts`. Each frame, with
   `flicker = 0.5 + 0.25 * (sin(now * 2π * 3.1 + a) + sin(now * 2π * 5.3 + b))` for two fixed phases `a`, `b`:
   - draw the glow with `globalCompositeOperation = 'lighter'`, centred halfway between `tip` and `wick`,
     size `unit * (0.32 + 0.06 * flicker + 0.25 * flare)`, `globalAlpha = 0.22 + 0.12 * flicker + 0.3 * flare`;
   - draw a second, wider and flatter glow on the sill below the candle (centre at `wick + 0.05` of the
     painting's height, width `unit * 0.55`, height `unit * 0.14`), `globalAlpha = 0.12 + 0.08 * flicker +
     0.15 * flare`;
   - draw the flame sprite over the painted flame, base at `wick`, height `(wick - tip) * unit * (0.95 + 0.12 *
     flicker + 0.4 * flare)`, width 0.32 of its height, with a small horizontal sway
     (`sin(now * 2π * 1.7) * 0.04` as a skew, the way the fireplace tongues use `setTransform`),
     `globalAlpha = 0.55 + 0.25 * flicker`.
   The flame and glow move only while `playing` is true; when paused, keep `now` fixed at the last playing
   time so the paused frame is still.
9. **Performance rules:** no canvas shadows, no gradients made per frame (sprites and layers only), nothing
   allocated per frame beyond what `fireplace-scene.ts` already does for `started`, and reset
   `globalAlpha`/`globalCompositeOperation`/transform at the end of `draw`. The page's own loop in
   `src/xmas.ts` already stops drawing while paused; don't change that loop.
10. Put a doc comment at the top of the file like the one in `fireplace-scene.ts`.

### 5. Wire it in

1. `src/xmas.ts`:
   - import `createWindowScene` from `./ui/window-scene`;
   - after the fireplace setup, add
     `const windowScene = createWindowScene(canvas);`
     `windowScene.setBackdrop(scenePath(import.meta.env.BASE_URL, 'window'), wakeScene);`
   - add a function `sceneFor(name: SceneName): Scene` returning `fireplaceScene` for `'fireplace'`,
     `windowScene` for `'window'`, else `scoreScene`, and use it in both places that choose the scene today
     (the `let scene` start-up line and `setScene`).
   - Leave the crackle logic as it is (it stays Fireplace-only).
2. `xmas/index.html`: in `.xmas-scene-switch`, after the Fireplace button, add
   `<button type="button" class="xmas-scene-option" role="radio" data-scene="window" aria-checked="false">Window</button>`.
3. `src/ui/xmas.css`: every rule whose selector has `.xmas[data-scene='fireplace']` gets the same rule for
   `'window'`, by adding a second selector to that rule (for example
   `.xmas[data-scene='fireplace'] .xmas-now, .xmas[data-scene='window'] .xmas-now { … }`), including the ones
   inside media queries and the `data-clock` ones. Update the comment above the `.xmas-now` rule to say it is
   for the Fireplace and the Window. Check that the switch's three buttons still fit on one row at 360 px wide
   by reading the `.xmas-scene-switch`/`.xmas-scene-option` rules; if their padding would not fit three, reduce
   the option's horizontal padding in a rule scoped to `.xmas-scene-option` only.

### 6. Docs

1. `docs/ideas.md`, "Ambient scenes" section:
   - in the opening paragraph, say the Fireplace and the Window (`src/ui/window-scene.ts`) are built;
   - change item 2 to `**Frosted window:** built.`
   Leave items 1 and 3–6 and the rest of the file as they are.
2. `README.md`, Holiday Radio bullet: change "A Score / Fireplace switch" to "A Score / Fireplace / Window
   switch", and after the crackle sentence add one sentence: the Window scene looks out of a dark room at a
   snowy village street (painted with Krea), with snow falling past the glass, frost creeping in from the
   edges as the carol goes on, and a candle on the sill that flickers and flares on the carol's accents.
3. `docs/how-it-works.md`, in the holiday paragraph: change "A Score / Fireplace switch picks the `Scene`" to
   name the third scene, and after the crackle sentence add a short description: `createWindowScene()` in
   `window-scene.ts` draws `public/xmas/scenes/window.jpg` (`WINDOW_LAYOUT` in `xmas-view.ts` gives its panes
   and candle) into a cached layer, with snow clipped to the panes (`snowShare` sets how much falls from the
   music's energy), a frost layer rebuilt only when `frostStage(frostReach(...))` changes, so the frost creeps
   in over each carol (`window-view.ts`), and a candle flame and glow drawn from sprites made once that flare
   on accents (`candleFlare`).

## Acceptance

- `npm run typecheck` exits 0.
- `npm test` exits 0.
- `npm run build` exits 0.
- `grep -c 'data-scene="window"' xmas/index.html` prints `1`.
- `grep -c "Frosted window:\*\* built" docs/ideas.md` prints `1`.
- `grep -c "Tree close-up" docs/ideas.md` prints `1`.
- `git diff --name-only -- src/ui/ui.ts src/main.ts index.html vite.config.ts src/pwa public package.json package-lock.json` prints nothing.

## Parallel work

None — do it sequentially.

## Constraints

- Do not commit, push, or switch branches.
- Do not touch files outside **Files to touch**, except `.handoff/report.md`. `public/xmas/scenes/window.jpg`
  already exists: don't change, move or re-encode it.
- Don't change `src/ui/fireplace-scene.ts` or `src/ui/fireplace-view.ts`; only import from `fireplace-view.ts`.
- `src/ui/window-view.ts` and `src/ui/xmas-view.ts` stay free of the DOM and audio.
- No `localStorage` calls except through the existing `load`/`save` helpers.
- No new dependencies. Do not run `npm install`. Do not start a dev server.

## Out of scope

Other scenes (Snow globe, Tree close-up, Northern lights, Model train), any sound for the Window scene, and
any change to the radio page or to the shared build, PWA or service-worker code.

## If blocked

Stop and write the reason in `.handoff/report.md`, naming the step, the file and the exact error. Do not
improvise around a failing command.
