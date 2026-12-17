// Carol melody check: every carol's tune must still contain the phrases in tests/fixtures/carol-melodies.json.
//
// The fixture pins each carol's melody, taken from its verified source:
// - the six carols added in the carol push: the transcriptions in .handoff/plan.md (carol-of-the-bells
//   from the Leontovych SATB score), see docs;
// - the thirteen rebuilt carols: their melody from the pre-rebuild recipes (git 2477e33).
// Notes are compared by name, without octaves, with repeated pitches collapsed (ties and repeated
// attacks read the same), and a phrase may sit on any track (a tune can move between instruments
// between verses, as Jingle Bells' flute and xylophone verses do). A deliberate change to a tune
// means updating its phrases here in the same commit.
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const root = join(__dirname, '..');
const songsDir = join(root, 'src/songs');

interface MelodyPhrase {
  notes: string;
  /** The tracks that carry this phrase in the pinned arrangement. */
  tracks: string[];
}

interface Melody {
  reference: string;
  phrases: MelodyPhrase[];
}

const fixture = JSON.parse(readFileSync(join(__dirname, 'fixtures/carol-melodies.json'), 'utf8')) as Record<string, Melody>;

/** Consecutive equal pitches read the same, so a tie and its re-spelling match. */
function collapse(seq: string[]): string[] {
  const out: string[] = [];
  for (const pitch of seq) if (out[out.length - 1] !== pitch) out.push(pitch);
  return out;
}

/** Each track's pitch names in order, octaves dropped. */
function trackPitches(text: string): Map<string, string[]> {
  const tracks = new Map<string, string[]>();
  let current: string[] | null = null;
  for (const line of text.split('\n')) {
    const head = /^track (\S+) /.exec(line);
    if (head) {
      current = [];
      tracks.set(head[1], current);
      continue;
    }
    if (!current || !line.startsWith('|')) continue;
    for (const match of line.matchAll(/([A-G][#b]?)-?\d/g)) current.push(match[1]);
  }
  for (const [name, seq] of tracks) tracks.set(name, collapse(seq));
  return tracks;
}

function contains(hay: string[], needle: string[]): boolean {
  if (needle.length === 0) return true;
  for (let i = 0; i + needle.length <= hay.length; i += 1) {
    let ok = true;
    for (let j = 0; j < needle.length; j += 1) if (hay[i + j] !== needle[j]) { ok = false; break; }
    if (ok) return true;
  }
  return false;
}

const carolIds = readdirSync(songsDir)
  .filter((file) => file.endsWith('.song'))
  .filter((file) => /^category: carols$/m.test(readFileSync(join(songsDir, file), 'utf8')))
  .map((file) => file.replace(/\.song$/, ''))
  .sort();

describe('carol melodies', () => {
  it('has a pinned melody for every carol', () => {
    expect(carolIds.length).toBeGreaterThan(0);
    expect(carolIds.filter((id) => fixture[id] === undefined)).toEqual([]);
  });

  it('keeps every carol melody true to its verified source', () => {
    for (const id of carolIds) {
      const entry = fixture[id];
      const tracks = trackPitches(readFileSync(join(songsDir, `${id}.song`), 'utf8'));
      for (const phrase of entry.phrases) {
        const want = collapse(phrase.notes.split(' '));
        for (const track of phrase.tracks) {
          const seq = tracks.get(track);
          expect(seq, `${id}: the melody track '${track}' is gone`).toBeDefined();
          expect(
            contains(seq ?? [], want),
            `${id}: '${track}' no longer carries the pinned melody (${entry.reference}): ${phrase.notes.slice(0, 80)}`,
          ).toBe(true);
        }
      }
    }
  });

  it('has no stale entries', () => {
    expect(Object.keys(fixture).filter((id) => !carolIds.includes(id))).toEqual([]);
  });
});
