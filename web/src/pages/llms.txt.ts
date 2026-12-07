// /llms.txt: a plain summary of the site for AI assistants (llmstxt.org).
// Built from the same content as the pages, so it never drifts from them.
import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { getHome, tokens, plain } from '@/lib/home';
import { pillars } from '@/data/site';

export const GET: APIRoute = async ({ site }) => {
  const c = await getHome();
  const t = tokens(c);
  const url = (path: string) => new URL(path, site).href;
  const posts = (await getCollection('blog')).sort((a, b) => +b.data.pubDate - +a.data.pubDate);
  const industries = await getCollection('industries');

  const lines = [
    '# MuzMesh Creative',
    '',
    `> ${plain(c.seo.description, t)} Designed by people.`,
    '',
    `Prices: ${t.setup} once to set up, then ${t.monthly} a month.`,
    `Book a call: ${url('/contact')}`,
    '',
    '## Main pages',
    `- [Home](${url('/')}): ${plain(c.seo.title, t)}`,
    `- [Services](${url('/services')}): design and brand, websites, social content and automation`,
    `- [How we work](${url('/how-we-work')}): from the first call to launch`,
    `- [About](${url('/about')}): who we are`,
    `- [Book a call](${url('/contact')}): tell us about your business`,
    '',
    '## Services',
    ...pillars.map((p) => `- [${p.name}](${url(`/services/${p.slug}`)}): ${p.summary}`),
    '',
    ...(industries.length ? ['## Industries', ...industries.map((i) => `- [${i.data.title}](${url(`/industries/${i.id}`)}): ${i.data.description}`), ''] : []),
    '## Blog',
    ...posts.map((p) => `- [${p.data.title}](${url(`/blog/${p.id}`)}): ${p.data.description.split(/(?<=\.)\s/)[0]}`),
    '',
    '## Optional',
    `- [Referral program](${url('/referral')})`,
    `- [Sitemap](${url('/sitemap-index.xml')})`,
    '',
  ];

  return new Response(lines.join('\n'), { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
