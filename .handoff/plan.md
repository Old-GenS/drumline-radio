## Goal

Add a fifth ambient scene, **Tree**, to the Holiday Radio page (`xmas/`): item 4 ("Tree close-up") of the
"Ambient scenes" list in `docs/ideas.md`. The painting already exists at `public/xmas/scenes/tree.jpg`
(1376 × 768, made with Krea): a close-up of Christmas tree branches with old glass baubles, tinsel, a wooden
ornament, and a string of four unlit old-fashioned clear bulbs, in a dark room. Draw live over it:

1. **The four painted bulbs light up:** each gets a warm glow that breathes slowly.
2. **Soft out-of-focus tree lights (bokeh):** about 30 large, soft, round lights scattered over the picture,
   each breathing slowly at its own pace.
3. **Twinkles on the melody:** each melody note makes one light (a bulb or a bokeh light, picked by the note's
   pitch) flash brighter for a moment.

The scene is picked from the scene switch, which gets a fifth option, "Tree".

Read `AGENTS.md` first and follow its rules. Model the new scene on the Window scene (`src/ui/window-scene.ts`,
`src/ui/window-view.ts`): same backdrop loading, cover-fit placement, cached background layer, sprite approach,
note collection and performance rules.

## Files to touch

- `src/ui/tree-view.ts` (new)
- `tests/tree-view.test.ts` (new)
- `src/ui/tree-scene.ts` (new)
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

1. Change `SceneName` to `'score' | 'fireplace' | 'window' | 'globe' | 'tree'`.
2. `parseSceneName(stored)` returns `'fireplace'`, `'window'`, `'globe'` or `'tree'` for those strings,
   otherwise `'score'`. Write it as a lookup against a `const` list of the ambient names instead of a longer
   chain of `?:`.
3. Next to `GLOBE_LAYOUT`, add and export, as fractions of the painting's width (`x`) and height (`y`, `r`):

   ```ts
   /** Where the four painted bulbs sit in the tree painting (fractions of its width and height). */
   export const TREE_BULBS = [
     { x: 0.707, y: 0.523 },
     { x: 0.75, y: 0.749 },
     { x: 0.614, y: 0.898 },
     { x: 0.531, y: 0.098 },
   ] as const;
   /** The radius of a painted bulb's glass, as a fraction of the painting's height. */
   export const TREE_BULB_RADIUS = 0.033;
   ```

4. In `tests/xmas-view.test.ts`:
   - extend the `parseSceneName` test: `'tree'` → `'tree'`, and keep `'globe'`, `'window'`, `'fireplace'`;
   - add `scenePath('/drumline-radio/', 'tree')` → `'/drumline-radio/xmas/scenes/tree.jpg'`;
   - add the same `existsSync(...)` check the globe test uses, for `scenePath('', 'tree')`;
   - check every `TREE_BULBS` entry has `x` and `y` strictly between 0 and 1.

### 2. Pure helpers (`src/ui/tree-view.ts`, new; no DOM, no audio)

Export, each with a short doc comment:

- `BOKEH_LIGHTS = 30`.
- `BREATH_PERIOD = { min: 4, max: 9 }`: seconds for one slow breath of a light.
- `breath(time: number, period: number, phase: number): number`: a light's slow breathing,
  `0.5 + 0.5 * Math.sin((time / period) * Math.PI * 2 + phase)`, in `0..1`.
- `TWINKLE_DECAY = 0.45`: seconds for a twinkle to fall to about a third (exponential time constant).
- `TWINKLE_MAX = 1`.
- `nextTwinkle(twinkle: number, push: number, dt: number): number`:
  `Math.min(TWINKLE_MAX, Math.max(0, twinkle * Math.exp(-Math.max(0, dt) / TWINKLE_DECAY) + push))`.
- `twinklePush(velocity: number): number`: how much a melody note of MIDI velocity 1–127 lights its light,
  `0.45 + 0.55 * Math.min(1, Math.max(0, velocity / 127))`.
- `MELODY_ROLES = ['lead', 'lead2'] as const`, and `isMelody(role: string): boolean`, true for those roles.
- `twinkleIndex(pitch: number, count: number): number`: which light a pitch lights,
  `((Math.round(pitch) * 7) % count + count) % count` (steps of a fifth, so neighbouring notes light lights
  far apart); returns 0 when `count <= 0`.

### 3. Tests (`tests/tree-view.test.ts`, new)

