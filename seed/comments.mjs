/**
 * comments.mjs — /comments/ 区块
 * 原来的 Giscus iframe 换成自研评论：服务端渲染已通过审核的评论，
 * 前端只负责提交（含 Turnstile）和刷新列表。
 */

export const commentsBlocks = [
  {
    kind: 'hero',
    headingKey: 'community.h1',
    subheadKey: 'community.subhead',
    links: [
      {
        labelKey: 'community.cta',
        href: 'https://github.com/CaoHaoran-Dev/README/discussions',
        external: 1,
      },
    ],
  },
  { kind: 'comments' },
];
