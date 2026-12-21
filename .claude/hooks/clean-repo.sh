#!/bin/sh
# Stop hook: a session never ends with a dirty repo or unpushed commits.
# It sends Claude back to commit and push once; stop_hook_active stops a loop.
input=$(cat)
[ "$(printf '%s' "$input" | jq -r '.stop_hook_active // false')" = "true" ] && exit 0
cd "${CLAUDE_PROJECT_DIR:-.}" 2>/dev/null || exit 0
git rev-parse --git-dir >/dev/null 2>&1 || exit 0
dirty=$(git status --porcelain)
ahead=$(git rev-list --count '@{u}..HEAD' 2>/dev/null || echo 0)
if [ -n "$dirty" ] || [ "$ahead" != "0" ]; then
  jq -n --arg files "$dirty" --arg ahead "$ahead" '{
    decision: "block",
    reason: ("The repo is not clean (AGENTS.md: never leave it dirty). Uncommitted:\n" + $files + "\nUnpushed commits: " + $ahead + "\nRun npm test, then commit and push to main now. If tests fail, say so and leave nothing half-done.")
  }'
fi
exit 0
