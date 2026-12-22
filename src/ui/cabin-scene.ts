import { notesBetween } from 'toneweft';
import type { Timeline } from 'toneweft';
import type { Scene } from './xmas-scene';
import { CABIN_LAYOUT, sceneRatio } from './xmas-view';
import {
  auroraRole,
  CURTAIN_GLOW,
  curtainFor,
  CURTAINS,
  curtainWave,
  nextGlow,
  puffAge,
  puffAlpha,
  rayShare,
  SMOKE_PUFFS,
} from './cabin-view';
import { breath, isMelody, nextTwinkle, twinkleIndex, twinklePush } from './tree-view';

/**
 * The ambient Cabin scene: a painted log cabin in the snow under a wide night sky
 * (public/xmas/scenes/cabin.jpg, made with Krea). Curtains of northern lights brighten with the
 * carol's held chords, each melody note twinkles a star, smoke rises from the chimney, and the
 * windows glow. It follows the other scenes' performance rules: sprites and the star list are made
 * once, the painting and its land (cut out along CABIN_LAYOUT.skyline, so the aurora stays behind
 * the trees and the roof) are cached layers, the aurora is drawn into a small layer of a fixed size
 * and scaled up, there are no canvas shadows or per-frame gradients, and the canvas is capped by
 * sceneRatio().
 */

const IMAGE_WIDTH = 1376;
const IMAGE_HEIGHT = 768;
const AURORA_WIDTH = 344;
const AURORA_HEIGHT = 192;
const RAYS = 110;
const STARS = 70;
const STAR_SEED = 2412;
/** Seconds to look back after a seek for a chord still held; longer than any pad note. */
const CHORD_LOOKBACK = 20;

/** Each curtain's foot, height and wave (fractions of the painting's height), and its colours. */
const CURTAIN_STYLES = [
  { foot: 0.47, height: 0.4, wave: 0.05, phase: 0.4, low: '90, 255, 170', high: '70, 170, 230' },
  { foot: 0.38, height: 0.36, wave: 0.06, phase: 2.6, low: '70, 235, 190', high: '150, 100, 235' },
  { foot: 0.29, height: 0.3, wave: 0.05, phase: 4.9, low: '120, 240, 150', high: '215, 90, 190' },
] as const;

interface Placement {
  x0: number;
  y0: number;
  w: number;
  h: number;
}

interface Star {
  u: number;
  v: number;
  size: number;
  period: number;
  phase: number;
  twinkle: number;
}

/** A small seeded random source, so the stars stay the same on every visit. */
function seeded(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function clampAlpha(value: number): number {
  return Math.min(1, Math.max(0, value));
}

/** The height of the land's edge at `u`, as a fraction of the painting's height. */
function skylineAt(u: number): number {
  const line = CABIN_LAYOUT.skyline;
  const at = Math.min(1, Math.max(0, u)) * (line.length - 1);
  const index = Math.min(line.length - 2, Math.floor(at));
  return line[index] + (line[index + 1] - line[index]) * (at - index);
}

/** One ray of a curtain: a bright foot thinning out upwards, soft at both sides. */
function makeRaySprite(low: string, high: string): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = 16;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;
  const up = ctx.createLinearGradient(0, 0, 0, 128);
  up.addColorStop(0, `rgba(${high}, 0)`);
  up.addColorStop(0.45, `rgba(${high}, 0.28)`);
  up.addColorStop(0.78, `rgba(${low}, 0.7)`);
  up.addColorStop(0.9, `rgba(${low}, 1)`);
  up.addColorStop(1, `rgba(${low}, 0)`);
  ctx.fillStyle = up;
  ctx.fillRect(0, 0, 16, 128);
  const across = ctx.createLinearGradient(0, 0, 16, 0);
  across.addColorStop(0, 'rgba(0, 0, 0, 0)');
  across.addColorStop(0.5, 'rgba(0, 0, 0, 1)');
  across.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.globalCompositeOperation = 'destination-in';
  ctx.fillStyle = across;
  ctx.fillRect(0, 0, 16, 128);
  return canvas;
}

/** A soft round dab: `colour` in the middle, clear at the edge. */
function makeDabSprite(colour: string, middle: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;
  const gradient = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  gradient.addColorStop(0, `rgba(${colour}, 1)`);
  gradient.addColorStop(0.35, `rgba(${colour}, ${middle})`);
  gradient.addColorStop(1, `rgba(${colour}, 0)`);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 64, 64);
  return canvas;
}

