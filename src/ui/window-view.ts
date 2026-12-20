/**
 * The Window scene's pure helpers: how fast the frost creeps in, where frost crystals may grow,
 * how much snow falls for the music's energy, and how the candle flares on accents. No DOM or audio
 * here, so Vitest can test it.
 */

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/** How far frost reaches in from a sash's edges, as a fraction of its half-width, at the start and end of a carol. */
export const FROST_REACH = { start: 0.06, end: 0.42 } as const;

/** The number of frost depth steps the frost layer is rebuilt in over a carol. */
export const FROST_STAGES = 16;

/** How far frost reaches in from the edges at `position` seconds into a carol of `duration` seconds. */
export function frostReach(position: number, duration: number): number {
  const t = duration > 0 ? clamp(position / duration, 0, 1) : 0;
  return FROST_REACH.start + (FROST_REACH.end - FROST_REACH.start) * (1 - (1 - t) ** 2);
}

/** The frost depth stage, 0..FROST_STAGES, for a given reach; the frost layer is only rebuilt when this changes. */
export function frostStage(reach: number): number {
  return Math.round(
    clamp((reach - FROST_REACH.start) / (FROST_REACH.end - FROST_REACH.start), 0, 1) * FROST_STAGES,
  );
}

/** The frost reach of a depth stage, the inverse of `frostStage`. */
export function stageReach(stage: number): number {
  return FROST_REACH.start + (stage / FROST_STAGES) * (FROST_REACH.end - FROST_REACH.start);
}

/**
 * The distance of a point in a sash from its nearest edge, as a fraction of half its shorter side:
 * 0 on an edge and 1 at the centre, reduced near corners so frost grows in from the corners too.
 */
export function edgeDepth(u: number, v: number): number {
  const depth = Math.min(u, 1 - u, v, 1 - v) * 2;
  const corner = Math.max(
    0,
    depth -
      0.35 *
        (1 - Math.min(1, Math.hypot(Math.min(u, 1 - u), Math.min(v, 1 - v)) * 2.5)),
  );
  return corner;
}

/** The number of flakes in the snow pool. */
export const MAX_FLAKES = 160;

/** The share of MAX_FLAKES that falls for an energy (0 silence, 1 the carol's average, 2 loud). */
export function snowShare(energy: number): number {
  return 0.55 + 0.45 * clamp(energy / 2, 0, 1);
}

/** The flare an accent gives the candle. */
export const CANDLE_FLARE = 0.35;

/** The candle's flare after `dt` seconds of decay plus a new push, held within 0..0.6. */
export function candleFlare(flare: number, push: number, dt: number): number {
  return clamp(flare * Math.exp(-Math.max(0, dt) / 0.35) + push, 0, 0.6);
}
