import './ui/xmas.css';
import { buildTimeline, Engine } from 'toneweft';
import { LIBRARY } from './music/library';
import { trimFor } from './song-levels';
import { load as loadStored, required, save } from './ui/dom';
import { createScene } from './ui/xmas-scene';
import type { Scene } from './ui/xmas-scene';
import { createFireplaceScene } from './ui/fireplace-scene';
import { createWindowScene } from './ui/window-scene';
import { createGlobeScene } from './ui/globe-scene';
import { createTreeScene } from './ui/tree-scene';
import { createCabinScene } from './ui/cabin-scene';
import { createCrackle } from './ui/crackle';
import type { Crackle } from './ui/crackle';
import {
  backdropPath,
  CAROL_GAP_MS,
  carolByline,
  carolIndices,
  carolMediaInfo,
  CLOCK_KEY,
  clockText,
  CRACKLE_KEY,
  nextCarol,
  ORDER_KEY,
  parseClock,
  parseCrackle,
  parseOrder,
  parseSceneChoice,
  parseSleepChoice,
  reorder,
  SCENE_KEY,
  sceneForCarol,
  scenePath,
  SEEK_PAGE,
  SEEK_STEP,
  seekPosition,
  shouldHideControls,
  shuffled,
  sleepLabel,
  sleepDue,
  sleepMinutes,
  thumbPath,
  titleOrder,
  upNextText,
} from './ui/xmas-view';
import type { PlayOrder, SceneChoice, SceneName, SleepChoice } from './ui/xmas-view';
import { formatTime, hasModifier, isMobileDevice } from './ui/view';
import { onSpaceKey } from './ui/space-key';
import { registerServiceWorker } from './pwa/register';
import { createWakeLock } from './ui/wake';

// The holiday player: every carol, shuffled, round after round, over the festive scene.
const root = required<HTMLElement>('#xmas');
const titleEl = required<HTMLElement>('#xmas-title');
const bylineEl = required<HTMLElement>('#xmas-byline');
const upNextEl = required<HTMLElement>('#xmas-up-next');
const eyebrowEl = required<HTMLElement>('#xmas-eyebrow');
const sleepLeftEl = required<HTMLElement>('#xmas-sleep-left');
const clockEl = required<HTMLElement>('#xmas-clock');
const playButton = required<HTMLButtonElement>('#xmas-play');
const progressEl = required<HTMLElement>('#xmas-progress');
const seekEl = required<HTMLElement>('#xmas-seek');
const timeEl = required<HTMLElement>('#xmas-time');
const listButton = required<HTMLButtonElement>('#xmas-list');
const panel = required<HTMLElement>('#xmas-panel');
const panelClose = required<HTMLButtonElement>('#xmas-panel-close');
const carolsEl = required<HTMLOListElement>('#xmas-carols');
const canvas = required<HTMLCanvasElement>('#xmas-scene');
const scoreScene = createScene(canvas, import.meta.env.BASE_URL);
const fireplaceScene = createFireplaceScene(canvas);
fireplaceScene.setBackdrop(scenePath(import.meta.env.BASE_URL, 'fireplace'), wakeScene);
const windowScene = createWindowScene(canvas);
windowScene.setBackdrop(scenePath(import.meta.env.BASE_URL, 'window'), wakeScene);
const globeScene = createGlobeScene(canvas);
globeScene.setBackdrop(scenePath(import.meta.env.BASE_URL, 'globe'), wakeScene);
const treeScene = createTreeScene(canvas);
treeScene.setBackdrop(scenePath(import.meta.env.BASE_URL, 'tree'), wakeScene);
const cabinScene = createCabinScene(canvas);
cabinScene.setBackdrop(scenePath(import.meta.env.BASE_URL, 'cabin'), wakeScene);
let audioCtx: AudioContext | null = null;
let crackle: Crackle | null = null;
let crackleOn = parseCrackle(loadStored(CRACKLE_KEY));
fireplaceScene.onPop = () => crackle?.pop();
let sceneChoice: SceneChoice = parseSceneChoice(loadStored(SCENE_KEY));
// The scene on screen; showSong() sets it for the first carol.
let sceneName: SceneName = 'score';

function sceneFor(name: SceneName): Scene {
  if (name === 'fireplace') return fireplaceScene;
  if (name === 'window') return windowScene;
  if (name === 'globe') return globeScene;
  if (name === 'tree') return treeScene;
  if (name === 'cabin') return cabinScene;
  return scoreScene;
}

