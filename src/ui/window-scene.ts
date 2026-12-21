import { notesBetween } from 'toneweft';
import type { Timeline } from 'toneweft';
import type { Scene } from './xmas-scene';
import { sceneRatio, WINDOW_LAYOUT } from './xmas-view';
import { fireProfile, fireResponse, nextEnergy } from './fireplace-view';
import type { FireNote, FireProfile } from './fireplace-view';
import {
  CANDLE_FLARE,
  candleFlare,
  edgeDepth,
  frostReach,
  frostStage,
  MAX_FLAKES,
  snowShare,
  stageReach,
} from './window-view';

/**
 * The ambient Window scene: the painted dark room (public/xmas/scenes/window.jpg, made with Krea)
 * with snow falling outside its two sashes, frost creeping in from their edges as the carol plays,
 * and the sill candle flickering and flaring on accents; a drawn room is only a fallback until the
 * painting loads. It follows the score and fireplace scenes' performance rules: sprites and a
 * crystal list made once, cached room and frost layers, no canvas shadows or per-frame gradients,
 * and the canvas capped by sceneRatio().
 */

const IMAGE_WIDTH = 1376;
const IMAGE_HEIGHT = 768;
const CRYSTALS_PER_PANE = 2400;
const CRYSTAL_SEED = 1225;
const SNOW_SEED = 1226;
const FLICKER_A = 0.7;
const FLICKER_B = 2.3;

interface Placement {
  x0: number;
  y0: number;
  w: number;
  h: number;
}

interface Crystal {
  u: number;
  v: number;
  size: number;
  angle: number;
  alpha: number;
}

interface Flake {
  x: number;
  y: number;
  size: number;
  speed: number;
  phase: number;
  depth: number;
}

/** A small seeded random source, so the frost and snow stay the same on every visit. */
function seeded(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function makeCrystalSprite(): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = 32;
  canvas.height = 32;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;
  ctx.translate(16, 16);
  ctx.strokeStyle = 'rgba(225, 240, 255, 0.9)';
  ctx.lineWidth = 1.3;
  ctx.lineCap = 'round';
  for (let i = 0; i < 6; i += 1) {
    const angle = (i * Math.PI) / 3;
    const dx = Math.cos(angle);
    const dy = Math.sin(angle);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(dx * 14, dy * 14);
    const bx = dx * 9;
    const by = dy * 9;
    for (const side of [-1, 1]) {
      const branch = angle + side * 0.85;
      ctx.moveTo(bx, by);
      ctx.lineTo(bx + Math.cos(branch) * 4.5, by + Math.sin(branch) * 4.5);
    }
    ctx.stroke();
  }
  return canvas;
}

function makeSnowSprite(): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = 32;
  canvas.height = 32;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;
  const gradient = ctx.createRadialGradient(16, 16, 0, 16, 16, 16);
  gradient.addColorStop(0, 'rgba(255, 255, 255, 1)');
  gradient.addColorStop(0.5, 'rgba(225, 238, 255, 0.75)');
  gradient.addColorStop(1, 'rgba(200, 220, 255, 0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 32, 32);
  return canvas;
}

function makeFlameSprite(): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;
  const gradient = ctx.createRadialGradient(32, 100, 2, 32, 100, 90);
  gradient.addColorStop(0, '#fffbe6');
  gradient.addColorStop(0.35, '#ffd97a');
  gradient.addColorStop(0.7, '#ff9a3c');
  gradient.addColorStop(1, 'rgba(255, 80, 20, 0)');
  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.moveTo(32, 8);
  ctx.bezierCurveTo(46, 42, 58, 64, 54, 90);
  ctx.bezierCurveTo(51, 116, 13, 116, 10, 90);
  ctx.bezierCurveTo(6, 64, 18, 42, 32, 8);
  ctx.closePath();
  ctx.fill();
  return canvas;
}

function makeGlowSprite(): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;
  const gradient = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  gradient.addColorStop(0, 'rgba(255, 180, 96, 1)');
  gradient.addColorStop(1, 'rgba(255, 130, 50, 0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 128, 128);
  return canvas;
}

