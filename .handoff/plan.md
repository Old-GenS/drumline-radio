## Goal

Add a carol list drawer to the Holiday Radio page (`xmas/index.html`, `src/xmas.ts`). A ☰ button next to the fullscreen button opens a panel on the right that lists every carol in the current play order, each with its backdrop thumbnail, title and length, with the carol now playing highlighted. Clicking a carol plays it at once. A Shuffle / In order switch at the top of the panel sets the play order and is remembered in localStorage. The panel fades with the other controls when idle, and Esc closes it.

## Files to touch

- `src/ui/xmas-view.ts` (pure helpers, no DOM)
- `tests/xmas-view.test.ts`
- `src/xmas.ts`
- `xmas/index.html`
- `src/ui/xmas.css`
- `README.md`
- `docs/how-it-works.md`
- `.handoff/report.md`

## Steps

1. In `src/ui/xmas-view.ts`, append these exports (keep the file free of DOM and audio):
   ```ts
   /** How the holiday player orders the carols: shuffled each round, or by title. */
   export type PlayOrder = 'shuffle' | 'title';

   /** The localStorage key for the play order. */
   export const ORDER_KEY = 'drumline-radio-xmas-order';

   /** Reads a stored play order; anything missing or unknown gives shuffle. */
   export function parseOrder(stored: string | null): PlayOrder {
     return stored === 'title' ? 'title' : 'shuffle';
   }

   /** The indices sorted by their titles (`titles[index]`), A to Z, ignoring case. */
   export function titleOrder(indices: number[], titles: string[]): number[] {
     return indices
       .slice()
       .sort((a, b) => titles[a].localeCompare(titles[b], undefined, { sensitivity: 'base' }));
   }

   /**
    * The play order after switching to `mode`, keeping `current` playing: by title, the title
    * order with `at` on `current`; shuffled, `current` first and the rest shuffled after it.
    * If `current` is not in `indices`, `at` is 0.
    */
   export function reorder(
     mode: PlayOrder,
     indices: number[],
     titles: string[],
     current: number,
     random: () => number,
   ): { order: number[]; at: number } {
     if (mode === 'title') {
       const order = titleOrder(indices, titles);
       return { order, at: Math.max(0, order.indexOf(current)) };
     }
     if (!indices.includes(current)) return { order: shuffled(indices, random), at: 0 };
     return { order: [current, ...shuffled(indices.filter((i) => i !== current), random)], at: 0 };
   }
   ```
2. In `tests/xmas-view.test.ts`, add `describe` blocks (import the new names alongside the existing imports from `'../src/ui/xmas-view'`):
   - `parseOrder`: `'title'` gives `'title'`; `null`, `''`, `'shuffle'` and `'x'` give `'shuffle'`.
   - `titleOrder`: `titleOrder([0, 1, 2], ['joy', 'Angels', 'deck'])` equals `[1, 2, 0]`, and the input array is unchanged.
   - `reorder`: with `indices = [0, 1, 2, 3]`, `titles = ['d', 'a', 'c', 'b']`:
     - `reorder('title', indices, titles, 2, Math.random)` equals `{ order: [1, 3, 2, 0], at: 2 }`.
     - `reorder('shuffle', indices, titles, 2, () => 0.5)` has `at` 0, `order[0]` 2, and `order` sorted equals `[0, 1, 2, 3]`.
     - `reorder('shuffle', indices, titles, 9, () => 0.5)` has `at` 0 and `order` sorted equals `[0, 1, 2, 3]`.
3. In `xmas/index.html`:
   - After the `#xmas-full` button inside `.xmas-controls`, add:
     ```html
     <button type="button" class="xmas-button" id="xmas-list" aria-label="Carol list" aria-controls="xmas-panel" aria-expanded="false">
       <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16v2H4zM4 11h16v2H4zM4 16h16v2H4z" /></svg>
     </button>
     ```
   - After the closing `</section>` of `.xmas-now` and before `</main>`, add:
     ```html
     <aside class="xmas-panel xmas-fades" id="xmas-panel" aria-label="Carols" hidden>
       <div class="xmas-panel-head">
         <h2 class="xmas-panel-title">Carols</h2>
         <button type="button" class="xmas-panel-close" id="xmas-panel-close" aria-label="Close the carol list">×</button>
       </div>
       <div class="xmas-order" role="radiogroup" aria-label="Play order">
         <button type="button" class="xmas-order-option" role="radio" data-order="shuffle" aria-checked="true">Shuffle</button>
         <button type="button" class="xmas-order-option" role="radio" data-order="title" aria-checked="false">In order</button>
       </div>
       <ol class="xmas-carols" id="xmas-carols"></ol>
     </aside>
     ```
