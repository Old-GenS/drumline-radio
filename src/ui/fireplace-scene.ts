import { notesBetween } from 'toneweft';
import type { ScheduledNote, Timeline } from 'toneweft';
import type { Scene } from './xmas-scene';
import { FIREPLACE_FIRE, sceneRatio } from './xmas-view';
import {
  fireProfile,
  fireResponse,
  fireSize,
  nextEnergy,
  nextPopDelay,
  nextSwell,
  POP_SPARKS,
  POP_SWELL,
} from './fireplace-view';
import type { FireProfile } from './fireplace-view';
import type { FireNote } from './fireplace-view';

/**
 * The ambient Fireplace scene: the painted hearth (public/xmas/scenes/fireplace.jpg, made with
 * Krea) with the fire drawn live on its logs; the drawn hearth is only a fallback until the painting
 * loads. It follows the score scene's performance rules: sprites made once, the hearth cached in an
 * offscreen layer, no canvas shadows or per-frame gradients, and the canvas capped by sceneRatio().
 */

const MAX_SPARKS = 120;

interface FlameTongue {
  phase1: number;
  phase2: number;
  speed1: number;
  speed2: number;
  pos: number;
  size: number;
  lean: number;
}

interface EmberPoint {
  u: number;
  v: number;
  size: number;
  speed: number;
  phase: number;
}

interface FireSpark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
}

/** A small seeded random source, so stone layout and flame phases stay the same on every redraw. */
function seeded(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function roundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  const rr = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.lineTo(x + w - rr, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rr);
  ctx.lineTo(x + w, y + h - rr);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
  ctx.lineTo(x + rr, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rr);
  ctx.lineTo(x, y + rr);
  ctx.quadraticCurveTo(x, y, x + rr, y);
  ctx.closePath();
}

function makeFlameSprite(): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 192;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;
  const gradient = ctx.createRadialGradient(64, 144, 4, 64, 144, 132);
  gradient.addColorStop(0, '#fff3c4');
  gradient.addColorStop(0.38, '#ff9a2e');
  gradient.addColorStop(1, 'rgba(200,40,10,0)');
  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.moveTo(64, 6);
  ctx.bezierCurveTo(90, 60, 124, 100, 112, 150);
  ctx.bezierCurveTo(104, 184, 24, 184, 16, 150);
  ctx.bezierCurveTo(4, 100, 38, 60, 64, 6);
  ctx.closePath();
  ctx.fill();
  return canvas;
}

function makeOuterFlameSprite(): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 192;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;
  const gradient = ctx.createRadialGradient(64, 150, 4, 64, 150, 134);
  gradient.addColorStop(0, 'rgba(255,120,30,0.9)');
  gradient.addColorStop(0.5, 'rgba(190,40,10,0.5)');
  gradient.addColorStop(1, 'rgba(120,20,5,0)');
  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.moveTo(64, 6);
  ctx.bezierCurveTo(92, 60, 128, 100, 120, 152);
  ctx.bezierCurveTo(110, 188, 18, 188, 8, 152);
  ctx.bezierCurveTo(0, 100, 36, 60, 64, 6);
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
  gradient.addColorStop(0, 'rgba(255,150,60,1)');
  gradient.addColorStop(1, 'rgba(255,150,60,0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 128, 128);
  return canvas;
}

function makeSparkSprite(): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = 16;
  canvas.height = 16;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;
  const gradient = ctx.createRadialGradient(8, 8, 0, 8, 8, 8);
  gradient.addColorStop(0, '#ffd27a');
  gradient.addColorStop(1, 'rgba(255,210,122,0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 16, 16);
  return canvas;
}

