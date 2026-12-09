#!/usr/bin/env bash
# Runs when Orca removes a worktree. It cannot stop the removal in the app, so it
# says loudly what would be lost. A non-zero exit shows Orca's warning.
cd "$(git rev-parse --show-toplevel)" || exit 0
branch="$(git branch --show-current)"
problems=0

if [ -n "$(git status --porcelain)" ]; then
  echo "archive: UNCOMMITTED OR UNTRACKED FILES will be lost:"
  git status --porcelain | head -20
  problems=1
fi

if [ -n "$branch" ]; then
  ahead="$(git rev-list --count origin/main..HEAD 2>/dev/null || echo 0)"
  if [ "$ahead" != "0" ] && ! git merge-base --is-ancestor HEAD origin/main 2>/dev/null; then
    backup="$(git ls-remote origin "refs/backup/$branch" 2>/dev/null | cut -f1)"
    if [ "$backup" != "$(git rev-parse HEAD)" ]; then
      echo "archive: $ahead commit(s) on $branch are not in origin/main and not backed up. Push or open a PR first."
      problems=1
    else
      echo "archive: $ahead commit(s) on $branch are not in origin/main but are backed up at refs/backup/$branch"
    fi
  fi
fi
[ "$problems" = "0" ] && echo "archive: nothing to lose"
exit "$problems"
