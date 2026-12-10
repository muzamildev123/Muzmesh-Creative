// Search and AI-answer metadata shared by every layout: the title and
// description lengths search results show, and the schema.org graph
// (who we are, which page this is, where it sits) that Google, Bing and
// AI assistants read. Page-specific nodes (FAQ, offer, article) are passed in.

const SITE = 'https://muzmeshcreative.com';
export const ORG_NAME = 'MuzMesh Creative';
export const orgId = `${SITE}/#organization`;
const siteId = `${SITE}/#website`;

type Node = Record<string, unknown>;

/** Cuts text at a word boundary so it fits in `max` characters. */
function fit(text: string, max: number) {
  const s = text.replace(/\s+/g, ' ').trim();
  if (s.length <= max) return s;
  const cut = s.slice(0, max - 1);
  const sentence = cut.lastIndexOf('. ');
  if (sentence > max * 0.6) return cut.slice(0, sentence + 1);
  return cut.slice(0, cut.lastIndexOf(' ')).replace(/[,;:—–-]+$/, '') + '…';
}

/** Title for search results: adds the brand when it fits in 60 characters. */
export function seoTitle(title: string) {
  if (title === ORG_NAME || title.includes(ORG_NAME)) return title;
  const branded = `${title} | ${ORG_NAME}`;
  if (branded.length <= 60) return branded;
  if (title.length <= 60) return title;
  // Long article titles: keep the part before the colon when it stands alone.
  const head = title.split(/:\s/)[0];
  return head.length >= 30 && head.length <= 60 ? head : fit(title, 60);
}

/** Description for search results: 160 characters at most. */
export const seoDescription = (description: string) => fit(description, 160);

const crumbNames: Record<string, string> = { services: 'Services', industries: 'Industries' };

/** The graph every page carries, plus any page-specific nodes. */
export function pageGraph(opts: {
  url: URL;
  title: string;
  description: string;
  type?: string;
  extra?: Node[];
}) {
  const { url, title, description, type = 'WebPage', extra = [] } = opts;
  const path = url.pathname.replace(/\/$/, '');
  const segments = path.split('/').filter(Boolean);
  const pageId = `${url.href}#webpage`;

  const crumbs = [{ name: 'Home', item: `${SITE}/` }];
  segments.forEach((seg, i) => {
    const last = i === segments.length - 1;
    if (!last && !crumbNames[seg]) return; // no index page to link to
    crumbs.push({
      name: last ? title.replace(` | ${ORG_NAME}`, '') : crumbNames[seg],
      item: `${SITE}/${segments.slice(0, i + 1).join('/')}`,
    });
  });

  const graph: Node[] = [
    {
      '@type': 'Organization',
      '@id': orgId,
      name: ORG_NAME,
      url: `${SITE}/`,
      logo: `${SITE}/icon-512.png`,
      image: `${SITE}/og-image.png`,
      description:
        'A design studio that makes the logo, website, words and social media pages for a new business in five working days. AI-assisted, built on brand.',
      slogan: 'AI-assisted, built on brand.',
      knowsAbout: ['Brand identity', 'Logo design', 'Website design', 'Webflow', 'Copywriting', 'Social media design', 'SEO', 'Answer engine optimization'],
    },
    {
      '@type': 'WebSite',
      '@id': siteId,
      url: `${SITE}/`,
      name: ORG_NAME,
      publisher: { '@id': orgId },
      inLanguage: 'en',
    },
    {
      '@type': type,
      '@id': pageId,
      url: url.href,
      name: title,
      description,
      isPartOf: { '@id': siteId },
      about: { '@id': orgId },
      inLanguage: 'en',
      ...(segments.length ? { breadcrumb: { '@id': `${url.href}#breadcrumb` } } : {}),
    },
  ];
  if (segments.length) {
    graph.push({
      '@type': 'BreadcrumbList',
      '@id': `${url.href}#breadcrumb`,
      itemListElement: crumbs.map((c, i) => ({ '@type': 'ListItem', position: i + 1, name: c.name, item: c.item })),
    });
  }
  return { '@context': 'https://schema.org', '@graph': [...graph, ...extra.map((n) => ({ ...n }))] };
}

/** Safe to drop into a <script type="application/ld+json">. */
export const jsonLd = (data: unknown) => JSON.stringify(data).replace(/</g, '\\u003c');

/** The 5-Day Launch Kit as a schema.org Service with its two prices. */
export function launchKitService(
  prices: { setup: number; monthly: number },
  includes: string[],
  url: URL,
  name = '5-Day Launch Kit',
  description = 'Your logo, website, words and social media pages, made in five working days. AI-assisted, built on brand. If we are late, your first month is free.',
) {
  return {
    '@type': 'Service',
    '@id': `${url.href}#launch-kit`,
    name,
    serviceType: 'Brand, website and social media launch',
    description,
    provider: { '@id': orgId },
    url: url.href,
    ...(includes.length ? { hasOfferCatalog: {
      '@type': 'OfferCatalog',
      name: 'What is included',
      itemListElement: includes.map((item) => ({ '@type': 'Offer', itemOffered: { '@type': 'Service', name: item } })),
    } } : {}),
    offers: {
      '@type': 'Offer',
      url: url.href,
      priceCurrency: 'USD',
      price: prices.setup,
      availability: 'https://schema.org/InStock',
      priceSpecification: [
        { '@type': 'UnitPriceSpecification', name: 'Setup, once', price: prices.setup, priceCurrency: 'USD' },
        {
          '@type': 'UnitPriceSpecification',
          name: 'Each month',
          price: prices.monthly,
          priceCurrency: 'USD',
          unitCode: 'MON',
          referenceQuantity: { '@type': 'QuantitativeValue', value: 1, unitCode: 'MON' },
        },
      ],
    },
  };
}

/** FAQPage node from question/answer pairs (plain text). */
export const faqPage = (url: URL, items: { question: string; answer: string }[]) => ({
  '@type': 'FAQPage',
  '@id': `${url.href}#faq`,
  mainEntity: items.map((it) => ({
    '@type': 'Question',
    name: it.question,
    acceptedAnswer: { '@type': 'Answer', text: it.answer },
  })),
});
