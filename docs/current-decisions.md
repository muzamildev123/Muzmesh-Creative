# MuzMesh current decisions

Single source of truth for decisions that every agent and worktree must know. Newest first. Change it through a PR, then every Mac picks it up within five minutes (see `automation/shared-context/README.md`). Keep it short and public-safe: no credentials, client records or private pricing history.

When a decision here conflicts with an older doc, this file wins until the older doc is updated.

## Audience and offer

- **2026-12-06: audience is all businesses**, not AI startups only. Replaces the earlier AI-startups-first decision.
- **The offer is the "5-Day Launch Kit".** "AI Starter Kit" and "Starter" are retired names. Say "Launch Kit".
- One price for everyone: $500 setup + $200/month. $500 is a founding price for the first 10 launches. Capacity is 6 launches a month.
- We write the client's copy. Three guarantees: live in 5 days or the first month is free; love it or we redesign, then refund setup; cancel any time and keep everything.
- Site shape: one broad homepage plus `/for/startups`, `/for/local-business`, `/for/b2b-tech`. `/start` asks the business type.
- Full terms: `docs/positioning.md` v0.3 section 3. Some older docs and `web/src/data/home.ts` still say AI startups; fix them when touched, do not copy that wording into new work.

## Worktrees

- **2026-12-09: the worktree set is fixed.** Use the existing Orca worktrees and `Muzmesh-staging-review`. Do not create new worktrees; branch inside an existing one from `origin/main`. Every worktree must be kept at 0 behind main. Details: `docs/workflow.md`.

## Tools and hosting

- **2026-12-10: every image and design asset must be hosted on GitHub. Mandatory.** Commit it to `docs/assets/<type>/`, push, confirm it is on the remote and give the link. The task is not done before that. Details: `AGENTS.md`.
- **2026-12-09: use Codex image generation when it would help visual work.** Codex should use its image generation directly; Claude should request it through a Codex chat via Orca. Use generated assets when the user explicitly requests or approves them, with brand, privacy and publication rules still applying. See `AGENTS.md`.
- **2026-12-09: Notion and Netlify are removed.** Do not use, link to or build on either in new work.
- The website and the Tools Hub are hosted on Vercel (`muzmesh-creative` and `muzmesh-website-inbox`). Shared agent context, handoffs and planning live in the private MuzMesh Supabase workspace. Code and review evidence live in GitHub.
- Old references may remain until touched: the Sales restore script and README line that describe a one-off Notion backup restore (`tools/internal-tools/scripts/sales-import.py`), and older docs that mention a Notion sync or Netlify deploys.

## Voice

- **2026-12-10: the studio line is "AI-assisted, built on brand".** Use it word for word. Do not claim "designed by people". This overrides any older "human line" in global instructions or docs. Some website and internal-tool copy still has the old line; fix it when touched, do not copy it into new work.

## Brand

- **2026-12-10: Horizon is the approved extension of Brand v2.** The lit curve from the Ember edge post, blended with the copper curtain (Sunrise, the lead), dot grid, dashed thread, launch pass and a dotted version on Paper. Core brand unchanged. See "Horizon" in `docs/brand/ai/BRAND.md`.
- **2026-12-10: finalized means recorded.** Whenever anything is finalized, update the brand guideline in the same task without being asked.
- **2026-12-10: keep both brand guidelines current when designs are finalized.** Review each approved design decision against `docs/brand/ai/BRAND.md`, update its source and affected references, and update the visual guide at `/brand-guideline/` through the normal release flow. Follow the detailed instruction in `AGENTS.md`.
- **2026-12-10: study approved designs as systems.** Identify new and changed visual elements, their effect on existing brand rules and assets, and their approved scope; update affected guidance and references together. A local preview can be shown before release.
- **2026-12-09: Post Template 2 is the approved reveal layout.** Use `.agents/skills/muzmesh-social-posts/visuals/make_visual.py` with `layout: reveal` and its generated abstract background for this option. Keep the existing layouts available; see the social-posts skill and Brand v2 for details.
- Brand v2 (orange) is current. Yellow v1 is retired. Rules: `docs/brand/ai/BRAND.md`.
