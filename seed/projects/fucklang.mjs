const RELEASE = 'https://github.com/CaoHaoran-Dev/FuckLang/releases/latest/download';

export default {
  slug: 'fucklang',
  titleKey: 'project.fucklang.title',
  taglineKey: 'project.fucklang.tagline',
  category: 'tooling',
  status: 'released',
  showInIndex: true,
  indexSort: 50,
  homeSort: 30,
  bento: {
    wide: false,
    theme: 'light',
    short: false,
    coverDark: 'assets/images/FuckLangDemo-Dark.png',
    coverLight: null,
    webp: 'assets/images/FuckLangDemo-Dark.webp',
    width: 682,
    height: 483,
  },
  repoUrl: 'https://github.com/CaoHaoran-Dev/FuckLang',
  releasesUrl: 'https://github.com/CaoHaoran-Dev/FuckLang/releases',
  detailPage: true,
  page: { css: 'main.css', titleKey: 'detail.fucklang.title', sort: 140 },

  homeCard: [
    {
      kind: 'links',
      links: [
        { labelKey: 'project.fucklang.learn', href: '/projects/fucklang/' },
        {
          labelKey: 'project.fucklang.download',
          href: 'https://github.com/CaoHaoran-Dev/FuckLang/releases',
          downloadAuto: 'fucklang',
        },
      ],
    },
  ],

  card: [
    { kind: 'prose', paragraphs: ['project.fucklang.body1', 'project.fucklang.body2'] },
    { kind: 'stack-line', valueKey: 'project.fucklang.stack' },
    {
      kind: 'links',
      links: [
        { labelKey: 'project.fucklang.learn', href: '/projects/fucklang/' },
        { labelKey: 'project.fucklang.repo', href: 'https://github.com/CaoHaoran-Dev/FuckLang', external: 1 },
      ],
    },
  ],

  detail: [
    {
      kind: 'detail-hero',
      eyebrowKey: 'detail.fucklang.eyebrow',
      headingText: 'FuckLang',
      taglineKey: 'detail.fucklang.tagline',
    },
    { kind: 'back', labelKey: 'detail.backAll', href: '/projects/' },
    { kind: 'prose', paragraphs: ['detail.fucklang.p1'] },
    {
      kind: 'download-widget',
      headingKey: 'detail.fucklang.h2.downloads',
      widget: 'fucklang-arch',
      options: [
        { labelText: 'macOS (Apple Silicon)', href: `${RELEASE}/fucklang-darwin-arm64` },
        { labelText: 'macOS (Intel)', href: `${RELEASE}/fucklang-darwin-amd64` },
        { labelText: 'Linux (ARM64)', href: `${RELEASE}/fucklang-linux-arm64` },
        { labelText: 'Linux (x86_64)', href: `${RELEASE}/fucklang-linux-amd64` },
        { labelText: 'Linux (RISC-V)', href: `${RELEASE}/fucklang-linux-riscv64` },
        { labelText: 'Linux (LoongArch64)', href: `${RELEASE}/fucklang-linux-loong64` },
        { labelText: 'Windows (ARM64)', href: `${RELEASE}/fucklang-windows-arm64.exe` },
        { labelText: 'Windows (x64)', href: `${RELEASE}/fucklang-windows-amd64.exe` },
      ],
      fallbackHref: 'https://github.com/CaoHaoran-Dev/FuckLang/releases',
    },
    {
      kind: 'specs',
      rows: [
        { labelKey: 'detail.specs.language', valueText: 'Go 1.21+' },
        { labelKey: 'detail.specs.platform', valueText: 'macOS · Linux · Windows' },
        { labelKey: 'detail.specs.arch', valueText: 'x86_64 · ARM64 · RISC-V · LoongArch64' },
        { labelKey: 'detail.specs.license', valueText: 'MIT License' },
      ],
    },
    {
      kind: 'prose',
      headingKey: 'detail.fucklang.h2.features',
      paragraphs: ['detail.fucklang.p.features'],
    },
    { kind: 'prose', headingKey: 'detail.fucklang.h2.repl', paragraphs: ['detail.fucklang.p.repl'] },
    { kind: 'prose', headingKey: 'detail.fucklang.h2.testing', paragraphs: ['detail.fucklang.p.testing'] },
    {
      kind: 'prose',
      headingKey: 'project.fucklang.vscode.title',
      paragraphs: [
        {
          valueKey: 'project.fucklang.vscode.desc',
          labelKey: 'project.fucklang.vscode.more',
          href: '/projects/fucklang-vscode/',
        },
      ],
    },
    {
      kind: 'links',
      headingKey: 'detail.fucklang.h2.links',
      links: [
        { labelKey: 'detail.fucklang.viewRepo', href: 'https://github.com/CaoHaoran-Dev/FuckLang', external: 1 },
      ],
    },
  ],
};
