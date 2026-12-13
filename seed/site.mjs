/**
 * site.mjs — 全站骨架：语言、技术栈、导航
 * 文案一律只存 i18n key，实际文字在 locales/*.json → strings 表。
 */

export const locales = [
  { lang: 'en', label: 'English', sort: 0 },
  { lang: 'zh-Hans', label: '简体中文', sort: 1 },
];

const DEVICON = 'https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons';

export const stack = [
  {
    slug: 'languages',
    titleKey: 'home.stack.languages',
    wide: 1,
    items: [
      { name: 'Swift', icon: `${DEVICON}/swift/swift-original.svg` },
      { name: 'C#', icon: `${DEVICON}/csharp/csharp-original.svg` },
      { name: 'Go', icon: `${DEVICON}/go/go-original-wordmark.svg` },
      { name: 'JavaScript', icon: `${DEVICON}/javascript/javascript-original.svg` },
      { name: 'HTML', icon: `${DEVICON}/html5/html5-original.svg` },
      { name: 'CSS', icon: `${DEVICON}/css3/css3-original.svg` },
    ],
  },
  {
    slug: 'frameworks',
    titleKey: 'home.stack.frameworks',
    wide: 0,
    items: [
      { name: 'SwiftUI', icon: `${DEVICON}/swift/swift-original.svg` },
      { name: 'AppKit', icon: `${DEVICON}/apple/apple-original.svg` },
      { name: 'CryptoKit', icon: `${DEVICON}/apple/apple-original.svg` },
      { name: '.NET', icon: `${DEVICON}/dotnetcore/dotnetcore-original.svg` },
      { name: 'WinUI 3', icon: `${DEVICON}/windows11/windows11-original.svg` },
      { name: 'Network.framework', icon: `${DEVICON}/apple/apple-original.svg` },
    ],
  },
  {
    slug: 'platforms',
    titleKey: 'home.stack.platforms',
    wide: 0,
    items: [
      { name: 'macOS', icon: `${DEVICON}/apple/apple-original.svg` },
      { name: 'Windows', icon: `${DEVICON}/windows11/windows11-original.svg` },
      { name: 'Xcode', icon: `${DEVICON}/xcode/xcode-original.svg` },
      { name: 'VS Code', icon: `${DEVICON}/vscode/vscode-original.svg` },
      { name: 'Git', icon: `${DEVICON}/git/git-original.svg` },
      { name: 'Homebrew', icon: `${DEVICON}/homebrew/homebrew-original.svg` },
    ],
  },
];

const GH = 'https://github.com/CaoHaoran-Dev';

export const nav = {
  // 桌面端顶栏直接展示的四个入口
  top: [
    { labelKey: 'nav.projects', href: '/projects/' },
    { labelKey: 'nav.stack', href: '/#stack' },
    { labelKey: 'nav.about', href: '/about/' },
    { labelKey: 'nav.github', href: GH, external: 1 },
  ],
  // 左侧大号入口
  big: [
    { labelKey: 'nav.runprocess', href: '/projects/runprocess/' },
    { labelKey: 'nav.processSH', href: '/projects/processsh/' },
    { labelKey: 'nav.swiftZip', href: '/projects/swift-zip-manager/' },
  ],
  // 右侧分组
  groups: [
    {
      slug: 'dev',
      titleKey: 'nav.inDev',
      links: [
        { labelKey: 'nav.taskview', href: '/projects/taskview/' },
        { labelKey: 'nav.remoteLinkKit', href: '/projects/remotelinkkit/' },
      ],
    },
    {
      slug: 'other',
      titleKey: 'nav.other',
      links: [
        { labelKey: 'nav.fucklang', href: '/projects/fucklang/' },
        { labelText: 'FuckLang for VS Code', href: '/projects/fucklang-vscode/' },
      ],
    },
    {
      slug: 'more',
      titleKey: 'nav.more',
      links: [
        { labelKey: 'nav.community', href: '/comments/' },
        { labelKey: 'nav.allProjectsLink', href: '/projects/' },
        { labelKey: 'nav.stack', href: '/#stack' },
        { labelKey: 'nav.about', href: '/about/' },
      ],
    },
    {
      slug: 'source',
      titleKey: 'nav.source',
      links: [
        { labelKey: 'nav.repoSwiftZip', href: `${GH}/Swift-Zip-Manager`, external: 1 },
        { labelKey: 'nav.repoRunprocess', href: `${GH}/RunProcess`, external: 1 },
        { labelKey: 'nav.repoProcessSH', href: `${GH}/ProcessSH`, external: 1 },
        { labelKey: 'nav.repoTaskview', href: `${GH}/TaskView`, external: 1 },
        { labelKey: 'nav.repoRemote', href: `${GH}/RemoteLinkKit`, external: 1 },
        { labelKey: 'nav.repoDemo', href: `${GH}/RunProcess-WebDemo`, external: 1 },
      ],
    },
  ],
};
