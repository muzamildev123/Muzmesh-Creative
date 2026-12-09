# The lab: versions of a section, for review only

Try several versions of a page section without touching the live site.

- **On** in `npm run dev` and on Vercel PR previews. **Off** in production: only each section's default renders, `/lab` is not built, and `scripts/check-lab.mjs` fails the build if any lab code gets through. `PUBLIC_LAB=1 npx astro build` turns it on for a local build.
- **On the page:** a "Lab" bar, bottom left, switches versions in place. The URL keeps the choice (`/blog?v=blog-feature:c`), so you can send that link from a PR preview.
- **Style dials:** a section can have dials (image style, heading size, card…) that mix with any version. Open them with "Style" in the Lab bar. The URL keeps them too: `/blog?v=blog-feature:c&s=blog-feature.heading:medium`.
- **Combos:** named mixes of a version and dial settings ("Editorial"), one click in the bar. "Copy mix" copies a link plus a line to paste into the section's `dials.ts`.
- **Side by side:** `/lab` lists sections; `/lab/<id>` has three views, each at desktop or phone width:
  - **Versions:** every version with its idea, using the dial settings picked at the top.
  - **Grid:** every version against every option of one dial (e.g. A–D × Duotone/Natural/Mono).
  - **Combos:** each named combo.

## Add a section
1. `src/lab/<id>/A.astro`, `B.astro`… one file per version. Keep each version's styles in its own file (prefixed classes, `<style is:inline set:html={...} />`) so deleting a file removes them.
2. `versions.ts`: key, label and one-line idea for each, plus `labDefault`.
3. `Section.astro`: wraps them in `<LabSection>`, one named slot per version.
4. Use `<Section … />` on the page, and add an entry to `registry.ts`.

## Add a style dial
In the section's `dials.ts`:
1. Add the dial to `dials`: a key, a label and its options. **The first option is the live look** and needs no CSS.
   - **Only where it matters.** If a dial doesn't change some versions (an image dial on a version with no image), list the ones it does change in `versions: ['b']`. The lab then hides it on the others, leaves it out of their links and combos, and the Grid only shows those versions. Check each option on each version before listing it: a dial or option that changes nothing doesn't belong.
2. Style each other option in `dialCss` with `[data-s-<dial>="<option>"] <selector> { … }`. Keep the rules to styling (colour, size, spacing, borders, motion); a layout change is a new version.
3. Optionally add a named combo to `combos`.
4. Pass `dials`, `combos` and `dialCss` to `<LabSection>` in `Section.astro`, and the same `dials` and `combos` in `registry.ts`.

Dial CSS loads only while the lab is on, so production always shows the first option of every dial.

## Removing things from the lab
On `npm run dev`, **Edit** in the Lab bar puts a × on every version, dial option and combo except the live ones. Clicking one removes it from the lab at once: the bar, the compare page and the grid all drop it, and combos that used it disappear too. **Restore N** brings everything back for that section. It works on the dev server only; on a preview, ask the agent.

Removals are saved in `src/lab/removed.json` and logged to the MuzMesh context log; the code stays until an agent cleans up:
1. `npm run decisions` lists what's waiting to be deleted.
2. Delete each removed version's file and its slot in `Section.astro` and `versions.ts`, each removed option's entry and CSS in `dials.ts`, each removed combo, and assets only they used.
3. Empty that section's entry in `removed.json`.

## Decisions
Every open choice that affects the live site is listed in `src/lab/decisions.json`: lab sections, and yes/no approvals like a new image style.

| Status | Meaning | Blocks going live |
|---|---|---|
| `exploring` | options still being made or compared | yes |
| `waiting` | ready for a pick or a yes/no | yes |
| `picked` | decided, not in the code yet | yes |
| `locked` | decided and in the code | no |
| `live` | merged and live | no |
| `dropped` | decided against and removed | no |

- **The pick comes from the user**: the **Pick this** button in the Lab bar, or in chat (a combo name, the mix in words, or a "Copy mix" link). Never pick on their behalf.
  - On `npm run dev`, Pick this saves the mix straight into `decisions.json` (status `picked`, with who and when) and logs it to the MuzMesh context log, so the next agent sees it. **Undo pick** clears it. (`scripts/lab-dev-api.mjs`, dev server only.)
  - On a PR preview, which can't save, Pick this copies the pick and its link to paste to the agent.
  - Tests that press Pick this must send the header `x-lab-test: 1`, which keeps them out of the context log. Record it with `pick` (in words), `pickLink` (the lab link), `by` and `date`, and set `picked`.
- **Lock it in** (below), then set `locked`. Set `live` after the PR is merged.
- **Show it:** the Lab bar and `/lab/<id>` show each section's decision status. `npm run decisions` lists them all.
- **PR checklist:** `npm run decisions -- --pr <number>` writes the list into the PR description as checkboxes. Run it whenever a decision changes.
- **Guards:** the "Website decisions" GitHub check fails a PR into `main` while a blocking decision is open, and a live (production) build fails too, so the live site keeps its last deploy. Set `"blocksRelease": false` only for something that is safe to ship either way.
- **Keep PRs small:** one area per PR, so finished work isn't held up by an open decision.

## Pick a winner
Say which version, dial settings or combo. It becomes the page's only version, the chosen dial rules move into `styles/v2.css` as the plain styles, its markup moves back to the page or a component, its styles into `styles/v2.css`, the other versions and the registry entry are deleted, and a brand change is recorded in `docs/brand/ai/BRAND.md`.
