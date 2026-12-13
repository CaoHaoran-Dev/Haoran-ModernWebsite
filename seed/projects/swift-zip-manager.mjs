export default {
  slug: 'swift-zip-manager',
  titleKey: 'project.swiftZip.title',
  taglineKey: 'project.swiftZip.tagline',
  category: 'desktop',
  status: 'beta',
  showInIndex: true,
  indexSort: 30,
  homeSort: 40,
  bento: { wide: false, theme: 'auto', short: true, coverDark: null, coverLight: null },
  repoUrl: 'https://github.com/CaoHaoran-Dev/Swift-Zip-Manager',
  releasesUrl: 'https://github.com/CaoHaoran-Dev/Swift-Zip-Manager/releases',
  detailPage: true,
  page: { css: 'main.css', titleKey: 'detail.swiftZip.title', sort: 120 },

  homeCard: [
    {
      kind: 'links',
      links: [
        { labelKey: 'project.swiftZip.learn', href: '/projects/swift-zip-manager/' },
        {
          labelKey: 'project.swiftZip.download',
          href: 'https://downloads.caohaoran.dpdns.org/downloads/swift-zip-manager/Swift.Zip.Manager.zip',
        },
      ],
    },
  ],

  card: [
    { kind: 'prose', paragraphs: ['project.swiftZip.body1', 'project.swiftZip.body2'] },
    { kind: 'stack-line', valueKey: 'project.swiftZip.stack' },
    {
      kind: 'links',
      links: [
        { labelKey: 'project.swiftZip.learn', href: '/projects/swift-zip-manager/' },
        { labelKey: 'project.swiftZip.repo', href: 'https://github.com/CaoHaoran-Dev/Swift-Zip-Manager', external: 1 },
      ],
    },
  ],

  detail: [
    {
      kind: 'detail-hero',
      eyebrowKey: 'detail.swiftZip.eyebrow',
      headingText: 'Swift Zip Manager',
      taglineKey: 'detail.swiftZip.tagline',
    },
    { kind: 'back', labelKey: 'detail.backAll', href: '/projects/' },
    { kind: 'prose', paragraphs: ['detail.swiftZip.p1'] },
    {
      kind: 'download',
      href: 'https://downloads.caohaoran.dpdns.org/downloads/swift-zip-manager/Swift.Zip.Manager.zip',
      labelKey: 'detail.swiftZip.download',
      noteKey: 'detail.swiftZip.note',
    },
    {
      kind: 'specs',
      rows: [
        { labelKey: 'detail.specs.version', valueText: '1.0.0-Beta.9' },
        { labelKey: 'detail.specs.status', valueKey: 'detail.specs.inDev' },
        { labelKey: 'detail.specs.platform', valueText: 'macOS 13.5+' },
        { labelKey: 'detail.specs.language', valueText: 'Swift 5' },
        { labelKey: 'detail.specs.framework', valueText: 'SwiftUI' },
        { labelKey: 'detail.specs.license', valueText: 'MIT License' },
      ],
    },
    {
      kind: 'prose',
      headingKey: 'detail.swiftZip.h2.formats',
      paragraphs: ['detail.swiftZip.p.formats'],
    },
    {
      kind: 'prose',
      headingKey: 'detail.swiftZip.h2.browsing',
      paragraphs: ['detail.swiftZip.p.browsing'],
    },
    {
      kind: 'prose',
      headingKey: 'detail.swiftZip.h2.interface',
      paragraphs: ['detail.swiftZip.p.interface'],
    },
    {
      kind: 'prose',
      headingKey: 'detail.swiftZip.h2.devMode',
      paragraphs: ['detail.swiftZip.p.devMode'],
    },
    {
      kind: 'links',
      headingKey: 'detail.swiftZip.h2.links',
      links: [
        {
          labelKey: 'detail.swiftZip.viewRepo',
          href: 'https://github.com/CaoHaoran-Dev/Swift-Zip-Manager',
          external: 1,
        },
        {
          labelKey: 'detail.swiftZip.releases',
          href: 'https://github.com/CaoHaoran-Dev/Swift-Zip-Manager/releases',
          external: 1,
        },
      ],
    },
  ],
};
