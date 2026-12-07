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
// we write the copy, three guarantees, three extras (social media free), a founding price
// for the first 10 launches, and no minimum term.
export const seoV2 = {
  title: 'MuzMesh Creative · Your business online in 5 days',
  description:
    'We make your logo, website, words and social media pages in 5 working days, designed by people. If we’re late, your first month is free. {setup} to start, then {monthly} a month.',
};

// StoryBrand: the visitor is the hero with a problem (no time to do it all),
// we are the guide with a plan (three steps), and one call to action.
// Hormozi: the guarantees and real urgency sit right next to the button.
export const heroV2 = {
  eyebrow: '5-Day Launch Kit',
  line1: 'Your business online',
  line2: 'in 5 days',
  // The problem, then the guide; the receipt lists the parts. Non-breaking
  // spaces keep short phrases together.
  lead: 'Too busy to make a website and post online? Have one call with us and we do the rest, designed by people. {setup}\u00a0to\u00a0start, then {monthly}\u00a0a\u00a0month.',
  // One call to action, the same label in the nav, the hero and the end.
  primary: 'Book a 15-minute call',
  secondary: 'See what you get',
  secondaryHref: '#kit',
  // The promises under the buttons. Terms: docs/positioning.md section 3.
  promises: ['Live in 5 days, or your first month is free', 'Stop any time, keep your website'],
  // Real urgency only: true numbers, set here by hand. No dates until we set
  // launch weeks.
  urgency: 'Nothing to prepare · We take 6 businesses a month · Lower price for our first 10',
  // One true proof line under the buttons: a launched client and a real result.
  // Leave empty until we have one. Never invent it.
  proof: '',
  // The plan, from the visitor's side.
  planLabel: 'How it works',
  plan: [
    { label: '01', text: 'Book a 15-minute call' },
    { label: '02', text: 'We make everything in 5\u00a0days' },
    { label: '03', text: 'You go online, and we look after it' },
  ],
};

// The receipt beside the hero: the value stack. Every line is part of the real
// offer; keep it in step with docs/positioning.md section 3 and the kit section.
export const receipt = {
  title: '5-Day Launch Kit',
  kind: 'Receipt',
  from: 'MuzMesh Creative, designed by people',
  kitLabel: 'What you get',
  items: [
    'Logo and brand colours',
    'A website you can change yourself',
    'The words, written for you',
    'A short intro video',
    'Visitor stats and enquiry alerts',
  ],
  bonusLabel: 'Also included',
  // An extra with `free` shows FREE instead of a plus. No price shown for now.
  bonuses: [
    { label: 'Social media pages and posts', free: true },
    { label: 'Your first post and email' },
    { label: '“How to change your website” video' },
  ],
  freeLabel: 'Free',
  setupLabel: 'To start',
  monthlyLabel: 'Then each month',
  readyLabel: 'Ready in',
  ready: '5 days',
  guaranteeLabel: 'Our promise',
  guarantee: 'Live in 5 days, or your first month is free.',
  note: 'The monthly fee starts after you go online. Stop any time.',
  // On phones the extras fold into this one line to keep the receipt short.
  bonusSummary: '3 extras included, social media free',
};

// The kit section: the real deliverables on the dotted workbench, each with
// the worry it answers (Hormozi's problem list) and the result (StoryBrand's
// success). Every tile shows our own brand, made the same way, never a client
// or a made-up company. Keep in step with the receipt and positioning section 3.
export const kitV2 = {
  eyebrow: 'What you get',
  line1: 'What do I get?',
  line2: 'Everything you need to get online',
  intro: 'Shown with our own brand. We make yours the same way.',
  freeLabel: 'Free',
  tiles: {
    brand: { label: 'Logo and brand', worry: '“We’ll look small and new.”', answer: 'Look like a real company from day one.' },
    website: { label: 'Website', worry: '“I can’t change it myself.”', answer: 'A fast website you can change in minutes.', url: 'muzmeshcreative.com' },
    words: { label: 'The words', worry: '“I don’t know what to write.”', answer: 'We write every word after one call.', draft: 'Homepage · draft 1', approved: 'Approved' },
    social: { label: 'Social media', worry: '“Nobody will see us.”', answer: 'Your pages and first posts, all matching.', post: 'Launch', postLine1: 'We’re', postLine2: 'open' },
    video: { label: 'Intro video', worry: '“People don’t get what we do.”', answer: 'A short video that explains it for you.', title1: 'Meet', title2: 'muzmesh' },
    alerts: { label: 'Enquiry alerts', worry: '“We’ll miss people who want to buy.”', answer: 'Every enquiry in one place, and a message to your phone.', alert: 'New enquiry', alertFrom: 'From your website · just now', parts: ['Visitor stats', 'Contact list', 'Phone alerts'] },
  },
  bonusLabel: 'Also included',
  bonuses: ['Social media pages and posts', 'Your first post and email', '“How to change your website” video'],
  bonusNote: 'Included with every launch.',
};

