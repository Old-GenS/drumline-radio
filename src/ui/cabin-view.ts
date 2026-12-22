/**
 * The Cabin scene's pure helpers: how the northern lights follow the carol's held chords, how a
 * curtain folds, and how smoke rises from the chimney. No DOM or audio here, so Vitest can test it.
 */

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/** The number of aurora curtains; each chord note lights one of them. */
export const CURTAINS = 3;

/** The part whose held notes light the aurora: the pad, or the chords in a carol without a pad. */
export function auroraRole(roles: readonly string[]): 'pad' | 'chords' {
  return roles.includes('pad') ? 'pad' : 'chords';
}

/** Which curtain a pitch lights. */
export function curtainFor(pitch: number): number {
  return ((Math.round(pitch) % CURTAINS) + CURTAINS) % CURTAINS;
}

/** A curtain's glow with none of its notes held, and with one held. */
export const CURTAIN_GLOW = { rest: 0.34, held: 1 } as const;

/** Seconds a curtain takes to brighten and to fade (exponential time constants). */
export const CURTAIN_EASE = { rise: 0.9, fall: 2.4 } as const;

/** A curtain's glow after `dt` seconds of easing towards held or rest. */
export function nextGlow(glow: number, held: boolean, dt: number): number {
  const target = held ? CURTAIN_GLOW.held : CURTAIN_GLOW.rest;
  const ease = target > glow ? CURTAIN_EASE.rise : CURTAIN_EASE.fall;
  return target + (glow - target) * Math.exp(-Math.max(0, dt) / ease);
}

/** How far a curtain's foot waves up and down at `u` (0..1 across the sky), in -1..1. */
export function curtainWave(u: number, time: number, phase: number): number {
  return (
    0.6 * Math.sin(u * 5.1 + time * 0.11 + phase) + 0.4 * Math.sin(u * 11.7 - time * 0.17 + phase * 2.3)
  );
}

/** How bright a curtain's ray at `u` is, in 0..1: slow bright patches with finer rays inside them. */
export function rayShare(u: number, time: number, phase: number): number {
  const patch = 0.5 + 0.5 * Math.sin(u * 6.3 - time * 0.13 + phase * 1.7);
  const ray = 0.5 + 0.5 * Math.sin(u * 71 + time * 0.5 + phase) * Math.sin(u * 29 - time * 0.31);
  const ends = clamp(Math.min(u, 1 - u) / 0.12, 0, 1);
  return ends * (0.25 + 0.75 * patch) * (0.35 + 0.65 * ray);
}

/** The number of puffs in the chimney's smoke, and the seconds one lives. */
export const SMOKE_PUFFS = 14;
export const SMOKE_LIFE = 11;

/** A puff's age at `time`, in 0..1; the puffs are spread evenly, so the smoke never gaps. */
export function puffAge(index: number, time: number): number {
  const age = (time / SMOKE_LIFE + index / SMOKE_PUFFS) % 1;
  return age < 0 ? age + 1 : age;
}

/** A puff's opacity at an age: it fades in at the chimney and thins out as it rises. */
export function puffAlpha(age: number): number {
  return clamp(age / 0.08, 0, 1) * (1 - clamp(age, 0, 1)) ** 1.5;
}
