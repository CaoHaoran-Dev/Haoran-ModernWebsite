export default {
  slug: 'taskview',
  titleKey: 'project.taskview.title',
  taglineKey: 'project.taskview.tagline',
  category: 'desktop',
  status: 'dev',
  showInIndex: true,
  indexSort: 60,
  homeSort: null,
  bento: { wide: false, theme: 'auto', short: true, coverDark: null, coverLight: null },
  repoUrl: 'https://github.com/CaoHaoran-Dev/TaskView',
  releasesUrl: 'https://github.com/CaoHaoran-Dev/TaskView/releases',
  detailPage: true,
  page: { css: 'main.css', titleKey: 'detail.taskview.title', sort: 130 },

  homeCard: [],

  card: [
    { kind: 'prose', paragraphs: ['project.taskview.body1', 'project.taskview.body2'] },
    { kind: 'stack-line', valueKey: 'project.taskview.stack' },
    {
      kind: 'links',
      links: [
        { labelKey: 'project.taskview.learn', href: '/projects/taskview/' },
        { labelKey: 'project.taskview.repo', href: 'https://github.com/CaoHaoran-Dev/TaskView', external: 1 },
      ],
    },
  ],

  detail: [
    {
      kind: 'detail-hero',
      eyebrowKey: 'detail.taskview.eyebrow',
      headingText: 'TaskView',
      taglineKey: 'detail.taskview.tagline',
    },
    { kind: 'back', labelKey: 'detail.backAll', href: '/projects/' },
    { kind: 'prose', paragraphs: ['detail.taskview.p1'] },
    {
      kind: 'download',
      href: 'https://downloads.caohaoran.dpdns.org/downloads/taskview/TaskView.zip',
      labelKey: 'detail.taskview.download',
      noteKey: 'detail.taskview.note',
    },
    {
      kind: 'specs',
      rows: [
        { labelKey: 'detail.specs.version', valueText: '1.0.0-Alpha.1' },
        { labelKey: 'detail.specs.status', valueKey: 'detail.specs.inDev' },
        { labelKey: 'detail.specs.platform', valueText: 'macOS 12.4+' },
        { labelKey: 'detail.specs.language', valueText: 'Swift 5' },
        { labelKey: 'detail.specs.framework', valueText: 'SwiftUI · libproc · sysctl' },
        { labelKey: 'detail.specs.license', valueText: 'GPL-3.0' },
      ],
    },
    {
      kind: 'prose',
      headingKey: 'detail.taskview.h2.features',
      paragraphs: ['detail.taskview.p.features1', 'detail.taskview.p.features2'],
    },
    { kind: 'prose', headingKey: 'detail.taskview.h2.issues', paragraphs: ['detail.taskview.p.issues'] },
    {
      kind: 'links',
      headingKey: 'detail.taskview.h2.links',
      links: [
        { labelKey: 'detail.taskview.viewRepo', href: 'https://github.com/CaoHaoran-Dev/TaskView', external: 1 },
        {
          labelKey: 'detail.taskview.releases',
          href: 'https://github.com/CaoHaoran-Dev/TaskView/releases',
          external: 1,
        },
      ],
    },
  ],
};