- `breath`: stays within `0..1` for `time` from 0 to 20 in steps of 0.25 with period 5 and phase 1; `breath(0,
  4, 0)` is 0.5; `breath(1, 4, 0)` is 1 (within 1e-9).
- `nextTwinkle`: `(0, 0.5, 0)` is 0.5; `(1, 0, 10)` is below 0.001; `(0.9, 0.9, 0)` is `TWINKLE_MAX`;
  `(0.5, 0, -1)` is 0.5.
- `twinklePush`: `(127)` is 1; `(0)` is 0.45; `(64)` lies between.
- `isMelody`: `'lead'` and `'lead2'` true; `'bass'`, `'pad'`, `'drums'` false.
- `twinkleIndex`: for `count` 34 and every pitch from 0 to 127, the result is an integer in `0..33`;
  `twinkleIndex(60, 34)` differs from `twinkleIndex(61, 34)`; `twinkleIndex(60, 0)` is 0.

### 4. The scene (`src/ui/tree-scene.ts`, new)

Export `createTreeScene(canvas: HTMLCanvasElement): Scene` (`Scene` from `./xmas-scene`). Follow
`createWindowScene` for structure: `setBackdrop`, `paintingPlacement` (cover-fit keeping the painting's
bottom in view), canvas sizing with `sceneRatio`, `dt` capped at 0.1 s, `visualNow` frozen while paused, and a
doc comment at the top of the file.

1. **Room layer:** a cached offscreen canvas, rebuilt only when the pixel size changes or the painting loads,
   holding the painting cover-fitted on a `#08070a` fill. Until the painting loads, paint a placeholder: a
   dark green-black fill (`#0c140f`) with a few darker diagonal branch strokes.
2. **Sprites, made once:**
   - a bulb glow sprite (128 × 128): a radial gradient, `rgba(255, 236, 190, 1)` at the centre,
     `rgba(255, 190, 100, 0.55)` at 0.25, `rgba(255, 150, 60, 0)` at 1;
   - three bokeh sprites (128 × 128), each a soft disc: a radial gradient flat at its colour from 0 to 0.55,
     then fading to transparent at 1, with a faintly brighter rim at 0.8 (bokeh look). Colours: warm gold
     `rgba(255, 205, 120, a)`, amber `rgba(255, 160, 80, a)`, and a pale cool white `rgba(220, 230, 255, a)`,
     with `a` 0.9 at the centre.
3. **Lights, made once** with a seeded random (`seeded()` as in `window-scene.ts`, seed 2512):
   - the four bulbs from `TREE_BULBS`, each `{ period, phase, twinkle: 0 }` with `period` in `BREATH_PERIOD`;
   - `BOKEH_LIGHTS` bokeh lights, each `{ u, v, size, sprite, period, phase, alpha, twinkle: 0 }`: `u` 0–1
     across the painting's width, `v` 0–1 down its height, `size` 0.05–0.13 of the painting's height (a few
     bigger, nearer ones: square a random 0–1 and scale), `sprite` 0–2 (gold twice as likely as the others),
     and `alpha` 0.12–0.3.
   The light list for twinkles is the bulbs first, then the bokeh lights (`count = 4 + BOKEH_LIGHTS`).
