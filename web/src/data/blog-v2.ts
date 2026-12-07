// Blog, v2: an editorial index (latest post up top, then one row per post),
// topic chips, and a short answer at the top of every article.
//
// Topic and short answer can be set per post in Sanity (`topic`, `shortAnswer`).
// Until they are, `posts` below fills them in for the existing posts. Every short
// answer is taken from that post's own text: no new claims or numbers.

export type BlogTopic = 'cost' | 'ai-search' | 'platforms';

export const blogV2 = {
  seoTitle: 'Blog: website costs, platforms and AI search',
  description: 'Straight answers for people launching a business online: what a website costs, which platform to pick, and how people find you on Google and in AI answers.',
  eyebrow: 'Blog',
  line1: 'Notes from the studio.',
  line2: 'Straight answers for people launching',
  intro: 'What a website costs, which platform to pick, and how people find you on Google and in AI answers.',
  filterLabel: 'Filter posts by topic',
  all: 'All',
  latest: 'Latest',
  read: 'Read',
  minutes: 'min',
  listLabel: 'All posts',
  empty: 'No posts on this topic yet.',

  // article page
  back: 'All posts',
  short: 'The short answer',
  contents: 'Contents',
  by: 'By',
  updated: 'Updated',
  readTime: 'min read',
  more: 'More on this',
  draft: 'Draft. Not yet checked. Replace before launch.',
  close: {
    label: 'The 5-Day Launch Kit',
    line1: 'Rather not do it yourself?',
    line2: 'We launch it in five days',
    note: 'Your logo, website, words and social pages, designed by people. Book a 15-minute call to see if it fits.',
  },
};

export const topics: { id: BlogTopic; label: string }[] = [
  { id: 'cost', label: 'Cost' },
  { id: 'ai-search', label: 'AI search' },
  { id: 'platforms', label: 'Platforms' },
];

// Fallback topic and short answer for the posts that exist today, by slug.
export const posts: Record<string, { topic: BlogTopic; short: string }> = {
  'small-business-website-cost': {
    topic: 'cost',
    short: 'Usually between $1,000 and $10,000 in 2026. A simple template site can cost under $1,000; a custom site built to bring in leads, $3,000 to $15,000 or more.',
  },
  'what-is-generative-engine-optimization': {
    topic: 'ai-search',
    short: 'GEO is making your content easy for AI tools like ChatGPT, Gemini and Perplexity to find, understand, cite and recommend. It builds on SEO; it does not replace it.',
  },
  'webflow-aeo-guide-2026': {
    topic: 'ai-search',
    short: 'You don’t need to rebuild your site for AI search. Clear answers, good structure and solid SEO basics are what get a Webflow site picked up by AI answers.',
  },
  'build-webflow-website-with-ai': {
    topic: 'platforms',
    short: 'Use AI for the slow, mechanical parts: planning the CMS, first-draft copy, custom code and SEO metadata. Design decisions stay with people.',
  },
  'webflow-vs-wordpress': {
    topic: 'platforms',
    short: 'Webflow if you care most about design, speed and low upkeep. WordPress if you need heavy blogging, lots of plugins or complex back-end features.',
  },
  'webflow-vs-framer-which-platform-is-better-for-modern-websites-in-2026': {
    topic: 'platforms',
    short: 'Framer is quickest for modern landing pages. Webflow is the stronger choice for business websites that need to grow and rank in search.',
  },
  'why-businesses-should-choose-webflow-in-2026': {
    topic: 'platforms',
    short: 'Webflow puts design, content editing, hosting and SEO in one place, so a business can run a custom site without a heavy development team.',
  },
  'why-startups-saas-brands-choose-webflow': {
    topic: 'platforms',
    short: 'Speed and control: startups can launch fast, edit pages themselves and keep full control of SEO as the site grows.',
  },
};
