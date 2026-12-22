import { describe, expect, it } from 'vitest';
import {
  auroraRole,
  CURTAIN_GLOW,
  curtainFor,
  CURTAINS,
  curtainWave,
  nextGlow,
  puffAge,
  puffAlpha,
  rayShare,
  SMOKE_LIFE,
  SMOKE_PUFFS,
} from '../src/ui/cabin-view';

describe('the aurora', () => {
  it('follows the pad, or the chords in a carol without one', () => {
    expect(auroraRole(['lead', 'chords', 'pad'])).toBe('pad');
    expect(auroraRole(['lead', 'chords', 'bass'])).toBe('chords');
  });

  it('gives every pitch a curtain, and the notes of a major triad more than one', () => {
    for (let pitch = 0; pitch < 128; pitch += 1) {
      expect(curtainFor(pitch)).toBeGreaterThanOrEqual(0);
      expect(curtainFor(pitch)).toBeLessThan(CURTAINS);
    }
    expect(new Set([60, 64, 67].map(curtainFor)).size).toBeGreaterThan(1);
  });

  it('brightens a curtain while its note is held and lets it fade slower', () => {
    const { rest, held } = CURTAIN_GLOW;
    const up = nextGlow(rest, true, 0.5);
    const down = nextGlow(held, false, 0.5);
    expect(up).toBeGreaterThan(rest);
    expect(up - rest).toBeGreaterThan(held - down);
    expect(nextGlow(rest, true, 60)).toBeCloseTo(held);
    expect(nextGlow(held, false, 60)).toBeCloseTo(rest);
    expect(nextGlow(0.6, true, -1)).toBeCloseTo(0.6);
  });

  it('keeps the folds and rays in range, and dark at both ends of the sky', () => {
    for (let time = 0; time < 60; time += 3.7) {
      for (let u = 0; u <= 1; u += 0.05) {
        expect(Math.abs(curtainWave(u, time, 2))).toBeLessThanOrEqual(1);
        expect(rayShare(u, time, 2)).toBeGreaterThanOrEqual(0);
        expect(rayShare(u, time, 2)).toBeLessThanOrEqual(1);
      }
      expect(rayShare(0, time, 1)).toBe(0);
      expect(rayShare(1, time, 1)).toBe(0);
    }
  });
});

describe('the smoke', () => {
  it('ages each puff from 0 to 1 over its life, spread evenly', () => {
    expect(puffAge(0, 0)).toBe(0);
    expect(puffAge(0, SMOKE_LIFE / 2)).toBeCloseTo(0.5);
    expect(puffAge(1, 0)).toBeCloseTo(1 / SMOKE_PUFFS);
    expect(puffAge(SMOKE_PUFFS - 1, SMOKE_LIFE * 3.9)).toBeLessThan(1);
  });

  it('is invisible when a puff is born and when it dies', () => {
    expect(puffAlpha(0)).toBe(0);
    expect(puffAlpha(1)).toBe(0);
    expect(puffAlpha(0.15)).toBeGreaterThan(puffAlpha(0.7));
  });
});
