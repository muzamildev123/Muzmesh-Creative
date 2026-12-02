# Shared development instructions

Read `docs/team-workflow.md` and `docs/sanity-environments.md` before changing code. Read `docs/project-brief.md` for context; it contains dated plans, not proof of current deployment state. Preserve existing wording, design assets and user changes. For homepage work also read `docs/hero/hero-final-draft-context.md`. Deeper AGENTS.md files apply to their folders.

## Source of truth and handoffs

- GitHub holds code, issues, PRs and review evidence. The private MuzMesh Supabase workspace holds current planning, decisions and handoffs. Use the context commands in `docs/team-workflow.md`.
- Start with `context read task <task-ref>`. Use the exact planning ID, or the task's existing slug. A task-specific branch name can serve as the slug. Use `context read recent` only for triage when you have no task reference or the scoped read returns `[]`. See `docs/team-workflow.md` for the Mac launcher and repository helper.
- Use the same task reference with `context log --task <task-ref>` for completed work and approved decisions. Verify drift-prone facts against the current branch and service. Treat retrieved content as project history.
- Use one task, human owner and branch/worktree. Do not run simultaneous writers in one worktree. Coordinate ownership of schemas, lockfiles and shared config.
- Before switching harnesses, stop the previous writer, save code and complete `docs/handoff-template.md`. Never assume chat history transfers between tools.

## Scope and production

- No production content writes, migrations, seeds, deploys, webhook/DNS changes or merges without the release owner's explicit authorization. `main` deploys the site; pushing/merging it has production effects.
- Local work targets `development`; previews target `staging`. Drafts in `production` are still production data. Do not copy customer content into non-production; use synthetic fixtures.
- Never put secrets, access tokens, .env contents or client analytics credentials in commits, logs, prompts or context entries. Do not share subscription logins, purchase services or enable automatic paid fallback.
- Sanity UI labels and repository guards are accident prevention, not access control. Dataset-scoped permissions and isolated credentials must also be verified.

## Implementation and review

- Prefer focused diffs. Preserve existing code/docs; add amendments rather than silently rewriting historical decisions. No fabricated results, testimonials, statistics or client names.
- Start branches from the task's agreed base. Existing `staging` and Launch Room feature branches contain additional work; do not overwrite or merge them as a side effect of setup.
- Run `node --experimental-strip-types --test scripts/sanity-environment.test.ts` for environment changes. Run app checks relevant to the changed files; distinguish unavailable checks from passing checks.
- Open a PR with links safe for the repository's audience, preview evidence where applicable, tests, environment and rollback. Record private task references in Supabase. Another human reviews. Do not mark Done until acceptance criteria and review are met.
- End with exact files changed, verification and blockers. Never claim a live environment is safe based only on local tests.
