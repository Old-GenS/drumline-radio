import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  fireResponse,
  LOUD_HIT,
  MAX_SWELL,
  nextSwell,
  SWELL_DECAY,
} from '../src/ui/fireplace-view';

describe('fireResponse', () => {
  it('does nothing for no notes', () => {
    expect(fireResponse([])).toEqual({ swell: 0, sparks: 0 });
  });

  it('swells on a bass note and throws no sparks', () => {
    const response = fireResponse([{ role: 'bass', velocity: 127 }]);
    expect(response.swell).toBeCloseTo(0.12);
    expect(response.sparks).toBe(0);
  });

  it('ignores a drum hit below LOUD_HIT', () => {
    expect(fireResponse([{ role: 'drums', velocity: LOUD_HIT - 1 }])).toEqual({ swell: 0, sparks: 0 });
  });

  it('throws sparks on a drum hit at 127', () => {
    const response = fireResponse([{ role: 'drums', velocity: 127 }]);
    expect(response.sparks).toBeGreaterThan(0);
  });

  it('ignores a lead note', () => {
    expect(fireResponse([{ role: 'lead', velocity: 127 }])).toEqual({ swell: 0, sparks: 0 });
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

describe('fireplace-view source', () => {
  it('has no DOM or canvas dependencies', () => {
    const source = readFileSync(join(__dirname, '../src/ui/fireplace-view.ts'), 'utf8');
    for (const word of ['document', 'window', 'CanvasRenderingContext2D']) {
      expect(source.includes(word), word).toBe(false);
    }
  });
});
