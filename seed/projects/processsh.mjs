export default {
  slug: 'processsh',
  titleKey: 'project.processSH.title',
  taglineKey: 'project.processSH.tagline',
  category: 'desktop',
  status: 'released',
  showInIndex: true,
  indexSort: 20,
  homeSort: 20,
  bento: {
    wide: false,
    theme: 'light',
    short: false,
    coverDark: 'assets/images/ProcessSHDemo-Light.png',
    coverLight: null,
    webp: 'assets/images/ProcessSHDemo-Light.webp',
    width: 506,
    height: 433,
  },
  repoUrl: 'https://github.com/CaoHaoran-Dev/ProcessSH',
  releasesUrl: 'https://github.com/CaoHaoran-Dev/ProcessSH/releases',
  detailPage: true,
  page: { css: 'main.css', titleKey: 'detail.processSH.title', sort: 110 },

  homeCard: [
    {
      kind: 'links',
      links: [
        { labelKey: 'project.processSH.learn', href: '/projects/processsh/' },
        {
          labelKey: 'project.processSH.download',
          href: 'https://downloads.caohaoran.dpdns.org/downloads/processsh/ProcessSH-Setup-framework-dependent.exe',
        },
      ],
    },
  ],

  card: [
    { kind: 'prose', paragraphs: ['project.processSH.body1', 'project.processSH.body2'] },
    { kind: 'stack-line', valueKey: 'project.processSH.stack' },
    {
      kind: 'links',
      links: [
        { labelKey: 'project.processSH.learn', href: '/projects/processsh/' },
        { labelKey: 'project.processSH.repo', href: 'https://github.com/CaoHaoran-Dev/ProcessSH', external: 1 },
      ],
    },
  ],

  detail: [
    {
      kind: 'detail-hero',
      eyebrowKey: 'detail.processSH.eyebrow',
      headingText: 'ProcessSH',
      taglineKey: 'detail.processSH.tagline',
    },
    { kind: 'back', labelKey: 'detail.backAll', href: '/projects/' },
    { kind: 'prose', paragraphs: ['detail.processSH.p1'] },
    {
      kind: 'download',
      href: 'https://downloads.caohaoran.dpdns.org/downloads/processsh/ProcessSH-Setup-framework-dependent.exe',
      labelKey: 'detail.processSH.download',
      noteKey: 'detail.processSH.note',
    },
    {
      kind: 'specs',
      rows: [
        { labelKey: 'detail.specs.platform', valueKey: 'detail.specs.windows' },
        { labelKey: 'detail.specs.framework', valueText: 'C# · WinUI 3 · Windows App SDK' },
        { labelKey: 'detail.specs.runtime', valueText: 'PowerShell 7+' },
        { labelKey: 'detail.specs.arch', valueKey: 'detail.specs.archValue' },
        { labelKey: 'detail.specs.license', valueText: 'MIT License' },
      ],
    },
    {
      kind: 'prose',
      headingKey: 'detail.processSH.h2.features',
      paragraphs: ['detail.processSH.p.features'],
    },
    {
      kind: 'prose',
      headingKey: 'detail.processSH.h2.appearance',
      paragraphs: ['detail.processSH.p.appearance'],
    },
    { kind: 'prose', headingKey: 'detail.processSH.h2.hotkey', paragraphs: ['detail.processSH.p.hotkey'] },
    { kind: 'prose', headingKey: 'detail.processSH.h2.tray', paragraphs: ['detail.processSH.p.tray'] },
    { kind: 'prose', headingKey: 'detail.processSH.h2.lang', paragraphs: ['detail.processSH.p.lang'] },
    {
      kind: 'links',
      headingKey: 'detail.processSH.h2.links',
      links: [
        { labelKey: 'detail.processSH.viewRepo', href: 'https://github.com/CaoHaoran-Dev/ProcessSH', external: 1 },
        {
          labelKey: 'detail.processSH.releases',
          href: 'https://github.com/CaoHaoran-Dev/ProcessSH/releases',
          external: 1,
        },
      ],
    },
  ],
};