export function createWindowScene(canvas: HTMLCanvasElement): Scene {
  const maybeContext = canvas.getContext('2d');
  const crystalSprite = makeCrystalSprite();
  const snowSprite = makeSnowSprite();
  const flameSprite = makeFlameSprite();
  const glowSprite = makeGlowSprite();

  const crystalRand = seeded(CRYSTAL_SEED);
  const crystals: Crystal[][] = WINDOW_LAYOUT.panes.map(() =>
    Array.from({ length: CRYSTALS_PER_PANE }, () => ({
      u: crystalRand(),
      v: crystalRand(),
      size: 0.006 + crystalRand() * 0.012,
      angle: crystalRand() * Math.PI * 2,
      alpha: 0.35 + crystalRand() * 0.35,
    })),
  );

  const snowRand = seeded(SNOW_SEED);
  const flakes: Flake[] = Array.from({ length: MAX_FLAKES }, () => {
    const depth = snowRand();
    return {
      x: snowRand(),
      y: snowRand(),
      size: 4 + depth * 5,
      speed: 28 + depth * 40,
      phase: snowRand() * Math.PI * 2,
      depth,
    };
  });

  let energy = 0;
  let flare = 0;
  let profiled: Timeline | null = null;
  let profile: FireProfile | null = null;
  let lastTime = performance.now() / 1000;
  let lastPosition = 0;
  let lastPlayingNow = performance.now() / 1000;
  let painting: HTMLImageElement | null = null;
  let paintingVersion = 0;
  let wanted: string | null = null;

  const roomLayer = document.createElement('canvas');
  const roomContext = roomLayer.getContext('2d');
  let roomKey = '';
  const frostLayer = document.createElement('canvas');
  const frostContext = frostLayer.getContext('2d');
  let frostKey = '';

  /** The painting's cover-fit placement at the current CSS size, keeping its bottom in view. */
  function paintingPlacement(width: number, height: number): Placement {
    const imageWidth = painting ? painting.naturalWidth : IMAGE_WIDTH;
    const imageHeight = painting ? painting.naturalHeight : IMAGE_HEIGHT;
    const scale = Math.max(width / imageWidth, height / imageHeight);
    const w = imageWidth * scale;
    const h = imageHeight * scale;
    return { x0: (width - w) / 2, y0: height - h, w, h };
  }

  /** Rebuilds the cached room layer: the painting, or a simple placeholder until it loads. */
  function rebuildRoom(
    pixelWidth: number,
    pixelHeight: number,
    ratio: number,
    width: number,
    height: number,
    place: Placement,
  ): void {
    if (roomLayer.width !== pixelWidth || roomLayer.height !== pixelHeight) {
      roomLayer.width = pixelWidth;
      roomLayer.height = pixelHeight;
    }
    if (!roomContext) return;
    const ctx = roomContext;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    if (painting) {
      ctx.fillStyle = '#07060a';
      ctx.fillRect(0, 0, width, height);
      ctx.drawImage(painting, place.x0, place.y0, place.w, place.h);
      return;
    }
    ctx.fillStyle = '#24160f';
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = '#18263d';
    for (const pane of WINDOW_LAYOUT.panes) {
      const x = place.x0 + pane.left * place.w;
      const y = place.y0 + pane.top * place.h;
      const w = (pane.right - pane.left) * place.w;
      const h = (pane.bottom - pane.top) * place.h;
      ctx.fillRect(x, y, w, h);
    }
    const left = place.x0 + WINDOW_LAYOUT.panes[0].left * place.w;
    const right = place.x0 + WINDOW_LAYOUT.panes[1].right * place.w;
    const sillY = place.y0 + WINDOW_LAYOUT.panes[0].bottom * place.h;
    ctx.fillStyle = '#6b4a30';
    ctx.fillRect(left - place.w * 0.015, sillY, right - left + place.w * 0.03, place.h * 0.03);
  }

  /** Rebuilds the cached frost layer for a depth stage. */
  function rebuildFrost(
    pixelWidth: number,
    pixelHeight: number,
    ratio: number,
    place: Placement,
    stage: number,
  ): void {
    if (frostLayer.width !== pixelWidth || frostLayer.height !== pixelHeight) {
      frostLayer.width = pixelWidth;
      frostLayer.height = pixelHeight;
    }
    if (!frostContext) return;
    const ctx = frostContext;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    ctx.clearRect(0, 0, pixelWidth, pixelHeight);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    const reach = stageReach(stage);
    for (let index = 0; index < WINDOW_LAYOUT.panes.length; index += 1) {
      const pane = WINDOW_LAYOUT.panes[index];
      const paneX = place.x0 + pane.left * place.w;
      const paneY = place.y0 + pane.top * place.h;
      const paneW = (pane.right - pane.left) * place.w;
      const paneH = (pane.bottom - pane.top) * place.h;
      for (const crystal of crystals[index]) {
        const depth = edgeDepth(crystal.u, crystal.v);
        if (depth > reach) continue;
        const size = crystal.size * paneH;
        const x = paneX + crystal.u * paneW;
        const y = paneY + crystal.v * paneH;
        const cos = Math.cos(crystal.angle);
        const sin = Math.sin(crystal.angle);
        ctx.globalAlpha = crystal.alpha * (1 - depth / reach) ** 0.5;
        ctx.setTransform(ratio * cos, ratio * sin, -ratio * sin, ratio * cos, ratio * x, ratio * y);
        ctx.drawImage(crystalSprite, -size / 2, -size / 2, size, size);
      }
    }
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.globalAlpha = 1;

    // A faint even haze, clipped to the panes and kept within the frosted depth: four edge strips.
    ctx.save();
    ctx.beginPath();
    for (const pane of WINDOW_LAYOUT.panes) {
      const paneX = place.x0 + pane.left * place.w;
      const paneY = place.y0 + pane.top * place.h;
      const paneW = (pane.right - pane.left) * place.w;
      const paneH = (pane.bottom - pane.top) * place.h;
      ctx.rect(paneX, paneY, paneW, paneH);
    }
    ctx.clip();
    ctx.beginPath();
    for (const pane of WINDOW_LAYOUT.panes) {
      const paneX = place.x0 + pane.left * place.w;
      const paneY = place.y0 + pane.top * place.h;
      const paneW = (pane.right - pane.left) * place.w;
      const paneH = (pane.bottom - pane.top) * place.h;
      const thickness = reach * 0.5 * Math.min(paneW, paneH);
      ctx.rect(paneX, paneY, paneW, thickness);
      ctx.rect(paneX, paneY + paneH - thickness, paneW, thickness);
      ctx.rect(paneX, paneY, thickness, paneH);
      ctx.rect(paneX + paneW - thickness, paneY, thickness, paneH);
    }
    ctx.fillStyle = 'rgba(220, 235, 255, 0.04)';
    ctx.fill();
    ctx.restore();
  }

  return {
    setBackdrop(url, onReady): void {
      if (url === null) {
        painting = null;
        wanted = null;
        paintingVersion += 1;
        roomKey = '';
        frostKey = '';
        return;
      }
      wanted = url;
      const image = new Image();
      image.decoding = 'async';
      image.onload = () => {
        if (wanted !== url) return;
        painting = image;
        paintingVersion += 1;
        roomKey = '';
        frostKey = '';
        onReady?.();
      };
      image.onerror = () => {};
      image.src = url;
    },

    draw(timeline: Timeline | null, position: number, playing: boolean): void {
      const ctx = maybeContext;
      if (!ctx) return;
      const width = canvas.clientWidth;
      const height = canvas.clientHeight;
      if (width <= 0 || height <= 0) return;
      const ratio = sceneRatio(window.devicePixelRatio || 1);
      const pixelWidth = Math.round(width * ratio);
      const pixelHeight = Math.round(height * ratio);
      if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
        canvas.width = pixelWidth;
        canvas.height = pixelHeight;
      }

      const now = performance.now() / 1000;
      const dt = Math.min(0.1, Math.max(0, now - lastTime));
      lastTime = now;
      if (playing) lastPlayingNow = now;
      const visualNow = playing ? now : lastPlayingNow;
      const motionDt = playing ? dt : 0;

      const place = paintingPlacement(width, height);
      const sizeKey = `${pixelWidth}x${pixelHeight}`;

      const nextRoomKey = `${sizeKey}:${paintingVersion}`;
      if (nextRoomKey !== roomKey) {
        roomKey = nextRoomKey;
        rebuildRoom(pixelWidth, pixelHeight, ratio, width, height, place);
      }

      const stage = timeline ? frostStage(frostReach(position, timeline.duration)) : 0;
      const nextFrostKey = `${sizeKey}:${paintingVersion}:${stage}`;
      if (nextFrostKey !== frostKey) {
        frostKey = nextFrostKey;
        rebuildFrost(pixelWidth, pixelHeight, ratio, place, stage);
      }

      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
      ctx.drawImage(roomLayer, 0, 0);
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);

      const started: FireNote[] = [];
      if (playing && timeline) {
        const step = position - lastPosition;
        if (step > 0 && step < 0.5) {
          for (const note of notesBetween(timeline, lastPosition, position + 0.0001)) {
            if (note.start <= lastPosition) continue;
            const track = timeline.song.tracks[note.track];
            if (!track) continue;
            started.push({ role: track.role, velocity: note.velocity });
          }
        }
      }
      lastPosition = position;
      if (timeline && timeline !== profiled) {
        profiled = timeline;
        profile = fireProfile(
          timeline.notes.map((note) => ({
            role: timeline.song.tracks[note.track]?.role ?? 'lead',
            velocity: note.velocity,
          })),
          timeline.duration,
        );
      }
      const response = profile
        ? fireResponse(started, profile)
        : { swell: 0, sparks: 0, loudness: 0 };
      energy = nextEnergy(energy, response.loudness, motionDt, profile?.rate ?? 1);
      flare = candleFlare(flare, response.sparks > 0 ? CANDLE_FLARE : 0, motionDt);

      // Snow in the whole window span, clipped to the two panes.
      const count = Math.round(MAX_FLAKES * snowShare(energy));
      const spanLeft = place.x0 + WINDOW_LAYOUT.panes[0].left * place.w;
      const spanRight = place.x0 + WINDOW_LAYOUT.panes[1].right * place.w;
      const spanTop = place.y0 + WINDOW_LAYOUT.panes[0].top * place.h;
      const spanBottom = place.y0 + WINDOW_LAYOUT.panes[0].bottom * place.h;
      const spanW = spanRight - spanLeft;
      const spanH = spanBottom - spanTop;
      ctx.save();
      ctx.beginPath();
      for (const pane of WINDOW_LAYOUT.panes) {
        const paneX = place.x0 + pane.left * place.w;
        const paneY = place.y0 + pane.top * place.h;
        const paneW = (pane.right - pane.left) * place.w;
        const paneH = (pane.bottom - pane.top) * place.h;
        ctx.rect(paneX, paneY, paneW, paneH);
      }
      ctx.clip();
      for (let index = 0; index < count; index += 1) {
        const flake = flakes[index];
        if (playing) {
          flake.y += (flake.speed * dt) / spanH;
          if (flake.y > 1) {
            flake.y = 0;
            flake.x = Math.random();
          }
        }
        const sway =
          Math.sin(visualNow * (0.18 + flake.depth * 0.22) * Math.PI * 2 + flake.phase) *
          (4 + flake.depth * 8);
        const x = spanLeft + flake.x * spanW + sway;
        const y = spanTop + flake.y * spanH;
        ctx.globalAlpha = 0.7 + 0.3 * flake.depth;
        ctx.drawImage(snowSprite, x - flake.size / 2, y - flake.size / 2, flake.size, flake.size);
      }
      ctx.restore();

      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
      ctx.drawImage(frostLayer, 0, 0);
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);

      // The candle's glow and flame.
      const unit = place.h;
      const candleX = place.x0 + WINDOW_LAYOUT.candle.cx * place.w;
      const tipY = place.y0 + WINDOW_LAYOUT.candle.tip * place.h;
      const wickY = place.y0 + WINDOW_LAYOUT.candle.wick * place.h;
      const flicker =
        0.5 +
        0.25 *
          (Math.sin(visualNow * Math.PI * 2 * 3.1 + FLICKER_A) +
            Math.sin(visualNow * Math.PI * 2 * 5.3 + FLICKER_B));
      ctx.globalCompositeOperation = 'lighter';
      const glowSize = unit * (0.32 + 0.06 * flicker + 0.25 * flare);
      const midY = (tipY + wickY) / 2;
      ctx.globalAlpha = 0.22 + 0.12 * flicker + 0.3 * flare;
      ctx.drawImage(glowSprite, candleX - glowSize / 2, midY - glowSize / 2, glowSize, glowSize);
      const sillY = place.y0 + (WINDOW_LAYOUT.candle.wick + 0.05) * place.h;
      const sillGlowW = unit * 0.55;
      const sillGlowH = unit * 0.14;
      ctx.globalAlpha = 0.12 + 0.08 * flicker + 0.15 * flare;
      ctx.drawImage(glowSprite, candleX - sillGlowW / 2, sillY - sillGlowH / 2, sillGlowW, sillGlowH);
      const flameH =
        (WINDOW_LAYOUT.candle.wick - WINDOW_LAYOUT.candle.tip) *
        unit *
        (0.95 + 0.12 * flicker + 0.4 * flare);
      const flameW = flameH * 0.32;
      const sway = Math.sin(visualNow * Math.PI * 2 * 1.7) * 0.04;
      ctx.globalAlpha = 0.55 + 0.25 * flicker;
      ctx.setTransform(ratio, 0, ratio * sway, ratio, ratio * candleX, ratio * wickY);
      ctx.drawImage(flameSprite, -flameW / 2, -flameH, flameW, flameH);

      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
    },
  };
}