4. **Melody twinkles,** only while `playing`: from the notes that just started (collected as in
   `window-scene.ts`, with the track's role), for each note whose role `isMelody`, take its highest pitch
   (`Math.max(...note.pitches)`; skip notes with no pitches), pick the light `twinkleIndex(pitch, count)` and
   add `twinklePush(note.velocity)` to that light's push for this frame. Then every light's `twinkle =
   nextTwinkle(twinkle, push, dt)`. `notesBetween` gives `ScheduledNote`s with `pitches: number[]`.
   When paused, leave the twinkles as they are.
5. **Draw order each frame,** all lights with `globalCompositeOperation = 'lighter'`:
   - draw the room layer;
   - the bokeh lights: at `(place.x0 + u * place.w, place.y0 + v * place.h)`, size `size * place.h`, with
     `globalAlpha = alpha * (0.45 + 0.55 * breath(visualNow, period, phase)) + 0.5 * twinkle`, and the drawn
     size `* (1 + 0.15 * twinkle)`;
   - the bulbs: at their painted position, a glow of diameter `TREE_BULB_RADIUS * place.h * (5 + 1.5 *
     breath)`, `globalAlpha = 0.35 + 0.35 * breath(visualNow, period, phase) + 0.45 * twinkle`; then a small
     bright core of diameter `TREE_BULB_RADIUS * place.h * 1.3` at `globalAlpha = 0.55 + 0.3 * breath + 0.3 *
     twinkle` (clamp every `globalAlpha` to `0..1`);
   - reset transform, `globalAlpha` and composite at the end, as `window-scene.ts` does.
6. **Performance rules:** no canvas shadows, no gradients made per frame (sprites and the cached layer only),
   nothing allocated per frame beyond the `started` array, and no `Math.max(...)` spread over large arrays (a
   note's `pitches` is small, so it is fine there).

### 5. Wire it in

1. `src/xmas.ts`: import `createTreeScene` from `./ui/tree-scene`; after the globe setup add
   `const treeScene = createTreeScene(canvas);` and
   `treeScene.setBackdrop(scenePath(import.meta.env.BASE_URL, 'tree'), wakeScene);`; make `sceneFor` return
   `treeScene` for `'tree'`. Leave the crackle logic as it is.
2. `xmas/index.html`: in `.xmas-scene-switch`, after the Globe button, add
   `<button type="button" class="xmas-scene-option" role="radio" data-scene="tree" aria-checked="false">Tree</button>`.
3. `src/ui/xmas.css`: every rule that has a `.xmas[data-scene='globe']` selector gets the same selector for
   `'tree'` added to it (including the `data-clock` ones and the one inside the media query). Update the
   comment above the `.xmas-now` rule to name the Tree too. Then check the scene switch at 360 px wide: the
   five buttons must fit, wrapping as the controls row already does, never overflowing. If they would
   overflow, reduce `.xmas-scene-option`'s horizontal padding and font size inside the existing narrow-screen
   media query only.

### 6. Docs

1. `docs/ideas.md`, "Ambient scenes": in the opening paragraph name the Tree (`src/ui/tree-scene.ts`) with
   the other built scenes and the switch as Score / Fireplace / Window / Globe / Tree; change item 4 to
   `**Tree close-up:** built.` Leave items 1–3, 5 and 6 and the rest of the file as they are.
2. `README.md`, Holiday Radio bullet: change "Score / Fireplace / Window / Globe switch" to
   "Score / Fireplace / Window / Globe / Tree switch", and after the Globe sentence add one sentence: the Tree
   scene is a close-up of a Christmas tree's branches (painted with Krea) whose string of old bulbs glows and
   soft out-of-focus lights breathe slowly, with a light twinkling brighter on each note of the melody.
3. `docs/how-it-works.md`, holiday paragraph: change the switch to Score / Fireplace / Window / Globe / Tree,
   and after the Globe description add: `createTreeScene()` in `tree-scene.ts` draws
   `public/xmas/scenes/tree.jpg` (`TREE_BULBS` in `xmas-view.ts` gives its four painted bulbs) into a cached
   layer, lights the bulbs and about thirty soft bokeh lights from sprites made once, each breathing at its own
   pace (`breath` in `tree-view.ts`), and makes each melody note (`isMelody`) flash one light picked by its
   pitch (`twinkleIndex`, `twinklePush`, `nextTwinkle`).

## Acceptance

- `npm run typecheck` exits 0.
- `npm test` exits 0.
- `npm run build` exits 0.
- `grep -c 'data-scene="tree"' xmas/index.html` prints `1`.
- `grep -c "Tree close-up:\*\* built" docs/ideas.md` prints `1`.
- `grep -c "Model train" docs/ideas.md` prints `1`.
- `git diff --name-only -- src/ui/ui.ts src/main.ts index.html vite.config.ts src/pwa public package.json package-lock.json src/ui/window-scene.ts src/ui/fireplace-scene.ts src/ui/globe-scene.ts` prints nothing.

## Parallel work

None — do it sequentially.

## Constraints

- Do not commit, push, or switch branches.
- Do not touch files outside **Files to touch**, except `.handoff/report.md`. `public/xmas/scenes/tree.jpg`
  already exists: don't change, move or re-encode it.
- Don't change the other scenes' files (`window-*`, `fireplace-*`, `globe-*`, `xmas-scene.ts`).
- `src/ui/tree-view.ts` and `src/ui/xmas-view.ts` stay free of the DOM and audio.
- No `localStorage` calls except through the existing `load`/`save` helpers.
- No new dependencies. Do not run `npm install`. Do not start a dev server.

## Out of scope

Other scenes (Northern lights, Model train), any sound for the Tree scene, and any change to the radio page
or to the shared build, PWA or service-worker code.

## If blocked

Stop and write the reason in `.handoff/report.md`, naming the step, the file and the exact error. Do not
improvise around a failing command.
