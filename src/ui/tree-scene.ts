import { notesBetween } from 'toneweft';
import type { Timeline } from 'toneweft';
import type { Scene } from './xmas-scene';
import { sceneRatio, TREE_BULB_RADIUS, TREE_BULBS } from './xmas-view';
import {
  BOKEH_LIGHTS,
  breath,
  BREATH_PERIOD,
  isMelody,
  nextTwinkle,
  twinkleIndex,
  twinklePush,
} from './tree-view';

/**
 * The ambient Tree scene: the painted close-up of Christmas tree branches with old glass baubles,
 * tinsel and a string of four unlit bulbs (public/xmas/scenes/tree.jpg, made with Krea). The four
 * painted bulbs breathe with warm glows, soft out-of-focus lights (bokeh) drift over the picture
 * breathing at their own pace, and each melody note twinkles one of them brighter. It follows the
 * Window scene's performance rules: sprites and the light list are made once, the room layer is
 * cached and only rebuilt on a size or painting change, there are no canvas shadows or per-frame
 * gradients, and the canvas is capped by sceneRatio().
 */

const IMAGE_WIDTH = 1376;
const IMAGE_HEIGHT = 768;
const BOKEH_SEED = 2512;
const BOKEH_COLOURS = ['255, 205, 120', '255, 160, 80', '220, 230, 255'] as const;

interface Placement {
  x0: number;
  y0: number;
  w: number;
  h: number;
}

interface Light {
  period: number;
  phase: number;
  twinkle: number;
}

interface BokehLight extends Light {
  u: number;
  v: number;
  size: number;
  sprite: number;
  alpha: number;
}

interface StartedNote {
  role: string;
  velocity: number;
  pitches: number[];
}

/** A small seeded random source, so the bokeh lights stay the same on every visit. */
function seeded(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function makeBulbSprite(): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;
  const gradient = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  gradient.addColorStop(0, 'rgba(255, 236, 190, 1)');
  gradient.addColorStop(0.25, 'rgba(255, 190, 100, 0.55)');
  gradient.addColorStop(1, 'rgba(255, 150, 60, 0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 128, 128);
  return canvas;
}

function makeBokehSprite(colour: string): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;
  const gradient = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  gradient.addColorStop(0, `rgba(${colour}, 0.9)`);
  gradient.addColorStop(0.55, `rgba(${colour}, 0.9)`);
  gradient.addColorStop(0.72, `rgba(${colour}, 0.2)`);
  gradient.addColorStop(0.8, `rgba(${colour}, 0.38)`);
  gradient.addColorStop(1, `rgba(${colour}, 0)`);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 128, 128);
  return canvas;
}

function clampAlpha(value: number): number {
  return Math.min(1, Math.max(0, value));
}

