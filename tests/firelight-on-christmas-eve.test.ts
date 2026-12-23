import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { buildTimeline, parseChordMap, parseSong } from 'toneweft';
import { describe, expect, it } from 'vitest';

const text = readFileSync(join(__dirname, '../src/songs/firelight-on-christmas-eve.song'), 'utf8');
const parsed = parseSong(text);
if (!parsed.ok) throw new Error(parsed.errors.join('; '));
const song = parsed.song;
const chords = parseChordMap(text);
if (!chords) throw new Error('Firelight on Christmas Eve has no chord map');

describe('Firelight on Christmas Eve', () => {
  it('is an eight-minute original ambient waltz with no drums or game loop', () => {
    expect(song.meta).toMatchObject({
      title: 'Firelight on Christmas Eve',
      source: 'original',
      category: 'originals',
      style: 'ambient',
      key: 'Eb major',
      tempo: 54,
      time: [3, 4],
      loop: null,
    });
    expect(song.bars).toHaveLength(144);
    expect(buildTimeline(song).duration).toBeCloseTo(480, 6);
    expect(song.tracks.some((track) => track.role === 'drums')).toBe(false);
  });

  it('returns to the opening harmony and pad level at the repeat seam', () => {
    const opening = Array.from({ length: 8 }, (_, i) => chords.chordAt(i + 1));
    const closing = Array.from({ length: 8 }, (_, i) => chords.chordAt(i + 137));
    expect(closing).toEqual(opening);
    expect(chords.chordAt(144)).toBe('Bbsus2');
    expect(chords.chordAt(1)).toBe('Ebadd9');
    expect(text).toContain('vol@1-8=0.55..1 vol@137-144=1..0.55');
  });
});
