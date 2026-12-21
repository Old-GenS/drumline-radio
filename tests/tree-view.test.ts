import { describe, expect, it } from 'vitest';
import {
  breath,
  isMelody,
  nextTwinkle,
  TWINKLE_MAX,
  twinkleIndex,
  twinklePush,
} from '../src/ui/tree-view';

describe('breath', () => {
  it('stays within 0..1', () => {
    for (let time = 0; time <= 20; time += 0.25) {
      const value = breath(time, 5, 1);
      expect(value).toBeGreaterThanOrEqual(0);
      expect(value).toBeLessThanOrEqual(1);
    }
  });

  it('goes from the middle to the top and back over one breath', () => {
    expect(breath(0, 4, 0)).toBe(0.5);
    expect(breath(1, 4, 0)).toBeCloseTo(1, 9);
  });
});

describe('nextTwinkle', () => {
  it('adds a push, decays with time, caps at the max and ignores negative time', () => {
    expect(nextTwinkle(0, 0.5, 0)).toBe(0.5);
    expect(nextTwinkle(1, 0, 10)).toBeLessThan(0.001);
    expect(nextTwinkle(0.9, 0.9, 0)).toBe(TWINKLE_MAX);
    expect(nextTwinkle(0.5, 0, -1)).toBe(0.5);
  });
});

describe('twinklePush', () => {
  it('gives full push at velocity 127 and 0.45 at 0', () => {
    expect(twinklePush(127)).toBe(1);
    expect(twinklePush(0)).toBe(0.45);
    expect(twinklePush(64)).toBeGreaterThan(0.45);
    expect(twinklePush(64)).toBeLessThan(1);
  });
});

describe('isMelody', () => {
  it('is true for lead and lead2 and false for other roles', () => {
    expect(isMelody('lead')).toBe(true);
    expect(isMelody('lead2')).toBe(true);
    expect(isMelody('bass')).toBe(false);
    expect(isMelody('pad')).toBe(false);
    expect(isMelody('drums')).toBe(false);
  });
});

describe('twinkleIndex', () => {
  it('picks an integer light in 0..count-1 for every pitch', () => {
    for (let pitch = 0; pitch <= 127; pitch += 1) {
      const index = twinkleIndex(pitch, 34);
      expect(Number.isInteger(index)).toBe(true);
      expect(index).toBeGreaterThanOrEqual(0);
      expect(index).toBeLessThanOrEqual(33);
    }
  });

  it('lands neighbouring pitches on different lights', () => {
    expect(twinkleIndex(60, 34)).not.toBe(twinkleIndex(61, 34));
  });

  it('gives 0 when there are no lights', () => {
    expect(twinkleIndex(60, 0)).toBe(0);
  });
});
