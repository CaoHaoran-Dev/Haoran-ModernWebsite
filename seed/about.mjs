/** about.mjs — /about/ 区块 */

export const aboutBlocks = [
  {
    kind: 'detail-hero',
    eyebrowKey: 'about.eyebrow',
    headingText: 'Haoran Cao',
    taglineKey: 'about.tagline',
  },
  { kind: 'back', labelKey: 'about.back', href: '/' },
  { kind: 'prose', paragraphs: ['about.p1', 'about.p2', 'about.p3'] },
  {
    kind: 'links',
    headingKey: 'about.elsewhere',
    links: [{ labelKey: 'detail.github', href: 'https://github.com/CaoHaoran-Dev', external: 1 }],
  },
];
