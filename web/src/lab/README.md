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

## Pick a winner
Say which version, dial settings or combo. It becomes the page's only version, the chosen dial rules move into `styles/v2.css` as the plain styles, its markup moves back to the page or a component, its styles into `styles/v2.css`, the other versions and the registry entry are deleted, and a brand change is recorded in `docs/brand/ai/BRAND.md`.
