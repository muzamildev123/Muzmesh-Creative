# MuzMesh workflow

How work moves from idea to production so worktrees stay current, nothing is lost and nothing ships by accident. The decisions every agent must know are in `docs/current-decisions.md`; this file covers how we work. Roles and agent handoffs are in `docs/team-workflow.md`.

## Rules

1. **The worktree set is fixed.** Use only the worktrees already in the Orca sidebar (plus `Muzmesh-staging-review`). Do not create new ones, and do not run `git worktree add` or `orca worktree create` without the owner asking. `sync.py` lists any extra worktree under "Unexpected worktrees" in `~/.muzmesh/worktree-status.md`; remove it.
2. **One task, one branch, one PR, inside an existing worktree.** Pick the worktree for the work area, check it is clean and 0 behind main, then branch from `origin/main` (`git switch -c feature/<task> origin/main`). When the PR merges, switch back to a fresh branch from `origin/main`. Name branches `feature/`, `fix/` or `chore/<task>`.
3. **Never leave work only on this Mac.** Open a PR early, as a draft if needed. The backup job keeps a private copy under `refs/backup/<branch>`, which is a safety net and not a delivery.
4. **`main` carries everything an agent is told to read.** If an instruction file names a doc, script or brand file, it must exist on `main`.
5. **Merge `main` in, do not rebase shared branches.** `python3 ~/.muzmesh/sync.py --apply` does it for clean worktrees.
6. **Only a PR changes `main`.** Decisions go in `docs/current-decisions.md` through a PR.

## What runs for you

| Thing | What it does | Where |
|---|---|---|
| Worktree auto-sync | Orca automation, every 5 minutes. Copies `docs/current-decisions.md` from `origin/main` to `~/.muzmesh/`, which every worktree reads. Its runs show as skipped in Orca; that is expected. | `automation/shared-context/` |
| `sync.py --apply` | Run by that automation. Merges `origin/main` into every Orca worktree that is clean, not a release branch, idle and conflict-free. Writes a badge on each worktree's sidebar comment and `~/.muzmesh/worktree-status.md`. | `automation/shared-context/sync.py` |
| `orca.yaml` setup hook | On worktree creation: fetch, catch up with `origin/main` if clean, check the mandatory docs exist, refresh the shared decisions. | `scripts/orca/setup.sh` |
| `orca.yaml` archive hook | On removal: lists uncommitted files and commits that are not in `origin/main` and not backed up. It warns; the app still removes the worktree, so read it. | `scripts/orca/archive.sh` |
| Branch backup | Every 5 minutes, pushes each worktree branch to `refs/backup/<branch>`. These are not branches, so GitHub and Vercel ignore them. | `automation/backup/project-git-push.py` |
| Tools stack check | Read-only check of GitHub, the Vercel Hub and Supabase. | Orca automation |

Setting up a teammate's Mac: `docs/teammate-sync-setup.md`.

Orca asks each person to approve `orca.yaml` once on their machine.

## Lifecycle

1. **Start.** In the right existing worktree, branch from `origin/main`. Read `AGENTS.md` and `docs/current-decisions.md`. Read the Supabase context for the task (see `AGENTS.md`).
2. **Work.** Commit often. Brand work follows `docs/brand/ai/BRAND.md` and passes `node docs/brand/ai/check-brand.mjs`. Assets go to `docs/assets/<type>/`.
3. **Review.** Open the PR, add the PR to the worktree (`orca worktree set --pr <n>`), set status `in-review`. UI changes need a preview.
4. **Merge.** Merge the PR. GitHub deletes the branch automatically.
5. **Clean up.** Switch the worktree to a fresh branch from `origin/main` and delete the merged local branch. Keep the worktree itself. Run `python3 ~/.muzmesh/sync.py` to confirm every worktree is 0 behind and none is unexpected.
6. **Log.** Append a handoff to the Supabase context (see `AGENTS.md`).

## Weekly housekeeping (10 minutes)

- Read `~/.muzmesh/worktree-status.md`. A worktree that stays dirty or behind for more than a week is either unfinished work to commit or stale work to drop.
- `orca worktree ps`: switch worktrees whose PR has merged to a fresh branch from `origin/main`. Keep the worktrees.
- `git branch -r --merged origin/main` lists remote branches that are safe to delete.
- Triage branches with commits that are not on `main`: open a PR, or delete if it was squash-merged or abandoned.

## Retiring a tool or name

A decision line is not enough. When something is retired (Notion and Netlify were), do all of this in one PR and record it in `docs/current-decisions.md`:

1. Search the repo for the name and remove or rewrite every reference: docs, scripts, README files, config.
2. Search the files outside the repo that Orca automations run (stack check, backup, release scripts) and update them.
3. Check Vercel and Supabase settings, environment variables, domains and webhooks for it.
4. Verify the live sites and the stack check still pass.

## Vercel builds

Every pushed branch can start a Vercel preview build, and too many builds hit the rate limit. Keep branches off GitHub until they have a PR. Do not push scratch or backup branches. The backup job uses `refs/backup/*` for this reason.

## Known gaps

- `main` is not protected by a GitHub rule and the repository is on a plan that may not support one. Until it is, merge only through reviewed PRs.
- Auto-sync only runs while Orca is open, skips worktrees with uncommitted work, and does not cover `Muzmesh-staging-review`.
