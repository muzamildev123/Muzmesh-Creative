// @ts-check
import { defineConfig } from 'astro/config';
import mdx from '@astrojs/mdx';
import react from '@astrojs/react';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';
import labDevApi from './scripts/lab-dev-api.mjs';

// Old Webflow URLs are redirected in vercel.json (real 301s at the edge),
// not here, so the static build stays clean.
export default defineConfig({
  site: 'https://muzmeshcreative.com',
  trailingSlash: 'never',
  integrations: [
    mdx(),
    // Dev server only: the Lab bar's "Pick this" button saves picks.
    labDevApi(),
    react(),
    // Placeholder legal pages are noindex until real text exists; /v2 is the
    // homepage restructure in progress. /lab pages exist only on previews.
    sitemap({ filter: (page) => !/\/(privacy|terms|v2)$/.test(page) && !/\/lab(\/|$)/.test(page) }),
  ],
  vite: {
    plugins: [tailwindcss()],
    // Picks and removals saved from the Lab bar: pages read these files
    // fresh, so the dev server needn't reload the page on its own.
    server: { watch: { ignored: ['**/src/lab/decisions.json', '**/src/lab/removed.json'] } },
  },
});
