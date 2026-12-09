# Website (web/): notes for coding agents

Astro site for muzmeshcreative.com. Content comes from Sanity; v2 pages use
`src/layouts/V2Layout.astro` and `src/styles/v2.css`.

## Site map: where things live
Read this before searching. Paths are under `web/src/`. Keep it up to date
when you add, move or retire a page, component or copy file: name every page
file in backticks. `npm run check:map` (also run by `check:pages`) fails when
a page file is missing from this table or listed here but deleted.

| Page | File | Built from | Copy and content |
|---|---|---|---|
| `/v2` (new homepage) | `pages/v2.astro` | `components/v2/` Hero, Proof, Kit, Week, Guarantee, Pricing, Faq, FinalCta, Footer; `scripts/v2/curtain.js` | `data/home-v2.ts`, plus Sanity `homePage` via `lib/home.ts` |
| `/blog` | `pages/blog/index.astro` | PageNav, BlogClose, BlogCover, `lab/blog-feature/` (featured card) | `data/blog-v2.ts`; posts from Sanity via `lib/blog.ts` |
| `/blog/<slug>` | `pages/blog/[slug].astro` | PageNav, BlogClose, Footer | `data/blog-v2.ts`; post body from Sanity; covers `assets/blog/<slug>.jpg` (`lib/blog-covers.ts`) |
| `/contact` | `pages/contact.astro` | PageNav, BookingCalendar, Footer | `data/contact-v2.ts`; lead form posts to `lib/lead-endpoint.ts` |
| `/privacy`, `/terms` | `pages/privacy.astro`, `pages/terms.astro` | `components/v2/Legal.astro`, Footer | `data/legal-v2.ts` |
| `/lab/...` | `pages/lab/[...path].astro` | `components/lab/`, `lab/registry.ts` | each section's `lab/<id>/versions.ts` |
| `/llms.txt` | `pages/llms.txt.ts` | | `data/site.ts`, `lib/home.ts` |
| `/` (old homepage, to be replaced by /v2) | `pages/index.astro` | `layouts/HomeLayout.astro`, `components/home/` | `data/home.ts`, Sanity |
| `/about`, `/how-we-work`, `/referral` (old, to be retired) | `pages/about.astro`, `pages/how-we-work.astro`, `pages/referral.astro` | `layouts/BaseLayout.astro`, `components/` | `data/site.ts` |
| `/services`, `/services/<pillar>` (old, to be retired) | `pages/services/index.astro`, `pages/services/[pillar].astro` | `layouts/BaseLayout.astro`, `components/` | `data/site.ts` |
| `/industries`, `/industries/<slug>` (old, to be retired) | `pages/industries/index.astro`, `pages/industries/[slug].astro` | `layouts/BaseLayout.astro`, `components/` | `content/industries` |
| 404 (old style) | `pages/404.astro` | `layouts/HomeLayout.astro` | `lib/home.ts` |

Shared pieces:
- Layouts: `layouts/V2Layout.astro` (v2 pages), `HomeLayout`, `BaseLayout` (old).
- Styles: `styles/v2.css` (one section per page, experiments labelled at
  the end), `styles/brand/tokens.css` and `brand.css` (copied from the brand
  branch, do not edit).
- Booking link and calendar: `lib/booking.ts`. SEO and schema: `lib/seo.ts`.
  Sanity client and loader: `lib/sanity.ts`, `content.config.ts`.
- Sanity Studio schemas: `../studio/schemaTypes/`.
- Redirects and headers: `vercel.json`.

## Brand
Every page follows MuzMesh Brand v2. Read `docs/brand/ai/BRAND.md` before
changing anything visual or written. `npm run check:pages` runs the brand
checker on rendered pages; for a single file, `node docs/brand/ai/check-brand.mjs <file>`.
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
- For style choices that mix with any version (image grade, heading size,
  card style, motion), add a style dial in the section's `dials.ts` instead
  of a new version. Layout changes are versions. A dial that only changes
  some versions lists them in `versions`, so it never shows where it does
  nothing.
- Review links: `/<page>?v=<id>:<key>&s=<id>.<dial>:<option>` for one mix in place, and
  `/lab/<id>` for all of them side by side at desktop or phone width.
- The lab is on in `npm run dev` and on Vercel PR previews only. Never make a
  lab version the default, or remove the others, without the user's choice.
- Do not bypass `scripts/check-lab.mjs`. It fails production builds that
  contain lab code.
- When the user picks a winner, follow "Pick a winner" in the README.

- Items the user removed with the Lab bar's Edit mode are listed by
  `npm run decisions`. Delete their code as described in "Removing things
  from the lab" in the README, then clear them from `src/lab/removed.json`.
  Never remove items yourself through Edit mode, except in a test that sends
  the header `x-lab-test: 1` and restores the file.

## Decisions before going live
`src/lab/decisions.json` lists every open choice that affects the live site,
with its status (exploring, waiting, picked, locked, live, dropped). Read
"Decisions" in `src/lab/README.md`.
- Add an entry when you build options or an experiment the user must approve.
- Only the user picks: with "Pick this" in the Lab bar (saved to the file
  on the dev server) or in chat. Check `npm run decisions` for picks made in
  the bar. Never press Pick this yourself, except in a test that sends the
  header `x-lab-test: 1` and restores the file. Record a chat pick (`pick`, `pickLink`, `by`, `date`),
  lock it into the code, set `locked`, then run
  `npm run decisions -- --pr <number>` to update the PR checklist.
- A PR into `main` can't pass the "Website decisions" check, and a live build
  fails, while a blocking decision is open. Never set `blocksRelease: false`
  or a status to get around that.
- One area per PR, so finished work isn't held up by an open decision.

## Checks before handing off
- `npx astro check` with 0 errors.
- `npm run check:pages` with the dev server running (`npm run dev`). It
  checks the site map first, then every v2 page (each page file on
  `V2Layout`, plus one example of each page with a `[slug]`), so new pages
  are covered without edits. It screenshots each at 1440 and 390 into
  `web/.checks/`, flags sideways
  scroll, console errors and failed requests, and runs the brand checker.
  Pass paths to check only those (`npm run check:pages -- /blog /contact`,
  lab links work too) or `BASE=<preview url>` to check a PR preview.
  First run: `npx playwright install chromium`.
- Look at the screenshots, not just the PASS line.