let scene: Scene = sceneFor(sceneName);
root.dataset.scene = sceneName;
const wake = createWakeLock();

const carols = carolIndices(LIBRARY.map((entry) => entry.song.meta.category));
const titles = LIBRARY.map((e) => e.song.meta.title);
// Carol lengths are built on demand: building all of them at load made the page parse every song first.
const lengths = new Map<number, number>();

function lengthOf(index: number): number {
  let length = lengths.get(index);
  if (length === undefined) {
    length = buildTimeline(LIBRARY[index].song).duration;
    lengths.set(index, length);
  }
  return length;
}
let mode: PlayOrder = parseOrder(loadStored(ORDER_KEY));
let order = mode === 'title' ? titleOrder(carols, titles) : shuffled(carols, Math.random);
let at = 0;
let engine: Engine | null = null;
let lastInput = performance.now();
let sleepChoice: SleepChoice = 'off';
let sleepDeadline: number | null = null;
let stopAfterCarol = false;

/** The timer that starts the next carol after the gap, while one is pending. */
let gapTimer: number | null = null;

function entry() {
  return LIBRARY[order[at]];
}

function showSong(): void {
  const current = entry();
  if (!current) return;
  const meta = current.song.meta;
  titleEl.textContent = meta.title;
  bylineEl.textContent = carolByline(meta.composer, meta.year);
  eyebrowEl.textContent = `Carol ${at + 1} of ${order.length}`;
  document.title = `${meta.title} · Holiday Radio`;
  const backdrop = backdropPath(import.meta.env.BASE_URL, current.id);
  showScene(sceneForCarol(sceneChoice, current.id));
  // Out of sight the score scene still holds the last carol's painting; drop it, so that it isn't
  // what the next one fades in over.
  if (sceneName !== 'score') scoreScene.setBackdrop(null);
  scoreScene.setBackdrop(backdrop, wakeScene);
  setMediaInfo(meta.title, meta.composer, meta.year, backdrop);
  // Before the first play there is no engine yet, so the length comes from the song itself.
  if (!engine) timeEl.textContent = `0:00 / ${formatTime(lengthOf(order[at]))}`;
  renderList();
}

function load(): void {
  const current = entry();
  if (!engine || !current) return;
  const wasPlaying = engine.playing;
  engine.load(current.song);
  engine.setTrim(trimFor(current.id, engine.style));
  showSong();
  if (wasPlaying) engine.play();
}

/** Moves `delta` carols on; past the last one, a new shuffled round starts. */
function step(delta: number): void {
  const resume = cancelGap();
  at += delta;
  if (at >= order.length) {
    if (mode === 'shuffle') order = shuffled(carols, Math.random, order[order.length - 1]);
    at = 0;
  } else if (at < 0) {
    at = order.length - 1;
  }
  if (engine) {
    load();
    if (resume) engine.play();
  } else {
    showSong();
  }
}

/** True while the radio is between two carols: counted as playing, though the engine is silent. */
function inGap(): boolean {
  return gapTimer !== null;
}

/** Ends the gap early; returns whether there was one. */
function cancelGap(): boolean {
  if (gapTimer === null) return false;
  window.clearTimeout(gapTimer);
  gapTimer = null;
  return true;
}

function ensureEngine(): Engine {
  if (engine) return engine;
  const ctx = new AudioContext();
  audioCtx = ctx;
  const created = new Engine(ctx);
  created.onEnded = () => {
    // The deadline is checked here as well as in frame(): a background tab gets no animation frames,
    // and a desktop browser plays on there.
    if (stopAfterCarol || sleepDue(sleepDeadline, Date.now())) {
      step(1);
      stopAfterCarol = false;
      sleepDeadline = null;
      sleepChoice = 'off';
      syncSleepButtons();
      update();
      return;
    }
    step(1);
    gapTimer = window.setTimeout(() => {
      gapTimer = null;
      created.play();
      update();
    }, CAROL_GAP_MS);
    update();
  };
  engine = created;
  load();
  return created;
}

function playCarol(index: number): void {
  const position = order.indexOf(index);
  if (position === -1) return;
  cancelGap();
  at = position;
  const hadEngine = engine !== null;
  const active = ensureEngine();
  if (hadEngine) load();
  active.play();
  update();
  renderList();
}

