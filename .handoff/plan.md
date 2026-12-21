## Goal

Add a fourth ambient scene, **Globe**, to the Holiday Radio page (`xmas/`): item 3 ("Snow globe") of the
"Ambient scenes" list in `docs/ideas.md`. The painting already exists at `public/xmas/scenes/globe.jpg`
(1376 × 768, made with Krea): an antique glass snow globe with a tiny snowy village and church inside, on a
carved wooden base with a brass band, on a dark polished table, by candlelight. Draw live over it:

1. **Snow inside the globe** that settles over time: at the start of each carol the globe gets a gentle shake,
   the snow is stirred up, then drifts slowly down through the water and settles on the ground inside the
   globe, where it stays until the next carol.
2. **Shake:** a small, quickly fading wobble of the globe and its base at the start of each carol.
3. **Music link:** accents give the still-falling snow a small swirl.

The scene is picked from the scene switch, which gets a fourth option, "Globe".

Read `AGENTS.md` first and follow its rules. Model the new scene on the Window scene (`src/ui/window-scene.ts`,
`src/ui/window-view.ts`): same backdrop loading, cover-fit placement, cached background layer, sprite approach,
music measurement and performance rules.

## Files to touch

- `src/ui/globe-view.ts` (new)
- `tests/globe-view.test.ts` (new)
- `src/ui/globe-scene.ts` (new)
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

1. Change `SceneName` to `'score' | 'fireplace' | 'window' | 'globe'`.
2. `parseSceneName(stored)` returns `'fireplace'`, `'window'` or `'globe'` for those strings, otherwise
   `'score'`.
3. `scenePath` stays as it is, so `'globe'` maps to `public/xmas/scenes/globe.jpg`.
4. Next to `WINDOW_LAYOUT`, add and export, as fractions of the painting's width (`cx`, `baseLeft`,
   `baseRight`) and height (everything else):

   ```ts
   /** Where the glass ball, its snowy floor and its base sit in the globe painting (fractions of its width and height). */
   export const GLOBE_LAYOUT = {
     cx: 0.5015,
     cy: 0.4466,
     radius: 0.3477, // of the painting's height
     floor: { top: 0.595, bottom: 0.63 },
     base: { left: 0.305, right: 0.705, top: 0.64, bottom: 0.91 },
   } as const;
   ```

5. In `tests/xmas-view.test.ts`:
   - extend the `parseSceneName` test: `'globe'` → `'globe'`;
   - add `scenePath('/drumline-radio/', 'globe')` → `'/drumline-radio/xmas/scenes/globe.jpg'`;
   - add the same `existsSync(...)` check the window test uses, for `scenePath('', 'globe')`.

### 2. Pure helpers (`src/ui/globe-view.ts`, new; no DOM, no audio)

Export, each with a short doc comment:

- `GLOBE_FLAKES = 220`.
- `SHAKE_TIME = 1.4`: seconds the wobble lasts.
- `SHAKE_ANGLE = 0.011`: the wobble's largest tilt, in radians.
- `shakeAngle(t: number): number`: the globe's tilt `t` seconds after a shake starts:
  `0` when `t < 0` or `t >= SHAKE_TIME`, otherwise
  `SHAKE_ANGLE * Math.sin(t * Math.PI * 2 * 2.2) * (1 - t / SHAKE_TIME) ** 2`.
- `FALL_SPEED = { min: 0.012, max: 0.03 }`: how fast a flake sinks through the water, in globe radii per
  second (so the snow takes about a minute to settle).
- `fallSpeed(random: () => number): number`: `FALL_SPEED.min + random() * (FALL_SPEED.max - FALL_SPEED.min)`.
- `STIR_SPEED = 0.35`: the largest speed a shake gives a flake, in globe radii per second.
- `WATER_DRAG = 1.6`: how fast a stirred flake's extra speed dies away (per second, exponential).
- `drag(speed: number, dt: number): number`: `speed * Math.exp(-WATER_DRAG * Math.max(0, dt))`.
- `SWIRL = 0.06`: the push an accent gives each falling flake, in globe radii per second.
- `inGlobe(x: number, y: number, inset: number): boolean`: whether the point `(x, y)`, in globe radii from the
  globe's centre, lies inside the ball with `inset` radii to spare: `Math.hypot(x, y) <= 1 - inset`.