// The launch week: what we do each day, and the little the client does
// (Hormozi: lower effort and time delay). The "you" row stays nearly empty on
// purpose. Keep the minutes true and in step with the total in `intro`.
export const weekV2 = {
  eyebrow: 'How the week works',
  line1: 'How much of my time does it take?',
  line2: 'About 35 minutes',
  intro: 'We do the work. You check it and say yes.',
  weLabel: 'We',
  youLabel: 'You',
  days: [
    { day: 'Before', we: 'Send you a short form', you: 'Fill it in', time: '15 min', before: true },
    { day: 'Mon', we: 'Make your logo, brand and words' },
    { day: 'Tue', we: 'Design your website. You see it on a link.', you: 'Say yes, or ask for changes', time: '10 min' },
    { day: 'Wed', we: 'Build your website' },
    { day: 'Thu', we: 'Set up social media, video and enquiry alerts', you: 'Check the words and posts', time: '10 min' },
    { day: 'Fri', we: 'Your business goes online', you: 'Say “go”', live: true },
  ],
  note: 'The 5 working days start when you have paid and sent the form.',
};

// The guarantee section: risk reversal (Hormozi). Each card is one promise,
// then what it costs us if we break it. Terms must match docs/positioning.md
// section 3 and the client contract word for word.
export const guaranteeV2 = {
  eyebrow: 'Our promise',
  line1: 'What if something goes wrong?',
  line2: 'You don’t pay for it',
  intro: 'All three promises are written into your contract.',
  // Each card: the promise (title), what happens if we break it (body), then
  // one small line with what the client gets back. icon: clock, redo or lock
  // (drawn in Guarantee.astro). Leave `cost` empty for no figure.
  cards: [
    {
      icon: 'clock',
      title: 'Live in 5 days',
      body: 'If we’re late, your first month is free.',
      costLabel: 'You save',
      cost: '{monthly}',
    },
    {
      icon: 'redo',
      title: 'You love the design',
      body: 'If not, we change it. Still not happy? You get your {setup} back.',
      costLabel: 'You get back',
      cost: '{setup}',
    },
    {
      icon: 'lock',
      title: 'Stop any time',
      body: 'Just give us 30 days’ notice. Your website, logo and words stay yours.',
      costLabel: 'Minimum contract',
      cost: 'None',
    },
  ],
  termsLabel: 'Read the full terms',
  terms: [
    'The 5 working days start when you have paid and sent the form.',
    'If you don’t like the first design, we change it. If you still don’t like the second one, we give back your {setup}.',
    'To stop the monthly plan, give us 30 days’ notice. Your website, logo and words stay yours.',
  ],
  cta: 'Book a 15-minute call',
  ctaNote: 'Nothing to prepare.',
};

