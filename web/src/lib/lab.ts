// The lab: several versions of a page section, side by side, for review only.
// On in `astro dev` and on Vercel PR previews. Off in production builds, which
// render only each section's default version and no lab pages or switcher
// (scripts/check-lab.mjs fails the build if any of it leaks through).
// PUBLIC_LAB=1 turns it on for a local `astro build` + `astro preview`.

export const LAB =
  import.meta.env.DEV || process.env.VERCEL_ENV === 'preview' || process.env.PUBLIC_LAB === '1';

export type LabVersion = {
  /** one letter, used in the URL: ?v=<section>:<key> */
  key: string;
  /** short name, e.g. "Receipt" */
  label: string;
  /** one sentence: the idea behind this version */
  idea: string;
};
