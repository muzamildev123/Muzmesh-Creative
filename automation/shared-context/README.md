# Shared context sync

Why: Claude memory is stored per worktree path, and branches go stale. A decision made in one worktree (audience, offer name, voice) was invisible in the others.

How it works
1. `docs/current-decisions.md` on `main` is the single source of truth. Change a decision by PR.
2. `sync.py --apply` runs every five minutes from the Orca automation **MuzMesh worktree auto-sync**. It fetches, copies that file from `origin/main` to `~/.muzmesh/current-decisions.md`, merges `origin/main` into safe worktrees, and writes `~/.muzmesh/worktree-status.md`. Orca must be running.
3. The global `~/.claude/CLAUDE.md` imports `~/.muzmesh/current-decisions.md`, and `~/.codex/AGENTS.md` tells Codex to read it. Every worktree sees it, on any branch.
4. **Sidebar badge.** The same run sets the first line of each Orca worktree's comment to `[sync] behind main: N` or `[sync] up to date with main`. Anything else in the comment is kept.

Catching worktrees up happens automatically. To run it by hand:

```sh
python3 ~/.muzmesh/sync.py --apply --dry-run   # preview
python3 ~/.muzmesh/sync.py --apply             # merge origin/main into safe worktrees
```

`--apply` merges `origin/main` only into a worktree that is a branch (not detached), not `release/*`, has no tracked or untracked changes, has had no Orca activity in the last 10 minutes, and merges without conflict. The `main` worktree is fast-forwarded only. Everything else is skipped and the report says why. It never pushes, stashes, forces or deletes. What it merged is logged in `~/.muzmesh/sync.log`. Output of scheduled runs is in `~/.muzmesh/stdout.log`.

Other flags: `--no-badge`, `--quiet`, `--repo PATH`.

## Install on another Mac

1. Copy `sync.py` to `~/.muzmesh/` and write the checkout path into `~/.muzmesh/repo-path`.
2. Create the schedule, replacing `<checkout>` with that path:

```sh
orca automations create --name "MuzMesh worktree auto-sync" --trigger "*/5 * * * *" \
  --provider codex --workspace "path:<checkout>" --precheck-timeout 240 \
  --precheck '/usr/bin/python3 "$HOME/.muzmesh/sync.py" --apply >> "$HOME/.muzmesh/stdout.log" 2>&1; exit 1' \
  --prompt 'Run python3 ~/.muzmesh/sync.py --apply --dry-run once and report the results.'
```

The script runs as the precheck and always exits 1, so no agent starts and no tokens are used. Orca shows each run as skipped; that is expected.

Do not use a LaunchAgent or cron: macOS blocks them from reading `~/Documents` ("Operation not permitted").

When you make a decision in chat: add it to `docs/current-decisions.md` in a PR and log it with `context log`. Do not rely on Claude memory alone.
