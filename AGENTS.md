## Muzmesh Creative: mandatory brand guideline

Scope: applies only to work for `muzamildev123/Muzmesh-Creative`, including its Orca worktrees and `Muzmesh-staging-review`. Every MuzMesh design, draft, demo, internal tool, website, document, social asset, and piece of copy MUST fully follow the current MuzMesh Brand v2 (orange). This is a requirement for delivery.

- Before creating or editing branded output, read `docs/brand/ai/BRAND.md` in full. If absent from the checkout, read `git show origin/claude/project-thread-0a6298:docs/brand/ai/BRAND.md` or the published guideline at https://claude.ai/artifact/NK3Tfrv2J1CZfGvVgevsRV. If the guideline is unavailable, flag it as a blocker before producing branded work.
- Use the approved tokens, typography, wordmarks, layouts, imagery and voice. The yellow/Archivo v1 is retired. Follow the documented format and theme, even for a quick sketch or demonstration.
- Before handoff or publication, complete the checklist in section 13 and run `node docs/brand/ai/check-brand.mjs <file>` on new or changed MuzMesh HTML, CSS and SVG. If the checker is absent, use it with its allowlist from the same brand branch. Visually review the rendered output where applicable. Fix every identified deviation before calling the work ready. If a check cannot be run, disclose that verification gap.
- Apply this rule to any agent you ask to work on a MuzMesh deliverable. Include the canonical source and required checks in handoffs.
