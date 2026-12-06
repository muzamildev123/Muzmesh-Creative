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

// StoryBrand: the visitor is the hero with a problem (no time to do it all),
// we are the guide with a plan (three steps), and one call to action.
// Hormozi: the guarantees and real urgency sit right next to the button.
export const heroV2 = {
  eyebrow: '5-Day Launch Kit',
  line1: 'Your business, launched',
  line2: 'in five days',
  // The problem, then the guide; the receipt lists the parts. Non-breaking
  // spaces keep short phrases together.
  lead: 'No time to build a website, write the words and post? Give us one call and we do the rest, designed by people. {setup}\u00a0to\u00a0set\u00a0up, {monthly}\u00a0a\u00a0month.',
  // One call to action, the same label in the nav and the hero.
  primary: 'Book my launch call',
  secondary: 'What’s in the kit',
  secondaryHref: '#kit',
  // The guarantees under the buttons. Terms: docs/positioning.md section 3.
  promises: ['Live in 5 days or your first month is free', 'Cancel any time, keep everything'],
  // Real urgency only: true numbers, set here by hand. No dates until we set
  // launch weeks.
  urgency: '15-minute call, no prep needed · 6 launches a month · founding price for our first 10',
  // One true proof line under the buttons: a launched client and a real result.
  // Leave empty until we have one. Never invent it.
  proof: '',
  // The plan, from the visitor's side.
  planLabel: 'How it works',
  plan: [
    { label: 'Step 1', text: 'Book a 15-minute call' },
    { label: 'Step 2', text: 'We design, write and build it in 5 days' },
    { label: 'Step 3', text: 'You launch, and we keep it running' },
  ],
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
  note: 'Monthly starts after launch; cancel any time.',
  // On phones the bonuses fold into this one line to keep the receipt short.
  bonusSummary: '3 launch bonuses, social media kit free',
};

// The kit section: the real deliverables on the dotted workbench, each with
// the worry it answers (Hormozi's problem list) and the result (StoryBrand's
// success). Every tile shows our own brand, made the same way, never a client
// or a made-up company. Keep in step with the receipt and positioning section 3.
export const kitV2 = {
  eyebrow: 'What’s in the kit',
  line1: 'Every reason you haven’t launched yet,',
  line2: 'handled',
  intro: 'Every piece shown here is from our own launch, made the same way we’ll make yours.',
  freeLabel: 'Free',
  tiles: {
    brand: { label: 'Logo and brand', worry: '“I’ll look amateur.”', answer: 'Look like a real company from day one.' },
    website: { label: 'Website you can edit', worry: '“I can’t change it myself.”', answer: 'A fast website you can edit in minutes.', url: 'muzmeshcreative.com' },
    words: { label: 'The words', worry: '“I don’t know what to write.”', answer: 'We write every word. You approve it.', draft: 'Homepage · draft 1', approved: 'Approved' },
    social: { label: 'Social media kit', worry: '“Nobody will see it.”', answer: 'Profiles, banners and posts that look like one brand.', post: 'Launch', postLine1: 'We’re', postLine2: 'open' },
    video: { label: 'Intro video', worry: '“People won’t get what we do.”', answer: 'A short video that explains it for you.', title1: 'Meet', title2: 'muzmesh' },
    alerts: { label: 'Analytics, CRM and lead alerts', worry: '“Enquiries will get lost.”', answer: 'Every enquiry lands in one place and pings your phone.', alert: 'New enquiry', alertFrom: 'From your website · just now', parts: ['Analytics', 'CRM', 'Phone alerts'] },
  },
  bonusLabel: 'Launch bonuses',
  bonuses: ['Social media kit', 'Launch-day post and email', '“Edit your site” video'],
  bonusNote: 'Included with every launch.',
  cta: 'Book my launch call',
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
