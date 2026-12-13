/**
 * strings-extra.mjs — 旧站没有、新站新增的文案
 * 会覆盖 locales/*.json 里的同名 key；旧 key 依然全部从 JSON 导入。
 */

export const extraStrings = {
  'comments.form.title': {
    en: 'Leave a comment',
    'zh-Hans': '留下你的评论',
  },
  'comments.form.name': { en: 'Name', 'zh-Hans': '昵称' },
  'comments.form.namePh': { en: 'Your name', 'zh-Hans': '你的名字' },
  'comments.form.website': { en: 'Website (optional)', 'zh-Hans': '网站（可选）' },
  'comments.form.websitePh': { en: 'https://example.com', 'zh-Hans': 'https://example.com' },
  'comments.form.body': { en: 'Comment', 'zh-Hans': '评论内容' },
  'comments.form.bodyPh': {
    en: 'Be kind. Plain text only — no Markdown.',
    'zh-Hans': '友善发言，纯文本，不支持 Markdown。',
  },
  'comments.form.submit': { en: 'Post comment', 'zh-Hans': '发布评论' },
  'comments.form.submitting': { en: 'Posting…', 'zh-Hans': '发布中…' },
  'comments.form.success': {
    en: 'Thanks! Your comment is live.',
    'zh-Hans': '发布成功，评论已显示。',
  },
  'comments.form.error.generic': {
    en: 'Something went wrong. Please try again.',
    'zh-Hans': '出错了，请稍后重试。',
  },
  'comments.form.error.rate': {
    en: 'Too many comments. Please wait a minute.',
    'zh-Hans': '评论太频繁，请稍后再试。',
  },
  'comments.form.error.captcha': {
    en: 'Verification failed. Please try again.',
    'zh-Hans': '人机验证失败，请重试。',
  },
  'comments.form.error.validation': {
    en: 'Please fill in your comment.',
    'zh-Hans': '请填写评论内容。',
  },
  'comments.form.error.auth': {
    en: 'Please sign in to comment.',
    'zh-Hans': '请先登录再评论。',
  },
  'comments.form.hint': {
    en: 'Comments are moderated by the site owner. Be nice.',
    'zh-Hans': '评论由站长审核，请友善发言。',
  },
  'comments.form.as': { en: 'Commenting as {name}', 'zh-Hans': '以 {name} 身份评论' },
  'comments.form.signout': { en: 'Sign out', 'zh-Hans': '退出登录' },

  // ---- 账号 ----
  'auth.login.title': { en: 'Sign in', 'zh-Hans': '登录' },
  'auth.login.submit': { en: 'Sign in', 'zh-Hans': '登录' },
  'auth.login.hint': {
    en: 'Sign in to comment. Accounts are only used for this site.',
    'zh-Hans': '登录后即可评论。账号仅用于本站。',
  },
  'auth.register.title': { en: 'Create an account', 'zh-Hans': '注册账号' },
  'auth.register.submit': { en: 'Create account', 'zh-Hans': '注册' },
  'auth.field.username': { en: 'Username', 'zh-Hans': '用户名' },
  'auth.field.usernamePh': { en: 'letters, digits, _ or -', 'zh-Hans': '字母、数字、下划线或短横线' },
  'auth.field.displayName': { en: 'Display name (optional)', 'zh-Hans': '显示昵称（可选）' },
  'auth.field.displayNamePh': { en: 'Shown next to your comments', 'zh-Hans': '评论旁显示的名字' },
  'auth.field.password': { en: 'Password', 'zh-Hans': '密码' },
  'auth.field.passwordPh': { en: 'at least 8 characters', 'zh-Hans': '至少 8 位' },
  'auth.error.bad_credentials': {
    en: 'Wrong username or password.',
    'zh-Hans': '用户名或密码不正确。',
  },
  'auth.error.username_taken': {
    en: 'That username is taken.',
    'zh-Hans': '这个用户名已被占用。',
  },
  'auth.error.invalid_input': {
    en: 'Username must be 3–20 characters (letters, digits, _ or -), password at least 8.',
    'zh-Hans': '用户名 3–20 位（字母、数字、下划线或短横线），密码至少 8 位。',
  },
  'auth.error.rate': {
    en: 'Too many attempts. Please wait a bit.',
    'zh-Hans': '尝试过于频繁，请稍后再试。',
  },
  'auth.error.origin': {
    en: 'Request rejected.',
    'zh-Hans': '请求被拒绝。',
  },
  'auth.error.disabled': {
    en: 'This account is disabled.',
    'zh-Hans': '该账号已被停用。',
  },
  'auth.error.generic': {
    en: 'Something went wrong. Please try again.',
    'zh-Hans': '出错了，请稍后重试。',
  },
  'comments.count': { en: '{n} comments', 'zh-Hans': '{n} 条评论' },
  'comments.countOne': { en: '1 comment', 'zh-Hans': '1 条评论' },
  'comments.empty': {
    en: 'No comments yet. Be the first.',
    'zh-Hans': '还没有评论，来抢沙发。',
  },
  'common.download': { en: 'Download', 'zh-Hans': '下载' },
  'common.chooseArch': { en: 'Choose platform', 'zh-Hans': '选择平台' },
  'error.title': { en: 'Page not found', 'zh-Hans': '页面不存在' },
  'error.notFound': {
    en: 'This page walked away. Try the homepage?',
    'zh-Hans': '这个页面不见了，回首页看看？',
  },
  'error.back': { en: 'Back home', 'zh-Hans': '返回首页' },
};
