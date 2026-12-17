import './ui/xmas.css';
import { Engine } from 'toneweft';
import { LIBRARY } from './music/library';
import { trimFor } from './song-levels';
import { required } from './ui/dom';
import { createScene } from './ui/xmas-scene';
import { backdropPath, carolIndices, shouldHideControls, shuffled } from './ui/xmas-view';
import { isMobileDevice } from './ui/view';
import { createWakeLock } from './ui/wake';

// The holiday player: every carol, shuffled, round after round, over the festive scene.
const root = required<HTMLElement>('#xmas');
const titleEl = required<HTMLElement>('#xmas-title');
const bylineEl = required<HTMLElement>('#xmas-byline');
const eyebrowEl = required<HTMLElement>('#xmas-eyebrow');
const playButton = required<HTMLButtonElement>('#xmas-play');
const progressEl = required<HTMLElement>('#xmas-progress');
const scene = createScene(required<HTMLCanvasElement>('#xmas-scene'), import.meta.env.BASE_URL);
const wake = createWakeLock();

const carols = carolIndices(LIBRARY.map((entry) => entry.song.meta.category));
let order = shuffled(carols, Math.random);
let at = 0;
let engine: Engine | null = null;
let lastInput = performance.now();

function entry() {
  return LIBRARY[order[at]];
}

function showSong(): void {
  const current = entry();
  if (!current) return;
  const meta = current.song.meta;
  titleEl.textContent = meta.title;
  bylineEl.textContent = /\d/.test(meta.year) ? `${meta.composer} · ${meta.year}` : meta.composer;
  eyebrowEl.textContent = `Carol ${at + 1} of ${order.length}`;
  document.title = `${meta.title} · Holiday Radio`;
  scene.setBackdrop(backdropPath(import.meta.env.BASE_URL, current.id));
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
  at += delta;
  if (at >= order.length) {
    order = shuffled(carols, Math.random, order[order.length - 1]);
    at = 0;
  } else if (at < 0) {
    at = order.length - 1;
  }
  if (engine) load();
  else showSong();
}

function ensureEngine(): Engine {
  if (engine) return engine;
  const created = new Engine(new AudioContext());
  created.onEnded = () => {
    step(1);
    created.play();
  };
  engine = created;
  load();
  return created;
}

function togglePlay(): void {
  const active = ensureEngine();
  if (active.playing) active.pause();
  else active.play();
  update();
}

function update(): void {
  const playing = engine?.playing ?? false;
  root.dataset.playing = String(playing);
  playButton.setAttribute('aria-label', playing ? 'Pause' : 'Play');
  wake.set(playing);
}

function poke(): void {
  lastInput = performance.now();
  root.dataset.idle = 'false';
}

playButton.addEventListener('click', togglePlay);
required<HTMLButtonElement>('#xmas-next').addEventListener('click', () => step(1));
required<HTMLButtonElement>('#xmas-prev').addEventListener('click', () => {
  if (engine && engine.position > 3) engine.seek(0);
  else step(-1);
});
required<HTMLButtonElement>('#xmas-full').addEventListener('click', () => {
  if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  else root.requestFullscreen?.().catch(() => {});
});
for (const type of ['pointermove', 'pointerdown', 'keydown', 'touchstart']) {
  window.addEventListener(type, poke, { passive: true });
}
window.addEventListener('keydown', (event) => {
  // A focused button already answers Space and Enter itself.
  const onButton = event.target instanceof HTMLButtonElement;
  if (event.key === ' ' && !onButton) {
    event.preventDefault();
    togglePlay();
  } else if (event.key === 'ArrowRight') step(1);
  else if (event.key === 'ArrowLeft') step(-1);
  else if (event.key === 'f') required<HTMLButtonElement>('#xmas-full').click();
});

// On a phone or tablet, pause while the page is hidden and carry on when it returns, as the radio does.
const pauseWhenHidden = isMobileDevice(navigator);
let pausedWhenHidden = false;
document.addEventListener('visibilitychange', () => {
  if (!pauseWhenHidden || !engine) return;
  if (document.hidden && engine.playing) {
    engine.pause();
    pausedWhenHidden = true;
  } else if (!document.hidden && pausedWhenHidden) {
    pausedWhenHidden = false;
    engine.play();
  }
  update();
});

function frame(): void {
  const active = engine;
  const playing = active?.playing ?? false;
  scene.draw(active?.timeline ?? null, active?.position ?? 0, playing);
  if (active && active.duration > 0) {
    progressEl.style.width = `${((active.position / active.duration) * 100).toFixed(2)}%`;
  }
  root.dataset.idle = String(shouldHideControls(performance.now() - lastInput, playing));
  update();
  requestAnimationFrame(frame);
}

showSong();
update();
requestAnimationFrame(frame);
