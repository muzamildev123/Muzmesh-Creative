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

/** A style dial: one look that can be mixed with any version, e.g. the image
 * grade or heading size. The first option is the live default and needs no
 * CSS; each other option is styled with `[data-s-<dial>="<option>"] …` rules
 * in the section's dials file, which only load while the lab is on. */
export type LabDial = {
  key: string;
  label: string;
  options: { key: string; label: string }[];
  /** the versions this dial changes; leave out when it changes them all. The
   * lab hides the dial on any other version, so no option does nothing. */
  versions?: string[];
};

/** Whether a dial changes the given version. */
export const dialApplies = (dial: LabDial, version: string) => !dial.versions || dial.versions.includes(version);

/** A named combination of a version and dial settings, for review. */
export type LabCombo = {
  name: string;
  version: string;
  dials: Record<string, string>;
  note?: string;
};

/** The `?s=` value for one section's dials: "blog-feature.image:natural,…". */
export const dialQuery = (id: string, dials: Record<string, string>) =>
  Object.entries(dials).map(([k, v]) => `${id}.${k}:${v}`).join(',');
