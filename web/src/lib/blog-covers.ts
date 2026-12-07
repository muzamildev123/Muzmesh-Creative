// Blog cover photos live in src/assets/blog, named after the post's slug, so
// Astro can resize them. A post without a file simply shows no photo.
import type { ImageMetadata } from 'astro';

const files = import.meta.glob<{ default: ImageMetadata }>('/src/assets/blog/*.{jpg,jpeg,png,webp}', { eager: true });
const bySlug = new Map(Object.entries(files).map(([path, mod]) => [path.split('/').pop()!.replace(/\.\w+$/, ''), mod.default]));

export const coverFor = (slug: string) => bySlug.get(slug);
