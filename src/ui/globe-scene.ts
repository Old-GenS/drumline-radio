import { notesBetween } from 'toneweft';
import type { Timeline } from 'toneweft';
import type { Scene } from './xmas-scene';
import { GLOBE_LAYOUT, sceneRatio } from './xmas-view';
import { fireProfile, fireResponse } from './fireplace-view';
import type { FireNote, FireProfile } from './fireplace-view';
import {
  drag,
  fallSpeed,
  GLOBE_FLAKES,
  inGlobe,
  isMidShake,
  isNewCarol,
  MID_SHAKE,
  shakeAngle,
  STIR_SPEED,
  SWIRL,
} from './globe-view';

/**
 * The ambient Globe scene: the painted antique snow globe (public/xmas/scenes/globe.jpg, made with
 * Krea) with snow stirred up at the start of each carol, drifting down through the water and
 * settling on the snowy ground inside, while the globe wobbles briefly and accents swirl what is
 * still falling. It follows the Window scene's performance rules: cached room, globe and settled
 * layers, a flake sprite made once, no canvas shadows or per-frame gradients, and the canvas capped
 * by sceneRatio().
 */

const IMAGE_WIDTH = 1376;
const IMAGE_HEIGHT = 768;

interface Placement {
  x0: number;
  y0: number;
  w: number;
  h: number;
}

