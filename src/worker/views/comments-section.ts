/**
 * views/comments-section.ts — 评论区
 *
 * 两种形态：
 *   - 已登录：直接显示评论表单（作者取自会话，不接受客户端传作者）
 *   - 未登录：显示登录 / 注册表单，评论表单不出现在 HTML 里
 */

import type { CommentWithUser, UserRow } from '../db/types';
import type { Translator } from '../types';
import { esc, nl2br } from '../lib/html';

export interface CommentsSectionOptions {
  t: Translator;
  lang: string;
  path: string;
  rows: CommentWithUser[];
  count: number;
  siteKey: string | null;
  user: UserRow | null;
  authError: string | null;
}

const AUTH_ERROR_CODES = new Set([
  'bad_credentials',
  'username_taken',
  'invalid_input',
  'rate',
  'origin',
  'disabled',
  'captcha',
  'generic',
]);

function formatDate(iso: string, lang: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso.slice(0, 10);
  try {
    return new Intl.DateTimeFormat(lang, { dateStyle: 'medium', timeStyle: 'short' }).format(date);
  } catch {
    return date.toISOString().slice(0, 16).replace('T', ' ');
  }
}

function renderComment(t: Translator, lang: string, row: CommentWithUser): string {
  const initial = (row.display_name.trim()[0] ?? '?').toUpperCase();

  return `<li class="comment" id="c-${row.id}" data-comment-id="${row.id}">
      <div class="comment-avatar" aria-hidden="true">${esc(initial)}</div>
      <div class="comment-main">
        <div class="comment-meta">
          <span class="comment-author">${esc(row.display_name)}</span>
          <time class="comment-time" datetime="${esc(row.created_at)}">${esc(
            formatDate(row.created_at, lang),
          )}</time>
        </div>
        <div class="comment-body">${nl2br(row.body)}</div>
      </div>
    </li>`;
}

export function renderCommentsSection(o: CommentsSectionOptions): string {
  const { t, lang, path, rows, count, siteKey, user, authError } = o;

  const countText = count === 1 ? t('comments.countOne') : t('comments.count', { n: count });

  const list = rows.length
    ? `<ol class="comment-list" data-comment-list>${rows
        .map((row) => renderComment(t, lang, row))
        .join('')}</ol>`
    : `<ol class="comment-list" data-comment-list hidden></ol>
    <p class="comments-empty" data-comment-empty>${esc(t('comments.empty'))}</p>`;

  const errorCode = authError && AUTH_ERROR_CODES.has(authError) ? authError : null;
  const errorHTML = errorCode
    ? `<p class="auth-error" role="alert">${esc(t(`auth.error.${errorCode}`))}</p>`
    : '';

  const turnstile = siteKey
    ? `<div class="cf-turnstile" data-sitekey="${esc(siteKey)}" data-theme="light" data-language="${esc(
        lang === 'zh-Hans' ? 'zh-cn' : 'en',
      )}"></div>`
    : '';

  const composer = user
    ? renderComposer(t, path, user)
    : renderAuthForms(t, siteKey, turnstile);

  return `<p class="comments-count" data-comment-count>${esc(countText)}</p>

<div class="comments" id="comments" data-comment-path="${esc(path)}" data-locale="${esc(
    lang,
  )}" data-comment-endpoint="/api/comments" data-msg-success="${esc(
    t('comments.form.success'),
  )}" data-msg-error="${esc(t('comments.form.error.generic'))}" data-msg-rate="${esc(
    t('comments.form.error.rate'),
  )}" data-msg-auth="${esc(t('comments.form.error.auth'))}" data-msg-validation="${esc(
    t('comments.form.error.validation'),
  )}" data-msg-submitting="${esc(t('comments.form.submitting'))}" data-msg-submit="${esc(
    t('comments.form.submit'),
  )}" data-msg-count="${esc(t('comments.count', { n: '{n}' }))}" data-msg-count-one="${esc(
    t('comments.countOne'),
  )}" data-msg-empty="${esc(t('comments.empty'))}">
  ${errorHTML}
  ${list}

  ${composer}
</div>`;
}

function renderComposer(t: Translator, path: string, user: UserRow): string {
  return `<form class="comment-form" data-comment-form novalidate>
    <div class="comment-form-head">
      <h3>${esc(t('comments.form.title'))}</h3>
      <span class="comment-identity">
        ${esc(t('comments.form.as', { name: user.display_name }))}
        <a class="comment-signout" href="/auth/logout">${esc(t('comments.form.signout'))}</a>
      </span>
    </div>

    <div class="comment-field">
      <label for="comment-body">${esc(t('comments.form.body'))}</label>
      <textarea id="comment-body" name="body" required maxlength="2000" rows="5"
        placeholder="${esc(t('comments.form.bodyPh'))}"></textarea>
    </div>

    <div class="comment-actions">
      <button class="btn-primary" type="submit" data-comment-submit>${esc(
        t('comments.form.submit'),
      )}</button>
      <p class="comment-hint">${esc(t('comments.form.hint'))}</p>
    </div>

    <p class="comment-status" data-comment-status role="status" hidden></p>
  </form>`;
}

function renderAuthForms(t: Translator, siteKey: string | null, turnstile: string): string {
  const loginForm = `<form class="auth-form" action="/auth/login" method="post">
      <h3>${esc(t('auth.login.title'))}</h3>
      <div class="comment-field">
        <label for="login-username">${esc(t('auth.field.username'))}</label>
        <input id="login-username" name="username" type="text" required maxlength="20"
          autocomplete="username" autocapitalize="off" spellcheck="false">
      </div>
      <div class="comment-field">
        <label for="login-password">${esc(t('auth.field.password'))}</label>
        <input id="login-password" name="password" type="password" required
          autocomplete="current-password" maxlength="200">
      </div>
      <button class="btn-primary" type="submit">${esc(t('auth.login.submit'))}</button>
      <p class="comment-hint">${esc(t('auth.login.hint'))}</p>
    </form>`;

  const registerForm = `<form class="auth-form" action="/auth/register" method="post">
      <h3>${esc(t('auth.register.title'))}</h3>
      <div class="comment-field">
        <label for="register-username">${esc(t('auth.field.username'))}</label>
        <input id="register-username" name="username" type="text" required maxlength="20"
          pattern="[A-Za-z0-9_\\-]{3,20}" autocomplete="username" autocapitalize="off" spellcheck="false"
          placeholder="${esc(t('auth.field.usernamePh'))}">
      </div>
      <div class="comment-field">
        <label for="register-display">${esc(t('auth.field.displayName'))}</label>
        <input id="register-display" name="display_name" type="text" maxlength="40"
          autocomplete="nickname" placeholder="${esc(t('auth.field.displayNamePh'))}">
      </div>
      <div class="comment-field">
        <label for="register-password">${esc(t('auth.field.password'))}</label>
        <input id="register-password" name="password" type="password" required minlength="8" maxlength="200"
          autocomplete="new-password" placeholder="${esc(t('auth.field.passwordPh'))}">
      </div>
      ${turnstile}
      <button class="btn-primary" type="submit">${esc(t('auth.register.submit'))}</button>
    </form>`;

  return `<div class="auth-forms">
    ${loginForm}
    ${registerForm}
  </div>`;
}
