import type { Role } from 'toneweft';

/** A note that just started, as the fire hears it. */
export interface FireNote {
  role: Role;
  velocity: number; // 1–127
}

/**
 * What the fire knows about a whole carol, measured once, so each carol is judged against itself:
 * `accent` is the velocity at which a hit counts as an accent (`ACCENT_SHARE` of hits reach it), on
 * the drums, or on every part when the carol has no drums; `rate` is the carol's average loudness
 * per second (the sum of velocity/127 over its notes, divided by its length).
 */
export interface FireProfile {
  accentRoles: 'drums' | 'all';
  accent: number;
  rate: number;
}

/** The share of a carol's hits that count as accents and throw sparks. */
export const ACCENT_SHARE = 0.15;
/** The most the fire swells over its size on a bass note (0.45 = nearly half again as tall). */
export const MAX_SWELL = 0.45;
/** Seconds for a swell to fall to about a third (exponential decay time constant). */
export const SWELL_DECAY = 0.45;
/** Seconds over which the fire's size follows how loud and busy the music is. */
export const ENERGY_WINDOW = 1.5;
/** The fire's size at no music, at the carol's average, and at its loudest. */
export const FIRE_SIZE = { quiet: 0.75, average: 1, loud: 1.25 };
/** The tallest the fire gets with a swell on top, so it stays inside the firebox. */
export const MAX_FIRE = 1.4;

/** Seconds between log pops. */
export const POP_DELAY = { min: 7, max: 18 };
/** The gap to the next log pop, in seconds. */
export function nextPopDelay(random: () => number): number {
  return POP_DELAY.min + random() * (POP_DELAY.max - POP_DELAY.min);
}
/** The number of sparks a log pop throws. */
export const POP_SPARKS = 12;
/** The swell a log pop adds to the fire. */
export const POP_SWELL = 0.25;
/** The average number of small crackles per second. */
export const CRACKLE_RATE = 9;
/** The gap to the next small crackle, in seconds, from an exponential distribution. */
export function crackleDelay(random: () => number): number {
  const delay = -Math.log(1 - random()) / CRACKLE_RATE;
  return Math.min(1.5, Math.max(0.01, delay));
}

/** Measures a carol for the fire. */
export function fireProfile(notes: readonly FireNote[], duration: number): FireProfile {
  const hasDrums = notes.some((note) => note.role === 'drums');
  const accentRoles = hasDrums ? 'drums' : 'all';
  const velocities = notes
    .filter((note) => !hasDrums || note.role === 'drums')
    .map((note) => note.velocity)
    .sort((a, b) => a - b);
  // When most hits share one velocity, only hits above it are accents.
  const median = velocities.length ? velocities[Math.floor(velocities.length / 2)] : 0;
  const share = velocities.length
    ? velocities[Math.min(velocities.length - 1, Math.floor(velocities.length * (1 - ACCENT_SHARE)))]
    : Infinity;
  const accent = Math.max(share, median + 1);
  const loudness = notes.reduce((sum, note) => sum + note.velocity / 127, 0);
  const rate = duration > 0 && loudness > 0 ? loudness / duration : 1;
  return { accentRoles, accent, rate };
}

/**
 * How the notes that just started push the fire: `swell` (a quick jump from bass notes and
 * accents), `sparks` to throw (on accents), and `loudness` (velocity/127 summed, for `nextEnergy`).
 */
export function fireResponse(
  notes: readonly FireNote[],
  profile: FireProfile,
): { swell: number; sparks: number; loudness: number } {
  let swell = 0;
  let sparks = 0;
  let loudness = 0;
  for (const note of notes) {
    loudness += note.velocity / 127;
    if (note.role === 'bass') swell += 0.3 * (note.velocity / 127);
    const counts = profile.accentRoles === 'all' || note.role === 'drums';
    if (counts && note.velocity >= profile.accent) {
      swell += 0.08;
      sparks += 3 + Math.min(5, Math.round((note.velocity - profile.accent) / 6));
    }
  }
  return { swell, sparks, loudness };
}

/** The swell after `dt` seconds of decay plus a new push, held within 0..MAX_SWELL. */
export function nextSwell(swell: number, push: number, dt: number): number {
  const decayed = swell * Math.exp(-Math.max(0, dt) / SWELL_DECAY);
  return Math.min(MAX_SWELL, Math.max(0, decayed + push));
}

/**
 * The fire's energy after `dt` seconds: a running measure of loudness over about ENERGY_WINDOW
 * seconds, where 1 is the carol's average (`rate`) and 0 is silence. Held within 0..2.
 */
export function nextEnergy(energy: number, loudness: number, dt: number, rate: number): number {
  const decayed = energy * Math.exp(-Math.max(0, dt) / ENERGY_WINDOW);
  return Math.min(2, Math.max(0, decayed + loudness / (Math.max(rate, 0.001) * ENERGY_WINDOW)));
}

/**
 * The fire's size for an energy and a swell: quiet at energy 0, average at 1, loud at 2 and above,
 * plus the swell, held at most MAX_FIRE.
 */
export function fireSize(energy: number, swell = 0): number {
  const e = Math.min(2, Math.max(0, energy));
  const base =
    e <= 1
      ? FIRE_SIZE.quiet + (FIRE_SIZE.average - FIRE_SIZE.quiet) * e
      : FIRE_SIZE.average + (FIRE_SIZE.loud - FIRE_SIZE.average) * (e - 1);
  return Math.min(MAX_FIRE, base + Math.max(0, swell));
}
