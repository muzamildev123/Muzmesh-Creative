# Teammate setup: shared context auto-sync

The auto-sync runs on one Mac only. It never touches a teammate's machine, so each teammate installs it once. It keeps their worktrees on current `main` and gives their AI agents the same shared decisions (offer, voice, brand, rules) as everyone else. It takes about 5 minutes.

Background and flags: `automation/shared-context/README.md`. Team rules: `docs/workflow.md`.

**You need:** Orca installed and running, the repo checked out on `main`, and `python3` (macOS has it).

## 1. Get the script

```sh
cd <your Muzmesh-Creative checkout>
git checkout main && git pull
mkdir -p ~/.muzmesh
cp automation/shared-context/sync.py ~/.muzmesh/sync.py
pwd > ~/.muzmesh/repo-path
```

## 2. Test it

```sh
python3 ~/.muzmesh/sync.py --apply --dry-run
```

You should see a report of your worktrees and how far behind `main` each one is, and `~/.muzmesh/current-decisions.md` should now exist.

## 3. Let your agents read it

- **Claude Code:** add this line to `~/.claude/CLAUDE.md`: `@~/.muzmesh/current-decisions.md`
- **Codex:** add a line to `~/.codex/AGENTS.md` telling it to read `~/.muzmesh/current-decisions.md` before MuzMesh work.

## 4. Run it every 5 minutes

```sh
orca automations create --name "MuzMesh worktree auto-sync" --trigger "*/5 * * * *" \
  --provider codex --workspace "path:<your checkout>" --precheck-timeout 240 \
  --precheck '/usr/bin/python3 "$HOME/.muzmesh/sync.py" --apply >> "$HOME/.muzmesh/stdout.log" 2>&1; exit 1' \
  --prompt 'Run python3 ~/.muzmesh/sync.py --apply --dry-run once and report the results.'
```

Orca shows each run as "skipped". That is expected: no agent starts and no tokens are used.

Do not use cron or a LaunchAgent. macOS blocks them from reading `~/Documents`.

## What it does and does not do

- It merges `origin/main` into worktrees that are clean, idle for 10+ minutes and conflict-free. It skips the rest and says why in `~/.muzmesh/worktree-status.md`.
- It never pushes, stashes, forces or deletes.
- It only runs while Orca is open and the Mac is on.
- It does not touch local branches that are not in an Orca worktree.
- Vercel limits do not affect it. It only needs GitHub.

## Working habits

- Start each branch from a fresh `origin/main`, and merge `main` into long-lived branches often.
- Commit and push often. Uncommitted files are not backed up anywhere.
- Auto pull and push in your editor is fine, but it does not merge `main` into your branch and does not replace this sync.
- Put decisions in `docs/current-decisions.md` through a PR, not in chat memory.
- Put every image or design asset on GitHub under `docs/assets/<type>/` (see `AGENTS.md`).
- Ask for Supabase access so your agents can read and log handoffs.
