import { describe, expect, it } from 'vitest';
import { STYLES } from 'toneweft';
import { LIBRARY } from '../src/music/library';
import { SONG_TRIMS, trimFor } from '../src/song-levels';

describe('song levels', () => {
  it('has a measured trim for every song in every style', () => {
    const missing: string[] = [];
    for (const entry of LIBRARY) {
      for (const style of STYLES) {
        if (SONG_TRIMS[entry.id]?.[style] === undefined) missing.push(`${entry.id} in ${style}`);
      }
    }
    // A new or rearranged song needs: npm run song-levels -- --songs <id> --write
    expect(missing).toEqual([]);
  });

  it('keeps every trim within the engine range', () => {
    for (const trims of Object.values(SONG_TRIMS)) {
      for (const db of Object.values(trims)) expect(Math.abs(db ?? 0)).toBeLessThanOrEqual(24);
    }
  });

  it('plays an unmeasured song at 0 dB', () => {
    expect(trimFor('no-such-song', 'studio')).toBe(0);
  });
});
