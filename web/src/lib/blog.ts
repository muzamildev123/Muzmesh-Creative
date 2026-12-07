// Blog posts for the v2 pages: newest first, each with its topic, short answer,
// reading time, and (for the article page) its HTML with ids on the h2s and a
// contents list built from them.
import { getCollection, type CollectionEntry } from 'astro:content';
import { normaliseHeadings } from '@/lib/sanity';
import { posts as fallback, topics, type BlogTopic } from '@/data/blog-v2';

export type Post = {
  slug: string;
  entry: CollectionEntry<'blog'>;
  title: string;
  description: string;
  author: string;
  pubDate: Date;
  updatedDate?: Date;
  topic?: BlogTopic;
  topicLabel?: string;
  short?: string;
  minutes: number;
  html: string | null;
  toc: { id: string; text: string }[];
};

const text = (html: string) =>
  html.replace(/<[^>]+>/g, ' ').replace(/&nbsp;|&#160;/g, ' ').replace(/&amp;/g, '&').replace(/&[#\w]+;/g, '').replace(/\s+/g, ' ').trim();

const slugify = (s: string) =>
  s.toLowerCase().replace(/[’']/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60) || 'section';

// A heading "repeats" the title when most of the title's words are in it
// (loose, so a typo in the imported heading still counts).
const same = (heading: string, title: string) => {
  const words = (s: string) => s.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
  const h = new Set(words(heading));
  const t = words(title);
  return t.length > 0 && t.filter((w) => h.has(w)).length / t.length >= 0.7;
};

/** Drops a heading at the very top that repeats the post title (imported posts
 * often start with one), since the page already shows the title as its h1. */
function withoutRepeatedTitle(html: string, title: string) {
  const first = html.match(/^\s*(?:<p>\s*<\/p>\s*)*<(h[1-6])[^>]*>([\s\S]*?)<\/\1>/);
  return first && same(text(first[2]), title) ? html.slice(first[0].length) : html;
}

/** Adds ids to the h2s (for the contents list) and returns them in order.
 * Posts with fewer than four h2s (some imports put their sections a level
 * lower) list their h3s too. */
function withAnchors(html: string) {
  const deep = (html.match(/<h2[\s>]/g) ?? []).length < 4;
  const toc: { id: string; text: string }[] = [];
  const used = new Set<string>();
  const pattern = deep ? /<(h[23])([^>]*)>([\s\S]*?)<\/\1>/g : /<(h2)([^>]*)>([\s\S]*?)<\/\1>/g;
  const out = html.replace(pattern, (_, tag: string, attrs: string, inner: string) => {
    const label = text(inner);
    if (!label) return `<${tag}${attrs}>${inner}</${tag}>`;
    let id = slugify(label);
    for (let n = 2; used.has(id); n++) id = `${slugify(label)}-${n}`;
    used.add(id);
    toc.push({ id, text: label });
    return `<${tag}${attrs.replace(/\sid="[^"]*"/, '')} id="${id}">${inner}</${tag}>`;
  });
  return { html: out, toc };
}

export async function getPosts(): Promise<Post[]> {
  const entries = await getCollection('blog');
  return entries
    .map((entry) => {
      const d = entry.data;
      const raw = entry.rendered?.html ? withoutRepeatedTitle(normaliseHeadings(entry.rendered.html), d.title) : null;
      const { html, toc } = raw ? withAnchors(raw) : { html: null, toc: [] };
      const topic = (d.topic ?? fallback[entry.id]?.topic) || undefined;
      return {
        slug: entry.id,
        entry,
        title: d.title,
        description: d.description,
        author: d.author,
        pubDate: d.pubDate,
        updatedDate: d.updatedDate,
        topic,
        topicLabel: topics.find((t) => t.id === topic)?.label,
        short: (d.short ?? fallback[entry.id]?.short) || undefined,
        minutes: Math.max(1, Math.round((raw ? text(raw).split(' ').length : 0) / 230)),
        html,
        toc,
      };
    })
    .sort((a, b) => b.pubDate.valueOf() - a.pubDate.valueOf());
}

const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
/** "17 Sep 2026" (en-GB would print "Sept"). */
export const formatDate = (date: Date) => `${date.getUTCDate()} ${months[date.getUTCMonth()]} ${date.getUTCFullYear()}`;
