import type { Role, Song } from 'toneweft';

/**
 * The holiday player's pure helpers: which songs it plays, in what order, and where each part of
 * the music sits in the festive scene. No DOM or audio here, so Vitest can test it.
 */

/** The library indices of every carol, in library order. */
export function carolIndices(categories: string[]): number[] {
  const indices: number[] = [];
  categories.forEach((category, index) => {
    if (category === 'carols') indices.push(index);
  });
  return indices;
}

/**
 * A shuffled play order of `items`, from a random source in [0, 1). When `avoidFirst` is given and
 * there is more than one item, the order never starts with it, so a new round never repeats the
 * song that just ended.
 */
export function shuffled<T>(items: T[], random: () => number, avoidFirst?: T): T[] {
  const order = items.slice();
  for (let i = order.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  if (avoidFirst !== undefined && order.length > 1 && order[0] === avoidFirst) {
    [order[0], order[1]] = [order[1], order[0]];
  }
  return order;
}

/** One layer of the scene: every track that plays one role is drawn the same way. */
export type Layer = 'lights' | 'stars' | 'tinsel' | 'aurora' | 'ornaments' | 'snowflakes' | 'cottages' | 'bells';

export const LAYER_FOR_ROLE: Record<Role, Layer> = {
  lead: 'lights',
  lead2: 'stars',
  counter: 'tinsel',
  pad: 'aurora',
  chords: 'ornaments',
  arp: 'snowflakes',
  bass: 'cottages',
  drums: 'bells',
};

/** The band of the screen height, as fractions from the top, that each layer draws in. */
export const LAYER_BANDS: Record<Layer, [number, number]> = {
  stars: [0.05, 0.22],
  aurora: [0.04, 0.36],
  ornaments: [0.05, 0.3],
  snowflakes: [0.12, 0.6],
  lights: [0.2, 0.52],
  tinsel: [0.34, 0.62],
  cottages: [0.66, 0.8],
  bells: [0.86, 0.95],
};

/**
 * The bands over a painted backdrop: the painting has its own village in the lower part of the
 * picture, so the bass cottages and the drum bells move down onto a snow bank along the bottom edge.
 */
export const BACKDROP_BANDS: Record<Layer, [number, number]> = {
  ...LAYER_BANDS,
  cottages: [0.8, 0.88],
  bells: [0.93, 0.975],
};

/** Where the ground line is, as a fraction of the screen height, without and with a backdrop. */
export const GROUND = 0.8;
export const BACKDROP_GROUND = 0.9;

/**
 * The most device pixels per CSS pixel the scene is drawn at. Windows laptops often scale the
 * screen by 150% or more, and drawing a full-screen canvas that sharp every frame made Firefox
 * stutter; the scene is soft art, so a little less sharpness doesn't show.
 */
export const MAX_SCENE_RATIO = 1.25;

export function sceneRatio(devicePixelRatio: number): number {
  return Math.min(MAX_SCENE_RATIO, Math.max(1, devicePixelRatio));
}

/** The painted backdrop for a carol, served from public/xmas/. */
export function backdropPath(base: string, id: string): string {
  return `${base}xmas/${id}.jpg`;
}

/** The small thumbnail of a carol's backdrop for the carol list, so the list doesn't load the full art. */
export function thumbPath(base: string, id: string): string {
  return `${base}xmas/thumbs/${id}.jpg`;
}

/** The line under a carol's title: its composer, and the year when the year holds a number. */
export function carolByline(composer: string, year: string): string {
  return /\d/.test(year) ? `${composer} · ${year}` : composer;
}

/** Width and height of the painted backdrops in public/xmas/, for the media artwork. */
export const BACKDROP_SIZE = '1376x768';

export interface CarolMediaInfo {
  title: string;
  artist: string;
  album: string;
  artwork: { src: string; sizes: string; type: string }[];
}

/** What the system media controls show for a carol; `artworkUrl` is the backdrop's absolute URL. */
export function carolMediaInfo(title: string, composer: string, year: string, artworkUrl: string): CarolMediaInfo {
  return {
    title,
    artist: carolByline(composer, year),
    album: 'Holiday Radio',
    artwork: [{ src: artworkUrl, sizes: BACKDROP_SIZE, type: 'image/jpeg' }],
  };
}

export interface LayerRange {
  low: number;
  high: number;
}

/** The lowest and highest pitch each layer plays in a song, padded by one semitone each way. */
export function layerRanges(song: Song): Partial<Record<Layer, LayerRange>> {
  const ranges: Partial<Record<Layer, LayerRange>> = {};
  for (const track of song.tracks) {
    const layer = LAYER_FOR_ROLE[track.role];
    for (const note of track.notes) {
      for (const pitch of note.pitches) {
        const range = ranges[layer];
        if (!range) ranges[layer] = { low: pitch, high: pitch };
        else {
          if (pitch < range.low) range.low = pitch;
          if (pitch > range.high) range.high = pitch;
        }
      }
    }
  }
  for (const range of Object.values(ranges)) {
    range.low -= 1;
    range.high += 1;
  }
  return ranges;
}

/** Where a pitch sits in its layer, as a fraction of the screen height from the top (high is up). */
export function layerY(
  layer: Layer,
  range: LayerRange | undefined,
  pitch: number,
  bands: Record<Layer, [number, number]> = LAYER_BANDS,
): number {
  const [top, bottom] = bands[layer];
  if (!range || range.high <= range.low) return (top + bottom) / 2;
  const t = (pitch - range.low) / (range.high - range.low);
  return bottom - Math.min(1, Math.max(0, t)) * (bottom - top);
}

/** The colours of the string of lights, taken in turn note by note. */
export const BULB_COLOURS = ['#ff4d5e', '#ffc94d', '#4dff8a', '#4db8ff', '#ff7ad9', '#ffe9a8'];

/** Seconds of no input before the holiday player hides its controls while playing. */
export const IDLE_HIDE_MS = 3500;

/** Silence between two carols, in ms, long enough for the next backdrop to fade in (BACKDROP_FADE). */
export const CAROL_GAP_MS = 2800;

/** Whether the controls should hide: only while playing, and after the idle time. */
export function shouldHideControls(idleMs: number, playing: boolean): boolean {
  return playing && idleMs >= IDLE_HIDE_MS;
}

/** The song position a click or drag at `clientX` on the seek bar asks for, clamped to the song. */
export function seekPosition(clientX: number, left: number, width: number, duration: number): number {
  if (width <= 0 || duration <= 0) return 0;
  return Math.min(1, Math.max(0, (clientX - left) / width)) * duration;
}

/** Seconds the arrow keys move the seek bar, and Page Up and Page Down. */
export const SEEK_STEP = 5;
export const SEEK_PAGE = 30;

/** How the holiday player orders the carols: shuffled each round, or by title. */
export type PlayOrder = 'shuffle' | 'title';

/** The localStorage key for the play order. */
export const ORDER_KEY = 'drumline-radio-xmas-order';

/** Reads a stored play order; anything missing or unknown gives shuffle. */
export function parseOrder(stored: string | null): PlayOrder {
  return stored === 'title' ? 'title' : 'shuffle';
}

/** Seconds before a carol ends that "Up next" appears under the title. */
export const UP_NEXT_SECONDS = 15;

/**
 * The carol after `at` in the play order. At the last carol, title order wraps to the first;
 * shuffled order has no next until the round is shuffled again.
 */
export function nextCarol(order: number[], at: number, mode: PlayOrder): number | null {
  if (order[at + 1] !== undefined) return order[at + 1];
  return mode === 'title' ? (order[0] ?? null) : null;
}

/** The "Up next" line for the last seconds of a carol, or null when it should not show. */
export function upNextText(remaining: number, nextTitle: string | null): string | null {
  if (nextTitle === null || remaining <= 0 || remaining > UP_NEXT_SECONDS) return null;
  return `Up next: ${nextTitle}`;
}

/** How long the holiday player runs before stopping, or after this carol. */
export type SleepChoice = 'off' | '30' | '60' | '90' | 'carol';

/** Reads a sleep choice; anything missing or unknown gives off. */
export function parseSleepChoice(value: string | null): SleepChoice {
  if (value === '30' || value === '60' || value === '90' || value === 'carol') return value;
  return 'off';
}

/** Minutes a timed sleep choice runs; null for off and after-this-carol. */
export function sleepMinutes(choice: SleepChoice): number | null {
  if (choice === '30') return 30;
  if (choice === '60') return 60;
  if (choice === '90') return 90;
  return null;
}

/** Whether a timed sleep has run out at `now` (milliseconds); never for no deadline. */
export function sleepDue(deadline: number | null, now: number): boolean {
  return deadline !== null && now >= deadline;
}

/** The sleep timer's status line. */
export function sleepLabel(choice: SleepChoice, msLeft: number): string {
  if (choice === 'off') return '';
  if (choice === 'carol' || msLeft <= 0) return 'Stops after this carol';
  return `Stops in ${Math.ceil(msLeft / 60000)} min`;
}

/** The localStorage key for the corner clock. */
export const CLOCK_KEY = 'drumline-radio-xmas-clock';

/** The stored clock switch: only 'on' turns it on. */
export function parseClock(stored: string | null): boolean {
  return stored === 'on';
}

/** The localStorage key for the fire crackle switch. */
export const CRACKLE_KEY = 'drumline-radio-xmas-crackle';

/** The stored crackle switch: only 'on' turns it on. */
export function parseCrackle(stored: string | null): boolean {
  return stored === 'on';
}

/** The corner clock's text for a date, in the given locale (or the browser's). */
export function clockText(date: Date, locale?: string): string {
  return date.toLocaleTimeString(locale, { hour: 'numeric', minute: '2-digit' });
}

/** Which picture plays behind the carols. */
export type SceneName = 'score' | 'fireplace' | 'window' | 'globe' | 'tree' | 'cabin';

/** The painted background of an ambient scene, served from public/xmas/scenes/. */
export function scenePath(base: string, name: SceneName): string {
  return `${base}xmas/scenes/${name}.jpg`;
}

/**
 * Where the fire sits in the fireplace painting, as fractions of the image's width and height:
 * the flames stand on the logs between `left` and `right` with their base at `base`; `top` is
 * the top of the firebox opening, where sparks fade out up the chimney.
 */
export const FIREPLACE_FIRE = { left: 0.45, right: 0.575, base: 0.755, top: 0.5, cx: 0.51 };

/** Where the glass and the candle sit in the window painting (fractions of its width and height). */
export const WINDOW_LAYOUT = {
  panes: [
    { left: 0.175, right: 0.461, top: 0, bottom: 0.765 },
    { left: 0.544, right: 0.828, top: 0, bottom: 0.765 },
  ],
  candle: { cx: 0.272, tip: 0.612, wick: 0.697 },
} as const;

/** Where the glass ball, its snowy floor and its base sit in the globe painting (fractions of its width and height). */
export const GLOBE_LAYOUT = {
  cx: 0.5015,
  cy: 0.4466,
  radius: 0.3477, // of the painting's height
  floor: { top: 0.595, bottom: 0.63 },
  base: { left: 0.305, right: 0.705, top: 0.64, bottom: 0.91 },
} as const;

/** Where the four painted bulbs sit in the tree painting (fractions of its width and height). */
export const TREE_BULBS = [
  { x: 0.707, y: 0.523 },
  { x: 0.75, y: 0.749 },
  { x: 0.614, y: 0.898 },
  { x: 0.531, y: 0.098 },
] as const;

/** The radius of a painted bulb's glass, as a fraction of the painting's height. */
export const TREE_BULB_RADIUS = 0.033;

/**
 * Where things sit in the cabin painting (fractions of its width and height): the chimney's top, the
 * windows and how far each glows, the point kept nearest the middle on a narrow screen, and the edge
 * of the land against the sky, evenly spaced from the left edge to the right.
 */
export const CABIN_LAYOUT = {
  chimney: { x: 0.644, y: 0.597 },
  windows: [
    { x: 0.516, y: 0.76, glow: 0.17 },
    { x: 0.57, y: 0.76, glow: 0.17 },
    { x: 0.64, y: 0.753, glow: 0.14 },
  ],
  focus: 0.57,
  skyline: [
    0.637, 0.635, 0.637, 0.637, 0.637, 0.638, 0.638, 0.637, 0.637, 0.637, 0.635, 0.634, 0.634, 0.635,
    0.638, 0.641, 0.641, 0.642, 0.645, 0.645, 0.641, 0.642, 0.646, 0.642, 0.642, 0.639, 0.638, 0.643,
    0.641, 0.641, 0.639, 0.637, 0.638, 0.637, 0.635, 0.634, 0.633, 0.632, 0.629, 0.626, 0.625, 0.624,
    0.624, 0.622, 0.622, 0.62, 0.618, 0.617, 0.616, 0.615, 0.617, 0.617, 0.616, 0.618, 0.62, 0.62,
    0.62, 0.62, 0.62, 0.618, 0.62, 0.62, 0.621, 0.621, 0.621, 0.622, 0.626, 0.628, 0.629, 0.572,
    0.54, 0.535, 0.544, 0.493, 0.477, 0.488, 0.51, 0.507, 0.542, 0.548, 0.561, 0.582, 0.566, 0.557,
    0.583, 0.527, 0.521, 0.522, 0.491, 0.447, 0.487, 0.484, 0.526, 0.527, 0.533, 0.555, 0.628, 0.598,
    0.568, 0.583, 0.622, 0.626, 0.639, 0.638, 0.637, 0.635, 0.634, 0.632, 0.599, 0.594, 0.592, 0.592,
    0.592, 0.594, 0.6, 0.63, 0.592, 0.582, 0.552, 0.585, 0.585, 0.591, 0.586, 0.539, 0.514, 0.491,
    0.52, 0.565, 0.565, 0.569, 0.658, 0.659, 0.661, 0.661, 0.642, 0.609, 0.613, 0.647, 0.671, 0.667,
    0.665, 0.665, 0.667, 0.665, 0.667, 0.669, 0.668, 0.668, 0.669, 0.646, 0.671, 0.668, 0.671, 0.669,
    0.659, 0.652, 0.659, 0.66, 0.668, 0.668, 0.668, 0.668, 0.665, 0.664, 0.664, 0.667, 0.667, 0.667,
    0.667, 0.667, 0.665, 0.667, 0.667,
  ],
} as const;

/** Where the chosen scene is remembered on this device. */
export const SCENE_KEY = 'drumline-radio-xmas-scene';

/** What the scene switch is set to: one scene for every carol, or `auto`, each carol's own. */
export type SceneChoice = SceneName | 'auto';

const SCENES: readonly SceneName[] = ['score', 'fireplace', 'window', 'globe', 'tree', 'cabin'];

/** The stored choice, or `auto` when nothing (or something unknown) is stored. */
export function parseSceneChoice(stored: string | null): SceneChoice {
  return SCENES.find((name) => name === stored) ?? 'auto';
}

/** The scene that suits each carol, by song id. The score scene shows the carol's own painting. */
const CAROL_SCENES: Readonly<Record<string, SceneName>> = {
  'deck-the-halls': 'fireplace',
  'we-wish-you': 'fireplace',
  'the-holly-and-the-ivy': 'fireplace',
  'god-rest-ye': 'fireplace',
  'auld-lang-syne': 'fireplace',
  'o-little-town-of-bethlehem': 'window',
  'in-the-bleak-midwinter': 'window',
  'good-king-wenceslas': 'window',
  'what-child-is-this': 'window',
  'jingle-bells': 'globe',
  'carol-of-the-bells': 'globe',
  'joy-to-the-world': 'globe',
  'ding-dong-merrily': 'globe',
  'i-saw-three-ships': 'globe',
  'o-christmas-tree': 'tree',
  'away-in-a-manger': 'tree',
  'o-come-all-ye-faithful': 'tree',
  'silent-night': 'cabin',
  'o-holy-night': 'cabin',
  'the-first-noel': 'cabin',
  'hark-the-herald': 'score',
  'angels-we-have-heard-on-high': 'score',
  'o-come-o-come-emmanuel': 'score',
};

/** The carol's own scene, or null for a carol nobody has paired yet. */
export function pairedScene(id: string): SceneName | null {
  return Object.hasOwn(CAROL_SCENES, id) ? CAROL_SCENES[id] : null;
}

/** The scene to show for a carol. An unpaired carol gets the score scene, which has its painting. */
export function sceneForCarol(choice: SceneChoice, id: string): SceneName {
  return choice === 'auto' ? pairedScene(id) ?? 'score' : choice;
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
