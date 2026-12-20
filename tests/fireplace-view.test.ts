import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  crackleDelay,
  ENERGY_WINDOW,
  FIRE_SIZE,
  fireProfile,
  fireResponse,
  fireSize,
  MAX_FIRE,
  MAX_SWELL,
  nextEnergy,
  nextPopDelay,
  nextSwell,
  POP_DELAY,
  SWELL_DECAY,
} from '../src/ui/fireplace-view';
import type { FireNote } from '../src/ui/fireplace-view';

const drums = (velocities: number[]): FireNote[] => velocities.map((velocity) => ({ role: 'drums', velocity }));

describe('fireProfile', () => {
  it('takes accents from the drums when there are drums', () => {
    const notes = [...drums([60, 60, 60, 60, 60, 60, 60, 60, 90, 100]), { role: 'lead', velocity: 127 } as FireNote];
    const profile = fireProfile(notes, 10);
    expect(profile.accentRoles).toBe('drums');
    expect(profile.accent).toBe(90);
  });

  it('takes accents from every part when there are no drums', () => {
    const notes: FireNote[] = [60, 62, 64, 66, 68, 70, 72, 74, 80, 90].map((velocity) => ({ role: 'lead', velocity }));
    expect(fireProfile(notes, 10).accentRoles).toBe('all');
  });

  it('counts no hit as an accent when every hit has the same velocity', () => {
    const profile = fireProfile(drums([80, 80, 80, 80]), 4);
    expect(fireResponse(drums([80]), profile).sparks).toBe(0);
  });

  it('measures the average loudness per second', () => {
    expect(fireProfile(drums([127, 127]), 4).rate).toBeCloseTo(0.5);
  });
});

describe('fireResponse', () => {
  const profile = { accentRoles: 'drums' as const, accent: 90, rate: 1 };

  it('does nothing for no notes', () => {
    expect(fireResponse([], profile)).toEqual({ swell: 0, sparks: 0, loudness: 0 });
  });

  it('swells on a bass note and throws no sparks', () => {
    const response = fireResponse([{ role: 'bass', velocity: 127 }], profile);
    expect(response.swell).toBeCloseTo(0.3);
    expect(response.sparks).toBe(0);
  });

  it('throws sparks on a drum accent, not on a softer hit', () => {
    expect(fireResponse(drums([90]), profile).sparks).toBeGreaterThan(0);
    expect(fireResponse(drums([89]), profile).sparks).toBe(0);
  });

  it('counts every note toward loudness', () => {
    expect(fireResponse([{ role: 'lead', velocity: 127 }, ...drums([127])], profile).loudness).toBeCloseTo(2);
  });
});

describe('nextSwell', () => {
  it('holds the swell within 0..MAX_SWELL', () => {
    expect(nextSwell(0, 10, 0)).toBe(MAX_SWELL);
    expect(nextSwell(0.1, -1, 0)).toBe(0);
  });

  it('decays exponentially with SWELL_DECAY', () => {
    expect(nextSwell(0.2, 0, SWELL_DECAY)).toBeCloseTo(0.2 / Math.E);
  });
});

describe('nextEnergy and fireSize', () => {
  it('settles at 1 when the music plays at the carol average', () => {
    let energy = 0;
    for (let i = 0; i < 60 * 20; i += 1) energy = nextEnergy(energy, 0.5 / 60, 1 / 60, 0.5);
    expect(energy).toBeCloseTo(1, 1);
  });

  it('decays toward 0 in silence', () => {
    expect(nextEnergy(1, 0, ENERGY_WINDOW, 1)).toBeCloseTo(1 / Math.E);
  });

  it('maps energy to the quiet, average and loud sizes, capped at MAX_FIRE', () => {
    expect(fireSize(0)).toBe(FIRE_SIZE.quiet);
    expect(fireSize(1)).toBe(FIRE_SIZE.average);
    expect(fireSize(5)).toBe(FIRE_SIZE.loud);
    expect(fireSize(2, 10)).toBe(MAX_FIRE);
  });
});

describe('log pop and crackle timing', () => {
  it('keeps the log pop delay within POP_DELAY', () => {
    for (const roll of [0, 0.5, 0.999]) {
      const delay = nextPopDelay(() => roll);
      expect(delay).toBeGreaterThanOrEqual(POP_DELAY.min);
      expect(delay).toBeLessThanOrEqual(POP_DELAY.max);
    }
  });

  it('keeps the crackle delay within [0.01, 1.5]', () => {
    for (const roll of [0, 0.5, 0.999999]) {
      const delay = crackleDelay(() => roll);
      expect(delay).toBeGreaterThanOrEqual(0.01);
      expect(delay).toBeLessThanOrEqual(1.5);
    }
  });
});

describe('fireplace-view source', () => {
  it('has no DOM or canvas dependencies', () => {
    const source = readFileSync(join(__dirname, '../src/ui/fireplace-view.ts'), 'utf8');
    for (const word of ['document', 'window', 'CanvasRenderingContext2D']) {
      expect(source.includes(word), word).toBe(false);
    }
  });
});
