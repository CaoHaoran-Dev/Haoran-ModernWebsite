export default {
  slug: 'fucklang-vscode',
  titleKey: 'project.fucklang.vscode.title',
  taglineKey: 'fucklang-vscode.tagline',
  category: 'tooling',
  status: 'released',
  showInIndex: false,
  indexSort: 70,
  homeSort: null,
  bento: { wide: false, theme: 'auto', short: true, coverDark: null, coverLight: null },
  repoUrl: 'https://github.com/CaoHaoran-Dev/FuckLang-VSCode',
  releasesUrl: 'https://github.com/CaoHaoran-Dev/FuckLang-VSCode/releases',
  detailPage: true,
  page: { css: 'main.css', titleKey: 'fucklang-vscode.title', sort: 150 },

  homeCard: [],
  card: [],

  detail: [
    {
      kind: 'detail-hero',
      eyebrowKey: 'fucklang-vscode.eyebrow',
      headingText: 'FuckLang for VS Code',
      taglineKey: 'fucklang-vscode.tagline',
    },
    { kind: 'back', labelKey: 'detail.backAll', href: '/projects/' },
    { kind: 'prose', paragraphs: ['fucklang-vscode.p1', 'fucklang-vscode.p2'] },
    {
      kind: 'prose',
      headingKey: 'fucklang-vscode.h2.features',
      paragraphs: ['fucklang-vscode.p.features'],
    },
    {
      kind: 'specs',
      rows: [
        { labelKey: 'fucklang-vscode.spec.version', valueText: 'v1.1.0' },
        { labelKey: 'fucklang-vscode.spec.license', valueText: 'MIT License' },
        { labelKey: 'fucklang-vscode.spec.platforms', valueText: 'Windows · macOS · Linux' },
        { labelKey: 'fucklang-vscode.spec.arch', valueText: 'x86_64 · ARM64 · RISC-V · LoongArch64' },
      ],
    },
    {
      kind: 'download',
      headingKey: 'fucklang-vscode.h2.download',
      href: 'https://github.com/CaoHaoran-Dev/FuckLang-VSCode/releases/download/v1.1.0/fucklang-vscode-1.1.0.vsix',
      labelKey: 'fucklang-vscode.download',
      noteKey: 'fucklang-vscode.note',
    },
    {
      kind: 'links',
      headingKey: 'fucklang-vscode.h2.links',
      links: [
        {
          labelKey: 'fucklang-vscode.repo',
          href: 'https://github.com/CaoHaoran-Dev/FuckLang-VSCode',
          external: 1,
        },
      ],
    },
  ],
};
