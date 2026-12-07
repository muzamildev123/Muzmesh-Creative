# Website (web/): notes for coding agents

Astro site for muzmeshcreative.com. Content comes from Sanity; v2 pages use
`src/layouts/V2Layout.astro` and `src/styles/v2.css`.

## Brand
Every page follows MuzMesh Brand v2. Read `docs/brand/ai/BRAND.md` before
changing anything visual or written, and run
`node docs/brand/ai/check-brand.mjs <file>` on changed HTML, CSS and SVG.
If those files are missing on this branch, read them from
`origin/claude/project-thread-0a6298`.

## Trying versions of a section: use the lab
When asked to try ideas, options or variations for a section of a page, build
them in the lab instead of replacing the section:

- Read `src/lab/README.md` first. It covers adding a section, its versions
  and the registry entry.
- Each version is its own file (`src/lab/<id>/A.astro`, `B.astro`…) with a
  one-line idea in `versions.ts`. Keep the current design as the default until
  the user picks a winner.
- Review links: `/<page>?v=<id>:<key>` for one version in place, and
  `/lab/<id>` for all of them side by side at desktop or phone width.
- The lab is on in `npm run dev` and on Vercel PR previews only. Never make a
  lab version the default, or remove the others, without the user's choice.
- Do not bypass `scripts/check-lab.mjs`. It fails production builds that
  contain lab code.
- When the user picks a winner, follow "Pick a winner" in the README.

## Checks before handing off
- `npx astro check` with 0 errors.
- Look at the rendered page at 1440px and 390px wide.
- The brand checker as above.
