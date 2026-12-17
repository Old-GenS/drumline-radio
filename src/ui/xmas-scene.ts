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
} from './xmas-view';
import type { Layer, LayerRange } from './xmas-view';

/**
 * The holiday player's scene: the scrolling score drawn as a snowy night. Each part of the music is
 * one layer of the picture (see LAYER_FOR_ROLE): the melody is a string of lights, bells are stars,
 * the pad is an aurora, the bass is a row of cottages, and the drums are jingle bells in the snow.
 */
export interface Scene {
  draw(timeline: Timeline | null, position: number, playing: boolean): void;
  /** Shows a painted backdrop behind the music, fading over from the last one; null for none. */
  setBackdrop(url: string | null): void;
}

/** Seconds a new backdrop takes to fade in over the last one. */
const BACKDROP_FADE = 2.5;

interface Backdrop {
  image: HTMLImageElement;
  shownAt: number;
}

const PAST_SECONDS = 3;
const FUTURE_SECONDS = 8;
const PLAYHEAD_FRACTION = 0.3;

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

export function createScene(canvas: HTMLCanvasElement): Scene {
  const maybeContext = canvas.getContext('2d');
  const rand = seeded(1224);
  const skyStars = Array.from({ length: 160 }, () => ({
    x: rand(),
    y: rand() * 0.6,
    r: 0.4 + rand() * 1.1,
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

  return {
    setBackdrop(url): void {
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
      };
      image.src = url;
    },

    draw(timeline, position, playing): void {
      const ctx = maybeContext;
      if (!ctx) return;
      const width = canvas.clientWidth;
      const height = canvas.clientHeight;
      if (width <= 0 || height <= 0) return;
      const ratio = Math.max(1, window.devicePixelRatio || 1);
      const pixelWidth = Math.round(width * ratio);
      const pixelHeight = Math.round(height * ratio);
      if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
        canvas.width = pixelWidth;
        canvas.height = pixelHeight;
      }
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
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

      if (painted) {
        drawBackdrops(ctx, width, height, now);
      } else {
        drawSky(ctx, width, height, now);
      }
      drawAurora(ctx, notes('aurora'), xAt, yOf, sounding, fade, width, height, now);
      if (!painted) drawHills(ctx, width, height, groundY, position, trees);
      drawOrnaments(ctx, notes('ornaments'), xAt, yOf, sounding, fade, width, now, pxPerSecond);
      drawSnowflakes(ctx, notes('snowflakes'), xAt, yOf, sounding, fade, width, now);
      drawStars(ctx, notes('stars'), xAt, yOf, age, fade, width);
      drawTinsel(ctx, notes('tinsel'), xAt, yOf, sounding, fade, width, now);
      drawLights(ctx, notes('lights'), xAt, yOf, sounding, fade, width);
      drawCottages(ctx, notes('cottages'), xAt, yOf, sounding, fade, width, groundY, pxPerSecond);
      if (painted) drawSnowBank(ctx, width, height, groundY);
      else drawGround(ctx, width, height, groundY);
      drawBells(ctx, notes('bells'), xAt, yOf, age, fade, width, now);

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

      drawPlayhead(ctx, playheadX, height);
      gust = Math.max(0, gust - dt * 0.6);
      drawSnow(ctx, flakes, width, height, dt, now, gust);
      drawVignette(ctx, width, height);
    },
  };

  function drawBackdrops(ctx: CanvasRenderingContext2D, width: number, height: number, now: number): void {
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
    // Once the newest has faded fully in, the ones under it are hidden and can go.
    const newest = backdrops[backdrops.length - 1];
    if (newest && now - newest.shownAt >= BACKDROP_FADE && backdrops.length > 1) backdrops = [newest];

    // A faint mist above the snow bank joins it to the painting, behind the cottages.
    const groundY = height * BACKDROP_GROUND;
    const mist = ctx.createLinearGradient(0, groundY - height * 0.1, 0, groundY);
    mist.addColorStop(0, 'rgba(200,210,238,0)');
    mist.addColorStop(1, 'rgba(200,210,238,0.3)');
    ctx.fillStyle = mist;
    ctx.fillRect(0, groundY - height * 0.1, width, height * 0.1);

    // Darken the sky a little so the lights and stars stand out, then let the sky stars twinkle.
    const shade = ctx.createLinearGradient(0, 0, 0, height * 0.65);
    shade.addColorStop(0, 'rgba(4,6,22,0.45)');
    shade.addColorStop(1, 'rgba(4,6,22,0)');
    ctx.fillStyle = shade;
    ctx.fillRect(0, 0, width, height * 0.65);
    for (const star of skyStars) {
      if (star.y > 0.4) continue;
      const twinkle = Math.sin(now * 1.3 + star.phase) ** 2;
      ctx.globalAlpha = twinkle * 0.5;
      ctx.fillStyle = '#e8ecff';
      ctx.beginPath();
      ctx.arc(star.x * width, star.y * height, star.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawSnowBank(ctx: CanvasRenderingContext2D, width: number, height: number, groundY: number): void {
    // A drift along the bottom edge for the cottages and bells to stand on, from the ground line down.
    const bank = ctx.createLinearGradient(0, groundY, 0, height);
    bank.addColorStop(0, 'rgba(214,222,244,0.95)');
    bank.addColorStop(1, 'rgba(120,130,180,0.97)');
    ctx.fillStyle = bank;
    ctx.beginPath();
    ctx.moveTo(0, height);
    for (let x = 0; x <= width + 10; x += 10) {
      ctx.lineTo(x, groundY + 3 + Math.sin(x * 0.011) * 3 + Math.sin(x * 0.037) * 1.5);
    }
    ctx.lineTo(width, height);
    ctx.lineTo(0, height);
    ctx.closePath();
    ctx.fill();
  }

  function drawSky(ctx: CanvasRenderingContext2D, width: number, height: number, now: number): void {
    const sky = ctx.createLinearGradient(0, 0, 0, height);
    sky.addColorStop(0, '#060a1f');
    sky.addColorStop(0.45, '#141a45');
    sky.addColorStop(0.78, '#2e2856');
    sky.addColorStop(1, '#3a2c4f');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, width, height);

    for (const star of skyStars) {
      const twinkle = 0.45 + 0.55 * Math.sin(now * 1.3 + star.phase) ** 2;
      ctx.globalAlpha = twinkle * 0.8;
      ctx.fillStyle = '#e8ecff';
      ctx.beginPath();
      ctx.arc(star.x * width, star.y * height, star.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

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
    for (const ridge of ridges) {
      const shift = position * ridge.speed;
      ctx.fillStyle = ridge.colour;
      ctx.beginPath();
      ctx.moveTo(0, height);
      for (let x = 0; x <= width + 8; x += 8) {
        const u = (x + shift) / width;
        const y =
          ridge.base -
          ridge.amp * (Math.sin(u * Math.PI * ridge.freq) * 0.6 + Math.sin(u * Math.PI * ridge.freq * 2.3 + 1) * 0.4);
        ctx.lineTo(x, y);
      }
      ctx.lineTo(width, height);
      ctx.closePath();
      ctx.fill();
    }

    // A line of pines along the near ridge.
    const shift = position * 9;
    const span = width * 1.5;
    for (const tree of treeList) {
      const x = (((tree.x * span - shift) % span) + span) % span - width * 0.25;
      const u = (x + shift) / width;
      const ridge = ridges[1];
      const baseY =
        ridge.base -
        ridge.amp * (Math.sin(u * Math.PI * ridge.freq) * 0.6 + Math.sin(u * Math.PI * ridge.freq * 2.3 + 1) * 0.4) +
        4;
      const h = height * 0.07 * tree.h;
      ctx.fillStyle = '#18204a';
      ctx.beginPath();
      ctx.moveTo(x, baseY - h);
      ctx.lineTo(x - h * 0.32, baseY);
      ctx.lineTo(x + h * 0.32, baseY);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = 'rgba(220,230,255,0.35)';
      ctx.beginPath();
      ctx.moveTo(x, baseY - h);
      ctx.lineTo(x - h * 0.1, baseY - h * 0.7);
      ctx.lineTo(x + h * 0.1, baseY - h * 0.7);
      ctx.closePath();
      ctx.fill();
    }
  }

  function drawGround(ctx: CanvasRenderingContext2D, width: number, height: number, groundY: number): void {
    const snow = ctx.createLinearGradient(0, groundY, 0, height);
    snow.addColorStop(0, '#c9d3f0');
    snow.addColorStop(0.25, '#8f9bd0');
    snow.addColorStop(1, '#4a4f86');
    ctx.fillStyle = snow;
    ctx.beginPath();
    ctx.moveTo(0, groundY + 6);
    for (let x = 0; x <= width + 10; x += 10) {
      ctx.lineTo(x, groundY + 4 + Math.sin(x * 0.013) * 3 + Math.sin(x * 0.041) * 1.5);
    }
    ctx.lineTo(width, height);
    ctx.lineTo(0, height);
    ctx.closePath();
    ctx.fill();
  }
}

function bulbColour(note: ScheduledNote): string {
  const key = Math.round(note.tick / 120) * 7 + note.track * 3 + (note.pitches[0] ?? 0);
  return BULB_COLOURS[((key % BULB_COLOURS.length) + BULB_COLOURS.length) % BULB_COLOURS.length];
}

type XAt = (seconds: number) => number;
type YOf = (layer: Layer, pitch: number) => number;
type Test = (note: ScheduledNote) => boolean;
type Age = (note: ScheduledNote) => number;
type Fade = (x: number) => number;

function drawAurora(
  ctx: CanvasRenderingContext2D,
  notes: ScheduledNote[],
  xAt: XAt,
  yOf: YOf,
  sounding: Test,
  fade: Fade,
  width: number,
  height: number,
  now: number,
): void {
  const [, bottom] = LAYER_BANDS.aurora;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const note of notes) {
    const x0 = Math.max(-20, xAt(note.start));
    const x1 = Math.min(width + 20, xAt(note.start + note.duration));
    if (x1 < 0 || x0 > width || x1 <= x0) continue;
    const on = sounding(note);
    for (const pitch of note.pitches) {
      const y = yOf('aurora', pitch);
      const depth = height * bottom - y + height * 0.06;
      const green = pitch % 2 === 0;
      const colour = green ? '80,255,170' : '120,180,255';
      const gradient = ctx.createLinearGradient(0, y - 12, 0, y + depth);
      gradient.addColorStop(0, `rgba(${colour},0)`);
      gradient.addColorStop(0.12, `rgba(${colour},1)`);
      gradient.addColorStop(1, `rgba(${colour},0)`);
      ctx.strokeStyle = gradient;
      ctx.lineWidth = 5;
      const base = (on ? 0.2 : 0.09) * Math.max(0.35, fade(x1));
      const span = x1 - x0;
      // A curtain of rays, waving at the top and thinning out at both ends.
      for (let x = x0; x <= x1; x += 4) {
        const edge = Math.min(1, (x - x0) / Math.min(60, span / 2), (x1 - x) / Math.min(60, span / 2));
        const ray = 0.55 + 0.45 * Math.sin(x * 0.09 + now * 1.3 + pitch * 2) * Math.sin(x * 0.023 - now * 0.4);
        ctx.globalAlpha = Math.max(0, base * edge * ray);
        const top = y + Math.sin(x * 0.015 + now * 0.6 + pitch) * 10;
        ctx.beginPath();
        ctx.moveTo(x, top);
        ctx.lineTo(x, y + depth);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }
  }
  ctx.restore();
}

function drawOrnaments(
  ctx: CanvasRenderingContext2D,
  notes: ScheduledNote[],
  xAt: XAt,
  yOf: YOf,
  sounding: Test,
  fade: Fade,
  width: number,
  now: number,
  pxPerSecond: number,
): void {
  for (const note of notes) {
    const x = xAt(note.start);
    if (x < -20 || x > width + 20) continue;
    const on = sounding(note);
    const alpha = fade(x);
    if (alpha <= 0) continue;
    const r = S * Math.max(4, Math.min(9, (note.duration * pxPerSecond) / 5));
    note.pitches.forEach((pitch, i) => {
      const swing = on ? Math.sin(now * 5 + i) * 0.08 : 0;
      const hang = yOf('ornaments', pitch);
      const bx = x + i * (r * 0.9) + Math.sin(swing) * hang * 0.15;
      const colour = ORNAMENT_COLOURS[pitch % ORNAMENT_COLOURS.length];
      ctx.globalAlpha = alpha * (on ? 1 : 0.7);
      ctx.strokeStyle = 'rgba(230,220,180,0.35)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x + i * (r * 0.9), 0);
      ctx.lineTo(bx, hang - r);
      ctx.stroke();
      ctx.fillStyle = '#d8c48a';
      ctx.fillRect(bx - r * 0.3, hang - r - 3, r * 0.6, 3);
      if (on) {
        ctx.shadowColor = colour;
        ctx.shadowBlur = 16;
      }
      const ball = ctx.createRadialGradient(bx - r * 0.35, hang - r * 0.35, r * 0.1, bx, hang, r);
      ball.addColorStop(0, '#ffffff');
      ball.addColorStop(0.25, colour);
      ball.addColorStop(1, shade(colour));
      ctx.fillStyle = ball;
      ctx.beginPath();
      ctx.arc(bx, hang, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
    });
  }
  ctx.globalAlpha = 1;
}

function drawSnowflakes(
  ctx: CanvasRenderingContext2D,
  notes: ScheduledNote[],
  xAt: XAt,
  yOf: YOf,
  sounding: Test,
  fade: Fade,
  width: number,
  now: number,
): void {
  ctx.lineCap = 'round';
  for (const note of notes) {
    const x = xAt(note.start);
    if (x < -20 || x > width + 20) continue;
    const alpha = fade(x);
    if (alpha <= 0) continue;
    const on = sounding(note);
    for (const pitch of note.pitches) {
      const y = yOf('snowflakes', pitch);
      const size = S * (on ? 9 : 6);
      ctx.globalAlpha = alpha * (on ? 1 : 0.6);
      ctx.strokeStyle = on ? '#ffffff' : '#bcd4ff';
      ctx.lineWidth = on ? 1.6 : 1.1;
      if (on) {
        ctx.shadowColor = '#bfe0ff';
        ctx.shadowBlur = 10;
      }
      const spin = now * 0.6 + pitch;
      ctx.beginPath();
      for (let arm = 0; arm < 6; arm += 1) {
        const a = spin + (arm * Math.PI) / 3;
        const ex = x + Math.cos(a) * size;
        const ey = y + Math.sin(a) * size;
        ctx.moveTo(x, y);
        ctx.lineTo(ex, ey);
        const bx = x + Math.cos(a) * size * 0.6;
        const by = y + Math.sin(a) * size * 0.6;
        ctx.moveTo(bx, by);
        ctx.lineTo(bx + Math.cos(a + 0.8) * size * 0.3, by + Math.sin(a + 0.8) * size * 0.3);
        ctx.moveTo(bx, by);
        ctx.lineTo(bx + Math.cos(a - 0.8) * size * 0.3, by + Math.sin(a - 0.8) * size * 0.3);
      }
      ctx.stroke();
      ctx.shadowBlur = 0;
    }
  }
  ctx.globalAlpha = 1;
}

function drawStars(
  ctx: CanvasRenderingContext2D,
  notes: ScheduledNote[],
  xAt: XAt,
  yOf: YOf,
  age: Age,
  fade: Fade,
  width: number,
): void {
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
      const size = S * (5 + flare * 12);
      ctx.globalAlpha = alpha * (0.55 + flare * 0.45);
      ctx.fillStyle = '#fff3c4';
      if (flare > 0) {
        ctx.shadowColor = '#ffe27a';
        ctx.shadowBlur = 8 + flare * 24;
      }
      ctx.beginPath();
      ctx.moveTo(x, y - size);
      ctx.quadraticCurveTo(x, y, x + size, y);
      ctx.quadraticCurveTo(x, y, x, y + size);
      ctx.quadraticCurveTo(x, y, x - size, y);
      ctx.quadraticCurveTo(x, y, x, y - size);
      ctx.fill();
      ctx.shadowBlur = 0;
    }
  }
  ctx.globalAlpha = 1;
}

function drawTinsel(
  ctx: CanvasRenderingContext2D,
  notes: ScheduledNote[],
  xAt: XAt,
  yOf: YOf,
  sounding: Test,
  fade: Fade,
  width: number,
  now: number,
): void {
  // One garland per track: a gold rope through each note's start and end, glinting as it plays.
  const tracks = new Map<number, ScheduledNote[]>();
  for (const note of notes) {
    const list = tracks.get(note.track);
    if (list) list.push(note);
    else tracks.set(note.track, [note]);
  }
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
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
      ctx.globalAlpha = alpha * (a.on ? 1 : 0.6);
      ctx.strokeStyle = a.on ? '#ffd86b' : '#c99a3a';
      ctx.lineWidth = S * (a.on ? 3.5 : 2.5);
      if (a.on) {
        ctx.shadowColor = '#ffcf4d';
        ctx.shadowBlur = 12;
      }
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.quadraticCurveTo((a.x + b.x) / 2, (a.y + b.y) / 2 + sag, b.x, b.y);
      ctx.stroke();
      ctx.shadowBlur = 0;
      // Glints along the rope.
      ctx.fillStyle = '#fff6d0';
      for (let k = 1; k < 4; k += 1) {
        const u = k / 4;
        const gx = (1 - u) * (1 - u) * a.x + 2 * (1 - u) * u * ((a.x + b.x) / 2) + u * u * b.x;
        const gy = (1 - u) * (1 - u) * a.y + 2 * (1 - u) * u * ((a.y + b.y) / 2 + sag) + u * u * b.y;
        const glint = 0.5 + 0.5 * Math.sin(now * 6 + gx * 0.1);
        ctx.globalAlpha = alpha * glint * (a.on ? 0.9 : 0.4);
        ctx.fillRect(gx - 1, gy - 1, 2, 2);
      }
    }
  }
  ctx.globalAlpha = 1;
}

function drawLights(
  ctx: CanvasRenderingContext2D,
  notes: ScheduledNote[],
  xAt: XAt,
  yOf: YOf,
  sounding: Test,
  fade: Fade,
  width: number,
): void {
  // One string of lights per track: a dark wire sagging from bulb to bulb.
  const tracks = new Map<number, ScheduledNote[]>();
  for (const note of notes) {
    const list = tracks.get(note.track);
    if (list) list.push(note);
    else tracks.set(note.track, [note]);
  }
  for (const list of tracks.values()) {
    ctx.strokeStyle = '#0f2a1c';
    ctx.lineWidth = 1.6 * S;
    for (let i = 0; i + 1 < list.length; i += 1) {
      const a = list[i];
      const b = list[i + 1];
      const ax = xAt(a.start);
      const bx = xAt(b.start);
      if (bx < -10 || ax > width + 10 || bx - ax > 400 || bx <= ax) continue;
      const ay = yOf('lights', a.pitches[a.pitches.length - 1] ?? 60) - 9 * S;
      const by = yOf('lights', b.pitches[b.pitches.length - 1] ?? 60) - 9 * S;
      ctx.globalAlpha = fade(bx) * 0.9;
      ctx.beginPath();
      ctx.moveTo(ax, ay);
      ctx.quadraticCurveTo((ax + bx) / 2, Math.max(ay, by) + Math.min(22, (bx - ax) * 0.25), bx, by);
      ctx.stroke();
    }
    for (const note of list) {
      const x = xAt(note.start);
      if (x < -20 || x > width + 20) continue;
      const alpha = fade(x);
      if (alpha <= 0) continue;
      const on = sounding(note);
      const colour = bulbColour(note);
      for (const pitch of note.pitches) {
        const y = yOf('lights', pitch);
        ctx.globalAlpha = alpha;
        if (on) {
          const glowR = 38 * S;
          const halo = ctx.createRadialGradient(x, y + 4, 2, x, y + 4, glowR);
          halo.addColorStop(0, hexAlpha(colour, 0.55));
          halo.addColorStop(1, hexAlpha(colour, 0));
          ctx.fillStyle = halo;
          ctx.fillRect(x - glowR, y + 4 - glowR, glowR * 2, glowR * 2);
        }
        // The socket, then the bulb hanging below it.
        ctx.fillStyle = '#1d3b2a';
        ctx.fillRect(x - 2.5 * S, y - 10 * S, 5 * S, 5 * S);
        ctx.globalAlpha = alpha * (on ? 1 : 0.55);
        ctx.fillStyle = on ? lighten(colour) : colour;
        if (on) {
          ctx.shadowColor = colour;
          ctx.shadowBlur = 18;
        }
        ctx.beginPath();
        ctx.ellipse(x, y + S, S * (on ? 5.5 : 4.5), S * (on ? 8.5 : 7.5), 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.fillStyle = 'rgba(255,255,255,0.6)';
        ctx.beginPath();
        ctx.ellipse(x - 1.3 * S, y - 1.5 * S, 1.2 * S, 2.5 * S, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  ctx.globalAlpha = 1;
}

function drawCottages(
  ctx: CanvasRenderingContext2D,
  notes: ScheduledNote[],
  xAt: XAt,
  yOf: YOf,
  sounding: Test,
  fade: Fade,
  width: number,
  groundY: number,
  pxPerSecond: number,
): void {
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
      if (on) {
        const glow = ctx.createRadialGradient(wx + winW / 2, winY + winH / 2, 1, wx + winW / 2, winY + winH / 2, 26);
        glow.addColorStop(0, 'rgba(255,190,90,0.6)');
        glow.addColorStop(1, 'rgba(255,190,90,0)');
        ctx.fillStyle = glow;
        ctx.fillRect(wx - 22, winY - 22, winW + 44, winH + 44);
      }
      ctx.fillStyle = on ? '#ffd27a' : '#7a5230';
      ctx.fillRect(wx, winY, winW, winH);
      ctx.fillStyle = on ? 'rgba(120,60,20,0.6)' : 'rgba(30,15,20,0.5)';
      ctx.fillRect(wx + winW / 2 - 0.5, winY, 1, winH);
      ctx.fillRect(wx, winY + winH / 2 - 0.5, winW, 1);
    }
  }
  ctx.globalAlpha = 1;
}

function drawBells(
  ctx: CanvasRenderingContext2D,
  notes: ScheduledNote[],
  xAt: XAt,
  yOf: YOf,
  age: Age,
  fade: Fade,
  width: number,
  now: number,
): void {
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
      const r = S * (big ? 7 : cymbal ? 6 : pitch === 38 || pitch === 37 ? 5 : 3.5);
      const y = yOf('bells', pitch);
      const shake = ring * Math.sin(now * 40) * 2;
      ctx.globalAlpha = alpha * (0.6 + ring * 0.4);
      if (ring > 0) {
        ctx.shadowColor = '#ffd56b';
        ctx.shadowBlur = 10 + ring * 14;
      }
      const ball = ctx.createRadialGradient(x - r * 0.3 + shake, y - r * 0.3, r * 0.1, x + shake, y, r);
      ball.addColorStop(0, '#fff7d6');
      ball.addColorStop(0.4, cymbal ? '#d9dde8' : '#f0c24b');
      ball.addColorStop(1, cymbal ? '#7d8599' : '#a8761d');
      ctx.fillStyle = ball;
      ctx.beginPath();
      ctx.arc(x + shake, y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = 'rgba(60,35,10,0.8)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x + shake - r * 0.5, y + r * 0.3);
      ctx.lineTo(x + shake + r * 0.5, y + r * 0.3);
      ctx.stroke();
      if (cymbal && ring > 0) {
        ctx.strokeStyle = `rgba(255,240,200,${ring * 0.6})`;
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

function drawPlayhead(ctx: CanvasRenderingContext2D, x: number, height: number): void {
  const beam = ctx.createLinearGradient(x - 40, 0, x + 40, 0);
  beam.addColorStop(0, 'rgba(255,210,140,0)');
  beam.addColorStop(0.5, 'rgba(255,210,140,0.09)');
  beam.addColorStop(1, 'rgba(255,210,140,0)');
  ctx.fillStyle = beam;
  ctx.fillRect(x - 40, 0, 80, height);
}

function drawSnow(
  ctx: CanvasRenderingContext2D,
  flakes: Flake[],
  width: number,
  height: number,
  dt: number,
  now: number,
  gust: number,
): void {
  ctx.fillStyle = '#ffffff';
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
    ctx.beginPath();
    ctx.arc(flake.x * width, flake.y * height, flake.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawVignette(ctx: CanvasRenderingContext2D, width: number, height: number): void {
  const vignette = ctx.createRadialGradient(
    width / 2,
    height * 0.55,
    Math.min(width, height) * 0.35,
    width / 2,
    height * 0.55,
    Math.max(width, height) * 0.8,
  );
  vignette.addColorStop(0, 'rgba(0,0,0,0)');
  vignette.addColorStop(1, 'rgba(0,0,8,0.55)');
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, width, height);
}

function hexAlpha(hex: string, alpha: number): string {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${alpha})`;
}

function lighten(hex: string): string {
  const n = parseInt(hex.slice(1), 16);
  const mix = (c: number): number => Math.round(c + (255 - c) * 0.45);
  return `rgb(${mix((n >> 16) & 255)},${mix((n >> 8) & 255)},${mix(n & 255)})`;
}

function shade(hex: string): string {
  const n = parseInt(hex.slice(1), 16);
  const dim = (c: number): number => Math.round(c * 0.35);
  return `rgb(${dim((n >> 16) & 255)},${dim((n >> 8) & 255)},${dim(n & 255)})`;
}
