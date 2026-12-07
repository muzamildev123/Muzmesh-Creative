# The lab: versions of a section, for review only

Try several versions of a page section without touching the live site.

- **On** in `npm run dev` and on Vercel PR previews. **Off** in production: only each section's default renders, `/lab` is not built, and `scripts/check-lab.mjs` fails the build if any lab code gets through. `PUBLIC_LAB=1 npx astro build` turns it on for a local build.
- **On the page:** a "Lab" bar, bottom left, switches versions in place. The URL keeps the choice (`/blog?v=blog-feature:c`), so you can send that link from a PR preview.
- **Side by side:** `/lab` lists sections; `/lab/<id>` shows every version at desktop or phone width, each with its idea.

## Add a section
1. `src/lab/<id>/A.astro`, `B.astro`… one file per version. Keep each version's styles in its own file (prefixed classes, `<style is:inline set:html={...} />`) so deleting a file removes them.
2. `versions.ts`: key, label and one-line idea for each, plus `labDefault`.
3. `Section.astro`: wraps them in `<LabSection>`, one named slot per version.
4. Use `<Section … />` on the page, and add an entry to `registry.ts`.

## Pick a winner
Say which one. It becomes the page's only version: its markup moves back to the page or a component, its styles into `styles/v2.css`, the other versions and the registry entry are deleted, and a brand change is recorded in `docs/brand/ai/BRAND.md`.
