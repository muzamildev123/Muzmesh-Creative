import { createClient, type SanityClient } from '@sanity/client';
import { createImageUrlBuilder } from '@sanity/image-url';
import { toHTML, uriLooksSafe, escapeHTML } from '@portabletext/to-html';
import type { Loader } from 'astro/loaders';

// Content is read at build time only. Publishing in the Studio triggers a
// Vercel deploy hook, which rebuilds the site with the new content.
let client: SanityClient | undefined;

// Our own names first; the SANITY_API_* names are the ones the Sanity
// integration on Vercel sets, so either way of connecting works.
export const sanityProjectId = () => import.meta.env.SANITY_PROJECT_ID || import.meta.env.SANITY_API_PROJECT_ID;
const sanityDataset = () => import.meta.env.SANITY_DATASET || import.meta.env.SANITY_API_DATASET || 'production';

export function sanityClient() {
  const projectId = sanityProjectId();
  if (!projectId) {
    throw new Error('SANITY_PROJECT_ID is not set. Copy web/.env.example to web/.env and fill it in (see README).');
  }
  client ??= createClient({
    projectId,
    dataset: sanityDataset(),
    // Only used at build time, never sent to the browser. Lets the build read a private dataset.
    token: import.meta.env.SANITY_API_READ_TOKEN || undefined,
    apiVersion: '2026-10-01',
    // Skip the CDN so a rebuild right after Publish never gets stale content.
    useCdn: false,
    perspective: 'published',
  });
  return client;
}

type SanityImage = { asset?: { _ref: string }; alt?: string };

const imageUrl = (image: SanityImage, width: number) =>
  createImageUrlBuilder(sanityClient()).image(image).width(width).auto('format').url();

export function portableTextToHtml(body: unknown) {
  if (!Array.isArray(body)) return '';
  return toHTML(body, {
    components: {
      types: {
        image: ({ value }: { value: SanityImage }) =>
          value.asset
            ? `<img src="${imageUrl(value, 1200)}" alt="${escapeHTML(value.alt ?? '')}" loading="lazy" decoding="async" />`
            : '',
      },
      marks: {
        link: ({ children, value }) => {
          const href: string = value?.href ?? '';
          if (!uriLooksSafe(href)) return children;
          const external = /^https?:\/\//.test(href) && !/^https?:\/\/(www\.)?muzmeshcreative\.com/.test(href);
          return `<a href="${escapeHTML(href)}"${external ? ' rel="noopener" target="_blank"' : ''}>${children}</a>`;
        },
      },
    },
  });
}

/**
 * Article bodies sit under the page's h1, so their headings must start at h2
 * and never skip a level (screen readers and search engines read the outline).
 * Editors and imported posts sometimes start at h3; this shifts the levels
 * used, in order, to h2, h3... The blog post page applies it.
 */
export function normaliseHeadings(html: string) {
  const used = [...new Set([...html.matchAll(/<h([1-6])[\s>]/g)].map((m) => +m[1]))].sort();
  const map = new Map(used.map((level, i) => [level, Math.min(i + 2, 6)]));
  return html.replace(/<(\/?)h([1-6])(?=[\s>])/g, (_, close, level) => `<${close}h${map.get(+level)}`);
}

// GROQ returns null for empty fields; zod's .optional() only accepts undefined.
const dropNulls = (obj: Record<string, unknown>) =>
  Object.fromEntries(Object.entries(obj).filter(([, v]) => v !== null));

/**
 * Astro content loader for a Sanity document type. The query must return
 * `slug` (used as the entry id, so URLs stay /blog/<slug>)
 * and may return `body` (Portable Text, rendered to HTML for `render(entry)`).
 */
export function sanityLoader(query: string): Loader {
  return {
    name: 'sanity-loader',
    load: async ({ store, parseData, generateDigest, logger }) => {
      // Lets the team work on design locally before Sanity is set up.
      // Production builds still fail loudly without a project ID.
      if (!sanityProjectId() && import.meta.env.DEV) {
        logger.warn('SANITY_PROJECT_ID is not set, so this collection is empty. See README to connect Sanity.');
        store.clear();
        return;
      }
      const docs = await sanityClient().fetch<Array<Record<string, unknown>>>(query);
      store.clear();
      for (const { slug, body, ...rest } of docs) {
        const id = String(slug);
        const data = await parseData({ id, data: dropNulls(rest) });
        const html = portableTextToHtml(body);
        store.set({ id, data, rendered: { html }, digest: generateDigest({ data, html }) });
      }
      logger.info(`Loaded ${docs.length} entries from Sanity`);
    },
  };
}

/**
 * Uses `fallback` when Sanity has no entries yet. Until the old posts are
 * imported (cd studio && npm run migrate), the site builds them from the same
 * Markdown files the import reads, so old /blog URLs never 404.
 */
export function withFallback(primary: Loader, fallback: Loader): Loader {
  return {
    name: 'sanity-or-legacy',
    load: async (context) => {
      await primary.load(context);
      if (context.store.keys().length) return;
      context.logger.warn('Nothing in Sanity yet, so this collection is built from studio/scripts/legacy.');
      await fallback.load(context);
    },
  };
}
