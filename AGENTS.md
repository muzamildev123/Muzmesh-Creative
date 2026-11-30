## Muzmesh Creative: mandatory brand guideline

Scope: applies only to work for `muzamildev123/Muzmesh-Creative`, including its Orca worktrees and `Muzmesh-staging-review`. Every MuzMesh design, draft, demo, internal tool, website, document, social asset, and piece of copy MUST fully follow the current MuzMesh Brand v2 (orange). This is a requirement for delivery.

- Before creating or editing branded output, read `docs/brand/ai/BRAND.md` in full. If absent from the checkout, read `git show origin/claude/project-thread-0a6298:docs/brand/ai/BRAND.md` or the published guideline at https://claude.ai/artifact/NK3Tfrv2J1CZfGvVgevsRV. If the guideline is unavailable, flag it as a blocker before producing branded work.
- Use the approved tokens, typography, wordmarks, layouts, imagery and voice. The yellow/Archivo v1 is retired. Follow the documented format and theme, even for a quick sketch or demonstration.
- Before handoff or publication, complete the checklist in section 13 and run `node docs/brand/ai/check-brand.mjs <file>` on new or changed MuzMesh HTML, CSS and SVG. If the checker is absent, use it with its allowlist from the same brand branch. Visually review the rendered output where applicable. Fix every identified deviation before calling the work ready. If a check cannot be run, disclose that verification gap.
- Apply this rule to any agent you ask to work on a MuzMesh deliverable. Include the canonical source and required checks in handoffs.

## Muzmesh Creative: shared internal-tool workflow

Scope: applies only to `muzamildev123/Muzmesh-Creative` and its worktrees. Use this workflow when asked to build or update an internal tool the team should be able to use and maintain across AI agents. Also use it when asked to prove or continue an agent handoff. A one-off sketch can stay a prototype. If the request could mean either a prototype or a shared live tool and that choice affects the work, ask whether to use this workflow.

1. **Keep the source in GitHub.** Use a team-owned repository and one branch/worktree per change. Prefer a private repository for internal tools. A public demo may contain fictional fixtures only. Claude Artifacts and ChatGPT Sites can be used for exploration. Bring a tool's source and any platform-specific runtime dependencies into the shared project before relying on it as a team tool.
2. **Follow Brand v2.** Read the canonical guideline first. Apply its checklist, run the brand checker where applicable, and review the rendered tool on desktop and mobile.
3. **Use Vercel for the shared app.** Link a separate project to the GitHub repository and verify its root directory and deployment branch. Use a PR preview for review, then release approved changes through the project's configured release branch. Keep one stable URL. The Outreach Inbox demo tracks its own demo branch. Production tools follow their approved release flow.
4. **Keep shared operational data in Notion when the tool needs it.** Use a server-side integration scoped to the approved pages or data sources. Store its credentials as Vercel secrets. Use fictional fixtures and an isolated Notion test page for demos and previews. Verify any authorized shared write by reading it back from Notion and opening the app in a fresh session.
5. **Make handoffs portable.** Before switching agents, stop the previous writer and record the branch, PR, latest commit, preview or live URL, what was verified, and the next step. Resume the same branch with Claude Code, Codex, or another compatible agent. Check the current Git state before editing. Keep handoffs and logs free of secrets.
6. **Link back to the MuzMesh Tools Hub.** Once the team wants the tool listed, add a card with its stable live URL and verify it opens. The app, data, and subsequent releases stay on the shared workflow. Record the outcome in the project's Notion Chat log.

Reference implementation: the [Outreach Inbox demo](https://muzmesh-outreach-inbox-demo.vercel.app/) and its [GitHub handoff and deployment record](https://github.com/muzamildev123/Muzmesh-Creative/pull/19).
