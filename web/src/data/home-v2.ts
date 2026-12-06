// Words for the v2 homepage (the restructure). Sections are added here as they
// are built, then moved into the Sanity Homepage document when v2 replaces the
// current homepage (phase 2 of the restructure plan).
//
// Text can use **bold** and the price tokens {setup} and {monthly}, which come
// from the prices on the Sanity Homepage document.
// The five days come from the FAQ answer "Is it really 5 days?", so they are
// edited in one place.

// Audience: all businesses (decided 6 Dec 2026). One offer, the 5-Day Launch
// Kit, shaped with the $100M Offers method (docs/positioning.md section 3):
// we write the copy, three guarantees, three launch bonuses (social media kit free), a founding price
// for the first 10 launches, and no minimum term.
export const seoV2 = {
  title: 'MuzMesh Creative · Your business, launched in five days',
  description:
    'The 5-Day Launch Kit: logo, brand, website, the words and your first posts, designed by people. Live in 5 business days or your first month is free. {setup} to set up, {monthly} a month.',
};

export const heroV2 = {
  eyebrow: '5-Day Launch Kit · founding price',
  line1: 'Your business, launched',
  line2: 'in five days',
  // The non-breaking spaces keep short phrases together on phones.
  lead: 'Logo, brand, website, the words and your first posts, designed by people. You give us one call, we do the rest. {setup}\u00a0to\u00a0set\u00a0up, {monthly}\u00a0a\u00a0month.',
  primary: 'Book my launch call',
  secondary: 'See our work',
  secondaryHref: '/work',
  // The guarantees under the buttons. Terms: docs/positioning.md section 3.
  promises: ['Live in 5 days or your first month is free', 'Cancel any time, keep everything'],
  // One true proof line under the buttons: a launched client and a real result.
  // Leave empty until we have one. Never invent it.
  proof: '',
  daysLabel: 'The five days',
};

// The receipt beside the hero: the value stack. Every line is part of the real
// offer; keep it in step with docs/positioning.md section 3 and the kit section.
export const receipt = {
  title: '5-Day Launch Kit',
  kind: 'Receipt',
  from: 'MuzMesh Creative, designed by people',
  kitLabel: 'The kit',
  items: [
    'Logo and brand guidelines',
    'Website you can edit',
    'The words, written for you',
    'Intro video',
    'Analytics, CRM and lead alerts',
  ],
  bonusLabel: 'Launch bonuses',
  // A bonus with `free` shows FREE instead of a plus. No price shown for now.
  bonuses: [
    { label: 'Social media kit', free: true },
    { label: 'Launch-day post and email' },
    { label: '“Edit your site” video' },
  ],
  freeLabel: 'Free',
  setupLabel: 'Setup',
  monthlyLabel: 'Then monthly',
  readyLabel: 'Ready in',
  ready: '5 days',
  guaranteeLabel: 'Guarantee',
  guarantee: 'Live in 5 days, or your first month is free.',
  note: 'Founding price for our first 10 launches. Monthly starts after launch; cancel any time.',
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
