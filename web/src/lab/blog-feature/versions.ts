import type { LabVersion } from '@/lib/lab';

export const versions: LabVersion[] = [
  { key: 'a', label: 'Receipt', idea: 'The post’s key figures printed as a slip, reusing the homepage receipt and its print-in motion.' },
  { key: 'b', label: 'Duotone cover', idea: 'The post’s photo in black and bone, developing into colour on hover.' },
  { key: 'c', label: 'Workbench chart', idea: 'The post’s figures as a small chart on the dotted workbench, bars growing in on load.' },
  { key: 'd', label: 'Fluted glass', idea: 'A dark estimate seen through fluted glass, with a thin orange edge catching the light.' },
  { key: 'e', label: 'Full-bleed cover', idea: 'Fluted glass fills the card and fades into a single block of editorial copy.' },
  { key: 'f', label: 'Website in cross-section', idea: 'Three physical layers show how a homepage carries an inquiry from a form to an inbox.' },
  { key: 'g', label: 'Headline as frame', idea: 'A panoramic workbench photograph runs between two lines of the featured headline.' },
  { key: 'h', label: 'Paper cutaway', idea: 'A cut in a warm paper sheet reveals the layers of a website and lets the bottom tray extend below the sheet.' },
];

export const labDefault = 'b';