function setMode(next: PlayOrder): void {
  mode = next;
  save(ORDER_KEY, next);
  ({ order, at } = reorder(next, carols, titles, order[at], Math.random));
  syncOrderButtons();
  showSong();
  renderList();
}

function renderList(): void {
  carolsEl.replaceChildren();
  for (const index of order) {
    const entry = LIBRARY[index];
    const item = document.createElement('li');
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'xmas-carol';
    button.dataset.index = String(index);
    if (index === order[at]) button.setAttribute('aria-current', 'true');
    const thumb = document.createElement('img');
    thumb.className = 'xmas-carol-thumb';
    thumb.src = thumbPath(import.meta.env.BASE_URL, entry.id);
    thumb.alt = '';
    thumb.loading = 'lazy';
    thumb.width = 96;
    thumb.height = 54;
    const title = document.createElement('span');
    title.className = 'xmas-carol-title';
    title.textContent = entry.song.meta.title;
    const length = document.createElement('span');
    length.className = 'xmas-carol-length';
    const seconds = lengths.get(index);
    length.textContent = seconds === undefined ? '' : formatTime(seconds);
    button.append(thumb, title, length);
    item.append(button);
    carolsEl.append(item);
  }
}

const orderButtons = Array.from(document.querySelectorAll<HTMLButtonElement>('.xmas-order-option[data-order]'));

function syncOrderButtons(): void {
  for (const button of orderButtons) {
    button.setAttribute('aria-checked', String(button.dataset.order === mode));
  }
}

const sleepButtons = Array.from(document.querySelectorAll<HTMLButtonElement>('.xmas-sleep-option'));

function syncSleepButtons(): void {
  for (const button of sleepButtons) {
    button.setAttribute('aria-checked', String(button.dataset.sleep === sleepChoice));
  }
}

function setSleepChoice(next: SleepChoice): void {
  sleepChoice = next;
  const minutes = sleepMinutes(next);
  if (minutes !== null) {
    sleepDeadline = Date.now() + minutes * 60000;
    stopAfterCarol = false;
  } else if (next === 'carol') {
    stopAfterCarol = true;
    sleepDeadline = null;
  } else {
    stopAfterCarol = false;
    sleepDeadline = null;
  }
  syncSleepButtons();
}

const clockButtons = Array.from(document.querySelectorAll<HTMLButtonElement>('.xmas-clock-switch [data-clock]'));
let clockOn = parseClock(loadStored(CLOCK_KEY));

function syncClockButtons(): void {
  for (const button of clockButtons) {
    button.setAttribute('aria-checked', String((button.dataset.clock === 'on') === clockOn));
  }
}

function applyClock(on: boolean): void {
  root.dataset.clock = String(on);
  clockEl.hidden = !on;
  syncClockButtons();
}

const crackleButtons = Array.from(document.querySelectorAll<HTMLButtonElement>('.xmas-crackle-switch [data-crackle]'));

function syncCrackleButtons(): void {
  for (const button of crackleButtons) {
    button.setAttribute('aria-checked', String((button.dataset.crackle === 'on') === crackleOn));
  }
}

const sceneButtons = Array.from(document.querySelectorAll<HTMLButtonElement>('.xmas-scene-option'));

function syncSceneButtons(): void {
  for (const button of sceneButtons) {
    button.setAttribute('aria-checked', String(button.dataset.scene === sceneChoice));
  }
}

const SCENE_FADE_MS = 1800;
let sceneDrawn = false;
let fading: HTMLCanvasElement | null = null;

/** Holds the last frame over the canvas and fades it out, so the next scene shows through softly. */
function fadeOldScene(): void {
  if (!sceneDrawn) return;
  const still = document.createElement('canvas');
  still.width = canvas.width;
  still.height = canvas.height;
  still.className = 'xmas-scene xmas-scene-still';
  still.setAttribute('aria-hidden', 'true');
  const ctx = still.getContext('2d');
  if (!ctx) return;
  ctx.drawImage(canvas, 0, 0);
  if (fading) {
    // Changed again mid-fade: start from what is on screen now.
    ctx.globalAlpha = Number(getComputedStyle(fading).opacity);
    ctx.drawImage(fading, 0, 0, still.width, still.height);
    fading.remove();
  }
  fading = still;
  canvas.after(still);
  still.animate([{ opacity: 1 }, { opacity: 0 }], { duration: SCENE_FADE_MS, easing: 'ease-in-out', fill: 'forwards' })
    .onfinish = () => {
      still.remove();
      if (fading === still) fading = null;
    };
}

