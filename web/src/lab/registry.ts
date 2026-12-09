// Every section in the lab: where it lives, and how to render it on its own
// for the lab pages (/lab/<id>). Add an entry when a section gets versions;
// remove it once a winner is picked.
import type { LabVersion, LabDial, LabCombo } from '@/lib/lab';

export type Lab = {
  id: string;
  title: string;
  /** the page the section is on */
  page: string;
  versions: LabVersion[];
  default: string;
  dials?: LabDial[];
  combos?: LabCombo[];
  /** the section component; takes `only` plus the props from load() */
  component: (props: any) => any;
  load: () => Promise<Record<string, unknown>>;
  /** classes of the page wrappers the section's styles expect */
  frame: { main: string; inner: string };
};

export const labs: Lab[] = [];
