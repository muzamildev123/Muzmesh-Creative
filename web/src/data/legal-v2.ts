// Privacy policy and terms, v2 design: each clause has a plain "in short"
// line next to the full text, and a few quick answers sit at the top.
//
// DRAFT. Written from what the website already promises and the tools it
// actually uses (Supabase for enquiries, Cal.com for bookings, Vercel for
// hosting and visit stats). It has not been reviewed by a lawyer. Keep
// `draft: true` (shows the notice and keeps the page out of search) until
// it has been. Prices use the {setup} and {monthly} tokens.

export type LegalSection = { id: string; title: string; short: string; body: string[] };
export type LegalDoc = {
  slug: 'privacy' | 'terms';
  label: string;
  seoTitle: string;
  description: string;
  line1: string;
  line2: string;
  intro: string;
  updated: string; // ISO date
  draft: boolean;
  answers: { question: string; answer: string }[];
  sections: LegalSection[];
};

export const legalShared = {
  eyebrow: 'Legal',
  updatedLabel: 'Updated',
  contentsLabel: 'Contents',
  shortLabel: 'In short',
  fullLabel: 'The full text',
  draftNote: 'Draft. Not yet reviewed by a lawyer.',
  questionsLine: 'Questions about this page?',
  questionsLink: 'Contact us',
  questionsHref: '/contact',
  docs: [
    { slug: 'privacy', label: 'Privacy' },
    { slug: 'terms', label: 'Terms' },
  ],
};

export const privacyV2: LegalDoc = {
  slug: 'privacy',
  label: 'Privacy policy',
  seoTitle: 'Privacy policy',
  description: 'How MuzMesh Creative collects, uses and protects the information you share through this website, in plain words.',
  line1: 'Your information,',
  line2: 'kept simple',
  intro: 'What we collect, why, and what you can ask us to do with it. Each part starts with a short version.',
  updated: '2026-12-07',
  draft: true,
  answers: [
    { question: 'Do you sell my data?', answer: 'Never' },
    { question: 'What do you keep?', answer: 'What you send us' },
    { question: 'Advertising cookies?', answer: 'None' },
  ],
  sections: [
    {
      id: 'who',
      title: 'Who we are',
      short: 'MuzMesh Creative runs this website and looks after what you send us.',
      body: [
        'This website, muzmeshcreative.com, is run by MuzMesh Creative ("we", "us"). We decide what information is collected through it and how it is used.',
        'You can reach us about anything on this page through our contact page.',
      ],
    },
    {
      id: 'collect',
      title: 'What we collect',
      short: 'Only what you type into our forms or booking calendar, and anonymous visit counts.',
      body: [
        'When you fill in a form or book a call, we receive what you enter: usually your name, email address, business name, website and what you want to launch.',
        'When you visit, we count page views and where visitors come from. These counts do not identify you.',
        'We do not ask for payment details on this website.',
      ],
    },
    {
      id: 'why',
      title: 'Why we use it',
      short: 'To reply to you, plan your launch and make the website better. Nothing else.',
      body: [
        'We use your details to answer your enquiry, hold the call you booked, and, if you become a client, to deliver and support your launch.',
        'We use visit counts to see which pages help people and which do not.',
        'We do not send marketing emails unless you ask for them, and we never sell or rent your information.',
      ],
    },
    {
      id: 'who-sees',
      title: 'Who else handles it',
      short: 'A few services we use to run the website. They only act on our behalf.',
      body: [
        'Supabase stores the messages you send through our forms. Cal.com handles call bookings. Vercel hosts the website and counts visits.',
        'Each of them processes information only to provide their service to us. We share nothing with anyone else unless the law requires it.',
      ],
    },
    {
      id: 'keep',
      title: 'How long we keep it',
      short: 'As long as we need it to talk to you or work with you, then we delete it.',
      body: [
        'Enquiries are kept while we are in touch with you and for a reasonable time after, in case you come back.',
        'Client records are kept for as long as we work together and as long as the law requires afterwards.',
      ],
    },
    {
      id: 'rights',
      title: 'Your rights',
      short: 'Ask us to show, correct or delete what we hold about you, and we will.',
      body: [
        'You can ask for a copy of the information we hold about you, ask us to correct it, or ask us to delete it. You can also object to how we use it.',
        'Send your request through our contact page. We reply within 30 days.',
      ],
    },
    {
      id: 'cookies',
      title: 'Cookies',
      short: 'No advertising cookies. The visit counter works without them.',
      body: [
        'Our visit counting does not use cookies. If you book a call, the booking calendar may set the cookies it needs to work.',
        'If we add any other tool that uses cookies, we will list it here first.',
      ],
    },
    {
      id: 'changes',
      title: 'Changes to this page',
      short: 'If this changes, the date at the top changes too.',
      body: ['We may update this policy as the website changes. The date at the top shows the latest version.'],
    },
  ],
};