4. In `src/xmas.ts`:
   - Import `load` and `save` from `'./ui/dom'` (with `required`), and `ORDER_KEY`, `parseOrder`, `reorder`, `titleOrder` and `PlayOrder` (type) from `'./ui/xmas-view'`.
   - Add `const titles = LIBRARY.map((e) => e.song.meta.title);` and `const lengths = new Map(carols.map((i) => [i, buildTimeline(LIBRARY[i].song).duration]));` after `carols` is defined.
   - Replace `let order = shuffled(carols, Math.random);` with:
     ```ts
     let mode: PlayOrder = parseOrder(load(ORDER_KEY));
     let order = mode === 'title' ? titleOrder(carols, titles) : shuffled(carols, Math.random);
     ```
   - In `step()`, when `at >= order.length`: if `mode === 'shuffle'` keep the existing reshuffle; if `mode === 'title'` keep `order` and set `at = 0`.
   - Add `function playCarol(index: number): void` that sets `at = order.indexOf(index)` (return if -1), then calls `ensureEngine()`; if the engine already existed call `load()`; then calls `engine.play()` (the engine from `ensureEngine()`), `update()` and `renderList()`.
   - Add `function setMode(next: PlayOrder): void` that sets `mode = next`, calls `save(ORDER_KEY, next)`, sets `({ order, at } = reorder(next, carols, titles, order[at], Math.random))`, calls `showSong()` (so the eyebrow "Carol N of M" updates) and `renderList()`, and updates `aria-checked` on the two `.xmas-order-option` buttons. Call the radio buttons' setup once at start so the stored mode shows as checked.
   - Add `function renderList(): void` that empties `#xmas-carols` and adds one `<li>` per entry in `order`, each holding `<button type="button" class="xmas-carol" data-index="<library index>">` with: `<img class="xmas-carol-thumb" src="${backdropPath(import.meta.env.BASE_URL, id)}" alt="" loading="lazy" width="96" height="54">`, `<span class="xmas-carol-title">` with the title, and `<span class="xmas-carol-length">` with `formatTime(lengths.get(index) ?? 0)`. The button for `order[at]` gets `aria-current="true"`. Build elements with `document.createElement` and `textContent`, not `innerHTML`. Clicking a `.xmas-carol` button calls `playCarol(Number(button.dataset.index))` (one click listener on `#xmas-carols`, using `event.target.closest('.xmas-carol')`).
   - Call `renderList()` at the end of `showSong()`.
   - Panel open and close: `#xmas-list` click toggles `panel.hidden`, sets `aria-expanded` on `#xmas-list` to match, and when opening scrolls the current carol's button into view (`scrollIntoView({ block: 'nearest' })`). `#xmas-panel-close` click closes it. Closing moves focus to `#xmas-list` if focus was inside the panel.
   - In the existing window `keydown` listener, add at the top: if `event.key === 'Escape'` and the panel is open, close it and return.
   - Clicks on the two `.xmas-order-option` buttons call `setMode(button.dataset.order as PlayOrder)`.
