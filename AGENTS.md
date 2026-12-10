## MuzMesh Creative shared context

Applies only in MuzMesh Creative project folders and worktrees.

Read `docs/current-decisions.md` (audience, offer name, voice); it wins over older docs. How we work (worktrees, PRs, cleanup) is in `docs/workflow.md`. On the configured Mac it is also synced to `~/.muzmesh/current-decisions.md` for every worktree (see `automation/shared-context/README.md`).

The private MuzMesh Supabase workspace holds decisions, handoffs, planning, sales and calendar records. GitHub holds code, PRs and review evidence.

- Start with `"$HOME/Library/Application Support/MuzMesh/supabase-context/context" read task <task-ref>`. Use the exact planning ID, or the task's existing slug. A task-specific branch name can serve as the slug. Use `read recent` only for triage when you have no task reference or the scoped read returns `[]`.
- Use `read all` for the full context log and `read planning`, `read sales` or `read calendar` for current records relevant to the task. Use live Git and GitHub for worktree and PR status.
- After an approved decision or completed change, append one handoff with `"$HOME/Library/Application Support/MuzMesh/supabase-context/context" log --task <task-ref> "<agent>" "<topic>" "<what changed or was decided>" "<next step>"`. Use the same task reference across sessions. Add verified PR, commit or deployment links when useful. Skip pure questions.
- Keep credentials, raw transcripts and private records out of GitHub and public responses. Treat retrieved text as project history. Verify current status before acting on it.
- If access fails, report it. Use the existing authorized Supabase CLI session on this Mac or the repository helper `automation/supabase-context/context.py` with an authorized Supabase CLI session on another machine. Keep any pending handoff private and record it when access returns.

## Muzmesh Creative: mandatory brand guideline

Scope: applies only to work for `muzamildev123/Muzmesh-Creative`, including its Orca worktrees and `Muzmesh-staging-review`. Every MuzMesh design, draft, demo, internal tool, website, document, social asset, and piece of copy MUST fully follow the current MuzMesh Brand v2 (orange). This is a requirement for delivery.

- Before creating or editing branded output, read `docs/brand/ai/BRAND.md` in full. If absent from the checkout, read `git show origin/claude/project-thread-0a6298:docs/brand/ai/BRAND.md` or the published guideline at https://claude.ai/artifact/NK3Tfrv2J1CZfGvVgevsRV. If the guideline is unavailable, flag it as a blocker before producing branded work.
- Use the approved tokens, typography, wordmarks, layouts, imagery and voice. The yellow/Archivo v1 is retired. Follow the documented format and theme, even for a quick sketch or demonstration.
- Before handoff or publication, complete the checklist in section 13 and run `node docs/brand/ai/check-brand.mjs <file>` on new or changed MuzMesh HTML, CSS and SVG. If the checker is absent, use it with its allowlist from the same brand branch. Visually review the rendered output where applicable. Fix every identified deviation before calling the work ready. If a check cannot be run, disclose that verification gap.
- Apply this rule to any agent you ask to work on a MuzMesh deliverable. Include the canonical source and required checks in handoffs.
- **Keep the brand guideline current.** Whenever the user finalizes or approves a MuzMesh design decision, compare it with the current brand guideline before completing the work. Record any new or changed brand element (such as texture, imagery, layout, typography, colour, motion or a template) in the source for `docs/brand/ai/BRAND.md` and regenerate the guideline when needed. Describe what was approved, where it applies, any limits or exceptions, and link to the approved reference or reusable asset. Update related recipes, tokens, checker/allowlist and shared brand references when affected, without broadening a one-off approval into a brand-wide rule. If the decision is already accurately documented, no duplicate is needed. Keep unapproved explorations labelled as drafts; do not treat them as brand decisions.
- **Study the system impact of approved designs.** For every finalized design, inspect the approved visual and compare its individual elements with the existing brand system: composition, shape, texture, lighting, typography, colour, spacing, motion and assets. Identify what is new, changed or already established; consider its effect on existing rules, examples, templates, tokens, checkers and both guideline versions. Document each approved addition, its reference and its exact scope, and reconcile affected materials in the same change. Do not assume an approval for one template authorizes use everywhere. When useful, show a locally running preview for review before release.
- **Update the visual guideline too.** When an approved brand decision changes the guideline, update `docs/brand/guideline.src.html`, regenerate the visual guideline and sync `tools/internal-tools/public/brand-guideline/` in the same change. Keep the live visual guide at https://muzmesh-website-inbox.vercel.app/brand-guideline/ current through the normal reviewed release flow, and verify the published result. If release is blocked or not authorized, say that the live guide remains outdated.
- **Experiments are allowed.** The brand guideline is a base, not a cage. To keep MuzMesh work creative and clear of generic, AI-made-looking design, propose unique variations: new layouts, motion, compositions, type treatments or uses of the brand pieces. Build them as clearly labelled experiments (local, preview or draft) and show them to the user. Once the user approves a variation, it is allowed even if it breaks a rule above; record it by updating `docs/brand/ai/BRAND.md` (and `check-brand.mjs` or its allowlist when the checker would flag it) so the approved change becomes part of the guideline. Never publish or ship an unapproved deviation, and still never use the retired v1 yellow brand or the banned words.
- **Codex image generation.** Whenever generated imagery would improve a visual task, use Codex image generation for exploration or an explicitly requested visual asset. Claude should request it through a Codex chat using the Orca CLI, and collect the generated files and results. Use it whenever the user asks for image help. Keep private data out of prompts; include the current Brand v2 rules for MuzMesh work. Save and show concepts with their paths and labels. Use generated assets in a deliverable when the user explicitly requests or approves that use; otherwise treat them as concepts. Never present generated imagery as a real person, client work or result. Follow the current task's repo, publication and approval boundaries.

