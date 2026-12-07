// Style dials and named combos for the blog featured card. A dial without
// `versions` works with every version (A–D); one with `versions` only shows
// for those. The first option of each dial is the live look and
// needs no CSS; the rules below style the others and load only while the lab
// is on. When a mix wins, move its rules into styles/v2.css and delete the rest.
import type { LabDial, LabCombo } from '@/lib/lab';

export const dials: LabDial[] = [
  // Only B shows the post's photo (A and C have none; D has its own artwork).
  { key: 'image', label: 'Image', versions: ['b'], options: [
    { key: 'duotone', label: 'Duotone' },
    { key: 'natural', label: 'Natural' },
    { key: 'mono', label: 'Mono' },
  ] },
  { key: 'heading', label: 'Heading', options: [
    { key: 'large', label: 'Large' },
    { key: 'medium', label: 'Medium' },
    { key: 'small', label: 'Small' },
  ] },
  { key: 'card', label: 'Card', options: [
    { key: 'panel', label: 'Panel' },
    { key: 'flat', label: 'Flat' },
    { key: 'ruled', label: 'Ruled' },
  ] },
  { key: 'motion', label: 'Motion', options: [
    { key: 'on', label: 'On' },
    { key: 'off', label: 'Off' },
  ] },
];

// Starting points to compare; add more with the lab bar's "Copy mix".
export const combos: LabCombo[] = [
  { name: 'Editorial', version: 'c', dials: { heading: 'medium', card: 'ruled' }, note: 'Chart, smaller title, hairlines only.' },
  { name: 'Quiet photo', version: 'b', dials: { image: 'mono', card: 'flat' }, note: 'Grey photo, no panel.' },
  { name: 'Warm photo', version: 'b', dials: { image: 'natural', heading: 'medium' }, note: 'Photo in colour from the start.' },
];

const S = (dial: string, option: string) => `[data-s-${dial}="${option}"]`;
export const dialCss = `
${S('image', 'natural')} .v2-cover img{filter:none}
${S('image', 'natural')} .v2-cover::after{opacity:0}
${S('image', 'mono')} .v2-cover::after{opacity:0}
${S('image', 'mono')} .v2-cover:not(.fluted-cover) img{filter:grayscale(1) contrast(1.04)}
${S('heading', 'medium')} .v2-blog-feature .v2-blog-feature-h{font-size:var(--mm-type-h3);font-weight:var(--mm-type-h3-w);line-height:var(--mm-type-h3-lh);letter-spacing:var(--mm-type-h3-ls);max-width:22ch}
${S('heading', 'small')} .v2-blog-feature .v2-blog-feature-h{font-size:var(--mm-type-h4);font-weight:var(--mm-type-h4-w);line-height:var(--mm-type-h4-lh);letter-spacing:var(--mm-type-h4-ls);max-width:30ch}
${S('card', 'flat')} .v2-blog-feature{border-color:transparent;background-color:transparent}
${S('card', 'ruled')} .v2-blog-feature{border-radius:0;border-inline-color:transparent;background-color:transparent}
${S('motion', 'off')} .v2-blog-feature, ${S('motion', 'off')} .v2-blog-feature *{animation:none!important;transition:none!important}
${S('motion', 'off')} .v2-blog-feature:hover .v2-cover img{transform:none}
`;
