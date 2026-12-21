/**
 * The Globe scene's pure helpers: how the globe wobbles after a shake, how fast stirred snow settles
 * through the water, how far a point is inside the ball, and when a new carol starts. No DOM or
 * audio here, so Vitest can test it.
 */

/** The number of snow flakes in the globe. */
export const GLOBE_FLAKES = 220;

/** Seconds the wobble lasts after a shake. */
export const SHAKE_TIME = 1.4;

/** The wobble's largest tilt, in radians. */
export const SHAKE_ANGLE = 0.011;

/** The globe's tilt `t` seconds after a shake starts; 0 when no shake is under way. */
export function shakeAngle(t: number): number {
  if (t < 0 || t >= SHAKE_TIME) return 0;
  return SHAKE_ANGLE * Math.sin(t * Math.PI * 2 * 2.2) * (1 - t / SHAKE_TIME) ** 2;
}

/** How fast a flake sinks through the water, in globe radii per second: from min to max. */
export const FALL_SPEED = { min: 0.012, max: 0.03 } as const;

/** A random sinking speed for a flake, from FALL_SPEED.min up to FALL_SPEED.max. */
export function fallSpeed(random: () => number): number {
  return FALL_SPEED.min + random() * (FALL_SPEED.max - FALL_SPEED.min);
}

/** The largest speed a shake gives a flake, in globe radii per second. */
export const STIR_SPEED = 0.35;

/** How fast a stirred flake's extra speed dies away, per second (exponential). */
export const WATER_DRAG = 1.6;

/** A stirred speed after `dt` seconds of drag. */
export function drag(speed: number, dt: number): number {
  return speed * Math.exp(-WATER_DRAG * Math.max(0, dt));
}

/** The push an accent gives each falling flake, in globe radii per second. */
export const SWIRL = 0.06;

/** Whether the point `(x, y)`, in globe radii from the centre, lies inside the ball with `inset` radii to spare. */
export function inGlobe(x: number, y: number, inset: number): boolean {
  return Math.hypot(x, y) <= 1 - inset;
}

/** Whether `timeline` and `position` mark a new carol, or the carol was sent back to its start. */
export function isNewCarol(
  prevTimeline: unknown,
  timeline: unknown,
  prevPosition: number,
  position: number,
): boolean {
  return timeline !== null && (timeline !== prevTimeline || (position < 0.5 && prevPosition >= 1.5));
}

/** Where in a carol the globe gets its second, gentler shake, as a share of the carol's length. */
export const MID_SHAKE_AT = 0.5;

/** How strong the gentle shake is next to the one at the start of a carol (wobble and stir alike). */
export const MID_SHAKE = 0.6;

/**
 * Whether playing from `prevPosition` to `position` seconds crossed the gentle shake partway through a
 * carol of `duration` seconds. A jump of a second or more is a seek, not playing, so it doesn't count.
 */
export function isMidShake(prevPosition: number, position: number, duration: number): boolean {
  if (duration <= 0) return false;
  const at = duration * MID_SHAKE_AT;
  return prevPosition < at && position >= at && position - prevPosition < 1;
}