5. In `src/ui/xmas.css`, add styles:
   - `.xmas-panel`: `position: absolute; top: 0; right: 0; bottom: 0; width: min(360px, 90vw); z-index: 2; display: flex; flex-direction: column; gap: 12px; padding: 20px 16px; background: rgba(8, 10, 28, 0.82); backdrop-filter: blur(10px); border-left: 1px solid rgba(255, 246, 230, 0.12); overflow: hidden;` and `.xmas-panel[hidden] { display: none; }`.
   - `.xmas-panel-head`: flex row, space-between, centered. `.xmas-panel-title`: `margin: 0; font-family: var(--xmas-serif); font-style: italic; font-weight: 400; font-size: 26px;`. `.xmas-panel-close`: transparent background, no border, `color: var(--xmas-muted)`, `font-size: 26px`, `cursor: pointer`; hover/focus-visible `color: var(--xmas-text)`.
   - `.xmas-order`: `display: flex; gap: 6px;`. `.xmas-order-option`: pill (`padding: 6px 14px; border-radius: 999px; border: 1px solid rgba(255, 246, 230, 0.25); background: transparent; color: var(--xmas-muted); font: inherit; font-size: 13px; cursor: pointer;`), and `[aria-checked='true']` uses `border-color: var(--xmas-gold); color: var(--xmas-gold); background: rgba(243, 201, 105, 0.12);`.
   - `.xmas-carols`: `list-style: none; margin: 0; padding: 0; overflow-y: auto; flex: 1; display: grid; gap: 6px; align-content: start;`.
   - `.xmas-carol`: `width: 100%; display: grid; grid-template-columns: 96px 1fr auto; align-items: center; gap: 12px; padding: 6px; border: 1px solid transparent; border-radius: 10px; background: transparent; color: var(--xmas-text); font: inherit; text-align: left; cursor: pointer;`; hover and focus-visible `background: rgba(255, 246, 230, 0.08);`; `[aria-current='true']` `border-color: var(--xmas-gold); background: rgba(243, 201, 105, 0.1);` and its `.xmas-carol-title` `color: var(--xmas-gold);`.
   - `.xmas-carol-thumb`: `width: 96px; height: 54px; object-fit: cover; object-position: bottom; border-radius: 6px; display: block;`. `.xmas-carol-title`: `font-family: var(--xmas-serif); font-size: 16px;`. `.xmas-carol-length`: `font-size: 12px; color: var(--xmas-muted); font-variant-numeric: tabular-nums;`.
   - In the existing `@media (max-width: 600px)` block, make `.xmas-panel` `width: 100vw` and `.xmas-carol` `grid-template-columns: 72px 1fr auto`, `.xmas-carol-thumb` `width: 72px; height: 40px`.
6. In `README.md`, in the Holiday Radio bullet, after the sentence about the seek bar, add: `The ☰ button opens the carol list: click a carol to play it, and switch between Shuffle and In order (by title, remembered on this device).`
7. In `docs/how-it-works.md`, in the holiday player bullet, before the sentence starting `The radio's header shows a`, add: `A ☰ button opens a list of the carols in play order (\`renderList\` in \`src/xmas.ts\`), where a click plays one and a Shuffle / In order switch sets the order, saved under \`drumline-radio-xmas-order\`; \`reorder\` in \`xmas-view.ts\` keeps the playing carol in place when the order changes.`
8. Run the Acceptance commands and write `.handoff/report.md`.

## Acceptance

- `npm test` exits 0.
- `npm run typecheck` exits 0.
- `npm run build` exits 0, and `ls dist/xmas/index.html` lists the file.
- `grep -c 'id="xmas-list"' xmas/index.html` prints `1`.
- `grep -c 'id="xmas-panel"' xmas/index.html` prints `1`.
- `grep -c "drumline-radio-xmas-order" src/ui/xmas-view.ts` prints `1`.
- `grep -c "innerHTML" src/xmas.ts` prints `0`.

## Parallel work

None — do it sequentially.

## Constraints

- Do not commit, push, or switch branches.
- Do not touch files outside **Files to touch** except `.handoff/report.md`.
- Do not start a dev server or open a browser.
- Wrap every localStorage use in the existing `load`/`save` helpers from `src/ui/dom.ts` (they already catch errors).
- Do not change `src/ui/xmas-scene.ts`, `src/ui/xmas-sprites.ts`, any song file, or anything under `public/`.
- Keep `src/ui/xmas-view.ts` free of DOM and audio APIs.
- 2-space indents, LF line endings, single quotes in TypeScript, matching the existing files.

## Out of scope

- Dragging to reorder carols, tick boxes to leave carols out, or any change to the main radio page.
- Any change to how the scene draws, the backdrops, or the seek bar.

## If blocked

If a step cannot be done as written (a name it relies on is missing, or a command fails for a reason outside this plan), stop, leave the files as they are, and write in `.handoff/report.md` what failed, the exact error, and what you would need.

## Amendments

1. Overrides **Steps** item 4, first bullet: `src/xmas.ts` already has a local `function load(): void`. Import the storage helpers as `import { load as loadStored, required, save } from './ui/dom';` and read the order with `parseOrder(loadStored(ORDER_KEY))`. Keep the local `load()` as it is. The rest of the work already done is kept; fix only this, then run every **Acceptance** command and update `.handoff/report.md`.
