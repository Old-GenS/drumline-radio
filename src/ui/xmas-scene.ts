import { notesBetween } from 'toneweft';
import type { ScheduledNote, Timeline } from 'toneweft';
import {
  BACKDROP_BANDS,
  BACKDROP_GROUND,
  BULB_COLOURS,
  GROUND,
  LAYER_BANDS,
  LAYER_FOR_ROLE,
  layerRanges,
  layerY,
  sceneRatio,
} from './xmas-view';
import type { Layer, LayerRange } from './xmas-view';
import { loadSprites } from './xmas-sprites';
import type { SpriteImage, Sprites } from './xmas-sprites';

/**
 * The holiday player's scene: the scrolling score drawn as a snowy night. Each part of the music is
 * one layer of the picture (see LAYER_FOR_ROLE): the melody is a string of lights, bells are stars,
 * the pad is an aurora, the bass is a row of cottages, and the drums are jingle bells in the snow.
 *
 * It is drawn to stay smooth in Firefox on Windows: no canvas shadows, no gradients made per note,
 * the bulbs, baubles, bells, stars, snowflakes and glows are sprites made once (xmas-sprites.ts),
 * the sky or painted backdrop is drawn into a cached layer only when it changes, and the canvas is
 * drawn at no more than sceneRatio() device pixels per CSS pixel. The vignette and the playhead's
 * beam of light are CSS (src/ui/xmas.css), not canvas.
 */
export interface Scene {
  draw(timeline: Timeline | null, position: number, playing: boolean): void;
  /**
   * Shows a painted backdrop behind the music, fading over from the last one; null for none.
   * `onReady` is called once the image has loaded and the fade has begun.
   */
  setBackdrop(url: string | null, onReady?: () => void): void;
}

/** Seconds a new backdrop takes to fade in over the last one. */
const BACKDROP_FADE = 2.5;

interface Backdrop {
  image: HTMLImageElement;
  shownAt: number;
}

const PAST_SECONDS = 3;
const FUTURE_SECONDS = 8;
/** Where the playhead sits across the screen; xmas.css puts its beam of light at the same place. */
export const PLAYHEAD_FRACTION = 0.3;

/** Sizes scale with the screen height, so a TV draws the same picture as a laptop. */
let S = 1;

interface Flake {
  x: number;
  y: number;
  r: number;
  speed: number;
  phase: number;
}

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  colour: string;
}