interface Flake {
  x: number;
  y: number;
  vx: number;
  vy: number;
  fall: number;
  size: number;
  phase: number;
  rest: number;
  settled: boolean;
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
  gradient.addColorStop(1, 'rgba(230, 240, 255, 0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 32, 32);
  return canvas;
}

export function createGlobeScene(canvas: HTMLCanvasElement): Scene {
  const maybeContext = canvas.getContext('2d');
  const snowSprite = makeSnowSprite();

  const flakes: Flake[] = Array.from({ length: GLOBE_FLAKES }, () => {
    const angle = Math.random() * Math.PI * 2;
    const radius = Math.sqrt(Math.random()) * 0.8;
    return {
      x: Math.cos(angle) * radius,
      y: Math.sin(angle) * radius,
      vx: 0,
      vy: 0,
      fall: fallSpeed(Math.random),
      size: 0.012 + Math.random() * (0.026 - 0.012),
      phase: Math.random() * Math.PI * 2,
      rest: GLOBE_LAYOUT.floor.top + Math.random() * (GLOBE_LAYOUT.floor.bottom - GLOBE_LAYOUT.floor.top),
      settled: false,
    };
  });

  let profiled: Timeline | null = null;
  let profile: FireProfile | null = null;
  let lastTimeline: Timeline | null = null;
  let lastTime = performance.now() / 1000;
  let lastPosition = 0;
  let lastPlayingNow = performance.now() / 1000;
  let shakeAt = -Infinity;
  let shakeStrength = 1;
  let painting: HTMLImageElement | null = null;
  let paintingVersion = 0;
  let wanted: string | null = null;

  const roomLayer = document.createElement('canvas');
  const roomContext = roomLayer.getContext('2d');
  let roomKey = '';
  const globeLayer = document.createElement('canvas');
  const globeContext = globeLayer.getContext('2d');
  const settledLayer = document.createElement('canvas');
  const settledContext = settledLayer.getContext('2d');

  /** The painting's cover-fit placement at the current CSS size, keeping its bottom in view. */
  function paintingPlacement(width: number, height: number): Placement {
    const imageWidth = painting ? painting.naturalWidth : IMAGE_WIDTH;
    const imageHeight = painting ? painting.naturalHeight : IMAGE_HEIGHT;
    const scale = Math.max(width / imageWidth, height / imageHeight);
    const w = imageWidth * scale;
    const h = imageHeight * scale;
    return { x0: (width - w) / 2, y0: height - h, w, h };
  }

  /** Clears the settled snow layer without rebuilding it. */
  function clearSettled(): void {
    if (!settledContext) return;
    settledContext.setTransform(1, 0, 0, 1, 0, 0);
    settledContext.globalAlpha = 1;
    settledContext.globalCompositeOperation = 'source-over';
    settledContext.clearRect(0, 0, settledLayer.width, settledLayer.height);
  }

  /** Rebuilds the cached room, globe and settled layers after a size or painting change. */
  function rebuildLayers(
    pixelWidth: number,
    pixelHeight: number,
    ratio: number,
    width: number,
    height: number,
    place: Placement,
    gx: number,
    gy: number,
    gr: number,
  ): void {
    if (roomLayer.width !== pixelWidth || roomLayer.height !== pixelHeight) {
      roomLayer.width = pixelWidth;
      roomLayer.height = pixelHeight;
    }
    if (roomContext) {
      const ctx = roomContext;
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
      if (painting) {
        ctx.fillStyle = '#0a0605';
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(painting, place.x0, place.y0, place.w, place.h);
      } else {
        ctx.fillStyle = '#24160f';
        ctx.fillRect(0, 0, width, height);
        const tableTop = place.y0 + GLOBE_LAYOUT.base.bottom * place.h;
        ctx.fillStyle = '#352117';
        ctx.fillRect(0, tableTop, width, height - tableTop);
        const baseX = place.x0 + GLOBE_LAYOUT.base.left * place.w;
        const baseY = place.y0 + GLOBE_LAYOUT.base.top * place.h;
        const baseW = (GLOBE_LAYOUT.base.right - GLOBE_LAYOUT.base.left) * place.w;
        const baseH = (GLOBE_LAYOUT.base.bottom - GLOBE_LAYOUT.base.top) * place.h;
        ctx.fillStyle = '#2a1810';
        ctx.fillRect(baseX, baseY, baseW, baseH);
        ctx.strokeStyle = 'rgba(220, 235, 255, 0.25)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(gx, gy, gr, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    if (globeLayer.width !== pixelWidth || globeLayer.height !== pixelHeight) {
      globeLayer.width = pixelWidth;
      globeLayer.height = pixelHeight;
    }
    if (globeContext) {
      const ctx = globeContext;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
      ctx.clearRect(0, 0, pixelWidth, pixelHeight);
      ctx.save();
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      const baseX = place.x0 + GLOBE_LAYOUT.base.left * place.w;
      const baseY = place.y0 + GLOBE_LAYOUT.base.top * place.h;
      const baseW = (GLOBE_LAYOUT.base.right - GLOBE_LAYOUT.base.left) * place.w;
      const baseH = (GLOBE_LAYOUT.base.bottom - GLOBE_LAYOUT.base.top) * place.h;
      ctx.beginPath();
      ctx.arc(gx, gy, gr + 2, 0, Math.PI * 2);
      ctx.rect(baseX, baseY, baseW, baseH);
      ctx.clip();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.drawImage(roomLayer, 0, 0);
      ctx.restore();
    }

    if (settledLayer.width !== pixelWidth || settledLayer.height !== pixelHeight) {
      settledLayer.width = pixelWidth;
      settledLayer.height = pixelHeight;
    }
    clearSettled();
  }

  /** Adds one flake at rest to the settled snow layer. */
  function settleFlake(
    x: number,
    y: number,
    size: number,
    ratio: number,
    gx: number,
    gy: number,
    gr: number,
  ): void {
    if (!settledContext) return;
    const px = gx + x * gr;
    const py = gy + y * gr;
    const diameter = size * gr;
    settledContext.setTransform(ratio, 0, 0, ratio, 0, 0);
    settledContext.globalAlpha = 0.9;
    settledContext.globalCompositeOperation = 'source-over';
    settledContext.drawImage(snowSprite, px - diameter / 2, py - diameter / 2, diameter, diameter);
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
      const gx = place.x0 + GLOBE_LAYOUT.cx * place.w;
      const gy = place.y0 + GLOBE_LAYOUT.cy * place.h;
      const gr = GLOBE_LAYOUT.radius * place.h;

      const nextRoomKey = `${pixelWidth}x${pixelHeight}:${paintingVersion}`;
      if (nextRoomKey !== roomKey) {
        roomKey = nextRoomKey;
        rebuildLayers(pixelWidth, pixelHeight, ratio, width, height, place, gx, gy, gr);
        // The layout changed, so put the snow already at rest back into the cleared settled layer.
        for (const flake of flakes) {
          if (flake.settled) settleFlake(flake.x, flake.y, flake.size, ratio, gx, gy, gr);
        }
      }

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

      // A shake at the start of each carol, and a gentler one partway through, stir up all the snow.
      const newCarol = isNewCarol(lastTimeline, timeline, lastPosition, position);
      const midShake =
        !newCarol && playing && timeline !== null && isMidShake(lastPosition, position, timeline.duration);
      if (newCarol || midShake) {
        const strength = newCarol ? 1 : MID_SHAKE;
        shakeAt = now;
        shakeStrength = strength;
        clearSettled();
        for (const flake of flakes) {
          flake.settled = false;
          const restY = (flake.rest * place.h - gy) / gr;
          let x = 0;
          let y = 0;
          do {
            x = Math.random() * 2 - 1;
            y = Math.random() * 2 - 1;
          } while (!inGlobe(x, y, 0.08) || y >= restY);
          flake.x = x;
          flake.y = y;
          const angle = Math.random() * Math.PI * 2;
          const speed = Math.random() * STIR_SPEED * strength;
          flake.vx = Math.cos(angle) * speed;
          flake.vy = Math.sin(angle) * speed - STIR_SPEED * 0.5 * strength;
        }
      }
      lastTimeline = timeline;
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

      let stir = false;
      if (playing && profile) {
        stir = fireResponse(started, profile).sparks > 0;
      }

      if (playing) {
        for (const flake of flakes) {
          if (flake.settled) continue;
          const restY = (flake.rest * place.h - gy) / gr;
          if (stir) {
            flake.vx += Math.random() < 0.5 ? -SWIRL : SWIRL;
            flake.vy -= SWIRL * 0.5;
          }
          flake.vx = drag(flake.vx, dt);
          flake.vy = drag(flake.vy, dt);
          flake.x += (flake.vx + Math.sin(now * 0.7 + flake.phase) * 0.01) * dt;
          flake.y += (flake.vy + flake.fall) * dt;
          if (!inGlobe(flake.x, flake.y, flake.size)) {
            const distance = Math.hypot(flake.x, flake.y);
            if (distance > 0) {
              const scale = (1 - flake.size) / distance;
              flake.x *= scale;
              flake.y *= scale;
            }
            flake.vx *= -0.3;
            flake.vy *= -0.3;
            // In the lower half the glass curves inward, so a flake against it slides down toward the middle.
            if (flake.y > 0) flake.x -= Math.sign(flake.x) * flake.fall * 1.5 * dt;
          }
          if (flake.y >= restY && Math.hypot(flake.vx, flake.vy) < 0.05) {
            flake.settled = true;
            flake.y = restY;
            settleFlake(flake.x, restY, flake.size, ratio, gx, gy, gr);
          }
        }
      }

      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
      ctx.drawImage(roomLayer, 0, 0);
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);

      const tilt = shakeAngle(visualNow - shakeAt) * shakeStrength;
      const pivotX = place.x0 + GLOBE_LAYOUT.cx * place.w;
      const pivotY = place.y0 + GLOBE_LAYOUT.base.bottom * place.h;

      if (tilt !== 0) {
        ctx.save();
        ctx.translate(pivotX, pivotY);
        ctx.rotate(tilt);
        ctx.translate(-pivotX, -pivotY);
        ctx.drawImage(globeLayer, 0, 0, width, height);
        ctx.restore();
      }

      ctx.save();
      if (tilt !== 0) {
        ctx.translate(pivotX, pivotY);
        ctx.rotate(tilt);
        ctx.translate(-pivotX, -pivotY);
      }
      ctx.beginPath();
      ctx.arc(gx, gy, gr, 0, Math.PI * 2);
      ctx.clip();
      ctx.globalAlpha = 1;
      ctx.drawImage(settledLayer, 0, 0, width, height);
      ctx.globalAlpha = 0.85;
      for (const flake of flakes) {
        if (flake.settled) continue;
        const size = flake.size * gr;
        const x = gx + flake.x * gr;
        const y = gy + flake.y * gr;
        ctx.drawImage(snowSprite, x - size / 2, y - size / 2, size, size);
      }
      ctx.restore();

      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
    },
  };
}