- `isNewCarol(prevTimeline: unknown, timeline: unknown, prevPosition: number, position: number): boolean`:
  true when `timeline !== null` and either `timeline !== prevTimeline`, or `position < 0.5 && prevPosition >=
  1.5` (the carol was sent back to its start). Use plain `unknown` so the helper stays free of Toneweft types.

### 3. Tests (`tests/globe-view.test.ts`, new)

- `shakeAngle`: `(-1)` is 0, `(0)` is 0, `(SHAKE_TIME)` is 0, `(SHAKE_TIME + 1)` is 0; for `t` in steps of
  0.05 from 0 to `SHAKE_TIME`, `Math.abs(shakeAngle(t)) <= SHAKE_ANGLE`; some `t` below 0.3 gives
  `Math.abs(shakeAngle(t)) > SHAKE_ANGLE / 2`.
- `fallSpeed`: `random` returning 0 gives `FALL_SPEED.min`, 0.999 stays below `FALL_SPEED.max`.
- `drag`: `drag(1, 0)` is 1; `drag(1, 10)` is below 0.001; `drag(1, -1)` is 1.
- `inGlobe`: `(0, 0, 0)` true; `(1, 0, 0)` true; `(0.99, 0, 0.05)` false; `(0.7, 0.7, 0)` true; `(0.8, 0.8, 0)`
  false.
- `isNewCarol`: `(null, null, 0, 0)` false; `(a, b, 30, 1)` true for two different objects; `(a, a, 30, 31)`
  false; `(a, a, 60, 0.2)` true; `(a, a, 1, 1.1)` false.

### 4. The scene (`src/ui/globe-scene.ts`, new)

Export `createGlobeScene(canvas: HTMLCanvasElement): Scene` (`Scene` from `./xmas-scene`). Follow
`createWindowScene` for structure: `setBackdrop`, `paintingPlacement` (cover-fit keeping the painting's
bottom in view), canvas sizing with `sceneRatio`, `dt` capped at 0.1 s, and the doc comment at the top of the
file.

Geometry, in CSS pixels from the placement `place`: globe centre `gx = place.x0 + GLOBE_LAYOUT.cx * place.w`,
`gy = place.y0 + GLOBE_LAYOUT.cy * place.h`, radius `gr = GLOBE_LAYOUT.radius * place.h`.

1. **Room layer:** a cached offscreen canvas, rebuilt only when the pixel size changes or the painting loads,
   holding the painting cover-fitted on a `#0a0605` fill. Until the painting loads, paint a placeholder into
   it: a dark brown fill, a slightly lighter table band from `GLOBE_LAYOUT.base.bottom` down, a dark wooden
   base rectangle at `GLOBE_LAYOUT.base`, and a faint pale circle outline (`rgba(220, 235, 255, 0.25)`, 2 px)
   at the globe.
2. **Globe layer:** a second cached offscreen canvas, rebuilt with the room layer, holding only the globe
   and its base cut out of the room layer: clip to the union of the circle (`gx, gy, gr + 2`) and the base
   rectangle, then draw the room layer into it.
3. **Settled layer:** a third cached offscreen canvas at the same pixel size, holding the snow that has come
   to rest. It is cleared on every shake and on every layout rebuild. When a flake settles, draw its sprite
   into this layer once (at its rest position, `globalAlpha` 0.9), and stop drawing it as a moving flake.
   Never redraw the whole settled layer per frame; only add to it.
