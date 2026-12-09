// Open design and content decisions: the record of what was picked, by whom,
// and whether it is in the code yet. Lives in src/lab/decisions.json so the
// lab, the build guard (scripts/decisions.mjs) and the PR checklist all read
// the same list. See src/lab/README.md, "Decisions".
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

export type DecisionStatus =
  | 'exploring' // options still being made or compared
  | 'waiting'   // ready for a yes/no or a pick
  | 'picked'    // decided, not yet in the code
  | 'locked'    // decided and in the code, ready to ship
  | 'live'      // merged and live
  | 'dropped';  // decided against, removed from the code

export type Decision = {
  id: string;
  title: string;
  question: string;
  status: DecisionStatus;
  /** the lab section this decides, if any */
  lab?: string;
  /** a page to review it on */
  preview?: string;
  /** the pick in words, e.g. "B · Image Natural · Heading Medium" */
  pick?: string;
  /** the pick as a lab link, e.g. "/blog?v=blog-feature:b&s=…" */
  pickLink?: string;
  by?: string;
  date?: string;
  /** true when this must be settled before the PR can go live */
  blocksRelease: boolean;
};

// Read fresh on every render (not imported), so a pick saved from the Lab bar
// shows on the next page load without the dev server reloading the page.
const file = join(process.cwd(), 'src/lab/decisions.json');
export const getDecisions = (): Decision[] => JSON.parse(readFileSync(file, 'utf8')).decisions;
export const OPEN: DecisionStatus[] = ['exploring', 'waiting', 'picked'];
export const isOpen = (d: Decision) => OPEN.includes(d.status);
export const decisionFor = (lab: string) => getDecisions().find((d) => d.lab === lab);
export const statusLabel: Record<DecisionStatus, string> = {
  exploring: 'Exploring', waiting: 'Waiting for a pick', picked: 'Picked, not locked in',
  locked: 'Locked in', live: 'Live', dropped: 'Dropped',
};
