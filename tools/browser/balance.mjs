// Runs Toneweft's balance check (node_modules/toneweft/tools/browser/balance.mjs) on a song in this
// library. The check itself lives only in Toneweft; this just finds the song by name.
//   npm run balance -- <song name or path> [style or all] [bars per section, default 8]
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { basename, resolve } from 'node:path';

const root = resolve(import.meta.dirname, '../..');
const [arg, ...rest] = process.argv.slice(2);
if (!arg) {
  console.log('usage: npm run balance -- <song name or path> [style or all] [bars per section]');
  process.exit(1);
}
const song = existsSync(arg) ? resolve(arg) : resolve(root, 'src/songs', `${basename(arg).replace(/\.song$/, '')}.song`);
if (!existsSync(song)) {
  console.error(`no song at ${song}`);
  process.exit(1);
}
const run = spawnSync(process.execPath, [resolve(root, 'node_modules/toneweft/bin/toneweft.mjs'), 'balance', song, ...rest], { stdio: 'inherit' });
process.exit(run.status ?? 1);
