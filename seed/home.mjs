/**
 * home.mjs — 首页 body 区块
 * 首页由四种布局原语拼成：hero / projects-bento / stack / cta
 * 项目卡片本身的数据来自 projects（home_sort + section='home-card' 的 links 区块）。
 */

export const homeBlocks = [
  {
    kind: 'hero',
    eyebrowKey: 'home.eyebrow',
    headingKey: 'home.h1',
    subheadKey: 'home.subhead',
    links: [
      { labelKey: 'home.ctaProjects', href: '/projects/' },
      { labelKey: 'home.ctaGithub', href: 'https://github.com/CaoHaoran-Dev', external: 1 },
    ],
  },
  { kind: 'projects-bento', headingKey: 'home.featured.h2' },
  { kind: 'stack', headingKey: 'home.stack.h2' },
  {
    kind: 'cta',
    headingKey: 'home.about.h2',
    subheadKey: 'home.about.p1',
    links: [{ labelKey: 'home.about.more', href: '/about/' }],
  },
];