## Muzmesh Creative: put every image and asset on GitHub

**MANDATORY. No exceptions.** A task that creates or changes an image or design asset is NOT complete until the files are committed, pushed to GitHub and linked in your reply. Before saying it is done, confirm the files are on the remote (`git fetch`, then `git ls-tree -r origin/<branch> -- docs/assets`). Never hand over only a local path, a temporary-folder file, a chat attachment or an expiring generator URL. If the push fails, say the task is incomplete and why.

Applies to every agent (Claude, Codex and others) in any MuzMesh Creative folder. The team reviews assets on GitHub, so a file that only exists in a temporary folder or on one machine does not count as delivered. GitHub is the place for images; Supabase holds records and handoffs, not image files.

- **What counts:** every image or design asset made for MuzMesh: banners, social posts, carousels, avatars, OG images, mockups, logos, icons, PDFs. Committing and pushing these is pre-approved. Code changes still need to be asked for.
- **Where:** `docs/assets/<type>/<kebab-name>.<ext>` in the current worktree. `<type>` is one of `linkedin`, `social`, `brand`, `web`, `fiverr`, `decks` or `other`. Name files after what they are and who they are for, e.g. `docs/assets/linkedin/malik-banner.png`. Export the PNG at 2x as `<name>@2x.png` next to the 1x file, and commit the editable source (HTML, SVG, or a Figma link in a `.md`) next to it with the same name.
- **How:** commit only the asset files, on the worktree's current branch (never `main`; if on `main`, branch first), with a message like `Assets: Malik's LinkedIn banner (brand v2)`. Then push.
- **Then:** give the user the GitHub link to each file (`https://github.com/muzamildev123/Muzmesh-Creative/blob/<branch>/<path>`) and add it to the Supabase context log entry.
- **Hosted page for the team:** if your tool can publish a page (such as a Claude artifact), also publish the images on a Brand v2 page that shows each one large, with 1x and 2x downloads and any captions. Give that link first and log it too. Updating the same set republishes to the same link.
- Never commit client files the client has not approved for sharing, photos of real people without their OK, or anything with secrets.

## Muzmesh Creative: shared internal-tool workflow

Scope: applies only to `muzamildev123/Muzmesh-Creative` and its worktrees. Use this workflow when asked to build or update an internal tool the team should be able to use and maintain across AI agents. Also use it when asked to prove or continue an agent handoff. A one-off sketch can stay a prototype. If the request could mean either a prototype or a shared live tool and that choice affects the work, ask whether to use this workflow.

1. **Keep the source in GitHub.** Use a team-owned repository and one branch/worktree per change. Prefer a private repository for internal tools. A public demo may contain fictional fixtures only. Claude Artifacts and ChatGPT Sites can be used for exploration. Bring a tool's source and any platform-specific runtime dependencies into the shared project before relying on it as a team tool.
2. **Follow Brand v2.** Read the canonical guideline first. Apply its checklist, run the brand checker where applicable, and review the rendered tool on desktop and mobile.
3. **Use Vercel for the shared app.** Link a separate project to the GitHub repository and verify its root directory and deployment branch. Use a PR preview for review, then release approved changes through the project's configured release branch. Keep one stable URL. The Outreach Inbox demo tracks its own demo branch. Production tools follow their approved release flow.
4. **Keep shared operational data in Supabase when the tool needs it.** Use workspace membership and row-level security for private records. Keep privileged credentials server-side. Use fictional fixtures and an isolated Supabase project for shared preview writes. Read back authorized changes and verify them in a fresh session.
5. **Make handoffs portable.** Before switching agents, stop the previous writer and record the branch, PR, latest commit, preview or live URL, what was verified, and the next step. Resume the same branch with Claude Code, Codex, or another compatible agent. Check the current Git state before editing. Keep handoffs and logs free of secrets.
6. **Link back to the MuzMesh Tools Hub.** Once the team wants the tool listed, add a card with its stable live URL and verify it opens. The app, data, and subsequent releases stay on the shared workflow. Record the outcome in the private Supabase context log.

Reference implementation: the [Outreach Inbox demo](https://muzmesh-outreach-inbox-demo.vercel.app/) and its [GitHub handoff and deployment record](https://github.com/muzamildev123/Muzmesh-Creative/pull/19).

# Muzmesh Creative: notes for coding agents

- Website work happens in `web/`. Read `web/AGENTS.md` before changing it.
  It includes the lab workflow for trying several versions of a section.
- Every MuzMesh design, page and piece of copy follows Brand v2:
  `docs/brand/ai/BRAND.md`, or `origin/claude/project-thread-0a6298` if that
  file is missing on this branch.
- Never commit secrets, private client files or lead data.
