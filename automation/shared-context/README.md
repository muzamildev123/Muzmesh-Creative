# Shared context sync

Why: Claude memory is stored per worktree path, and branches go stale. A decision made in one worktree (audience, offer name, voice) was invisible in the others.

How it works
1. `docs/current-decisions.md` on `main` is the single source of truth. Change a decision by PR.
2. `sync.py` runs every five minutes (LaunchAgent `com.muzmesh.shared-context-sync`). It fetches, copies that file from `origin/main` to `~/.muzmesh/current-decisions.md`, and writes `~/.muzmesh/worktree-status.md`.
3. The global `~/.claude/CLAUDE.md` imports `~/.muzmesh/current-decisions.md`, and `~/.codex/AGENTS.md` tells Codex to read it. Every worktree sees it, on any branch.
4. **Sidebar badge.** The same run sets the first line of each Orca worktree's comment to `[sync] behind main: N` or `[sync] up to date with main`. Anything else in the comment is kept. Orca must be running; otherwise badges are skipped.

Catching worktrees up

```sh
python3 ~/.muzmesh/sync.py --apply --dry-run   # preview
python3 ~/.muzmesh/sync.py --apply             # merge origin/main into safe worktrees
```

`--apply` merges `origin/main` only into a worktree that is a branch (not detached), not `release/*`, has no tracked or untracked changes, has had no Orca activity in the last 10 minutes, and merges without conflict. The `main` worktree is fast-forwarded only. Everything else is skipped and the report says why. It never pushes, stashes, forces or deletes. What it merged is logged in `~/.muzmesh/sync.log`. The scheduled job does not use `--apply`; run it by hand.

Other flags: `--no-badge`, `--quiet`, `--repo PATH`.

Install on another Mac: copy `sync.py` to `~/.muzmesh/`, write the checkout path into `~/.muzmesh/repo-path`, load the plist.

When you make a decision in chat: add it to `docs/current-decisions.md` in a PR and log it with `context log`. Do not rely on Claude memory alone.