function showScene(next: SceneName): void {
  if (next !== sceneName) fadeOldScene();
  sceneName = next;
  scene = sceneFor(next);
  root.dataset.scene = next;
  wakeScene();
}

function setSceneChoice(next: SceneChoice): void {
  sceneChoice = next;
  save(SCENE_KEY, next);
  syncSceneButtons();
  showScene(sceneForCarol(next, entry().id));
  update();
}

function openPanel(): void {
  if (lengths.size < carols.length) {
    for (const index of carols) lengthOf(index);
    renderList();
  }
  panel.hidden = false;
  listButton.setAttribute('aria-expanded', 'true');
  carolsEl.querySelector<HTMLElement>('.xmas-carol[aria-current="true"]')?.scrollIntoView({ block: 'nearest' });
}

function closePanel(): void {
  if (panel.hidden) return;
  panel.hidden = true;
  listButton.setAttribute('aria-expanded', 'false');
  if (panel.contains(document.activeElement)) listButton.focus();
}

function togglePlay(): void {
  if (cancelGap()) {
    update();
    return;
  }
  const active = ensureEngine();
  if (active.playing) active.pause();
  else active.play();
  update();
}

function update(): void {
  const playing = (engine?.playing ?? false) || inGap();
  root.dataset.playing = String(playing);
  // register.ts reads this to hold an update reload until the music stops or the page is hidden.
  document.documentElement.dataset.playing = String(playing);
  playButton.setAttribute('aria-label', playing ? 'Pause' : 'Play');
  wake.set(playing);
  setMediaState(playing);
  const crackleActive = crackleOn && sceneName === 'fireplace' && playing && !inGap();
  if (crackleActive && !crackle && audioCtx) {
    crackle = createCrackle(audioCtx, audioCtx.destination);
  }
  crackle?.setActive(crackleActive);
}

function poke(): void {
  lastInput = performance.now();
  root.dataset.idle = 'false';
}

playButton.addEventListener('click', togglePlay);
listButton.addEventListener('click', () => {
  if (panel.hidden) openPanel();
  else closePanel();
});
panelClose.addEventListener('click', closePanel);
carolsEl.addEventListener('click', (event) => {
  const button = event.target instanceof Element ? event.target.closest<HTMLElement>('.xmas-carol') : null;
  if (button) playCarol(Number(button.dataset.index));
});
for (const button of orderButtons) {
  button.addEventListener('click', () => setMode(button.dataset.order as PlayOrder));
}
syncOrderButtons();
for (const button of sleepButtons) {
  button.addEventListener('click', () => setSleepChoice(parseSleepChoice(button.dataset.sleep ?? null)));
}
syncSleepButtons();
for (const button of clockButtons) {
  button.addEventListener('click', () => {
    clockOn = parseClock(button.dataset.clock ?? null);
    save(CLOCK_KEY, clockOn ? 'on' : 'off');
    applyClock(clockOn);
  });
}
applyClock(clockOn);
for (const button of crackleButtons) {
  button.addEventListener('click', () => {
    crackleOn = parseCrackle(button.dataset.crackle ?? null);
    save(CRACKLE_KEY, crackleOn ? 'on' : 'off');
    syncCrackleButtons();
    update();
  });
}
syncCrackleButtons();
for (const button of sceneButtons) {
  button.addEventListener('click', () => setSceneChoice(parseSceneChoice(button.dataset.scene ?? null)));
}
syncSceneButtons();
required<HTMLButtonElement>('#xmas-next').addEventListener('click', () => step(1));
required<HTMLButtonElement>('#xmas-prev').addEventListener('click', () => {
  if (engine && engine.position > 3) engine.seek(0);
  else step(-1);
});
required<HTMLButtonElement>('#xmas-full').addEventListener('click', () => {
  if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  else root.requestFullscreen?.().catch(() => {});
});
// Leaving for the radio from full screen: come out of full screen first, and go once the window has
// stopped changing size. On Android the radio could otherwise be laid out at the full-screen height,
// with its bottom edge behind the returning navigation bar.
const FULLSCREEN_SETTLE_MS = 200;
const backLink = required<HTMLAnchorElement>('.xmas-back');
let leaving = false;
backLink.addEventListener('click', (event) => {
  if (!document.fullscreenElement && !leaving) return;
  if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  if (leaving) return;
  leaving = true;
  let timer = 0;
  const settle = (): void => {
    window.clearTimeout(timer);
    timer = window.setTimeout(() => {
      window.removeEventListener('resize', settle);
      leaving = false;
      location.assign(backLink.href);
    }, FULLSCREEN_SETTLE_MS);
  };
  window.addEventListener('resize', settle);
  document.exitFullscreen().catch(() => {}).finally(settle);
});
for (const type of ['pointermove', 'pointerdown', 'keydown', 'touchstart']) {
  window.addEventListener(type, poke, { passive: true });
}
// The seek bar: click or drag to move through the carol. While dragging, the scene and the bar
// follow the pointer; the music moves there when the drag ends, as on the radio's score.
let dragTarget: number | null = null;

