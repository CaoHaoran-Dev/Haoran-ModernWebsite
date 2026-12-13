export default {
  slug: 'runprocess',
  titleKey: 'project.runprocess.title',
  taglineKey: 'project.runprocess.tagline',
  category: 'desktop',
  status: 'released',
  showInIndex: true,
  indexSort: 10,
  homeSort: 10,
  bento: {
    wide: true,
    theme: 'navy',
    short: false,
    coverDark: 'assets/images/RunProcessDemo-Dark.png',
    coverLight: null,
    webp: 'assets/images/RunProcessDemo-Dark.webp',
    width: 882,
    height: 346,
  },
  repoUrl: 'https://github.com/CaoHaoran-Dev/RunProcess',
  releasesUrl: 'https://github.com/CaoHaoran-Dev/RunProcess/releases',
  detailPage: true,
  page: { css: 'main.css', titleKey: 'detail.runprocess.title', sort: 100 },

  homeCard: [
    {
      kind: 'links',
      links: [
        { labelKey: 'project.runprocess.learn', href: '/projects/runprocess/' },
        {
          labelKey: 'project.runprocess.download',
          href: 'https://downloads.caohaoran.dpdns.org/downloads/runprocess/RunProcess.zip',
        },
      ],
    },
  ],

  card: [
    { kind: 'prose', paragraphs: ['rp.intro', 'rp.card2', 'rp.card3'] },
    { kind: 'stack-line', valueKey: 'rp.stack' },
    {
      kind: 'links',
      links: [
        { labelKey: 'project.runprocess.learn', href: '/projects/runprocess/' },
        { labelKey: 'project.runprocess.repo', href: 'https://github.com/CaoHaoran-Dev/RunProcess', external: 1 },
        {
          labelKey: 'project.runprocess.tryWeb',
          href: 'https://CaoHaoran-Dev.github.io/Process-WebHub/runprocess',
          external: 1,
        },
      ],
    },
  ],

  detail: [
    {
      kind: 'detail-hero',
      eyebrowKey: 'rp.eyebrow',
      headingText: 'RunProcess',
      taglineKey: 'rp.tagline',
    },
    { kind: 'back', labelKey: 'detail.backAll', href: '/projects/' },
    { kind: 'prose', paragraphs: ['rp.intro'] },
    {
      kind: 'download',
      href: 'https://downloads.caohaoran.dpdns.org/downloads/runprocess/RunProcess.zip',
      labelKey: 'rp.download',
      noteKey: 'rp.note',
    },
    {
      kind: 'specs',
      rows: [
        { labelKey: 'detail.specs.version', valueText: '3.6.3' },
        { labelKey: 'detail.specs.platform', valueText: 'macOS 13.0+' },
        { labelKey: 'detail.specs.framework', valueText: 'SwiftUI · Sparkle' },
        { labelKey: 'detail.specs.hotkey', valueKey: 'rp.spec.hotkey' },
        { labelKey: 'detail.specs.appearance', valueText: 'None · Frosted Glass · Liquid Glass' },
        { labelKey: 'detail.specs.license', valueText: 'MIT License' },
      ],
    },
    { kind: 'prose', headingKey: 'rp.h2.whatsnew', paragraphs: ['rp.p.whatsnew'] },
    { kind: 'prose', headingKey: 'rp.h2.run', paragraphs: ['rp.p.run'] },
    { kind: 'prose', headingKey: 'rp.h2.find', paragraphs: ['rp.p.find'] },
    { kind: 'prose', headingKey: 'rp.h2.look', paragraphs: ['rp.p.look'] },
    { kind: 'prose', headingKey: 'rp.h2.control', paragraphs: ['rp.p.control'] },
    { kind: 'prose', headingKey: 'rp.h2.remote', paragraphs: ['rp.p.remote'] },
    { kind: 'prose', headingKey: 'rp.h2.yours', paragraphs: ['rp.p.yours'] },
    {
      kind: 'specs',
      headingKey: 'rp.h2.shortcuts',
      rows: [
        { labelText: '⌘⌥R', valueKey: 'rp.shortcut.showHide' },
        { labelText: '⌘N', valueKey: 'rp.shortcut.newWindow' },
        { labelText: '⌘W', valueKey: 'rp.shortcut.hide' },
        { labelText: '⌘,', valueKey: 'rp.shortcut.settings' },
        { labelText: '⌘/', valueKey: 'rp.shortcut.help' },
        { labelText: '⌘U', valueKey: 'rp.shortcut.update' },
        { labelText: '⌘Q', valueKey: 'rp.shortcut.quit' },
        { labelText: 'Enter', valueKey: 'rp.shortcut.execute' },
        { labelText: '⇧Enter', valueKey: 'rp.shortcut.newline' },
        { labelText: 'Tab', valueKey: 'rp.shortcut.completion' },
        { labelText: '↑ / ↓', valueKey: 'rp.shortcut.history' },
        { labelText: '⌘H', valueKey: 'rp.shortcut.historySearch' },
        { labelText: '⌘R', valueKey: 'rp.shortcut.rerun' },
      ],
    },
    { kind: 'prose', paragraphs: ['rp.p.shortcuts'] },
    { kind: 'prose', headingKey: 'rp.h2.session', paragraphs: ['rp.p.session'] },
    { kind: 'prose', headingKey: 'rp.h2.files', paragraphs: ['rp.p.files'] },
    { kind: 'prose', headingKey: 'rp.h2.intents', paragraphs: ['rp.p.intents'] },
    { kind: 'prose', headingKey: 'rp.h2.install', paragraphs: ['rp.p.install'] },
    { kind: 'prose', headingKey: 'rp.h2.updates', paragraphs: ['rp.p.updates'] },
    {
      kind: 'prose',
      headingKey: 'rp.h2.demo',
      paragraphs: [
        {
          valueKey: 'rp.p.demo',
          labelKey: 'rp.link.demo',
          href: '/projects/runprocess-webdemo/',
        },
      ],
    },
    {
      kind: 'links',
      headingKey: 'rp.h2.links',
      links: [
        { labelKey: 'rp.viewRepo', href: 'https://github.com/CaoHaoran-Dev/RunProcess', external: 1 },
        {
          labelKey: 'rp.releases',
          href: 'https://github.com/CaoHaoran-Dev/RunProcess/releases',
          external: 1,
        },
      ],
    },
  ],
};
