/* comments.js — 评论提交与列表刷新
 * 排序：新的在前（服务端与客户端一致）
 * 安全：所有用户内容通过 textContent 写入，绝不拼 HTML
 */
(function () {
  'use strict';

  function init() {
    var root = document.querySelector('[data-comment-path]');
    if (!root) return;

    var form = root.querySelector('[data-comment-form]');
    var list = root.querySelector('[data-comment-list]');
    var empty = root.querySelector('[data-comment-empty]');
    var countEl = root.querySelector('[data-comment-count]');
    var statusEl = root.querySelector('[data-comment-status]');
    var submitBtn = root.querySelector('[data-comment-submit]');
    if (!form) return;

    var path = root.getAttribute('data-comment-path') || '/comments/';
    var endpoint = root.getAttribute('data-comment-endpoint') || '/api/comments';
    var locale = root.getAttribute('data-locale') || 'en';
    var msg = root.dataset;
    var busy = false;

    var dateFmt = null;
    try {
      dateFmt = new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short' });
    } catch (e) {
      dateFmt = null;
    }

    function formatDate(iso) {
      var date = new Date(iso);
      if (isNaN(date.getTime())) return String(iso).slice(0, 10);
      return dateFmt ? dateFmt.format(date) : date.toISOString().slice(0, 16).replace('T', ' ');
    }

    function setStatus(text, tone) {
      if (!statusEl) return;
      if (!text) {
        statusEl.hidden = true;
        statusEl.textContent = '';
        statusEl.removeAttribute('data-tone');
        return;
      }
      statusEl.hidden = false;
      statusEl.textContent = text;
      if (tone) statusEl.setAttribute('data-tone', tone);
      else statusEl.removeAttribute('data-tone');
    }

    function countText(n) {
      if (n === 1) return msg.msgCountOne || '1 comment';
      var template = msg.msgCount || '{n} comments';
      return template.replace('{n}', String(n));
    }

    function updateCount(n) {
      if (countEl) countEl.textContent = countText(n);
    }

    function renderComment(comment) {
      var li = document.createElement('li');
      li.className = 'comment';
      li.id = 'c-' + comment.id;
      li.setAttribute('data-comment-id', String(comment.id));

      var avatar = document.createElement('div');
      avatar.className = 'comment-avatar';
      avatar.setAttribute('aria-hidden', 'true');
      avatar.textContent = (String(comment.author || '?').trim()[0] || '?').toUpperCase();

      var main = document.createElement('div');
      main.className = 'comment-main';

      var meta = document.createElement('div');
      meta.className = 'comment-meta';

      if (comment.website) {
        var link = document.createElement('a');
        link.className = 'comment-author';
        link.href = comment.website;
        link.target = '_blank';
        link.rel = 'nofollow noopener ugc';
        link.textContent = comment.author;
        meta.appendChild(link);
      } else {
        var author = document.createElement('span');
        author.className = 'comment-author';
        author.textContent = comment.author;
        meta.appendChild(author);
      }

      var time = document.createElement('time');
      time.className = 'comment-time';
      time.dateTime = comment.createdAt;
      time.textContent = formatDate(comment.createdAt);
      meta.appendChild(time);

      var body = document.createElement('div');
      body.className = 'comment-body';
      body.innerHTML = '';
      String(comment.body)
        .split(/\r\n|\r|\n/)
        .forEach(function (line, index) {
          if (index > 0) body.appendChild(document.createElement('br'));
          body.appendChild(document.createTextNode(line));
        });

      main.appendChild(meta);
      main.appendChild(body);
      li.appendChild(avatar);
      li.appendChild(main);
      return li;
    }

    function currentCount() {
      var match = (countEl ? countEl.textContent : '').match(/\d+/);
      return match ? parseInt(match[0], 10) : 0;
    }

    form.addEventListener('submit', function (event) {
      event.preventDefault();
      if (busy) return;

      var body = (form.elements.namedItem('body') || {}).value || '';

      if (!body.trim()) {
        setStatus(msg.msgValidation || 'Please fill in your comment.', 'error');
        return;
      }

      var payload = { path: path, body: body.trim() };

      busy = true;
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = msg.msgSubmitting || 'Posting…';
      }
      setStatus('', null);

      fetch(endpoint, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(payload),
      })
        .then(function (res) {
          return res
            .json()
            .catch(function () {
              return { ok: false, error: 'generic' };
            })
            .then(function (data) {
              return { res: res, data: data };
            });
        })
        .then(function (result) {
          var data = result.data || {};
          if (!result.res.ok || !data.ok) {
            var code = data.error || 'generic';
            var text =
              code === 'auth'
                ? msg.msgAuth
                : code === 'rate'
                  ? msg.msgRate
                  : code === 'validation'
                    ? msg.msgValidation
                    : msg.msgError;
            setStatus(text || 'Something went wrong.', 'error');
            return;
          }

          if (data.comment) {
            if (list) {
              list.hidden = false;
              list.insertBefore(renderComment(data.comment), list.firstChild);
            }
            if (empty) empty.hidden = true;
            updateCount(currentCount() + 1);
          }

          form.reset();
          setStatus(msg.msgSuccess || 'Thanks! Your comment is live.', 'success');
        })
        .catch(function () {
          setStatus(msg.msgError || 'Something went wrong.', 'error');
        })
        .then(function () {
          busy = false;
          if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.textContent = msg.msgSubmit || 'Post comment';
          }
        });
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
