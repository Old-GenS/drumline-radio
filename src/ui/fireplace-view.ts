import type { Role } from 'toneweft';

/** A note that just started, as the fire hears it. */
export interface FireNote {
  role: Role;
  velocity: number; // 1–127
}

/** A drum hit at or above this velocity throws extra sparks. */
export const LOUD_HIT = 105;
/** The most the fire swells over its resting size (0.25 = a quarter taller). */
export const MAX_SWELL = 0.25;
/** Seconds for a swell to fall to about a third (exponential decay time constant). */
export const SWELL_DECAY = 0.6;

/** How much the notes that just started push the fire: extra swell, and extra sparks to throw. */
export function fireResponse(notes: FireNote[]): { swell: number; sparks: number } {
  let swell = 0;
  let sparks = 0;
  for (const note of notes) {
    if (note.role === 'bass') swell += 0.12 * (note.velocity / 127);
    else if (note.role === 'drums' && note.velocity >= LOUD_HIT) {
      swell += 0.04;
      sparks += 3 + Math.round((note.velocity - LOUD_HIT) / 8);
    }
  }
  return { swell, sparks };
}

/** The swell after `dt` seconds of decay plus a new push, held within 0..MAX_SWELL. */
export function nextSwell(swell: number, push: number, dt: number): number {
  const decayed = swell * Math.exp(-Math.max(0, dt) / SWELL_DECAY);
  return Math.min(MAX_SWELL, Math.max(0, decayed + push));
}