function seekFromPointer(event: PointerEvent): number {
  const rect = seekEl.getBoundingClientRect();
  return seekPosition(event.clientX, rect.left, rect.width, engine?.duration ?? 0);
}

seekEl.addEventListener('pointerdown', (event) => {
  if (!engine || engine.duration <= 0) return;
  seekEl.setPointerCapture(event.pointerId);
  seekEl.dataset.dragging = 'true';
  dragTarget = seekFromPointer(event);
});
seekEl.addEventListener('pointermove', (event) => {
  if (dragTarget === null) return;
  dragTarget = seekFromPointer(event);
});
const endDrag = (event: PointerEvent): void => {
  if (dragTarget === null) return;
  if (event.type === 'pointerup') engine?.seek(seekFromPointer(event));
  dragTarget = null;
  seekEl.dataset.dragging = 'false';
};
seekEl.addEventListener('pointerup', endDrag);
seekEl.addEventListener('pointercancel', endDrag);
seekEl.addEventListener('keydown', (event) => {
  if (!engine || engine.duration <= 0) return;
  const moves: Record<string, number> = {
    ArrowRight: SEEK_STEP,
    ArrowUp: SEEK_STEP,
    ArrowLeft: -SEEK_STEP,
    ArrowDown: -SEEK_STEP,
    PageUp: SEEK_PAGE,
    PageDown: -SEEK_PAGE,
  };
  let target: number | null = null;
  if (event.key in moves) target = engine.position + moves[event.key];
  else if (event.key === 'Home') target = 0;
  else if (event.key === 'End') target = engine.duration - 0.5;
  if (target === null) return;
  // The arrow keys skip carols elsewhere on the page; on the seek bar they move through this one.
  event.preventDefault();
  event.stopPropagation();
  poke();
  engine.seek(Math.min(Math.max(target, 0), engine.duration));
});

onSpaceKey(() => {
  poke();
  togglePlay();
});
window.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && !panel.hidden) {
    closePanel();
    return;
  }
  // Leave Ctrl, Cmd and Alt presses (find, copy, back) to the browser.
  if (hasModifier(event)) return;
  if (event.key === 'ArrowRight') step(1);
  else if (event.key === 'ArrowLeft') step(-1);
  else if (event.key === 'f') required<HTMLButtonElement>('#xmas-full').click();
});

// On a phone or tablet, pause while the page is hidden and carry on when it returns, as the radio does.
const pauseWhenHidden = isMobileDevice(navigator);
let pausedWhenHidden = false;
document.addEventListener('visibilitychange', () => {
  if (!pauseWhenHidden || !engine) return;
  if (document.hidden && cancelGap()) {
    pausedWhenHidden = true;
    update();
    return;
  }
  if (document.hidden && engine.playing) {
    engine.pause();
    pausedWhenHidden = true;
  } else if (!document.hidden && pausedWhenHidden) {
    pausedWhenHidden = false;
    engine.play();
  }
  update();
});

// The system's media controls (media keys, the lock screen and notification pop-ups).
const mediaSession = 'mediaSession' in navigator ? navigator.mediaSession : null;
let mediaState: MediaSessionPlaybackState = 'none';

function setMediaInfo(title: string, composer: string, year: string, backdrop: string): void {
  if (!mediaSession || typeof MediaMetadata === 'undefined') return;
  const artwork = new URL(backdrop, document.baseURI).href;
  mediaSession.metadata = new MediaMetadata(carolMediaInfo(title, composer, year, artwork));
}

function setMediaState(playing: boolean): void {
  const next: MediaSessionPlaybackState = playing ? 'playing' : 'paused';
  if (!mediaSession || next === mediaState) return;
  mediaState = next;
  mediaSession.playbackState = next;
}

