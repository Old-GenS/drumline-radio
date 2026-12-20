import { describe, expect, it } from 'vitest';
import {
  CANDLE_FLARE,
  candleFlare,
  edgeDepth,
  FROST_REACH,
  FROST_STAGES,
  frostReach,
  frostStage,
  MAX_FLAKES,
  snowShare,
  stageReach,
} from '../src/ui/window-view';

describe('frostReach', () => {
  it('creeps in from start to end over a carol, clamped at both ends', () => {
    expect(frostReach(0, 100)).toBe(FROST_REACH.start);
    expect(frostReach(100, 100)).toBe(FROST_REACH.end);
    expect(frostReach(50, 100)).toBeGreaterThan(FROST_REACH.start);
    expect(frostReach(50, 100)).toBeLessThan(FROST_REACH.end);
    expect(frostReach(10, 0)).toBe(FROST_REACH.start);
    expect(frostReach(200, 100)).toBe(FROST_REACH.end);
  });
});

describe('frostStage and stageReach', () => {
  it('round-trips every stage and covers the full reach', () => {
    expect(frostStage(FROST_REACH.start)).toBe(0);
    expect(frostStage(FROST_REACH.end)).toBe(FROST_STAGES);
    for (let k = 0; k <= FROST_STAGES; k += 1) {
      expect(frostStage(stageReach(k))).toBe(k);
    }
  });
});

describe('edgeDepth', () => {
  it('is 0 on an edge, 1 at the centre and higher away from corners', () => {
    expect(edgeDepth(0, 0.5)).toBe(0);
    expect(edgeDepth(0.5, 0.5)).toBe(1);
    expect(edgeDepth(0.05, 0.05)).toBeLessThan(edgeDepth(0.05, 0.5));
  });

  it('stays within 0..1 across the sash', () => {
    for (let i = 0; i <= 10; i += 1) {
      for (let j = 0; j <= 10; j += 1) {
        const depth = edgeDepth(i / 10, j / 10);
        expect(depth).toBeGreaterThanOrEqual(0);
        expect(depth).toBeLessThanOrEqual(1);
      }
    }
  });
});

describe('snowShare', () => {
  it('scales from just over half at silence to all flakes at loud', () => {
    expect(MAX_FLAKES).toBe(160);
    expect(snowShare(0)).toBe(0.55);
    expect(snowShare(2)).toBe(1);
    expect(snowShare(5)).toBe(1);
    expect(snowShare(1)).toBeGreaterThan(0.55);
    expect(snowShare(1)).toBeLessThan(1);
  });
});

describe('candleFlare', () => {
  it('takes a push, decays over time and stays within its cap', () => {
    expect(candleFlare(0, CANDLE_FLARE, 0)).toBe(CANDLE_FLARE);
    expect(candleFlare(0.5, 0, 10)).toBeLessThan(0.001);
    expect(candleFlare(0.5, 0.5, 0)).toBe(0.6);
  });
});
