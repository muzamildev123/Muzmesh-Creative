// Words for the v2 homepage (the restructure). Sections are added here as they
// are built, then moved into the Sanity Homepage document when v2 replaces the
// current homepage (phase 2 of the restructure plan).
//
// Text can use **bold** and the price tokens {setup} and {monthly}, which come
// from the prices on the Sanity Homepage document.
// The five days come from the FAQ answer "Is it really 5 days?", so they are
// edited in one place.

export const heroV2 = {
  eyebrow: 'AI Starter Kit · live in 5 days',
  line1: 'Launch your AI startup',
  line2: 'in five days',
  // The non-breaking spaces keep "$200 a month" and "to set up" together on phones.
  lead: 'Logo, brand, landing page and launch kit, designed by people. {setup} to set up, {monthly} a month.',
  primary: 'Book my launch call',
  secondary: 'See our work',
  secondaryHref: '/work',
  // One true proof line under the buttons: a launched client and a real result.
  // Leave empty until we have one. Never invent it.
  proof: '',
  daysLabel: 'The five days',
};
