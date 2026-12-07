// Site summary for AI assistants, using the same offer as the homepage.
import type { APIRoute } from 'astro';
import { getHome, tokens, plain } from '@/lib/home';
import { seoV2 } from '@/data/home-v2';

export const GET: APIRoute = async ({ site }) => {
  const t = tokens(await getHome());
  const url = (path: string) => new URL(path, site).href;
  const lines = [
    '# MuzMesh Creative',
    '',
    `> ${plain(seoV2.description, t)}`,
    '',
    `Prices: ${t.setup} once to set up, then ${t.monthly} a month.`,
    '',
    '## Pages',
    `- [Home](${url('/')}): ${plain(seoV2.title, t)}`,
    `- [Contact](${url('/contact')}): book a call or send an enquiry`,
    `- [Privacy](${url('/privacy')}): privacy policy`,
    `- [Terms](${url('/terms')}): terms of service`,
    '',
    `- [Sitemap](${url('/sitemap-index.xml')})`,
    '',
  ];
  return new Response(lines.join('\n'), {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
};