export function createCabinScene(canvas: HTMLCanvasElement): Scene {
  const maybeContext = canvas.getContext('2d');
  const raySprites = CURTAIN_STYLES.map((style) => makeRaySprite(style.low, style.high));
  const starSprite = makeDabSprite('235, 242, 255', 0.3);
  const smokeSprite = makeDabSprite('176, 186, 208', 0.5);
  const glowSprite = makeDabSprite('255, 176, 88', 0.38);

  const rand = seeded(STAR_SEED);
  const stars: Star[] = [];
  while (stars.length < STARS) {
    const u = rand();
    const v = rand() * 0.6;
    const near = rand();
    if (v > skylineAt(u) - 0.05) continue;
    stars.push({
      u,
      v,
      size: 0.005 + near * near * 0.007,
      period: 3 + rand() * 5,
      phase: rand() * Math.PI * 2,
      twinkle: 0,
    });
  }
  const pushes = new Float64Array(STARS);
  const glows = new Float64Array(CURTAINS).fill(CURTAIN_GLOW.rest);
  const heldUntil = new Float64Array(CURTAINS); // seconds into the carol

  let lastTime = performance.now() / 1000;
  let lastPosition = 0;
  let clock = 0; // seconds of music shown, so the scene stops and carries on with the carol
  let heardTimeline: Timeline | null = null;
  let chordRole: 'pad' | 'chords' = 'pad';
  let painting: HTMLImageElement | null = null;
  let paintingVersion = 0;
  let wanted: string | null = null;

  const backLayer = document.createElement('canvas');
  const landLayer = document.createElement('canvas');
  let layerKey = '';
  const auroraLayer = document.createElement('canvas');
  auroraLayer.width = AURORA_WIDTH;
  auroraLayer.height = AURORA_HEIGHT;
  const auroraContext = auroraLayer.getContext('2d');

  /** The painting's cover-fit placement, keeping its bottom and the cabin in view. */
  function paintingPlacement(width: number, height: number): Placement {
    const imageWidth = painting ? painting.naturalWidth : IMAGE_WIDTH;
    const imageHeight = painting ? painting.naturalHeight : IMAGE_HEIGHT;
    const scale = Math.max(width / imageWidth, height / imageHeight);
    const w = imageWidth * scale;
    const h = imageHeight * scale;
    const x0 = Math.min(0, Math.max(width - w, width / 2 - CABIN_LAYOUT.focus * w));
    return { x0, y0: height - h, w, h };
  }

  /** The land's outline, from the skyline down to the bottom of the painting. */
  function landPath(ctx: CanvasRenderingContext2D, place: Placement): void {
    const line = CABIN_LAYOUT.skyline;
    ctx.beginPath();
    ctx.moveTo(place.x0, place.y0 + place.h);
    for (let i = 0; i < line.length; i += 1) {
      ctx.lineTo(place.x0 + (i / (line.length - 1)) * place.w, place.y0 + line[i] * place.h);
    }
    ctx.lineTo(place.x0 + place.w, place.y0 + place.h);
    ctx.closePath();
  }

  /** Rebuilds the cached painting and its cut-out land, or a plain night until the painting loads. */
  function rebuildLayers(pixelWidth: number, pixelHeight: number, ratio: number, place: Placement): void {
    for (const layer of [backLayer, landLayer]) {
      layer.width = pixelWidth; // also clears it and its clip
      layer.height = pixelHeight;
      const ctx = layer.getContext('2d');
      if (!ctx) continue;
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      const land = layer === landLayer;
      if (land) {
        landPath(ctx, place);
        ctx.clip();
      }
      if (painting) {
        ctx.drawImage(painting, place.x0, place.y0, place.w, place.h);
      } else {
        ctx.fillStyle = land ? '#141d33' : '#070b1c';
        ctx.fillRect(place.x0, place.y0, place.w, place.h);
      }
    }
  }

  /** Draws the curtains into the small aurora layer. */
  function drawAurora(ctx: CanvasRenderingContext2D): void {
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
    ctx.clearRect(0, 0, AURORA_WIDTH, AURORA_HEIGHT);
    ctx.globalCompositeOperation = 'lighter';
    const rayWidth = (AURORA_WIDTH / RAYS) * 4;
    for (let index = 0; index < CURTAINS; index += 1) {
      const style = CURTAIN_STYLES[index];
      const glow = glows[index];
      for (let i = 0; i <= RAYS; i += 1) {
        const u = i / RAYS;
        const alpha = 0.42 * glow * rayShare(u, clock, style.phase);
        if (alpha < 0.004) continue;
        // The rays bunch up and spread out sideways, which reads as folds in the curtain.
        const x = (u + 0.02 * Math.sin(u * 23 + clock * 0.19 + style.phase)) * AURORA_WIDTH;
        const foot = (style.foot + style.wave * curtainWave(u, clock, style.phase)) * AURORA_HEIGHT;
        const height =
          style.height * (0.75 + 0.25 * Math.sin(u * 17 + clock * 0.23 + style.phase)) * AURORA_HEIGHT;
        ctx.globalAlpha = clampAlpha(alpha);
        ctx.drawImage(raySprites[index], x - rayWidth / 2, foot - height, rayWidth, height);
      }
    }
  }

  return {
    setBackdrop(url, onReady): void {
      wanted = url;
      if (url === null) {
        painting = null;
        paintingVersion += 1;
        return;
      }
      const image = new Image();
      image.decoding = 'async';
      image.onload = () => {
        if (wanted !== url) return;
        painting = image;
        paintingVersion += 1;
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

      const place = paintingPlacement(width, height);
      const nextLayerKey = `${pixelWidth}x${pixelHeight}:${paintingVersion}`;
      if (nextLayerKey !== layerKey) {
        layerKey = nextLayerKey;
        rebuildLayers(pixelWidth, pixelHeight, ratio, place);
      }

      if (playing) {
        clock += dt;
        pushes.fill(0);
        if (timeline) {
          // After a seek or a new carol, look back for the chord that is already sounding there.
          const step = position - lastPosition;
          const jumped = timeline !== heardTimeline || step < 0 || step >= 0.5;
          if (timeline !== heardTimeline) {
            heardTimeline = timeline;
            chordRole = auroraRole(timeline.song.tracks.map((track) => track.role));
          }
          if (jumped) heldUntil.fill(0);
          const from = jumped ? position - CHORD_LOOKBACK : lastPosition;
          for (const note of notesBetween(timeline, from, position + 0.0001)) {
            const role = timeline.song.tracks[note.track]?.role;
            if (role === undefined) continue;
            if (role === chordRole) {
              for (const pitch of note.pitches) {
                const curtain = curtainFor(pitch);
                heldUntil[curtain] = Math.max(heldUntil[curtain], note.start + note.duration);
              }
            } else if (isMelody(role) && !jumped && note.start > lastPosition && note.pitches.length > 0) {
              pushes[twinkleIndex(Math.max(...note.pitches), STARS)] += twinklePush(note.velocity);
            }
          }
        }
        for (let i = 0; i < CURTAINS; i += 1) glows[i] = nextGlow(glows[i], heldUntil[i] > position, dt);
        for (let i = 0; i < STARS; i += 1) {
          stars[i].twinkle = nextTwinkle(stars[i].twinkle, pushes[i], dt);
        }
      }
      lastPosition = position;

      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
      ctx.drawImage(backLayer, 0, 0);
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      ctx.globalCompositeOperation = 'lighter';

      for (const star of stars) {
        const size = star.size * place.h * (1 + 2.2 * star.twinkle);
        ctx.globalAlpha = clampAlpha(
          0.25 + 0.3 * breath(clock, star.period, star.phase) + 0.6 * star.twinkle,
        );
        ctx.drawImage(
          starSprite,
          place.x0 + star.u * place.w - size / 2,
          place.y0 + star.v * place.h - size / 2,
          size,
          size,
        );
      }

      if (auroraContext) {
        drawAurora(auroraContext);
        ctx.globalAlpha = 1;
        ctx.drawImage(auroraLayer, place.x0, place.y0, place.w, place.h);
      }

      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
      ctx.drawImage(landLayer, 0, 0);
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);

      // Smoke leans a little further with the wind the higher it gets.
      const { chimney, windows } = CABIN_LAYOUT;
      for (let i = 0; i < SMOKE_PUFFS; i += 1) {
        const age = puffAge(i, clock);
        const size = place.h * (0.016 + 0.075 * age);
        const drift = 0.05 * age * age + 0.008 * age * Math.sin(clock * 0.6 + i * 1.9);
        const x = place.x0 + chimney.x * place.w + drift * place.h;
        const y = place.y0 + (chimney.y - 0.2 * age) * place.h;
        ctx.globalAlpha = 0.3 * puffAlpha(age);
        ctx.drawImage(smokeSprite, x - size / 2, y - size / 2, size, size);
      }

      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < windows.length; i += 1) {
        const size = place.h * windows[i].glow;
        const flicker = 0.6 * breath(clock, 5.3, i * 2.1) + 0.4 * breath(clock, 1.7, i);
        ctx.globalAlpha = 0.2 + 0.16 * flicker;
        ctx.drawImage(
          glowSprite,
          place.x0 + windows[i].x * place.w - size / 2,
          place.y0 + windows[i].y * place.h - size / 2,
          size,
          size,
        );
      }

      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
    },
  };
}