/** A small seeded random source, so the stars and trees sit in the same place every visit. */
function seeded(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

const ORNAMENT_COLOURS = ['#e8364f', '#f2b632', '#2fbf71', '#3d8bfd', '#c86bfa', '#f2f2f2'];
const WINDOW_GLOW = '#ffbe5a';
const BELL_GLOW = '#ffd56b';

export function createScene(canvas: HTMLCanvasElement, base: string): Scene {
  const maybeContext = canvas.getContext('2d');
  const sprites = loadSprites(base);
  const rand = seeded(1224);
  const skyStars = Array.from({ length: 160 }, () => ({
    x: rand(),
    y: rand() * 0.6,
    r: 0.5 + rand() * 1.1,
    phase: rand() * Math.PI * 2,
  }));
  const trees = Array.from({ length: 40 }, () => ({ x: rand(), h: 0.5 + rand() * 0.6 }));
  const flakes: Flake[] = Array.from({ length: 180 }, () => ({
    x: rand(),
    y: rand(),
    r: 0.6 + rand() * 2.2,
    speed: 0.02 + rand() * 0.05,
    phase: rand() * Math.PI * 2,
  }));
  let sparks: Spark[] = [];
  let lastTime = performance.now() / 1000;
  let lastPosition = 0;
  let gust = 0;
  let rangesFor: Timeline | null = null;
  let ranges: Partial<Record<Layer, LayerRange>> = {};
  // The backdrops on screen, oldest first: the newest fades in over the ones below it.
  let backdrops: Backdrop[] = [];
  let wanted: string | null = null;

  // The sky or the painted backdrop, with its shading, drawn at device pixels into this layer only
  // when the size or the backdrop changes (and each frame while a new backdrop fades in).
  const skyLayer = document.createElement('canvas');
  const skyContext = skyLayer.getContext('2d');
  let skyKey = '';
  // Gradients that depend only on the size, remade when it changes.
  let sizeKey = '';
  let groundFill: CanvasGradient | string = '#8f9bd0';
  let bankFill: CanvasGradient | string = '#c8d2ee';

  return {
    setBackdrop(url, onReady): void {
      wanted = url;
      if (url === null) {
        backdrops = [];
        return;
      }
      const image = new Image();
      image.decoding = 'async';
      image.onload = () => {
        // A later song may have asked for another backdrop while this one loaded.
        if (wanted !== url) return;
        backdrops = [...backdrops.slice(-1), { image, shownAt: performance.now() / 1000 }];
        onReady?.();
      };
      image.src = url;
    },

    draw(timeline, position, playing): void {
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
      S = Math.min(2.2, Math.max(0.7, height / 560));

      const now = performance.now() / 1000;
      const dt = Math.min(0.1, Math.max(0, now - lastTime));
      lastTime = now;

      const playheadX = width * PLAYHEAD_FRACTION;
      const pxPerSecond = (width * (1 - PLAYHEAD_FRACTION)) / FUTURE_SECONDS;
      const xAt = (seconds: number): number => playheadX + (seconds - position) * pxPerSecond;
      const painted = backdrops.length > 0;
      const bands = painted ? BACKDROP_BANDS : LAYER_BANDS;
      const groundY = height * (painted ? BACKDROP_GROUND : GROUND);

      if (timeline !== rangesFor) {
        rangesFor = timeline;
        ranges = timeline ? layerRanges(timeline.song) : {};
      }
      const yOf = (layer: Layer, pitch: number): number => layerY(layer, ranges[layer], pitch, bands) * height;

      const key = `${pixelWidth}x${pixelHeight}`;
      if (key !== sizeKey) {
        sizeKey = key;
        const ground = ctx.createLinearGradient(0, height * GROUND, 0, height);
        ground.addColorStop(0, '#c9d3f0');
        ground.addColorStop(0.25, '#8f9bd0');
        ground.addColorStop(1, '#4a4f86');
        groundFill = ground;
        const bank = ctx.createLinearGradient(0, height * BACKDROP_GROUND, 0, height);
        bank.addColorStop(0, 'rgba(214,222,244,0.95)');
        bank.addColorStop(1, 'rgba(120,130,180,0.97)');
        bankFill = bank;
      }

      // Every note in view, sorted into the layer its track's role draws in.
      const byLayer = new Map<Layer, ScheduledNote[]>();
      let started: ScheduledNote[] = [];
      if (timeline) {
        for (const note of notesBetween(timeline, position - PAST_SECONDS - 8, position + FUTURE_SECONDS)) {
          const track = timeline.song.tracks[note.track];
          if (!track) continue;
          const layer = LAYER_FOR_ROLE[track.role];
          const list = byLayer.get(layer);
          if (list) list.push(note);
          else byLayer.set(layer, [note]);
        }
        // Notes that started since the last frame, in normal playback (not after a seek).
        const step = position - lastPosition;
        if (playing && step > 0 && step < 0.5) {
          started = notesBetween(timeline, lastPosition, position + 0.0001).filter(
            (note) => note.start > lastPosition,
          );
        }
      }
      lastPosition = position;
      const notes = (layer: Layer): ScheduledNote[] => byLayer.get(layer) ?? [];
      const sounding = (note: ScheduledNote): boolean =>
        note.start <= position && position < note.start + Math.max(note.duration, 0.12);
      const age = (note: ScheduledNote): number => position - note.start;
      // Things scroll in from the right and fade out to the left of the playhead.
      const fade = (x: number): number =>
        x >= playheadX ? 1 : Math.max(0, 1 - (playheadX - x) / (PAST_SECONDS * pxPerSecond));
      const view: View = { ctx, sprites, width, height, ratio, xAt, yOf, sounding, age, fade, now, pxPerSecond };

      drawSkyLayer(ctx, pixelWidth, pixelHeight, ratio, now);
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      drawTwinkle(ctx, width, height, now, painted);
      drawAurora(view, notes('aurora'));
      if (!painted) drawHills(ctx, width, height, height * GROUND, position, trees);
      drawOrnaments(view, notes('ornaments'));
      drawSnowflakes(view, notes('snowflakes'));
      drawStars(view, notes('stars'));
      drawTinsel(view, notes('tinsel'));
      drawLights(view, notes('lights'));
      drawCottages(view, notes('cottages'), groundY);
      if (painted) drawSnowBank(ctx, width, height, groundY, bankFill);
      else drawGround(ctx, width, height, groundY, groundFill);
      drawBells(view, notes('bells'));

      // Sparks fly up from each melody and bell note as it reaches the playhead; a kick drives the snow.
      if (timeline) {
        for (const note of started) {
          const track = timeline.song.tracks[note.track];
          if (!track) continue;
          const layer = LAYER_FOR_ROLE[track.role];
          if (layer === 'bells') {
            if (note.pitches.includes(36) || note.pitches.includes(49)) gust = Math.min(1, gust + 0.35);
            continue;
          }
          if (layer !== 'lights' && layer !== 'stars') continue;
          const colour = layer === 'stars' ? '#fff3c4' : bulbColour(note);
          for (const pitch of note.pitches) {
            for (let i = 0; i < 6; i += 1) {
              sparks.push({
                x: playheadX,
                y: yOf(layer, pitch) + 10,
                vx: (Math.random() - 0.5) * 60,
                vy: -20 - Math.random() * 60,
                life: 0.7 + Math.random() * 0.6,
                colour,
              });
            }
          }
        }
      }
      if (sparks.length > 400) sparks = sparks.slice(-400);
      drawSparks(ctx, sparks, dt);
      sparks = sparks.filter((spark) => spark.life > 0);

      gust = Math.max(0, gust - dt * 0.6);
      drawSnow(ctx, sprites.dot(), flakes, width, height, dt, now, gust);
    },
  };

  /** Copies the cached sky layer to the screen, redrawing it first if anything in it changed. */
  function drawSkyLayer(ctx: CanvasRenderingContext2D, pixelWidth: number, pixelHeight: number, ratio: number, now: number): void {
    if (!skyContext) return;
    const newest = backdrops[backdrops.length - 1];
    const fading = newest !== undefined && now - newest.shownAt < BACKDROP_FADE;
    // Once the newest backdrop has faded fully in, the ones under it are hidden and can go.
    if (newest && !fading && backdrops.length > 1) backdrops = [newest];
    const key = `${pixelWidth}x${pixelHeight}:${backdrops.map((b) => b.image.src).join('|')}`;
    if (fading || key !== skyKey) {
      skyKey = key;
      if (skyLayer.width !== pixelWidth || skyLayer.height !== pixelHeight) {
        skyLayer.width = pixelWidth;
        skyLayer.height = pixelHeight;
      }
      const width = pixelWidth / ratio;
      const height = pixelHeight / ratio;
      skyContext.setTransform(ratio, 0, 0, ratio, 0, 0);
      if (backdrops.length > 0) paintBackdrops(skyContext, width, height, now);
      else paintSky(skyContext, width, height);
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(skyLayer, 0, 0);
  }

  function paintBackdrops(ctx: CanvasRenderingContext2D, width: number, height: number, now: number): void {
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#060a1f';
    ctx.fillRect(0, 0, width, height);
    for (const backdrop of backdrops) {
      const { image } = backdrop;
      // Cover the screen, keeping the bottom of the painting (its village) in view.
      const scale = Math.max(width / image.naturalWidth, height / image.naturalHeight);
      const w = image.naturalWidth * scale;
      const h = image.naturalHeight * scale;
      ctx.globalAlpha = Math.min(1, (now - backdrop.shownAt) / BACKDROP_FADE);
      ctx.drawImage(image, (width - w) / 2, height - h, w, h);
    }
    ctx.globalAlpha = 1;

    // A faint mist above the snow bank joins it to the painting, behind the cottages.
    const groundY = height * BACKDROP_GROUND;
    const mist = ctx.createLinearGradient(0, groundY - height * 0.1, 0, groundY);
    mist.addColorStop(0, 'rgba(200,210,238,0)');
    mist.addColorStop(1, 'rgba(200,210,238,0.3)');
    ctx.fillStyle = mist;
    ctx.fillRect(0, groundY - height * 0.1, width, height * 0.1);

    // Darken the sky a little so the lights and stars stand out.
    const shade = ctx.createLinearGradient(0, 0, 0, height * 0.65);
    shade.addColorStop(0, 'rgba(4,6,22,0.45)');
    shade.addColorStop(1, 'rgba(4,6,22,0)');
    ctx.fillStyle = shade;
    ctx.fillRect(0, 0, width, height * 0.65);
  }

  function paintSky(ctx: CanvasRenderingContext2D, width: number, height: number): void {
    const sky = ctx.createLinearGradient(0, 0, 0, height);
    sky.addColorStop(0, '#060a1f');
    sky.addColorStop(0.45, '#141a45');
    sky.addColorStop(0.78, '#2e2856');
    sky.addColorStop(1, '#3a2c4f');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, width, height);

    // The moon, with a soft halo.
    const mx = width * 0.86;
    const my = height * 0.13;
    const mr = Math.min(width, height) * 0.045;
    const halo = ctx.createRadialGradient(mx, my, mr * 0.8, mx, my, mr * 5);
    halo.addColorStop(0, 'rgba(255,244,214,0.28)');
    halo.addColorStop(1, 'rgba(255,244,214,0)');
    ctx.fillStyle = halo;
    ctx.fillRect(mx - mr * 5, my - mr * 5, mr * 10, mr * 10);
    ctx.fillStyle = '#fff6dd';
    ctx.beginPath();
    ctx.arc(mx, my, mr, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(214,200,170,0.35)';
    ctx.beginPath();
    ctx.arc(mx - mr * 0.3, my - mr * 0.2, mr * 0.22, 0, Math.PI * 2);
    ctx.arc(mx + mr * 0.35, my + mr * 0.3, mr * 0.15, 0, Math.PI * 2);
    ctx.fill();
  }

  /** The sky's stars, twinkling: three brightness steps, each drawn as one batch of squares. */
  function drawTwinkle(ctx: CanvasRenderingContext2D, width: number, height: number, now: number, painted: boolean): void {
    ctx.fillStyle = '#e8ecff';
    for (let step = 1; step <= 3; step += 1) {
      ctx.globalAlpha = (painted ? 0.17 : 0.27) * step;
      ctx.beginPath();
      for (const star of skyStars) {
        if (painted && star.y > 0.4) continue;
        const twinkle = Math.sin(now * 1.3 + star.phase) ** 2;
        if (Math.min(3, Math.floor(twinkle * 3) + 1) !== step) continue;
        const size = star.r * 1.6;
        ctx.rect(star.x * width - size / 2, star.y * height - size / 2, size, size);
      }
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
}

interface View {
  ctx: CanvasRenderingContext2D;
  sprites: Sprites;
  width: number;
  height: number;
  ratio: number;
  xAt: (seconds: number) => number;
  yOf: (layer: Layer, pitch: number) => number;
  sounding: (note: ScheduledNote) => boolean;
  age: (note: ScheduledNote) => number;
  fade: (x: number) => number;
  now: number;
  pxPerSecond: number;
}

function bulbColour(note: ScheduledNote): string {
  const key = Math.round(note.tick / 120) * 7 + note.track * 3 + (note.pitches[0] ?? 0);
  return BULB_COLOURS[((key % BULB_COLOURS.length) + BULB_COLOURS.length) % BULB_COLOURS.length];
}

/** Draws a sprite centred on (x, y) at the given height, keeping its shape. */
function stamp(ctx: CanvasRenderingContext2D, image: SpriteImage, x: number, y: number, h: number): void {
  const w = (h * image.width) / image.height;
  ctx.drawImage(image, x - w / 2, y - h / 2, w, h);
}

/** Adds a soft glow centred on (x, y), radius r, brightening what is under it. */
function glow(view: View, colour: string, x: number, y: number, r: number, alpha: number): void {
  const { ctx } = view;
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = alpha;
  ctx.drawImage(view.sprites.glow(colour), x - r, y - r, r * 2, r * 2);
  ctx.globalCompositeOperation = 'source-over';
}

function drawHills(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  groundY: number,
  position: number,
  treeList: { x: number; h: number }[],
): void {
  // Two far ridges that drift slowly with the song, for depth.
  const ridges = [
    { colour: '#232a57', base: groundY - height * 0.1, amp: height * 0.05, speed: 4, freq: 1.7 },
    { colour: '#2d3667', base: groundY - height * 0.04, amp: height * 0.035, speed: 9, freq: 2.9 },
  ];
  const ridgeY = (ridge: (typeof ridges)[number], x: number, shift: number): number => {
    const u = (x + shift) / width;
    return ridge.base - ridge.amp * (Math.sin(u * Math.PI * ridge.freq) * 0.6 + Math.sin(u * Math.PI * ridge.freq * 2.3 + 1) * 0.4);
  };
  for (const ridge of ridges) {
    const shift = position * ridge.speed;
    ctx.fillStyle = ridge.colour;
    ctx.beginPath();
    ctx.moveTo(0, height);
    for (let x = 0; x <= width + 16; x += 16) ctx.lineTo(x, ridgeY(ridge, x, shift));
    ctx.lineTo(width, height);
    ctx.closePath();
    ctx.fill();
  }

  // A line of pines along the near ridge, each colour drawn as one batch.
  const shift = position * 9;
  const span = width * 1.5;
  const pines = new Path2D();
  const caps = new Path2D();
  for (const tree of treeList) {
    const x = ((((tree.x * span - shift) % span) + span) % span) - width * 0.25;
    if (x < -40 || x > width + 40) continue;
    const baseY = ridgeY(ridges[1], x, shift) + 4;
    const h = height * 0.07 * tree.h;
    pines.moveTo(x, baseY - h);
    pines.lineTo(x - h * 0.32, baseY);
    pines.lineTo(x + h * 0.32, baseY);
    pines.closePath();
    caps.moveTo(x, baseY - h);
    caps.lineTo(x - h * 0.1, baseY - h * 0.7);
    caps.lineTo(x + h * 0.1, baseY - h * 0.7);
    caps.closePath();
  }
  ctx.fillStyle = '#18204a';
  ctx.fill(pines);
  ctx.fillStyle = 'rgba(220,230,255,0.35)';
  ctx.fill(caps);
}

function drawGround(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  groundY: number,
  fill: CanvasGradient | string,
): void {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.moveTo(0, groundY + 6);
  for (let x = 0; x <= width + 16; x += 16) {
    ctx.lineTo(x, groundY + 4 + Math.sin(x * 0.013) * 3 + Math.sin(x * 0.041) * 1.5);
  }
  ctx.lineTo(width, height);
  ctx.lineTo(0, height);
  ctx.closePath();
  ctx.fill();
}

function drawSnowBank(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  groundY: number,
  fill: CanvasGradient | string,
): void {
  // A drift along the bottom edge for the cottages and bells to stand on, from the ground line down.
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.moveTo(0, height);
  for (let x = 0; x <= width + 16; x += 16) {
    ctx.lineTo(x, groundY + 3 + Math.sin(x * 0.011) * 3 + Math.sin(x * 0.037) * 1.5);
  }
  ctx.lineTo(width, height);
  ctx.closePath();
  ctx.fill();
}

function drawAurora(view: View, notes: ScheduledNote[]): void {
  const { ctx, xAt, yOf, sounding, fade, width, height, now } = view;
  const [, bottom] = LAYER_BANDS.aurora;
  const step = 10;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.lineWidth = step;
  for (const note of notes) {
    const x0 = Math.max(-20, xAt(note.start));
    const x1 = Math.min(width + 20, xAt(note.start + note.duration));
    if (x1 < 0 || x0 > width || x1 <= x0) continue;
    const on = sounding(note);
    for (const pitch of note.pitches) {
      const y = yOf('aurora', pitch);
      const depth = height * bottom - y + height * 0.06;
      const colour = pitch % 2 === 0 ? '80,255,170' : '120,180,255';
      const gradient = ctx.createLinearGradient(0, y - 12, 0, y + depth);
      gradient.addColorStop(0, `rgba(${colour},0)`);
      gradient.addColorStop(0.12, `rgba(${colour},1)`);
      gradient.addColorStop(1, `rgba(${colour},0)`);
      ctx.strokeStyle = gradient;
      const base = (on ? 0.2 : 0.09) * Math.max(0.35, fade(x1));
      const edgeSpan = Math.min(60, (x1 - x0) / 2);
      // A curtain of rays, waving at the top and thinning out at both ends.
      for (let x = x0 + step / 2; x <= x1; x += step) {
        const edge = Math.min(1, (x - x0) / edgeSpan, (x1 - x) / edgeSpan);
        const ray = 0.55 + 0.45 * Math.sin(x * 0.09 + now * 1.3 + pitch * 2) * Math.sin(x * 0.023 - now * 0.4);
        const alpha = base * edge * ray;
        if (alpha <= 0.004) continue;
        ctx.globalAlpha = alpha;
        const top = y + Math.sin(x * 0.015 + now * 0.6 + pitch) * 10;
        ctx.beginPath();
        ctx.moveTo(x, top);
        ctx.lineTo(x, y + depth);
        ctx.stroke();
      }
    }
  }
  ctx.restore();
}

function drawOrnaments(view: View, notes: ScheduledNote[]): void {
  const { ctx, sprites, xAt, yOf, sounding, fade, width, now, pxPerSecond } = view;
  const strings = new Path2D();
  const balls: { x: number; y: number; r: number; colour: string; on: boolean; alpha: number }[] = [];
  for (const note of notes) {
    const x = xAt(note.start);
    if (x < -20 || x > width + 20) continue;
    const alpha = fade(x);
    if (alpha <= 0) continue;
    const on = sounding(note);
    const r = S * Math.max(4, Math.min(9, (note.duration * pxPerSecond) / 5));
    note.pitches.forEach((pitch, i) => {
      const swing = on ? Math.sin(now * 5 + i) * 0.08 : 0;
      const hang = yOf('ornaments', pitch);
      const top = x + i * (r * 0.9);
      const bx = top + Math.sin(swing) * hang * 0.15;
      strings.moveTo(top, 0);
      strings.lineTo(bx, hang - r);
      balls.push({ x: bx, y: hang, r, colour: ORNAMENT_COLOURS[pitch % ORNAMENT_COLOURS.length], on, alpha });
    });
  }
  ctx.globalAlpha = 0.7;
  ctx.strokeStyle = 'rgba(230,220,180,0.35)';
  ctx.lineWidth = 1;
  ctx.stroke(strings);
  for (const ball of balls) {
    if (ball.on) glow(view, ball.colour, ball.x, ball.y, ball.r * 3, ball.alpha * 0.9);
    ctx.globalAlpha = ball.alpha * (ball.on ? 1 : 0.75);
    const image = sprites.tinted('bauble', ball.colour);
    if (image) stamp(ctx, image, ball.x, ball.y - ball.r * 0.12, ball.r * 2.5);
    else {
      ctx.fillStyle = ball.colour;
      ctx.beginPath();
      ctx.arc(ball.x, ball.y, ball.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
}

function drawSnowflakes(view: View, notes: ScheduledNote[]): void {
  const { ctx, sprites, xAt, yOf, sounding, fade, width, now, ratio } = view;
  const image = sprites.get('snowflake');
  for (const note of notes) {
    const x = xAt(note.start);
    if (x < -20 || x > width + 20) continue;
    const alpha = fade(x);
    if (alpha <= 0) continue;
    const on = sounding(note);
    for (const pitch of note.pitches) {
      const y = yOf('snowflakes', pitch);
      const size = S * (on ? 22 : 14);
      if (on) glow(view, '#bfe0ff', x, y, size, alpha * 0.6);
      ctx.globalAlpha = alpha * (on ? 1 : 0.65);
      if (image) {
        ctx.translate(x, y);
        ctx.rotate(now * 0.6 + pitch);
        stamp(ctx, image, 0, 0, size);
        ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      } else {
        ctx.fillStyle = '#dbe8ff';
        ctx.fillRect(x - 2, y - 2, 4, 4);
      }
    }
  }
  ctx.globalAlpha = 1;
}

function drawStars(view: View, notes: ScheduledNote[]): void {
  const { ctx, sprites, xAt, yOf, age, fade, width } = view;
  const image = sprites.get('star');
  for (const note of notes) {
    const x = xAt(note.start);
    if (x < -30 || x > width + 30) continue;
    const alpha = fade(x);
    if (alpha <= 0) continue;
    const t = age(note);
    // A struck star flares and settles back over about a second.
    const flare = t >= 0 ? Math.max(0, 1 - t / 1.1) : 0;
    for (const pitch of note.pitches) {
      const y = yOf('stars', pitch);
      const size = S * (12 + flare * 22);
      if (flare > 0) glow(view, '#ffe27a', x, y, size * 1.4, alpha * flare);
      ctx.globalAlpha = alpha * (0.6 + flare * 0.4);
      if (image) stamp(ctx, image, x, y, size);
      else {
        ctx.fillStyle = '#fff3c4';
        ctx.fillRect(x - 2, y - 2, 4, 4);
      }
    }
  }
  ctx.globalAlpha = 1;
}

function drawTinsel(view: View, notes: ScheduledNote[]): void {
  const { ctx, xAt, yOf, sounding, fade, width, now } = view;
  // One garland per track: a gold rope through each note's start and end, glinting as it plays.
  const tracks = new Map<number, ScheduledNote[]>();
  for (const note of notes) {
    const list = tracks.get(note.track);
    if (list) list.push(note);
    else tracks.set(note.track, [note]);
  }
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.fillStyle = '#fff6d0';
  for (const list of tracks.values()) {
    const points: { x: number; y: number; on: boolean }[] = [];
    for (const note of list) {
      const pitch = note.pitches[0];
      if (pitch === undefined) continue;
      const y = yOf('tinsel', pitch);
      const on = sounding(note);
      points.push({ x: xAt(note.start), y, on });
      points.push({ x: xAt(note.start + note.duration), y, on });
    }
    for (let i = 0; i + 1 < points.length; i += 1) {
      const a = points[i];
      const b = points[i + 1];
      if (b.x < -10 || a.x > width + 10) continue;
      if (b.x - a.x > 300) continue;
      const alpha = fade(b.x);
      if (alpha <= 0) continue;
      const sag = Math.min(14, (b.x - a.x) * 0.12);
      const midY = (a.y + b.y) / 2 + sag;
      if (a.on) {
        // A wider, faint rope under the bright one stands in for a glow.
        ctx.globalAlpha = alpha * 0.25;
        ctx.strokeStyle = '#ffcf4d';
        ctx.lineWidth = S * 9;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.quadraticCurveTo((a.x + b.x) / 2, midY, b.x, b.y);
        ctx.stroke();
      }
      ctx.globalAlpha = alpha * (a.on ? 1 : 0.6);
      ctx.strokeStyle = a.on ? '#ffd86b' : '#c99a3a';
      ctx.lineWidth = S * (a.on ? 3.5 : 2.5);
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.quadraticCurveTo((a.x + b.x) / 2, midY, b.x, b.y);
      ctx.stroke();
      // Glints along the rope.
      for (let k = 1; k < 4; k += 1) {
        const u = k / 4;
        const gx = (1 - u) * (1 - u) * a.x + 2 * (1 - u) * u * ((a.x + b.x) / 2) + u * u * b.x;
        const gy = (1 - u) * (1 - u) * a.y + 2 * (1 - u) * u * midY + u * u * b.y;
        const glint = 0.5 + 0.5 * Math.sin(now * 6 + gx * 0.1);
        ctx.globalAlpha = alpha * glint * (a.on ? 0.9 : 0.4);
        ctx.fillRect(gx - 1, gy - 1, 2, 2);
      }
    }
  }
  ctx.globalAlpha = 1;
}

function drawLights(view: View, notes: ScheduledNote[]): void {
  const { ctx, sprites, xAt, yOf, sounding, fade, width } = view;
  // One string of lights per track: a dark wire sagging from bulb to bulb.
  const tracks = new Map<number, ScheduledNote[]>();
  for (const note of notes) {
    const list = tracks.get(note.track);
    if (list) list.push(note);
    else tracks.set(note.track, [note]);
  }
  const bulbH = S * 22;
  const wires = new Path2D();
  for (const list of tracks.values()) {
    for (let i = 0; i + 1 < list.length; i += 1) {
      const a = list[i];
      const b = list[i + 1];
      const ax = xAt(a.start);
      const bx = xAt(b.start);
      if (bx < -10 || ax > width + 10 || bx - ax > 400 || bx <= ax) continue;
      const ay = yOf('lights', a.pitches[a.pitches.length - 1] ?? 60) - bulbH * 0.45;
      const by = yOf('lights', b.pitches[b.pitches.length - 1] ?? 60) - bulbH * 0.45;
      wires.moveTo(ax, ay);
      wires.quadraticCurveTo((ax + bx) / 2, Math.max(ay, by) + Math.min(22, (bx - ax) * 0.25), bx, by);
    }
  }
  ctx.globalAlpha = 0.85;
  ctx.strokeStyle = '#0f2a1c';
  ctx.lineWidth = 1.6 * S;
  ctx.stroke(wires);

  for (const list of tracks.values()) {
    for (const note of list) {
      const x = xAt(note.start);
      if (x < -20 || x > width + 20) continue;
      const alpha = fade(x);
      if (alpha <= 0) continue;
      const on = sounding(note);
      const colour = bulbColour(note);
      for (const pitch of note.pitches) {
        const y = yOf('lights', pitch);
        if (on) glow(view, colour, x, y + bulbH * 0.15, S * 40, alpha);
        ctx.globalAlpha = alpha * (on ? 1 : 0.6);
        const image = sprites.tinted('bulb', on ? lighten(colour) : colour);
        if (image) stamp(ctx, image, x, y, on ? bulbH * 1.08 : bulbH);
        else {
          ctx.fillStyle = colour;
          ctx.fillRect(x - 3 * S, y - 6 * S, 6 * S, 12 * S);
        }
      }
    }
  }
  ctx.globalAlpha = 1;
}

function drawCottages(view: View, notes: ScheduledNote[], groundY: number): void {
  const { ctx, xAt, yOf, sounding, fade, width, pxPerSecond } = view;
  for (const note of notes) {
    const x = xAt(note.start);
    const w = Math.max(16, Math.min(70, note.duration * pxPerSecond - 6));
    if (x + w < -10 || x > width + 10) continue;
    const alpha = Math.max(0.25, fade(x + w));
    const on = sounding(note);
    const pitch = note.pitches[0] ?? 40;
    const wallTop = Math.min(groundY - 16, yOf('cottages', pitch) + (groundY - yOf('cottages', pitch)) * 0.35);
    const roofH = Math.min(26, w * 0.45);
    ctx.globalAlpha = alpha;

    // Chimney, walls, roof and its cap of snow.
    ctx.fillStyle = '#3b2233';
    ctx.fillRect(x + w * 0.68, wallTop - roofH * 0.9, w * 0.12, roofH * 0.7);
    ctx.fillStyle = on ? '#5a3442' : '#3f2636';
    ctx.fillRect(x, wallTop, w, groundY + 6 - wallTop);
    ctx.fillStyle = '#2a1a2a';
    ctx.beginPath();
    ctx.moveTo(x - 4, wallTop + 1);
    ctx.lineTo(x + w / 2, wallTop - roofH);
    ctx.lineTo(x + w + 4, wallTop + 1);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#eef3ff';
    ctx.beginPath();
    ctx.moveTo(x - 5, wallTop + 2);
    ctx.lineTo(x + w / 2, wallTop - roofH - 2);
    ctx.lineTo(x + w + 5, wallTop + 2);
    ctx.lineTo(x + w + 2, wallTop + 5);
    ctx.quadraticCurveTo(x + w * 0.75, wallTop - roofH * 0.4, x + w / 2, wallTop - roofH + 4);
    ctx.quadraticCurveTo(x + w * 0.25, wallTop - roofH * 0.4, x - 2, wallTop + 5);
    ctx.closePath();
    ctx.fill();

    // Windows glow warm while the bass note sounds.
    const winW = Math.max(5, Math.min(10, w * 0.22));
    const winH = Math.max(6, Math.min(11, (groundY - wallTop) * 0.35));
    const winY = wallTop + (groundY - wallTop) * 0.25;
    const windows = w > 34 ? [x + w * 0.22, x + w * 0.62] : [x + w / 2 - winW / 2];
    for (const wx of windows) {
      if (on) glow(view, WINDOW_GLOW, wx + winW / 2, winY + winH / 2, 26, alpha * 0.9);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = on ? '#ffd27a' : '#7a5230';
      ctx.fillRect(wx, winY, winW, winH);
      ctx.fillStyle = on ? 'rgba(120,60,20,0.6)' : 'rgba(30,15,20,0.5)';
      ctx.fillRect(wx + winW / 2 - 0.5, winY, 1, winH);
      ctx.fillRect(wx, winY + winH / 2 - 0.5, winW, 1);
    }
  }
  ctx.globalAlpha = 1;
}

function drawBells(view: View, notes: ScheduledNote[]): void {
  const { ctx, sprites, xAt, yOf, age, fade, width, now } = view;
  for (const note of notes) {
    const x = xAt(note.start);
    if (x < -20 || x > width + 20) continue;
    const alpha = fade(x);
    if (alpha <= 0) continue;
    const t = age(note);
    const ring = t >= 0 ? Math.max(0, 1 - t / 0.35) : 0;
    for (const pitch of note.pitches) {
      // Low drums (kick, toms) are big bells lower down; hats and cymbals are small and high.
      const big = pitch === 36 || pitch === 41 || pitch === 45 || pitch === 50;
      const cymbal = pitch === 49 || pitch === 51;
      const r = S * (big ? 8 : cymbal ? 7 : pitch === 38 || pitch === 37 ? 6 : 4.5);
      const y = yOf('bells', pitch);
      const shake = ring * Math.sin(now * 40) * 2;
      if (ring > 0) glow(view, BELL_GLOW, x, y, r * 3, alpha * ring);
      ctx.globalAlpha = alpha * (0.65 + ring * 0.35);
      const image = cymbal ? sprites.silver('bell') : sprites.get('bell');
      if (image) stamp(ctx, image, x + shake, y, r * 2.2);
      else {
        ctx.fillStyle = cymbal ? '#c8ccd8' : '#f0c24b';
        ctx.fillRect(x - r / 2, y - r / 2, r, r);
      }
      if (cymbal && ring > 0) {
        ctx.globalAlpha = ring * 0.6;
        ctx.strokeStyle = '#fff0c8';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(x, y, r + (1 - ring) * 18, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
  }
  ctx.globalAlpha = 1;
}

function drawSparks(ctx: CanvasRenderingContext2D, sparks: Spark[], dt: number): void {
  for (const spark of sparks) {
    spark.life -= dt;
    spark.x += spark.vx * dt;
    spark.y += spark.vy * dt;
    spark.vy += 30 * dt;
    if (spark.life <= 0) continue;
    ctx.globalAlpha = Math.min(1, spark.life);
    ctx.fillStyle = spark.colour;
    ctx.fillRect(spark.x - 1, spark.y - 1, 2, 2);
  }
  ctx.globalAlpha = 1;
}

function drawSnow(
  ctx: CanvasRenderingContext2D,
  dot: HTMLCanvasElement,
  flakes: Flake[],
  width: number,
  height: number,
  dt: number,
  now: number,
  gust: number,
): void {
  for (const flake of flakes) {
    flake.y += flake.speed * dt * (1 + gust * 1.5);
    flake.x += (Math.sin(now * 0.5 + flake.phase) * 0.004 - gust * 0.02) * dt * 4;
    if (flake.y > 1.02) {
      flake.y = -0.02;
      flake.x = Math.random();
    }
    if (flake.x < -0.02) flake.x += 1.04;
    if (flake.x > 1.02) flake.x -= 1.04;
    ctx.globalAlpha = 0.35 + flake.r * 0.2;
    const size = flake.r * 2.4;
    ctx.drawImage(dot, flake.x * width - size / 2, flake.y * height - size / 2, size, size);
  }
  ctx.globalAlpha = 1;
}

function lighten(hex: string): string {
  const n = parseInt(hex.slice(1), 16);
  const mix = (c: number): number => Math.round(c + (255 - c) * 0.45);
  const value = (mix((n >> 16) & 255) << 16) | (mix((n >> 8) & 255) << 8) | mix(n & 255);
  return `#${value.toString(16).padStart(6, '0')}`;
}

