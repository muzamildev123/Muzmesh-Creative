// Words for the v2 homepage (the restructure). Sections are added here as they
// are built, then moved into the Sanity Homepage document when v2 replaces the
// current homepage (phase 2 of the restructure plan).
//
// Text can use **bold** and the price tokens {setup} and {monthly}, which come
// from the prices on the Sanity Homepage document.
// The five days come from the FAQ answer "Is it really 5 days?", so they are
// edited in one place.

// Audience: all businesses (decided 6 Dec 2026). One offer, the Launch Kit.
export const seoV2 = {
  title: 'MuzMesh Creative · Your business, launched in five days',
  description:
    'The Launch Kit: logo, brand, website and launch assets for your business, designed by people and live in five business days. {setup} to set up, {monthly} a month.',
};

export const heroV2 = {
  eyebrow: 'Launch Kit · live in 5 days',
  line1: 'Your business, launched',
  line2: 'in five days',
  // The non-breaking spaces keep "$200 a month" and "to set up" together on phones.
  lead: 'Logo, brand, website and launch kit, designed by people. {setup} to set up, {monthly} a month.',
  primary: 'Book my launch call',
  secondary: 'See our work',
  secondaryHref: '/work',
  // One true proof line under the buttons: a launched client and a real result.
  // Leave empty until we have one. Never invent it.
  proof: '',
  daysLabel: 'The five days',
};

// The receipt beside the hero: everything in the Launch Kit, with the prices
// from Sanity. Every line is part of the real offer. Keep it in step with
// docs/positioning.md and the kit section.
export const receipt = {
  title: 'Launch Kit',
  kind: 'Receipt',
  from: 'MuzMesh Creative, designed by people',
  items: [
    'Logo',
    'Brand guidelines',
    'Website you can edit',
    'Social post kit',
    'Intro video',
    'Analytics and CRM',
  ],
  setupLabel: 'Setup',
  monthlyLabel: 'Then monthly',
  readyLabel: 'Ready in',
  ready: '5 days',
  note: 'Monthly starts the month after launch.',
};

// Proof cards: kept here in code for now, not in Sanity. Add a project only
// when it is finished, the client has said we can show it, and the result is
// a real number. The section stays hidden while the list is empty.
export type ProofProject = {
  client: string;
  industry: string;
  result: { value: string; label: string };
  href: string; // case study page, or the live site
  liveUrl?: string; // shown in the window bar
  image?: string; // path under web/public, e.g. /work/client.jpg (880×550)
  imageAlt?: string;
};

export const proofProjects: ProofProject[] = [];

export const proofV2 = {
  eyebrow: 'Proof',
  line1: 'Don’t take our word for it.',
  line2: 'See the launches.',
  intro: 'Real projects, real numbers, shown with each client’s OK.',
  cardLink: 'Read the case study',
  allLink: 'See all our work',
  max: 3,
};
