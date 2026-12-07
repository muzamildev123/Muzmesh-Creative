// @ts-check
import { defineConfig } from 'astro/config';
import mdx from '@astrojs/mdx';
import react from '@astrojs/react';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';

// Old Webflow URLs are redirected in vercel.json (real 301s at the edge),
// not here, so the static build stays clean.
export default defineConfig({
  site: 'https://muzmeshcreative.com',
  trailingSlash: 'never',
  integrations: [
    mdx(),
    react(),
    // Placeholder legal pages are noindex until real text exists; /v2 is the
    // homepage restructure in progress. /lab pages exist only on previews.
    sitemap({ filter: (page) => !/\/(privacy|terms|v2)$/.test(page) && !/\/lab(\/|$)/.test(page) }),
  ],
  vite: {
    plugins: [tailwindcss()],
  },
});
