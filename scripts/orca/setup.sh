#!/usr/bin/env bash
# Runs when Orca creates a worktree. Read-only apart from fetching and, when the
# worktree is clean and not on a release branch, catching it up with origin/main.
# It never pushes, stashes, forces or deletes anything.
set -u
cd "$(git rev-parse --show-toplevel)" || exit 0

git fetch origin --prune --quiet 2>/dev/null || echo "setup: could not fetch origin (offline?)"

branch="$(git branch --show-current)"
behind="$(git rev-list --count HEAD..origin/main 2>/dev/null || echo "?")"
echo "setup: branch ${branch:-detached HEAD} is ${behind} commit(s) behind origin/main"

if [ "${behind}" != "0" ] && [ "${behind}" != "?" ] && [ -n "$branch" ] \
   && [ "${branch#release/}" = "$branch" ] && [ -z "$(git status --porcelain)" ]; then
  if git merge --no-edit origin/main >/dev/null 2>&1; then
    echo "setup: merged origin/main"
  else
    git merge --abort 2>/dev/null
    echo "setup: origin/main conflicts with this branch; left it as it was"
  fi
fi

# Everything an agent is told to read must exist in the checkout.
missing=0
for f in AGENTS.md docs/current-decisions.md docs/workflow.md docs/brand/ai/BRAND.md docs/brand/ai/check-brand.mjs; do
  [ -f "$f" ] || { echo "setup: MISSING $f (this branch predates it; merge origin/main)"; missing=1; }
done

if [ -f "$HOME/.muzmesh/sync.py" ]; then
  python3 "$HOME/.muzmesh/sync.py" --quiet --no-badge >/dev/null 2>&1 \
    && echo "setup: shared decisions refreshed" || echo "setup: shared sync skipped"
else
  echo "setup: ~/.muzmesh/sync.py not installed; see automation/shared-context/README.md"
fi
exit 0
