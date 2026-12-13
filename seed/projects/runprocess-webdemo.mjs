export default {
  slug: 'runprocess-webdemo',
  titleKey: 'detail.webdemo.title',
  taglineKey: 'detail.webdemo.tagline',
  category: 'web',
  status: 'released',
  showInIndex: false,
  indexSort: 80,
  homeSort: null,
  bento: { wide: false, theme: 'auto', short: true, coverDark: null, coverLight: null },
  repoUrl: 'https://github.com/CaoHaoran-Dev/Process-WebHub',
  releasesUrl: null,
  detailPage: true,
  page: { css: 'main.css', titleKey: 'detail.webdemo.title', sort: 170 },

  homeCard: [],
  card: [],

  detail: [
    {
      kind: 'detail-hero',
      eyebrowKey: 'detail.webdemo.eyebrow',
      headingKey: 'detail.webdemo.h1',
      taglineKey: 'detail.webdemo.tagline',
    },
    { kind: 'back', labelKey: 'detail.runprocessBack', href: '/projects/runprocess/' },
    { kind: 'prose', paragraphs: ['detail.webdemo.p1'] },
    {
      kind: 'download',
      href: 'https://CaoHaoran-Dev.github.io/Process-WebHub/',
      labelKey: 'detail.webdemo.open',
      noteKey: 'detail.webdemo.note',
    },
    {
      kind: 'specs',
      rows: [
        { labelKey: 'detail.specs.platform', valueKey: 'detail.specs.browser' },
        { labelKey: 'detail.specs.stack', valueText: 'HTML · CSS · JavaScript' },
        { labelKey: 'detail.specs.storage', valueText: 'localStorage' },
        { labelKey: 'detail.specs.backend', valueKey: 'detail.specs.noBackend' },
        { labelKey: 'detail.specs.license', valueText: 'MIT License' },
      ],
    },
    {
      kind: 'prose',
      headingKey: 'detail.webdemo.h2.desktop',
      paragraphs: ['detail.webdemo.p.desktop'],
    },
    { kind: 'prose', headingKey: 'detail.webdemo.h2.shell', paragraphs: ['detail.webdemo.p.shell'] },
    {
      kind: 'prose',
      headingKey: 'detail.webdemo.h2.languages',
      paragraphs: ['detail.webdemo.p.languages'],
    },
    { kind: 'prose', headingKey: 'detail.webdemo.h2.why', paragraphs: ['detail.webdemo.p.why'] },
    { kind: 'prose', headingKey: 'detail.webdemo.h2.limits', paragraphs: ['detail.webdemo.p.limits'] },
    {
      kind: 'links',
      headingKey: 'detail.webdemo.h2.links',
      links: [
        {
          labelKey: 'detail.webdemo.viewRepo',
          href: 'https://github.com/CaoHaoran-Dev/Process-WebHub',
          external: 1,
        },
        {
          labelKey: 'detail.webdemo.tryDemo',
          href: 'https://CaoHaoran-Dev.github.io/Process-WebHub/runprocess',
          external: 1,
        },
      ],
    },
  ],
};
