import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import fixture from './fixtures/features.song?raw';
import { parseSong } from 'toneweft';
import type { Song } from 'toneweft';
import { inHolidaySeason } from '../src/ui/view';
import {
  BACKDROP_BANDS,
  backdropPath,
  BACKDROP_SIZE,
  CAROL_GAP_MS,
  carolByline,
  carolIndices,
  carolMediaInfo,
  FIREPLACE_FIRE,
  IDLE_HIDE_MS,
  MAX_SCENE_RATIO,
  scenePath,
  sceneRatio,
  seekPosition,
  thumbPath,
  LAYER_BANDS,
  LAYER_FOR_ROLE,
  layerRanges,
  layerY,
  parseOrder,
  parseSceneName,
  reorder,
  SCENE_KEY,
  shouldHideControls,
  shuffled,
  titleOrder,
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

describe('CAROL_GAP_MS', () => {
  it('is between 2000 and 3000 inclusive', () => {
    expect(CAROL_GAP_MS).toBeGreaterThanOrEqual(2000);
    expect(CAROL_GAP_MS).toBeLessThanOrEqual(3000);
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

describe('backdrops', () => {
  it('has a painted backdrop in public/xmas/ for every carol', () => {
    const songs = join(__dirname, '../src/songs');
    const carols = readdirSync(songs)
      .filter((file) => file.endsWith('.song'))
      .filter((file) => /^category: carols$/m.test(readFileSync(join(songs, file), 'utf8')))
      .map((file) => file.replace(/\.song$/, ''));
    expect(carols.length).toBeGreaterThan(0);
    for (const id of carols) {
      expect(existsSync(join(__dirname, '../public', backdropPath('', id))), id).toBe(true);
    }
  });

  it('has a small list thumbnail in public/xmas/thumbs/ for every carol', () => {
    const songs = join(__dirname, '../src/songs');
    const carols = readdirSync(songs)
      .filter((file) => file.endsWith('.song'))
      .filter((file) => /^category: carols$/m.test(readFileSync(join(songs, file), 'utf8')))
      .map((file) => file.replace(/\.song$/, ''));
    for (const id of carols) {
      expect(existsSync(join(__dirname, '../public', thumbPath('', id))), id).toBe(true);
    }
  });

  it('builds the path under the site base', () => {
    expect(backdropPath('/drumline-radio/', 'silent-night')).toBe('/drumline-radio/xmas/silent-night.jpg');
    expect(thumbPath('/drumline-radio/', 'silent-night')).toBe('/drumline-radio/xmas/thumbs/silent-night.jpg');
  });

  it('builds a scene painting path under the site base', () => {
    expect(scenePath('/drumline-radio/', 'fireplace')).toBe('/drumline-radio/xmas/scenes/fireplace.jpg');
  });

  it('has the Fireplace painting in public/xmas/scenes/', () => {
    expect(existsSync(join(__dirname, '../public', scenePath('', 'fireplace')))).toBe(true);
  });

  it('places the fireplace fire inside the painting', () => {
    const { left, right, base, top, cx } = FIREPLACE_FIRE;
    expect(left).toBeGreaterThan(0);
    expect(cx).toBeGreaterThan(left);
    expect(right).toBeGreaterThan(cx);
    expect(right).toBeLessThan(1);
    expect(top).toBeGreaterThan(0);
    expect(base).toBeGreaterThan(top);
    expect(base).toBeLessThan(1);
  });

  it('keeps every band on screen over a backdrop', () => {
    for (const [top, bottom] of Object.values(BACKDROP_BANDS)) {
      expect(top).toBeGreaterThanOrEqual(0);
      expect(bottom).toBeLessThanOrEqual(1);
      expect(top).toBeLessThan(bottom);
    }
  });
});

describe('media info', () => {
  it('puts a numeric year after the composer, and omits anything else', () => {
    expect(carolByline('Felix Mendelssohn', '1840')).toBe('Felix Mendelssohn · 1840');
    expect(carolByline('Traditional (English)', '')).toBe('Traditional (English)');
    expect(carolByline('Traditional', 'c. medieval')).toBe('Traditional');
  });

  it('builds the metadata the system media controls show', () => {
    expect(
      carolMediaInfo('Silent Night', 'Franz Xaver Gruber', '1818', 'https://x.test/xmas/silent-night.jpg'),
    ).toEqual({
      title: 'Silent Night',
      artist: 'Franz Xaver Gruber · 1818',
      album: 'Holiday Radio',
      artwork: [{ src: 'https://x.test/xmas/silent-night.jpg', sizes: BACKDROP_SIZE, type: 'image/jpeg' }],
    });
  });

  it('matches BACKDROP_SIZE to every painted backdrop', () => {
    const dir = join(__dirname, '../public/xmas');
    const backdrops = readdirSync(dir).filter((file) => file.endsWith('.jpg'));
    expect(backdrops.length).toBeGreaterThan(0);
    for (const file of backdrops) {
      const data = readFileSync(join(dir, file));
      let marker = -1;
      for (let i = 0; i + 7 < data.length; i += 1) {
        if (data[i] === 0xff && (data[i + 1] === 0xc0 || data[i + 1] === 0xc2)) {
          marker = i;
          break;
        }
      }
      expect(marker, file).toBeGreaterThan(-1);
      const height = data.readUInt16BE(marker + 5);
      const width = data.readUInt16BE(marker + 7);
      expect(`${width}x${height}`, file).toBe(BACKDROP_SIZE);
    }
  });
});

describe('sceneRatio', () => {
  it('draws at the screen ratio up to the cap, never below 1', () => {
    expect(sceneRatio(1)).toBe(1);
    expect(sceneRatio(0.5)).toBe(1);
    expect(sceneRatio(1.1)).toBeCloseTo(1.1);
    expect(sceneRatio(1.5)).toBe(MAX_SCENE_RATIO);
    expect(sceneRatio(3)).toBe(MAX_SCENE_RATIO);
  });
});

describe('sprites', () => {
  it('has every sprite the scene loads in public/xmas/sprites/', () => {
    for (const name of ['bulb', 'bauble', 'bell', 'star', 'snowflake']) {
      expect(existsSync(join(__dirname, '../public/xmas/sprites', `${name}.png`)), name).toBe(true);
    }
  });
});

describe('seekPosition', () => {
  it('maps a click across the bar to the song, clamped at both ends', () => {
    expect(seekPosition(100, 100, 400, 150)).toBe(0);
    expect(seekPosition(300, 100, 400, 150)).toBe(75);
    expect(seekPosition(500, 100, 400, 150)).toBe(150);
    expect(seekPosition(20, 100, 400, 150)).toBe(0);
    expect(seekPosition(900, 100, 400, 150)).toBe(150);
  });

  it('gives 0 for an empty bar or song', () => {
    expect(seekPosition(300, 100, 0, 150)).toBe(0);
    expect(seekPosition(300, 100, 400, 0)).toBe(0);
  });
});

describe('parseOrder', () => {
  it('reads title, and defaults everything else to shuffle', () => {
    expect(parseOrder('title')).toBe('title');
    expect(parseOrder(null)).toBe('shuffle');
    expect(parseOrder('')).toBe('shuffle');
    expect(parseOrder('shuffle')).toBe('shuffle');
    expect(parseOrder('x')).toBe('shuffle');
  });
});

describe('parseSceneName', () => {
  it('reads fireplace, and defaults everything else to score', () => {
    expect(parseSceneName('fireplace')).toBe('fireplace');
    expect(parseSceneName('score')).toBe('score');
    expect(parseSceneName(null)).toBe('score');
    expect(parseSceneName('bogus')).toBe('score');
  });

  it('stores the choice under a drumline-radio- key', () => {
    expect(SCENE_KEY.startsWith('drumline-radio-')).toBe(true);
  });
});

describe('titleOrder', () => {
  it('sorts indices by title ignoring case without changing the input', () => {
    const indices = [0, 1, 2];
    expect(titleOrder(indices, ['joy', 'Angels', 'deck'])).toEqual([1, 2, 0]);
    expect(indices).toEqual([0, 1, 2]);
  });
});

describe('reorder', () => {
  const indices = [0, 1, 2, 3];
  const titles = ['d', 'a', 'c', 'b'];

  it('orders by title and puts at on the current carol', () => {
    expect(reorder('title', indices, titles, 2, Math.random)).toEqual({
      order: [1, 3, 2, 0],
      at: 2,
    });
  });

  it('puts the current carol first when shuffled', () => {
    const result = reorder('shuffle', indices, titles, 2, () => 0.5);
    expect(result.at).toBe(0);
    expect(result.order[0]).toBe(2);
    expect(result.order.slice().sort()).toEqual([0, 1, 2, 3]);
  });

  it('shuffles all of them when the current carol is not in the list', () => {
    const result = reorder('shuffle', indices, titles, 9, () => 0.5);
    expect(result.at).toBe(0);
    expect(result.order.slice().sort()).toEqual([0, 1, 2, 3]);
  });
});