export const termsV2: LegalDoc = {
  slug: 'terms',
  label: 'Terms of service',
  seoTitle: 'Terms of service',
  description: 'The terms for using the MuzMesh Creative website and for the 5-Day Launch Kit, in plain words next to the full text.',
  line1: 'The deal,',
  line2: 'in plain words',
  intro: 'What you get, what it costs, and what stays yours. Each part starts with a short version.',
  updated: '2026-12-07',
  draft: true,
  answers: [
    { question: 'Who owns my website?', answer: 'You do' },
    { question: 'Minimum contract?', answer: 'None' },
    { question: 'What if you’re late?', answer: 'First month free' },
  ],
  sections: [
    {
      id: 'agreement',
      title: 'These terms',
      short: 'They apply when you use this website or work with us.',
      body: [
        'These terms are between you and MuzMesh Creative ("we", "us"). By using this website or booking the 5-Day Launch Kit, you agree to them.',
        'If anything we agree with you in writing differs from these terms, what we agreed in writing applies.',
      ],
    },
    {
      id: 'kit',
      title: 'What you get',
      short: 'Your logo, website, words and social media pages, made in five working days.',
      body: [
        'The 5-Day Launch Kit includes a logo and brand colours, a website you can change yourself, the words for it, a short intro video, visitor stats and enquiry alerts, and your social media pages with first posts.',
        'Online shops, extra pages and other work are quoted separately before we start them.',
      ],
    },
    {
      id: 'price',
      title: 'Price and payment',
      short: '{setup} once to start, then {monthly} a month. Domain and hosting are paid by you, to your own accounts.',
      body: [
        'The setup price of {setup} is paid before work starts. The monthly price of {monthly} starts after launch and is billed each month in advance.',
        'Your domain name and hosting are bought through your own accounts, so they stay in your name. Their costs are not part of our price.',
      ],
    },
    {
      id: 'days',
      title: 'The five working days',
      short: 'The clock starts when you have paid and sent the short form. If we are late, your first month is free.',
      body: [
        'The five working days start once the setup price is paid and we have your completed short form.',
        'If we do not launch within five working days, your first month is free. Delays caused by waiting on your replies or approvals do not count.',
      ],
    },
    {
      id: 'design',
      title: 'If you don’t love the design',
      short: 'We change it. If you are still not happy, you get your {setup} back.',
      body: [
        'If you are not happy with the design, tell us what to change and we will change it.',
        'If you are still not happy after that, we refund the setup price of {setup}.',
      ],
    },
    {
      id: 'stop',
      title: 'Stopping',
      short: 'Stop any time with 30 days’ notice. There is no minimum contract.',
      body: [
        'You can end the monthly plan at any time by giving us 30 days’ notice. There is no minimum term.',
        'Monthly payments already made for a month that has started are not refunded.',
      ],
    },
    {
      id: 'ownership',
      title: 'What is yours',
      short: 'Your website, logo and the words we wrote for you stay yours, even if you stop.',
      body: [
        'Once the setup price is paid, the logo, website design and words we make for you belong to you. You keep them if you stop the monthly plan.',
        'We may show the finished work in our portfolio only if you agree.',
      ],
    },
    {
      id: 'site',
      title: 'Using this website',
      short: 'Use it to learn about us and get in touch. Please don’t misuse it.',
      body: [
        'You may use this website to find out about our work and contact us. Please do not try to break it, copy it, or use it to send spam.',
        'Articles on our blog are general information, not professional advice for your situation.',
      ],
    },
    {
      id: 'changes',
      title: 'Changes to these terms',
      short: 'If these change, the date at the top changes too.',
      body: ['We may update these terms. Changes do not affect work we have already agreed with you in writing.'],
    },
  ],
};
