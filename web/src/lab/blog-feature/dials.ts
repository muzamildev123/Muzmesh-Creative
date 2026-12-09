// Style dials and named combos for the blog featured card. A dial without
// `versions` works with every version; one with `versions` only shows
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
    { key: 'edge-fade', label: 'Edge Fade' },
    { key: 'glass-catch', label: 'Light catches on the glass' },
  ] },
  { key: 'heading', label: 'Heading', versions: ['a', 'b', 'c', 'd', 'e', 'f'], options: [
    { key: 'large', label: 'Large' },
    { key: 'medium', label: 'Medium' },
    { key: 'small', label: 'Small' },
  ] },
  { key: 'card', label: 'Card', versions: ['a', 'b', 'c', 'd', 'e', 'f'], options: [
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
  { name: 'Light catches on the glass', version: 'b', dials: { image: 'glass-catch', heading: 'medium' }, note: 'Two fixed glass edges share a narrow orange reflection.' },
  { name: 'Edge Fade', version: 'b', dials: { image: 'edge-fade', heading: 'medium' }, note: 'The orange reflection catches on each glass rib as the pointer moves.' },
];

const S = (dial: string, option: string) => `[data-s-${dial}="${option}"]`;
const glassStyle = `:is(${S('image', 'edge-fade')}, ${S('image', 'glass-catch')})`;
export const dialCss = `
${S('image', 'natural')} .v2-cover img{filter:none}
${S('image', 'natural')} .v2-cover::after{opacity:0}
${S('image', 'mono')} .v2-cover::after{opacity:0}
${S('image', 'mono')} .v2-cover:not(.fluted-cover) img{filter:grayscale(1) contrast(1.04)}
.v2-cover img[data-edge-glass] { display: none; }
${glassStyle} .v2-blog-feature:has([data-edge-fade]) {
  position: relative;
  background-image: none;
}
${glassStyle} :where(.v2-blog-feature:has([data-edge-fade])):hover {
  border-color: var(--mm-hair);
}
${glassStyle} .v2-blog-feature:has([data-edge-fade]) .v2-blog-read svg {
  transform: none;
}
${glassStyle} .v2-blog-feature:has([data-edge-fade]) .v2-blog-feature-copy {
  position: relative;
  z-index: 1;
}
${glassStyle} .v2-blog-feature:has([data-edge-fade]) .v2-blog-feature-foot {
  margin-top: var(--mm-space-6);
  padding-top: 0;
  flex-direction: column;
  align-items: flex-start;
  gap: var(--mm-space-5);
}
${glassStyle} .v2-blog-feature-cover:has([data-edge-fade]) {
  background: transparent;
  border: 0;
  mask-image: linear-gradient(to top, transparent, var(--mm-c-black) 32%);
}
${glassStyle} .v2-cover:has([data-edge-fade]) img {
  position: absolute;
  inset: 0;
  filter: grayscale(1) brightness(.29);
  transition: none;
  transform: none;
}
${S('image', 'edge-fade')} .v2-cover:has([data-edge-reference]) img[data-edge-glass] {
  display: block;
  filter: grayscale(1) brightness(.92);
}
${glassStyle} .v2-cover:has([data-edge-fade])::after { opacity: 0; }
${glassStyle} .v2-blog-feature.has-cover[hidden]:has([data-edge-fade]) { display: none; }
${glassStyle} [data-edge-fade]:not([hidden]) {
  display: block;
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
}
@media (min-width: 768px) {
  ${glassStyle} .v2-blog-feature.has-cover:has([data-edge-fade]) {
    container-type: inline-size;
    grid-template-columns: minmax(0, 3fr) minmax(0, 2fr);
    min-height: clamp(430px, 45vw, 500px);
  }
  ${glassStyle} .v2-blog-feature.has-cover:has([data-edge-fade]) .v2-blog-feature-copy {
    justify-content: center;
    padding-inline: var(--mm-space-8) 0;
  }
  ${glassStyle} .v2-blog-feature-cover:has([data-edge-fade]) {
    aspect-ratio: auto;
    position: absolute;
    inset: 0;
    mask-image: linear-gradient(to right, transparent 20%, var(--mm-hair) 46%, var(--mm-c-black) 76%);
  }
  ${glassStyle}${S('heading', 'medium')} .v2-blog-feature:has([data-edge-fade]) .v2-blog-feature-h {
    font-size: clamp(26px, 2.75cqw, 40px);
    max-width: 22ch;
  }
}
${S('heading', 'medium')} .v2-blog-feature .v2-blog-feature-h{font-size:var(--mm-type-h3);font-weight:var(--mm-type-h3-w);line-height:var(--mm-type-h3-lh);letter-spacing:var(--mm-type-h3-ls);max-width:22ch}
${S('heading', 'small')} .v2-blog-feature .v2-blog-feature-h{font-size:var(--mm-type-h4);font-weight:var(--mm-type-h4-w);line-height:var(--mm-type-h4-lh);letter-spacing:var(--mm-type-h4-ls);max-width:30ch}
${S('card', 'flat')} .v2-blog-feature{border-color:transparent;background-color:transparent}
${S('card', 'ruled')} .v2-blog-feature{border-radius:0;border-inline-color:transparent;background-color:transparent}
${S('motion', 'off')} .v2-blog-feature, ${S('motion', 'off')} .v2-blog-feature *{animation:none!important;transition:none!important}
${S('motion', 'off')} .v2-blog-feature:hover .v2-cover img{transform:none}
`;