4. **Flakes:** a fixed pool of `GLOBE_FLAKES` made once. Each holds `x, y` in globe radii from the centre,
   `vx, vy` (extra stirred speed, globe radii per second), `fall` (from `fallSpeed(Math.random)`), `size`
   (0.012–0.026 globe radii), `phase`, `restY` (a random value between `GLOBE_LAYOUT.floor.top` and
   `GLOBE_LAYOUT.floor.bottom`, turned into globe radii: `(restY * place.h - gy) / gr`, computed when drawing
   so it follows the layout), and `settled: boolean`. The flake sprite is made once: a soft white dot fading
   to `rgba(230, 240, 255, 0)`, like the Window scene's snow sprite.
5. **Shake:** keep `shakeAt` (the `performance.now() / 1000` time of the last shake, starting at `-Infinity`).
   In `draw`, when `isNewCarol(lastTimeline, timeline, lastPosition, position)` is true, shake:
   `shakeAt = now`, clear the settled layer, and for every flake set `settled = false`, a random position
   inside the ball (`inGlobe(x, y, 0.08)` and `y` above the flake's rest height, retrying with
   `Math.random()` until it fits), and a random stirred speed: an angle `θ` in `0..2π` and a speed up to
   `STIR_SPEED`, `vx = cos θ · s`, `vy = sin θ · s - STIR_SPEED * 0.5` (biased upward). Remember `lastTimeline`
   and `lastPosition` after the check. The very first draw with a timeline counts as a new carol, so the snow
   starts stirred up.
6. **Flake motion,** only while `playing` is true, each frame for each unsettled flake:
   - accents: from the notes that just started (collected as in `window-scene.ts`, measured with
     `fireProfile` / `fireResponse` from `./fireplace-view`), when `fireResponse(...).sparks > 0`, add
     `SWIRL` to `vx` in a random direction (±) and `-SWIRL * 0.5` to `vy`;
   - `vx = drag(vx, dt)`, `vy = drag(vy, dt)`;
   - `x += (vx + Math.sin(now * 0.7 + phase) * 0.01) * dt`, `y += (vy + fall) * dt`;
   - if the flake leaves the ball (`!inGlobe(x, y, size)`), pull it back to the edge along the line to the
     centre and set `vx`, `vy` to `-0.3` times their values;
   - if `y >= restY` and `Math.hypot(vx, vy) < 0.05`, the flake settles: set `settled = true`, `y = restY`,
     and draw it into the settled layer.
7. **Draw order each frame:**
   - draw the room layer;
   - work out the tilt `a = shakeAngle(now - shakeAt)`; when `a !== 0`, draw the globe layer again over the
     room, rotated by `a` about the base's bottom centre (`place.x0 + GLOBE_LAYOUT.cx * place.w`,
     `place.y0 + GLOBE_LAYOUT.base.bottom * place.h`);
   - with the same rotation applied (`a`, about the same point; none when `a` is 0), clip to the ball
     (`gx, gy, gr`), then draw the settled layer, then every unsettled flake at
     `(gx + x * gr, gy + y * gr)`, size `size * gr` CSS px, `globalAlpha` 0.85;
   - reset transform, `globalAlpha` and composite at the end, as `window-scene.ts` does.
8. When paused nothing moves: skip the motion step and use the time of the last playing frame for the
   wobble, as `window-scene.ts` does with `visualNow`, so the paused frame is still.
9. **Performance rules:** no canvas shadows, no gradients made per frame (sprites and cached layers only),
   nothing allocated per frame beyond the `started` array, and the shake's reposition loop only runs on a
   shake.

### 5. Wire it in

1. `src/xmas.ts`: import `createGlobeScene` from `./ui/globe-scene`; after the window setup add
   `const globeScene = createGlobeScene(canvas);` and
   `globeScene.setBackdrop(scenePath(import.meta.env.BASE_URL, 'globe'), wakeScene);`; make `sceneFor` return
   `globeScene` for `'globe'`. Leave the crackle logic as it is.
