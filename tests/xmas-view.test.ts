import { describe, expect, it } from 'vitest';
import fixture from './fixtures/features.song?raw';
import { parseSong } from 'toneweft';
import type { Song } from 'toneweft';
import { inHolidaySeason } from '../src/ui/view';
import {
  carolIndices,
  IDLE_HIDE_MS,
  LAYER_BANDS,
  LAYER_FOR_ROLE,
  layerRanges,
  layerY,
  shouldHideControls,
  shuffled,
} from '../src/ui/xmas-view';

function song(): Song {
  const result = parseSong(fixture);
  if (!result.ok) throw new Error(result.errors.join('; '));
  return result.song;
}

function counter(values: number[]): () => number {
  let i = 0;
  return () => values[i++ % values.length];
}

describe('carolIndices', () => {
  it('keeps only carols, in order', () => {
    expect(carolIndices(['classics', 'carols', 'originals', 'carols'])).toEqual([1, 3]);
    expect(carolIndices([])).toEqual([]);
  });
});

describe('shuffled', () => {
  it('returns every item once without changing the input', () => {
    const items = [1, 2, 3, 4, 5];
    const order = shuffled(items, counter([0.9, 0.1, 0.5, 0.3]));
    expect(order.slice().sort()).toEqual(items);
    expect(items).toEqual([1, 2, 3, 4, 5]);
  });

  it('never starts a new round with the song that just ended', () => {
    for (const roll of [0, 0.2, 0.5, 0.99]) {
      expect(shuffled([1, 2, 3], () => roll, 3)[0]).not.toBe(3);
      expect(shuffled([1, 2, 3], () => roll, 1)[0]).not.toBe(1);
    }
  });

  it('copes with one item or none', () => {
    expect(shuffled([7], Math.random, 7)).toEqual([7]);
    expect(shuffled([], Math.random)).toEqual([]);
  });
});

describe('layers', () => {
  it('gives every role a layer with a band on screen', () => {
    for (const layer of Object.values(LAYER_FOR_ROLE)) {
      const [top, bottom] = LAYER_BANDS[layer];
      expect(top).toBeGreaterThanOrEqual(0);
      expect(bottom).toBeLessThanOrEqual(1);
      expect(top).toBeLessThan(bottom);
    }
  });

  it('pads each layer range around the pitches its tracks play', () => {
    const parsed = song();
    const ranges = layerRanges(parsed);
    for (const track of parsed.tracks) {
      const range = ranges[LAYER_FOR_ROLE[track.role]];
      for (const note of track.notes) {
        for (const pitch of note.pitches) {
          expect(range).toBeDefined();
          expect(pitch).toBeGreaterThan(range!.low);
          expect(pitch).toBeLessThan(range!.high);
        }
      }
    }
  });

  it('draws high pitches higher, inside the band, and the middle without a range', () => {
    const range = { low: 60, high: 72 };
    const [top, bottom] = LAYER_BANDS.lights;
    expect(layerY('lights', range, 72)).toBeCloseTo(top);
    expect(layerY('lights', range, 60)).toBeCloseTo(bottom);
    expect(layerY('lights', range, 66)).toBeLessThan(layerY('lights', range, 64));
    expect(layerY('lights', range, 90)).toBeCloseTo(top);
    expect(layerY('lights', undefined, 60)).toBeCloseTo((top + bottom) / 2);
  });
});

describe('shouldHideControls', () => {
  it('hides only while playing, after the idle time', () => {
    expect(shouldHideControls(IDLE_HIDE_MS, true)).toBe(true);
    expect(shouldHideControls(IDLE_HIDE_MS - 1, true)).toBe(false);
    expect(shouldHideControls(IDLE_HIDE_MS * 10, false)).toBe(false);
  });
});

describe('inHolidaySeason', () => {
  it('runs from December 1 to January 6', () => {
    expect(inHolidaySeason(new Date(2026, 10, 30))).toBe(false);
    expect(inHolidaySeason(new Date(2026, 11, 1))).toBe(true);
    expect(inHolidaySeason(new Date(2026, 11, 31))).toBe(true);
    expect(inHolidaySeason(new Date(2027, 0, 6))).toBe(true);
    expect(inHolidaySeason(new Date(2027, 0, 7))).toBe(false);
    expect(inHolidaySeason(new Date(2027, 6, 4))).toBe(false);
  });
});
