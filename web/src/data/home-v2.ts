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

// The brand sheet beside the hero: our own kit (Brand v2), shown as the kind of
// kit a founder gets on day 1. Every value here is our real brand, not a sample.
export const brandSheet = {
  title: 'Brand kit',
  day: 'Day 1',
  owner: 'muzmesh',
  colours: [
    { name: 'Black', hex: '#000000', token: '--mm-c-black' },
    { name: 'Bone', hex: '#F4F4F1', token: '--mm-c-bone' },
    { name: 'Signal', hex: '#F2580F', token: '--mm-c-signal' },
    { name: 'Ash', hex: '#77777C', token: '--mm-c-ash' },
  ],
  type: [
    { sample: 'Aa', name: 'Inter Tight', use: 'Headlines and text', mono: false },
    { sample: 'Live in 5 days', name: 'JetBrains Mono', use: 'Labels and data', mono: true },
  ],
  from: 'Idea',
  to: 'Live',
  days: '5 days',
};