2. `xmas/index.html`: in `.xmas-scene-switch`, after the Window button, add
   `<button type="button" class="xmas-scene-option" role="radio" data-scene="globe" aria-checked="false">Globe</button>`.
3. `src/ui/xmas.css`: every rule that has a `.xmas[data-scene='window']` selector gets the same selector for
   `'globe'` added to it (including the `data-clock` ones and the one inside the media query). Update the
   comment above the `.xmas-now` rule to name the Globe too. Then check `.xmas-scene-switch` /
   `.xmas-scene-option` and the controls row: the four scene buttons must still fit, wrapping onto their own
   line on narrow screens the way the controls row already wraps, never overflowing the screen at 360 px wide.
   If they would overflow, reduce `.xmas-scene-option`'s horizontal padding and font size inside the existing
   narrow-screen media query only.

### 6. Docs

1. `docs/ideas.md`, "Ambient scenes": in the opening paragraph name the Globe (`src/ui/globe-scene.ts`) along
   with the Fireplace and the Window, and the switch as Score / Fireplace / Window / Globe; change item 3 to
   `**Snow globe:** built.` Leave items 1, 2 and 4–6 and the rest of the file as they are.
2. `README.md`, Holiday Radio bullet: change "Score / Fireplace / Window switch" to
   "Score / Fireplace / Window / Globe switch", and after the Window sentence add one sentence: the Globe scene
   is an antique snow globe with a little village inside (painted with Krea) that gets a gentle shake at the
   start of each carol; the snow swirls up, then drifts down and settles over the carol, and the carol's
   accents stir what is still falling.
3. `docs/how-it-works.md`, holiday paragraph: change the switch to Score / Fireplace / Window / Globe, and
   after the Window description add: `createGlobeScene()` in `globe-scene.ts` draws
   `public/xmas/scenes/globe.jpg` (`GLOBE_LAYOUT` in `xmas-view.ts` gives the ball, its snowy floor and its
   base) into a cached layer; at the start of each carol (`isNewCarol` in `globe-view.ts`) the globe wobbles
   (`shakeAngle`, drawn from a cut-out globe layer) and the snow is stirred up, then sinks (`fallSpeed`,
   slowed by `drag`) and settles into a cached layer that is only added to, so a settled flake costs nothing;
   accents stir what is still falling (`SWIRL`).

## Acceptance

- `npm run typecheck` exits 0.
- `npm test` exits 0.
- `npm run build` exits 0.
- `grep -c 'data-scene="globe"' xmas/index.html` prints `1`.
- `grep -c "Snow globe:\*\* built" docs/ideas.md` prints `1`.
- `grep -c "Tree close-up" docs/ideas.md` prints `1`.
- `git diff --name-only -- src/ui/ui.ts src/main.ts index.html vite.config.ts src/pwa public package.json package-lock.json src/ui/window-scene.ts src/ui/fireplace-scene.ts` prints nothing.

## Parallel work

None — do it sequentially.

## Constraints

- Do not commit, push, or switch branches.
- Do not touch files outside **Files to touch**, except `.handoff/report.md`. `public/xmas/scenes/globe.jpg`
  already exists: don't change, move or re-encode it.
- Don't change `src/ui/window-scene.ts`, `src/ui/window-view.ts`, `src/ui/fireplace-scene.ts` or
  `src/ui/fireplace-view.ts`; only import from the view files.
- `src/ui/globe-view.ts` and `src/ui/xmas-view.ts` stay free of the DOM and audio.
- No `localStorage` calls except through the existing `load`/`save` helpers.
- No new dependencies. Do not run `npm install`. Do not start a dev server.

## Out of scope

Other scenes (Tree close-up, Northern lights, Model train), any sound for the Globe scene, and any change to
the radio page or to the shared build, PWA or service-worker code.

## If blocked

Stop and write the reason in `.handoff/report.md`, naming the step, the file and the exact error. Do not
improvise around a failing command.
