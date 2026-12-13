export default {
  slug: 'remotelinkkit',
  titleKey: 'project.remotelinkkit.title',
  taglineKey: 'project.remotelinkkit.tagline',
  category: 'desktop',
  status: 'dev',
  showInIndex: true,
  indexSort: 40,
  homeSort: 50,
  bento: { wide: false, theme: 'auto', short: true, coverDark: null, coverLight: null },
  repoUrl: 'https://github.com/CaoHaoran-Dev/RemoteLinkKit',
  releasesUrl: null,
  detailPage: true,
  page: { css: 'main.css', titleKey: 'detail.remotelinkkit.title', sort: 160 },

  homeCard: [
    {
      kind: 'links',
      links: [
        { labelKey: 'project.remotelinkkit.learn', href: '/projects/remotelinkkit/' },
        {
          labelKey: 'project.remotelinkkit.repo',
          href: 'https://github.com/CaoHaoran-Dev/RemoteLinkKit',
          external: 1,
        },
      ],
    },
  ],

  card: [
    { kind: 'prose', paragraphs: ['project.remotelinkkit.body1'] },
    { kind: 'stack-line', valueKey: 'project.remotelinkkit.stack' },
    {
      kind: 'links',
      links: [
        { labelKey: 'project.remotelinkkit.learn', href: '/projects/remotelinkkit/' },
        { labelKey: 'project.remotelinkkit.repo', href: 'https://github.com/CaoHaoran-Dev/RemoteLinkKit', external: 1 },
      ],
    },
  ],

  detail: [
    {
      kind: 'detail-hero',
      eyebrowKey: 'detail.remotelinkkit.eyebrow',
      headingText: 'RemoteLinkKit',
      taglineKey: 'detail.remotelinkkit.tagline',
    },
    { kind: 'back', labelKey: 'detail.backAll', href: '/projects/' },
    { kind: 'prose', paragraphs: ['detail.remotelinkkit.p1'] },
    {
      kind: 'specs',
      rows: [
        { labelKey: 'detail.specs.version', valueText: '1.1.0' },
        { labelKey: 'detail.specs.status', valueKey: 'detail.specs.inDev' },
        { labelKey: 'detail.specs.platform', valueText: 'macOS 13+ · iOS 16+' },
        { labelKey: 'detail.specs.language', valueText: 'Swift 5.9+' },
        { labelKey: 'detail.specs.framework', valueText: 'Network.framework · URLSession · CryptoKit' },
        { labelKey: 'detail.specs.license', valueText: 'MIT License' },
      ],
    },
    {
      kind: 'prose',
      headingKey: 'detail.remotelinkkit.h2.arch',
      paragraphs: ['detail.remotelinkkit.p.arch'],
    },
    {
      kind: 'prose',
      headingKey: 'detail.remotelinkkit.h2.protocol',
      paragraphs: ['detail.remotelinkkit.p.protocol'],
    },
    {
      kind: 'prose',
      headingKey: 'detail.remotelinkkit.h2.security',
      paragraphs: ['detail.remotelinkkit.p.security'],
    },
    {
      kind: 'links',
      headingKey: 'detail.remotelinkkit.h2.links',
      links: [
        {
          labelKey: 'detail.remotelinkkit.viewRepo',
          href: 'https://github.com/CaoHaoran-Dev/RemoteLinkKit',
          external: 1,
        },
      ],
    },
  ],
};
