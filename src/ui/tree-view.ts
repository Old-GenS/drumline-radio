/**
 * The Tree scene's pure helpers: how soft bokeh lights and the painted bulbs breathe, how a melody
 * note twinkles one of them, and which light a pitch picks. No DOM or audio here, so Vitest can test it.
 */

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/** The number of soft out-of-focus lights scattered over the tree painting. */
export const BOKEH_LIGHTS = 30;

/** Seconds for one slow breath of a light, at its shortest and longest. */
export const BREATH_PERIOD = { min: 4, max: 9 } as const;

/** A light's slow breathing at `time` seconds, in 0..1. */
export function breath(time: number, period: number, phase: number): number {
  return 0.5 + 0.5 * Math.sin((time / period) * Math.PI * 2 + phase);
}

/** Seconds for a twinkle to fall to about a third (exponential time constant). */
export const TWINKLE_DECAY = 0.45;

/** The brightest a twinkle can get. */
export const TWINKLE_MAX = 1;

/** A light's twinkle after `dt` seconds of decay plus a new push, held within 0..TWINKLE_MAX. */
export function nextTwinkle(twinkle: number, push: number, dt: number): number {
  return Math.min(TWINKLE_MAX, Math.max(0, twinkle * Math.exp(-Math.max(0, dt) / TWINKLE_DECAY) + push));
}

/** How much a melody note of MIDI velocity 1–127 lights its light. */
export function twinklePush(velocity: number): number {
  return 0.45 + 0.55 * clamp(velocity / 127, 0, 1);
}

/** The roles whose notes twinkle a light. */
export const MELODY_ROLES = ['lead', 'lead2'] as const;

/** Whether a track role is a melody role. */
export function isMelody(role: string): boolean {
  return (MELODY_ROLES as readonly string[]).includes(role);
}

/** Which of `count` lights a pitch lights: steps of a fifth, so neighbouring notes land far apart. */
export function twinkleIndex(pitch: number, count: number): number {
  if (count <= 0) return 0;
  return (((Math.round(pitch) * 7) % count) + count) % count;
}
