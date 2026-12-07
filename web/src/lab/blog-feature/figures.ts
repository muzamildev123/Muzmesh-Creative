// Figures for the Receipt (A) and Workbench (C) versions, taken word for word
// from each post's own text. A post without an entry falls back to version B.
export type Figure = { label: string; min: number; max: number; plus?: boolean; text: string };
export type PostFigures = { heading: string; rows: Figure[]; total: { label: string; text: string }; note: string };

export const figures: Record<string, PostFigures> = {
  // "Small business website costs at a glance" table and "basic website" section.
  'small-business-website-cost': {
    heading: 'Website cost, 2026',
    rows: [
      { label: 'DIY builder', min: 100, max: 800, text: '$100–$800/yr' },
      { label: 'Template', min: 500, max: 3000, text: '$500–$3,000' },
      { label: 'Freelancer', min: 1000, max: 7500, text: '$1,000–$7,500' },
      { label: 'Agency', min: 2500, max: 15000, plus: true, text: '$2,500–$15,000+' },
    ],
    total: { label: 'Basic business site', text: '$1k–$5k' },
    note: 'Typical costs in US dollars, from the post.',
  },
};
