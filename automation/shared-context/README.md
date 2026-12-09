# Shared context sync

Why: Claude memory is stored per worktree path, and branches go stale. A decision made in one worktree (audience, offer name, voice) was invisible in the others.

How it works
1. `docs/current-decisions.md` on `main` is the single source of truth. Change a decision by PR.
2. `sync.py` runs every five minutes (LaunchAgent `com.muzmesh.shared-context-sync`). It fetches, copies that file from `origin/main` to `~/.muzmesh/current-decisions.md`, and writes `~/.muzmesh/worktree-status.md` (which worktrees are behind main).
3. The global `~/.claude/CLAUDE.md` imports `~/.muzmesh/current-decisions.md`, and `~/.codex/AGENTS.md` tells Codex to read it. Every worktree sees it, on any branch.

It never edits a worktree, branch or memory. Install on another Mac: copy `sync.py` to `~/.muzmesh/`, write the checkout path into `~/.muzmesh/repo-path`, load the plist.

When you make a decision in chat: add it to `docs/current-decisions.md` in a PR and log it with `context log`. Do not rely on Claude memory alone.