export function createTreeScene(canvas: HTMLCanvasElement): Scene {
  const maybeContext = canvas.getContext('2d');
  const bulbSprite = makeBulbSprite();
  const bokehSprites = BOKEH_COLOURS.map((colour) => makeBokehSprite(colour));

  const rand = seeded(BOKEH_SEED);
  const bulbs: Light[] = TREE_BULBS.map(() => ({
    period: BREATH_PERIOD.min + rand() * (BREATH_PERIOD.max - BREATH_PERIOD.min),
    phase: rand() * Math.PI * 2,
    twinkle: 0,
  }));
  const bokeh: BokehLight[] = Array.from({ length: BOKEH_LIGHTS }, () => {
    const near = rand();
    const roll = rand();
    return {
      u: rand(),
      v: rand(),
      size: 0.07 + near * near * 0.1,
      sprite: roll < 0.5 ? 0 : roll < 0.75 ? 1 : 2,
      period: BREATH_PERIOD.min + rand() * (BREATH_PERIOD.max - BREATH_PERIOD.min),
      phase: rand() * Math.PI * 2,
      alpha: 0.24 + rand() * 0.22,
      twinkle: 0,
    };
  });
  const lights: Light[] = [...bulbs, ...bokeh];
  const pushes = new Float64Array(lights.length);

  let lastTime = performance.now() / 1000;
  let lastPosition = 0;
  let lastPlayingNow = performance.now() / 1000;
  let painting: HTMLImageElement | null = null;
  let paintingVersion = 0;
  let wanted: string | null = null;

  const roomLayer = document.createElement('canvas');
  const roomContext = roomLayer.getContext('2d');
  let roomKey = '';

  /** The painting's cover-fit placement at the current CSS size, keeping its bottom in view. */
  function paintingPlacement(width: number, height: number): Placement {
    const imageWidth = painting ? painting.naturalWidth : IMAGE_WIDTH;
    const imageHeight = painting ? painting.naturalHeight : IMAGE_HEIGHT;
    const scale = Math.max(width / imageWidth, height / imageHeight);
    const w = imageWidth * scale;
    const h = imageHeight * scale;
    return { x0: (width - w) / 2, y0: height - h, w, h };
  }

  /** Rebuilds the cached room layer: the painting, or a dark branch placeholder until it loads. */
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
      ctx.fillStyle = '#08070a';
      ctx.fillRect(0, 0, width, height);
      ctx.drawImage(painting, place.x0, place.y0, place.w, place.h);
      return;
    }
    ctx.fillStyle = '#0c140f';
    ctx.fillRect(0, 0, width, height);
    ctx.strokeStyle = '#070c09';
    ctx.lineWidth = Math.max(2, place.h * 0.018);
    ctx.lineCap = 'round';
    for (let i = 0; i < 7; i += 1) {
      const t = i / 6;
      ctx.beginPath();
      ctx.moveTo(place.x0 + place.w * (0.04 + t * 0.18), place.y0 + place.h * (0.14 + t * 0.72));
      ctx.lineTo(place.x0 + place.w * (0.3 + t * 0.58), place.y0 + place.h * (0.02 + t * 0.66));
      ctx.stroke();
    }
  }

  return {
    setBackdrop(url, onReady): void {
      if (url === null) {
        painting = null;
        wanted = null;
        paintingVersion += 1;
        roomKey = '';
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

      const place = paintingPlacement(width, height);
      const nextRoomKey = `${pixelWidth}x${pixelHeight}:${paintingVersion}`;
      if (nextRoomKey !== roomKey) {
        roomKey = nextRoomKey;
        rebuildRoom(pixelWidth, pixelHeight, ratio, width, height, place);
      }

      if (playing) {
        pushes.fill(0);
        if (timeline) {
          const started: StartedNote[] = [];
          const step = position - lastPosition;
          if (step > 0 && step < 0.5) {
            for (const note of notesBetween(timeline, lastPosition, position + 0.0001)) {
              if (note.start <= lastPosition) continue;
              const track = timeline.song.tracks[note.track];
              if (!track) continue;
              started.push({ role: track.role, velocity: note.velocity, pitches: note.pitches });
            }
          }
          for (const note of started) {
            if (!isMelody(note.role) || note.pitches.length === 0) continue;
            const pitch = Math.max(...note.pitches);
            const index = twinkleIndex(pitch, lights.length);
            pushes[index] += twinklePush(note.velocity);
          }
        }
        for (let index = 0; index < lights.length; index += 1) {
          const light = lights[index];
          light.twinkle = nextTwinkle(light.twinkle, pushes[index], dt);
        }
      }
      lastPosition = position;

      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
      ctx.drawImage(roomLayer, 0, 0);
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      ctx.globalCompositeOperation = 'lighter';

      for (const light of bokeh) {
        const b = breath(visualNow, light.period, light.phase);
        const size = light.size * place.h * (1 + 0.15 * light.twinkle);
        const x = place.x0 + light.u * place.w;
        const y = place.y0 + light.v * place.h;
        ctx.globalAlpha = clampAlpha(light.alpha * (0.45 + 0.55 * b) + 0.5 * light.twinkle);
        ctx.drawImage(bokehSprites[light.sprite], x - size / 2, y - size / 2, size, size);
      }

      for (let index = 0; index < bulbs.length; index += 1) {
        const bulb = bulbs[index];
        const spot = TREE_BULBS[index];
        const x = place.x0 + spot.x * place.w;
        const y = place.y0 + spot.y * place.h;
        const b = breath(visualNow, bulb.period, bulb.phase);
        const glowDiameter = TREE_BULB_RADIUS * place.h * (5 + 1.5 * b);
        ctx.globalAlpha = clampAlpha(0.35 + 0.35 * b + 0.45 * bulb.twinkle);
        ctx.drawImage(
          bulbSprite,
          x - glowDiameter / 2,
          y - glowDiameter / 2,
          glowDiameter,
          glowDiameter,
        );
        const coreDiameter = TREE_BULB_RADIUS * place.h * 1.3;
        ctx.globalAlpha = clampAlpha(0.55 + 0.3 * b + 0.3 * bulb.twinkle);
        ctx.drawImage(
          bulbSprite,
          x - coreDiameter / 2,
          y - coreDiameter / 2,
          coreDiameter,
          coreDiameter,
        );
      }

      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
    },
  };
}