/** Paints the whole static room into the cached layer, in CSS pixels. */
function paintHearth(ctx: CanvasRenderingContext2D, width: number, height: number): void {
  const rand = seeded(20261218);
  const cx = width / 2;
  const H = height;
  const W = Math.min(width * 0.62, H * 1.1);

  // Wall and floor.
  const wall = ctx.createLinearGradient(0, 0, 0, H);
  wall.addColorStop(0, '#1a1014');
  wall.addColorStop(1, '#2a1812');
  ctx.fillStyle = wall;
  ctx.fillRect(0, 0, width, H);
  ctx.fillStyle = '#140c0a';
  ctx.fillRect(0, H * 0.86, width, H * 0.14);

  // Hearth surround.
  const surroundTop = H * 0.3;
  const surroundBottom = H * 0.86;
  const left = cx - W / 2;
  const right = cx + W / 2;
  ctx.fillStyle = '#4a3a34';
  ctx.fillRect(left, surroundTop, W, surroundBottom - surroundTop);

  // Stone blocks in rows, with dark mortar gaps.
  const rowHeight = H * 0.045;
  ctx.save();
  ctx.beginPath();
  ctx.rect(left, surroundTop, W, surroundBottom - surroundTop);
  ctx.clip();
  ctx.fillStyle = '#3a2c27';
  ctx.fillRect(left, surroundTop, W, surroundBottom - surroundTop);
  let row = 0;
  for (let y = surroundTop; y < surroundBottom; y += rowHeight, row += 1) {
    const offset = row % 2 === 0 ? 0 : W * 0.06;
    let x = left - offset;
    while (x < right) {
      const bw = (0.08 + rand() * 0.08) * W;
      const shade = rand();
      if (x + bw > left && x < right) {
        const r = Math.round(87 + (107 - 87) * shade);
        const g = Math.round(70 + (90 - 70) * shade);
        const b = Math.round(63 + (80 - 63) * shade);
        ctx.fillStyle = `rgb(${r},${g},${b})`;
        roundedRect(ctx, x + 1, y + 1, Math.max(1, bw - 2), Math.max(1, rowHeight - 2), 3);
        ctx.fill();
      }
      x += bw;
    }
  }
  ctx.restore();

  // Mantel shelf, with a lighter top edge.
  ctx.fillStyle = '#5a3420';
  ctx.fillRect(cx - W * 0.59, H * 0.27, W * 1.18, H * 0.04);
  ctx.fillStyle = '#7a4a2e';
  ctx.fillRect(cx - W * 0.59, H * 0.27, W * 1.18, 3);

  // Firebox arch.
  const openW = W * 0.56;
  const openR = openW / 2;
  const archTop = H * 0.46;
  const archBottom = H * 0.84;
  const archCenterY = archTop + openR;
  ctx.fillStyle = '#0b0605';
  ctx.beginPath();
  ctx.moveTo(cx - openR, archBottom);
  ctx.lineTo(cx - openR, archCenterY);
  ctx.arc(cx, archCenterY, openR, Math.PI, Math.PI * 2);
  ctx.lineTo(cx + openR, archBottom);
  ctx.closePath();
  ctx.fill();

  // Two logs resting at the bottom of the opening.
  const logLength = W * 0.4;
  const logThick = H * 0.035;
  for (const [angle, y] of [
    [(-8 * Math.PI) / 180, H * 0.8],
    [(6 * Math.PI) / 180, H * 0.795],
  ] as const) {
    ctx.save();
    ctx.translate(cx, y);
    ctx.rotate(angle);
    ctx.fillStyle = '#3b2416';
    roundedRect(ctx, -logLength / 2, -logThick / 2, logLength, logThick, logThick / 2);
    ctx.fill();
    ctx.fillStyle = '#5c3a22';
    ctx.beginPath();
    ctx.arc(logLength / 2 - logThick / 2, 0, logThick / 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Stockings hanging from the mantel.
  const stockingTop = H * 0.31;
  const stockingH = H * 0.12;
  const stockingW = W * 0.07;
  const stockings = [
    { x: cx - W * 0.32, side: -1, colour: '#b3232f' },
    { x: cx + W * 0.32, side: 1, colour: '#2f7a3a' },
  ];
  for (const stocking of stockings) {
    const footH = stockingH * 0.32;
    const footW = stockingW * 1.35;
    ctx.fillStyle = stocking.colour;
    roundedRect(
      ctx,
      stocking.x - stockingW / 2,
      stockingTop,
      stockingW,
      stockingH - footH * 0.4,
      stockingW * 0.25,
    );
    ctx.fill();
    roundedRect(
      ctx,
      stocking.side < 0 ? stocking.x - footW + stockingW * 0.15 : stocking.x - stockingW * 0.15,
      stockingTop + stockingH - footH,
      footW,
      footH,
      footH * 0.45,
    );
    ctx.fill();
    ctx.fillStyle = '#f2ece0';
    roundedRect(
      ctx,
      stocking.x - stockingW * 0.56,
      stockingTop,
      stockingW * 1.12,
      stockingH * 0.16,
      stockingW * 0.2,
    );
    ctx.fill();
  }

  // Mantel clock on the shelf.
  const clockW = W * 0.09;
  const clockH = H * 0.09;
  const clockBottom = H * 0.27;
  const clockTop = clockBottom - clockH;
  ctx.fillStyle = '#3a2416';
  roundedRect(ctx, cx - clockW / 2, clockTop, clockW, clockH, Math.min(clockW, clockH) * 0.2);
  ctx.fill();
  const faceR = Math.min(clockW, clockH) * 0.34;
  const faceX = cx;
  const faceY = clockTop + clockH * 0.5;
  ctx.fillStyle = '#efe4cc';
  ctx.beginPath();
  ctx.arc(faceX, faceY, faceR, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#2a1a12';
  ctx.lineWidth = Math.max(1, H * 0.004);
  ctx.beginPath();
  ctx.moveTo(faceX, faceY);
  ctx.lineTo(faceX, faceY - faceR * 0.65);
  ctx.moveTo(faceX, faceY);
  ctx.lineTo(faceX + faceR * 0.45, faceY + faceR * 0.15);
  ctx.stroke();
}

export function createFireplaceScene(canvas: HTMLCanvasElement): Scene & { onPop: (() => void) | null } {
  const maybeContext = canvas.getContext('2d');
  const flameSprite = makeFlameSprite();
  const outerFlameSprite = makeOuterFlameSprite();
  const glowSprite = makeGlowSprite();
  const sparkSprite = makeSparkSprite();

  const rand = seeded(4242);
  const tongues: FlameTongue[] = Array.from({ length: 12 }, (_, i) => {
    const pos = Math.min(0.92, Math.max(0.08, 0.08 + (i / 11) * 0.84 + (rand() - 0.5) * 0.08));
    return {
      phase1: rand() * Math.PI * 2,
      phase2: rand() * Math.PI * 2,
      speed1: 1.5 + rand() * 2.5,
      speed2: 1.5 + rand() * 2.5,
      pos,
      size: 0.35 + 0.95 * Math.sin(Math.PI * pos) + (rand() - 0.5) * 0.3,
      lean: (rand() - 0.5) * 0.25,
    };
  });
  const flickers = new Array<number>(12);
  const embers: EmberPoint[] = Array.from({ length: 14 }, () => ({
    u: (rand() - 0.5) * 0.36,
    v: (rand() - 0.5) * 0.03,
    size: 6 + rand() * 4,
    speed: 1 + rand() * 2.5,
    phase: rand() * Math.PI * 2,
  }));

  const sparks: FireSpark[] = [];
  let sparkAccumulator = 0;
  let swell = 0;
  let popIn = nextPopDelay(Math.random);
  let energy = 0;
  let profiled: Timeline | null = null;
  let profile: FireProfile | null = null;
  let lastTime = performance.now() / 1000;
  let lastPosition = 0;
  let painting: HTMLImageElement | null = null;
  let wanted: string | null = null;

  const hearthLayer = document.createElement('canvas');
  const hearthContext = hearthLayer.getContext('2d');
  let hearthKey = '';

  /** The painting's cover-fit placement at the current CSS size, keeping its bottom in view. */
  function paintingPlacement(width: number, height: number): { x0: number; y0: number; w: number; h: number } {
    const image = painting;
    if (!image) return { x0: 0, y0: 0, w: 0, h: 0 };
    const scale = Math.max(width / image.naturalWidth, height / image.naturalHeight);
    const w = image.naturalWidth * scale;
    const h = image.naturalHeight * scale;
    return { x0: (width - w) / 2, y0: height - h, w, h };
  }

  function spawnSpark(fireLeft: number, fireRight: number, baseY: number, unit: number): void {
    if (sparks.length >= MAX_SPARKS) return;
    const life = 1.2 + Math.random() * 1.2;
    sparks.push({
      x: fireLeft + Math.random() * (fireRight - fireLeft),
      y: baseY - unit * 0.01,
      vx: (Math.random() - 0.5) * 30,
      vy: -(60 + Math.random() * 80) * (unit / 600),
      life,
      maxLife: life,
      size: 4 + Math.random() * 2,
    });
  }

  const scene: Scene & { onPop: (() => void) | null } = {
    onPop: null,

    setBackdrop(url, onReady): void {
      if (url === null) {
        painting = null;
        wanted = null;
        hearthKey = '';
        return;
      }
      wanted = url;
      const image = new Image();
      image.decoding = 'async';
      image.onload = () => {
        if (wanted !== url) return;
        painting = image;
        hearthKey = '';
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

      const key = `${pixelWidth}x${pixelHeight}`;
      if (key !== hearthKey) {
        hearthKey = key;
        hearthLayer.width = pixelWidth;
        hearthLayer.height = pixelHeight;
        if (hearthContext) {
          hearthContext.setTransform(ratio, 0, 0, ratio, 0, 0);
          if (painting) {
            const { x0, y0, w, h } = paintingPlacement(width, height);
            hearthContext.fillStyle = '#0b0605';
            hearthContext.fillRect(0, 0, width, height);
            hearthContext.drawImage(painting, x0, y0, w, h);
          } else {
            paintHearth(hearthContext, width, height);
          }
        }
      }

      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
      ctx.drawImage(hearthLayer, 0, 0);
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
          timeline.notes.map((note) => ({ role: timeline.song.tracks[note.track]?.role ?? 'lead', velocity: note.velocity })),
          timeline.duration,
        );
      }
      const cx = width / 2;
      const H = height;
      const W = Math.min(width * 0.62, H * 1.1);
      const openW = W * 0.56;
      const place = painting ? paintingPlacement(width, height) : null;
      const fireLeft = place ? place.x0 + FIREPLACE_FIRE.left * place.w : cx - openW * 0.35;
      const fireRight = place ? place.x0 + FIREPLACE_FIRE.right * place.w : cx + openW * 0.35;
      const baseY = place ? place.y0 + FIREPLACE_FIRE.base * place.h : H * 0.8;
      const topY = place ? place.y0 + FIREPLACE_FIRE.top * place.h : H * 0.46;
      const fireCx = place ? place.x0 + FIREPLACE_FIRE.cx * place.w : cx;
      const unit = place ? place.h : H;

      let { swell: push, sparks: sparkCount, loudness } = profile
        ? fireResponse(started, profile)
        : { swell: 0, sparks: 0, loudness: 0 };
      if (playing) {
        popIn -= dt;
        if (popIn <= 0) {
          for (let i = 0; i < POP_SPARKS; i += 1) spawnSpark(fireLeft, fireRight, baseY, unit);
          push += POP_SWELL;
          scene.onPop?.();
          popIn = nextPopDelay(Math.random);
        }
      }
      swell = nextSwell(swell, push, dt);
      energy = nextEnergy(energy, loudness, dt, profile?.rate ?? 1);
      const size = fireSize(energy, swell);

      sparkAccumulator += dt * 6;
      while (sparkAccumulator >= 1) {
        sparkAccumulator -= 1;
        spawnSpark(fireLeft, fireRight, baseY, unit);
      }
      for (let i = 0; i < sparkCount; i += 1) spawnSpark(fireLeft, fireRight, baseY, unit);

      ctx.globalCompositeOperation = 'lighter';

      // Flames: twelve uneven tongues rising from among the logs, outer flames then bright cores.
      const flameBaseY = baseY;
      for (let i = 0; i < tongues.length; i += 1) {
        const tongue = tongues[i];
        flickers[i] =
          0.5 +
          0.25 *
            (Math.sin(now * tongue.speed1 * Math.PI * 2 + tongue.phase1) +
              Math.sin(now * tongue.speed2 * Math.PI * 2 + tongue.phase2));
      }
      for (let i = 0; i < tongues.length; i += 1) {
        const tongue = tongues[i];
        const flicker = flickers[i];
        const sway = Math.sin(now * (tongue.speed1 * 0.7) * Math.PI * 2 + tongue.phase2) * 0.08;
        const flameH = unit * 0.21 * tongue.size * (0.7 + 0.3 * flicker) * size;
        const x = fireLeft + tongue.pos * (fireRight - fireLeft);
        const w = flameH * 0.75;
        const h = flameH * 1.15;
        ctx.globalAlpha = 0.3 + 0.2 * flicker;
        ctx.setTransform(ratio, 0, ratio * (tongue.lean + sway), ratio, ratio * x, ratio * flameBaseY);
        ctx.drawImage(outerFlameSprite, -w / 2, -h, w, h);
      }
      for (let i = 0; i < tongues.length; i += 1) {
        const tongue = tongues[i];
        const flicker = flickers[i];
        const sway = Math.sin(now * (tongue.speed1 * 0.7) * Math.PI * 2 + tongue.phase2) * 0.08;
        const flameH = unit * 0.21 * tongue.size * (0.7 + 0.3 * flicker) * size;
        const x = fireLeft + tongue.pos * (fireRight - fireLeft);
        const w = flameH * 0.42;
        const h = flameH * 0.8;
        ctx.globalAlpha = 0.35 + 0.3 * flicker;
        ctx.setTransform(ratio, 0, ratio * (tongue.lean + sway), ratio, ratio * x, ratio * flameBaseY);
        ctx.drawImage(flameSprite, -w / 2, -h, w, h);
      }
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);

      // Glow over the fire, brightening with the flame.
      const glowSize = (fireRight - fireLeft) * (2.4 + size * 1.2);
      ctx.globalAlpha = Math.min(1, 0.15 + 0.25 * size + 0.15 * (flickers[0] ?? 0));
      ctx.drawImage(glowSprite, fireCx - glowSize / 2, baseY - unit * 0.06 - glowSize / 2, glowSize, glowSize);

      // Embers along the logs.
      for (const ember of embers) {
        const x = fireLeft + (ember.u / 0.36 + 0.5) * (fireRight - fireLeft);
        const y = baseY + unit * (0.005 + (ember.v / 0.03 + 0.5) * 0.035);
        const pulse = 0.5 + 0.5 * Math.sin(now * ember.speed + ember.phase);
        ctx.globalAlpha = 0.15 + 0.35 * pulse;
        ctx.drawImage(sparkSprite, x - ember.size / 2, y - ember.size / 2, ember.size, ember.size);
      }

      // Sparks rising from the flames; dead ones compacted in place.
      let alive = 0;
      for (let i = 0; i < sparks.length; i += 1) {
        const spark = sparks[i];
        spark.life -= dt;
        if (spark.life <= 0) continue;
        spark.x += (spark.vx + Math.sin(now * 2.5 + spark.y * 0.03) * 10) * dt;
        spark.y += spark.vy * dt;
        if (spark.y < topY) continue;
        ctx.globalAlpha = Math.max(0, spark.life / spark.maxLife);
        ctx.drawImage(
          sparkSprite,
          spark.x - spark.size / 2,
          spark.y - spark.size / 2,
          spark.size,
          spark.size,
        );
        sparks[alive] = spark;
        alive += 1;
      }
      sparks.length = alive;

      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
    },
  };
  return scene;
}
