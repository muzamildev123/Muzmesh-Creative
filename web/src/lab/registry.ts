// Every section in the lab: where it lives, and how to render it on its own
// for the lab pages (/lab/<id>). Add an entry when a section gets versions;
// remove it once a winner is picked.
import type { LabVersion, LabDial, LabCombo } from '@/lib/lab';
import { getPosts } from '@/lib/blog';
import BlogFeature from './blog-feature/Section.astro';
import { versions as blogFeatureVersions, labDefault as blogFeatureDefault } from './blog-feature/versions';
import { dials as blogFeatureDials, combos as blogFeatureCombos } from './blog-feature/dials';

export type Lab = {
  id: string;
  title: string;
  /** the page the section is on */
  page: string;
  versions: LabVersion[];
  default: string;
  dials?: LabDial[];
  combos?: LabCombo[];
  /** the section component; takes `only` plus the props from load() */
  component: (props: any) => any;
  load: () => Promise<Record<string, unknown>>;
  /** classes of the page wrappers the section's styles expect */
  frame: { main: string; inner: string };
};

export const labs: Lab[] = [
  {
    id: 'blog-feature',
    title: 'Blog: featured post card',
    page: '/blog',
    versions: blogFeatureVersions,
    default: blogFeatureDefault,
    dials: blogFeatureDials,
    combos: blogFeatureCombos,
    component: BlogFeature,
    load: async () => ({ post: (await getPosts())[0] }),
    frame: { main: 'v2-blog', inner: 'mm-container v2-blog-body' },
  },
];