function onMediaAction(action: MediaSessionAction, handler: () => void): void {
  try {
    mediaSession?.setActionHandler(action, handler);
  } catch {
    // This browser doesn't offer this action.
  }
}

const isPlaying = () => (engine?.playing ?? false) || inGap();
onMediaAction('play', () => {
  if (pauseWhenHidden && document.hidden) return;
  if (!isPlaying()) togglePlay();
});
onMediaAction('pause', () => {
  if (isPlaying()) togglePlay();
});
onMediaAction('nexttrack', () => required<HTMLButtonElement>('#xmas-next').click());
onMediaAction('previoustrack', () => required<HTMLButtonElement>('#xmas-prev').click());

// The scene animates while music plays, while the seek bar is dragged, and for a couple of seconds
// after any change (so a new backdrop can fade in and the snow can settle). Once paused and idle
// the last frame is held instead of being redrawn: no half-speed snow, no canvas work at all.
const SCENE_SETTLE_MS = 2800;
// On a phone or tablet the canvas draws at 30 fps instead of 60: the CPU there is shared with the
// audio thread, and half the canvas work leaves the synthesis room to keep up. A drag keeps 60.
const SCENE_FRAME_MS = pauseWhenHidden ? 33 : 0;
let lastSceneDraw = 0;
let lastDrawnPosition = Number.NaN;
let lastDrawnPlaying = false;
let sceneAwakeUntil = 0;

function wakeScene(): void {
  lastDrawnPosition = Number.NaN;
  sceneAwakeUntil = performance.now() + SCENE_SETTLE_MS;
}

function frame(): void {
  const active = engine;
  const playing = active?.playing ?? false;
  const position = dragTarget ?? active?.position ?? 0;
  const now = performance.now();
  if (position !== lastDrawnPosition || playing !== lastDrawnPlaying) {
    lastDrawnPosition = position;
    lastDrawnPlaying = playing;
    sceneAwakeUntil = now + SCENE_SETTLE_MS;
  }
  if (playing || dragTarget !== null || now < sceneAwakeUntil) {
    if (SCENE_FRAME_MS === 0 || dragTarget !== null || now - lastSceneDraw >= SCENE_FRAME_MS) {
      lastSceneDraw = now;
      scene.draw(active?.timeline ?? null, position, playing && dragTarget === null);
      sceneDrawn = true;
    }
  }
  const duration = active?.duration ?? 0;
  if (duration > 0) {
    progressEl.style.width = `${((position / duration) * 100).toFixed(2)}%`;
    const now = formatTime(position);
    if (timeEl.textContent !== `${now} / ${formatTime(duration)}`) {
      timeEl.textContent = `${now} / ${formatTime(duration)}`;
      seekEl.setAttribute('aria-valuemax', String(Math.round(duration)));
      seekEl.setAttribute('aria-valuenow', String(Math.round(position)));
      seekEl.setAttribute('aria-valuetext', `${now} of ${formatTime(duration)}`);
    }
  }
  if (sleepDue(sleepDeadline, Date.now())) {
    stopAfterCarol = true;
    sleepDeadline = null;
  }
  const remaining = playing && !inGap() ? duration - position : Number.POSITIVE_INFINITY;
  // No "Up next" when the sleep timer stops the radio after this carol.
  const nextIndex = stopAfterCarol ? null : nextCarol(order, at, mode);
  const nextTitle = nextIndex === null ? null : LIBRARY[nextIndex].song.meta.title;
  const upNext = upNextText(remaining, nextTitle);
  const upNextHidden = upNext === null;
  if (upNextEl.hidden !== upNextHidden) upNextEl.hidden = upNextHidden;
  const upNextContent = upNext ?? '';
  if (upNextEl.textContent !== upNextContent) upNextEl.textContent = upNextContent;
  const msLeft = sleepDeadline === null ? 0 : sleepDeadline - Date.now();
  const sleepText = sleepLabel(sleepChoice, msLeft);
  if (sleepLeftEl.textContent !== sleepText) sleepLeftEl.textContent = sleepText;
  if (clockOn) {
    const clock = clockText(new Date());
    if (clockEl.textContent !== clock) clockEl.textContent = clock;
  }
  root.dataset.idle = String(shouldHideControls(performance.now() - lastInput, playing));
  update();
  requestAnimationFrame(frame);
}

showSong();
update();
requestAnimationFrame(frame);
registerServiceWorker();
