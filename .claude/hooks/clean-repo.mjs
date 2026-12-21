// Stop hook: a session never ends with a dirty repo or unpushed commits.
// Node, not sh/jq, so it runs the same on macOS, Linux and Windows.
// It sends Claude back to commit and push once; stop_hook_active stops a loop.
import { execSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

let input = {};
try {
  input = JSON.parse(readFileSync(0, 'utf8') || '{}');
} catch {}
if (input.stop_hook_active) process.exit(0);

const cwd = process.env.CLAUDE_PROJECT_DIR || process.cwd();
const git = (args) => execSync(`git ${args}`, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();

let dirty = '';
let ahead = '0';
try {
  dirty = git('status --porcelain');
} catch {
  process.exit(0); // not a git repo
}
try {
  ahead = git('rev-list --count @{u}..HEAD');
} catch {}

if (dirty || ahead !== '0') {
  process.stdout.write(JSON.stringify({
    decision: 'block',
    reason:
      'The repo is not clean (AGENTS.md: never leave it dirty). Uncommitted:\n' +
      (dirty || '(none)') +
      '\nUnpushed commits: ' + ahead +
      '\nRun npm test, then commit and push to main now. If tests fail, say so and leave nothing half-done.',
  }));
}
