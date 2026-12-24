// The generators are deterministic, so a recipe edit that was not regenerated (or a hand edit to a
// generated file) fails here. Hand-written songs have no generator and are not checked.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

const SCRIPT = [
  'tools/arranger/songs.mjs',
  'tools/arranger/last-stop.mjs',
  'tools/arranger/ivory-and-ash.mjs',
  'tools/arranger/club.mjs',
  'tools/arranger/nocturne.mjs',
  'tools/arranger/fur-elise.mjs',
  'tools/arranger/greensleeves.mjs',
  'tools/arranger/o-come-all-ye-faithful.mjs',
  'tools/arranger/we-wish-you.mjs',
  'tools/arranger/jingle-bells.mjs',
  'tools/arranger/silent-night.mjs',
  'tools/arranger/deck-the-halls.mjs',
  'tools/arranger/god-rest-ye.mjs',
  'tools/arranger/hark-the-herald.mjs',
  'tools/arranger/in-the-bleak-midwinter.mjs',
  'tools/arranger/good-king-wenceslas.mjs',
  'tools/arranger/joy-to-the-world.mjs',
  'tools/arranger/o-christmas-tree.mjs',
  'tools/arranger/angels-we-have-heard-on-high.mjs',
  'tools/arranger/the-holly-and-the-ivy.mjs',
  'tools/arranger/the-first-noel.mjs',
  'tools/arranger/o-holy-night.mjs',
  'tools/arranger/o-come-o-come-emmanuel.mjs',
  'tools/arranger/o-little-town-of-bethlehem.mjs',
  'tools/arranger/away-in-a-manger.mjs',
  'tools/arranger/carol-of-the-bells.mjs',
  'tools/arranger/what-child-is-this.mjs',
  'tools/arranger/ding-dong-merrily.mjs',
  'tools/arranger/i-saw-three-ships.mjs',
  'tools/arranger/auld-lang-syne.mjs',
  'tools/arranger/mountain-king.mjs',
  'tools/arranger/swan-lake.mjs',
  'tools/arranger/night-shift.mjs',
  'tools/arranger/riverfront.mjs',
  'tools/arranger/fathom.mjs',
  'tools/arranger/save-point.mjs',
  'tools/arranger/moonlight.mjs',
  'tools/arranger/clair-de-lune.mjs',
  'tools/arranger/exit-sign.mjs',
  'tools/arranger/the-silent-keep.mjs',
  'tools/arranger/sunliner.mjs',
  'tools/arranger/confetti-cannon.mjs',
  'tools/arranger/velvet-freeway.mjs',
  'tools/arranger/night-bus-home.mjs',
  'tools/arranger/the-black-coach.mjs',
  'tools/arranger/the-gilded-hour.mjs',
  'tools/arranger/first-flight.mjs',
  'tools/arranger/long-division.mjs',
  'tools/arranger/margin-notes.mjs',
  'tools/arranger/reading-room.mjs',
  'tools/arranger/night-window.mjs',
  'tools/arranger/salt-road.mjs',
  'tools/arranger/glass-cannon.mjs',
  'tools/arranger/firelight-on-christmas-eve.mjs',
];

describe('the song generators', () => {
  for (const script of SCRIPT) {
    it(`${script} matches src/songs`, () => {
      const dir = mkdtempSync(join(tmpdir(), 'radio-drift-'));
      try {
        execFileSync(process.execPath, [script, dir], { cwd: root, stdio: 'pipe' });
        const files = readdirSync(dir).filter((file: string) => file.endsWith('.song'));
        expect(files.length).toBeGreaterThan(0);
        for (const file of files) {
          const generated = readFileSync(join(dir, file), 'utf8').replace(/\r\n/g, '\n');
          const committed = readFileSync(join(root, 'src/songs', file), 'utf8').replace(/\r\n/g, '\n');
          expect(generated, `${file} differs from src/songs: re-run ${script}`).toBe(committed);
        }
      } finally {
        rmSync(dir, { recursive: true, force: true });
      }
    });
  }
});
