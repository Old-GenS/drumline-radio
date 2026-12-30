// Runs a Toneweft command on this library's songs, found by name:
//   npm run check:songs [-- --siblings <style>] [--detail]     every song, a line each
//   npm run check:songs -- <song> [--style <id|all>] [--detail]  one song in full, with what to fix
// The checks themselves are Toneweft's.
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { basename, resolve } from 'node:path';

const SONGS = resolve(import.meta.dirname, '../src/songs');
const [command, ...args] = process.argv.slice(2);
const named = args.length > 0 && !args[0].startsWith('-');
let target = SONGS;
if (named) {
  const arg = args.shift();
  target = existsSync(arg) ? resolve(arg) : resolve(SONGS, `${basename(arg, '.song')}.song`);
}
const toneweft = resolve(import.meta.dirname, '../node_modules/toneweft/bin/toneweft.mjs');
const run = spawnSync(process.execPath, [toneweft, command, target, ...args], { stdio: 'inherit' });
process.exit(run.status ?? 1);
