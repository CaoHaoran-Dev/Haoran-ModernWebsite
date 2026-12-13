/**
 * pages.mjs — pages 表：路由元信息
 * 页面正文全部来自 blocks（见 seed/home.mjs 等），这里只管路由级的东西。
 */

export const pages = [
  { slug: 'home', kind: 'home', css: 'home.css', titleKey: 'home.title', sort: 10 },
  { slug: 'projects', kind: 'index', css: 'main.css', titleKey: 'projects.title', sort: 20 },
  { slug: 'about', kind: 'about', css: 'main.css', titleKey: 'about.title', sort: 30 },
  { slug: 'comments', kind: 'comments', css: 'home.css', titleKey: 'community.title', sort: 40 },
  // 项目详情页由 seed/projects/*.mjs 里的 page 字段声明
];