// The price section: a two-part bill. As it scrolls into view the setup part
// tears off along the perforation and is stamped paid once; the monthly part
// stays, live, for as long as the client wants it. A strip under it repeats the
// promises that take the risk out of the price.
// Terms: docs/positioning.md section 3. The monthly limits (posts, hours,
// support channel) are not confirmed yet, so no numbers are shown for them.
export const pricingV2 = {
  eyebrow: 'What it costs',
  line1: 'What does it cost?',
  line2: 'One price, no surprises',
  intro: 'The same price for every business. Nothing is hidden.',
  plans: [
    {
      label: 'To start',
      price: '{setup}',
      unit: 'once',
      note: 'Founding price for our first 10 businesses. It goes up after that.',
      items: [
        'Logo and brand colours',
        'A website you can change yourself',
        'The words, written for you',
        'A short intro video',
        'Visitor stats and enquiry alerts',
        'Social media pages and first posts, free',
      ],
    },
    {
      label: 'Then each month',
      price: '{monthly}',
      unit: 'a month',
      note: 'Starts after you go online, not before.',
      items: [
        'Changes to your website when you need them',
        'Social media posts, written and scheduled for you',
        'Updates, backups and help when you ask',
        'A one-page report: visits and enquiries',
      ],
    },
  ],
  // The stamp on the torn-off setup part, and the line on the part that stays.
  stamp: 'Paid once',
  ongoing: 'Only while you want it',
  notIncludedLabel: 'Not included',
  notIncluded:
    'An online shop, extra pages, paid ads or longer videos. We price those separately. Your domain and hosting are paid on your own account, so they stay yours.',
  // Under the bill: the promises, short. Terms: guaranteeV2 above.
  promises: ['First month free if we’re late', 'No minimum contract', 'Stop any time with 30 days’ notice'],
  cta: 'Book a 15-minute call',
  ctaNote: 'Ask us anything about the price.',
};

export const faqV2 = {
  eyebrow: 'FAQ',
  line1: 'What should I know',
  line2: 'before I book?',
  items: [
    {
      question: 'Do I need to write anything before we start?',
      answer: 'We write your website copy and first posts. Tell us about your business on the call, fill in a short form, and approve the draft.',
    },
    {
      question: 'When do the five working days start?',
      answer: 'Once you’ve paid and sent us the short form. If we’re late, your first month is free.',
    },
    {
      question: 'Can I edit the website myself?',
      answer: 'Yes. You can edit it yourself, and we’ll give you a short video showing you how.',
    },
    {
      question: 'Are the domain and hosting included?',
      answer: 'You pay for your domain and hosting separately through your own accounts. The accounts stay yours.',
      open: true,
    },
    {
      question: 'Can I add an online shop or more pages?',
      answer: 'Yes. We quote those separately from the Launch Kit.',
    },
    {
      question: 'What do I keep if I cancel?',
      answer: 'Give us 30 days’ notice and keep your website, logo and the words we wrote for you.',
    },
  ],
};

export const finalCtaV2 = {
  eyebrow: 'Booking',
  line1: 'Ready to talk?',
  line2: 'Book a 15-minute call.',
  intro: 'Tell us about your business, what you have, and when you’d like to launch.',
  note: 'Nothing to prepare.',
  calendar: {
    title: 'Pick a date and time',
    preview: 'Local preview with sample times',
    previousMonth: 'Previous month',
    nextMonth: 'Next month',
    times: 'Pick a time',
    night: 'Night',
    morning: 'Morning',
    afternoon: 'Afternoon',
    evening: 'Evening',
    timeZoneLabel: 'Your time zone',
    details: 'Your details',
    name: 'Name',
    email: 'Email address',
    confirm: 'Confirm preview booking',
    confirmed: 'Your preview is complete',
    confirmationNote: 'This was a preview. No calendar invite was sent.',
    restart: 'Pick another time',
    direct: 'Open booking on Cal.com',
    loading: 'Checking available times…',
    noTimes: 'No times are available this month.',
    loadError: 'We couldn’t load the available times.',
    reload: 'Refresh times',
    book: 'Confirm booking',
    booking: 'Confirming your call…',
    missingDetails: 'Enter your name and email address.',
    timeTaken: 'That time is no longer available. Please pick another.',
    bookError: 'We couldn’t book that time. Try again or book on Cal.com below.',
    unverified: 'We couldn’t confirm the result. Check your inbox before submitting another booking.',
    booked: 'Your call is booked',
    bookedNote: 'Check your email for the calendar invite.',
    pending: 'Your request is in',
    pendingNote: 'Check your email for an update on your booking.',
  },
};

export const footerV2 = {
  name: 'MuzMesh Creative',
  wordmark: 'muzmesh',
  navigationLabel: 'Footer',
  launchLinks: [
    { label: 'What’s included', href: '#kit' },
    { label: 'Pricing', href: '#pricing' },
    { label: 'FAQ', href: '#faq' },
  ],
  siteLinks: [
    { label: 'Blog', href: '/blog' },
    { label: 'Contact', href: '/contact' },
  ],
  legalLinks: [
    { label: 'Privacy', href: '/privacy' },
    { label: 'Terms', href: '/terms' },
  ],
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
  max: 3,
};
