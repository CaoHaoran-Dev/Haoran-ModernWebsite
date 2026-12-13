/* nav.js — 导航交互（markup 已由服务端渲染，这里只做行为）
 * 桌面端：悬停汉堡打开 mega dropdown
 * 移动端：点击汉堡打开全宽抽屉，条目逐项淡入
 * 移动端滚动：下滑隐藏顶栏，上滑显示
 * 断点与 CSS 一致：834px
 */
(function () {
  'use strict';

  var prefersReduced =
    window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function isMobile() {
    return window.matchMedia('(max-width: 834px)').matches;
  }

  function init() {
    var shell = document.querySelector('.nav-shell');
    var burger = document.querySelector('.nav-burger');
    var dropdown = document.querySelector('.nav-dropdown');
    var backdrop = document.querySelector('.nav-backdrop');
    var drawer = document.querySelector('.mobile-drawer');
    if (!burger) return;

    function setExpanded(open) {
      burger.setAttribute('aria-expanded', open ? 'true' : 'false');
    }

    var drawerItems = drawer
      ? drawer.querySelectorAll('.drawer-big a, .drawer-group-title, .drawer-group li')
      : [];

    function clearDrawerDelays() {
      drawerItems.forEach(function (el) {
        el.style.transitionDelay = '';
        el.style.transitionDuration = '';
      });
    }

    function staggerIn() {
      if (!drawerItems.length || prefersReduced) return;
      drawerItems.forEach(function (el, i) {
        el.style.transitionDelay = 200 + i * 20 + 'ms';
      });
      window.setTimeout(clearDrawerDelays, 200 + drawerItems.length * 20 + 260);
    }

    function staggerOut() {
      if (!drawerItems.length || prefersReduced) return;
      var total = drawerItems.length;
      drawerItems.forEach(function (el, i) {
        el.style.transitionDelay = '0ms';
        el.style.transitionDuration = Math.min(160 + (total - i) * 20, 240) + 'ms';
      });
      window.setTimeout(clearDrawerDelays, 260);
    }

    function openDrawer() {
      if (!drawer) return;
      drawer.classList.add('is-open');
      burger.classList.add('is-open');
      document.body.classList.add('drawer-open');
      setExpanded(true);
      staggerIn();
    }

    function closeDrawer() {
      if (!drawer) return;
      staggerOut();
      drawer.classList.remove('is-open');
      burger.classList.remove('is-open');
      document.body.classList.remove('drawer-open');
      setExpanded(false);
    }

    if (dropdown) {
      var closeTimer = null;

      function openDD() {
        if (closeTimer) {
          clearTimeout(closeTimer);
          closeTimer = null;
        }
        dropdown.classList.add('is-open');
        if (backdrop) backdrop.classList.add('is-open');
        setExpanded(true);
      }

      function closeDD(delay) {
        if (closeTimer) clearTimeout(closeTimer);
        closeTimer = setTimeout(
          function () {
            dropdown.classList.remove('is-open');
            if (backdrop) backdrop.classList.remove('is-open');
            setExpanded(false);
            closeTimer = null;
          },
          delay == null ? 150 : delay,
        );
      }

      function toggleDD() {
        if (dropdown.classList.contains('is-open')) closeDD(0);
        else openDD();
      }

      burger.addEventListener('pointerenter', function (e) {
        if (e.pointerType && e.pointerType !== 'mouse') return;
        if (isMobile()) return;
        openDD();
      });

      burger.addEventListener('pointerleave', function (e) {
        if (e.pointerType && e.pointerType !== 'mouse') return;
        if (isMobile()) return;
        closeDD();
      });

      dropdown.addEventListener('pointerenter', function (e) {
        if (e.pointerType && e.pointerType !== 'mouse') return;
        if (isMobile()) return;
        openDD();
      });

      dropdown.addEventListener('pointerleave', function (e) {
        if (e.pointerType && e.pointerType !== 'mouse') return;
        if (isMobile()) return;
        closeDD();
      });

      burger.addEventListener('click', function (e) {
        e.preventDefault();
        if (isMobile()) {
          if (!drawer) return;
          if (drawer.classList.contains('is-open')) closeDrawer();
          else openDrawer();
          return;
        }
        toggleDD();
      });

      document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape') closeDD(0);
      });

      document.addEventListener('pointerdown', function (e) {
        if (isMobile()) return;
        if (!dropdown.classList.contains('is-open')) return;
        if (shell && shell.contains(e.target)) return;
        if (dropdown.contains(e.target)) return;
        closeDD(0);
      });

      if (backdrop) {
        backdrop.addEventListener('click', function () {
          closeDD(0);
        });
      }
    }

    if (drawer) {
      drawer.addEventListener('click', function (e) {
        if (e.target === drawer || e.target.classList.contains('mobile-drawer-body')) {
          closeDrawer();
        }
      });

      drawer.querySelectorAll('a').forEach(function (a) {
        a.addEventListener('click', closeDrawer);
      });

      document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape') closeDrawer();
      });
    }

    window.addEventListener(
      'resize',
      function () {
        if (isMobile()) {
          if (dropdown) dropdown.classList.remove('is-open');
          if (backdrop) backdrop.classList.remove('is-open');
          if (shell) shell.classList.remove('nav-hidden');
        } else {
          closeDrawer();
          if (shell) shell.classList.remove('nav-hidden');
        }
      },
      { passive: true },
    );

    if (!shell) return;

    var lastY = window.scrollY;
    var ticking = false;

    window.addEventListener(
      'scroll',
      function () {
        if (!isMobile()) {
          shell.classList.remove('nav-hidden');
          return;
        }
        if (ticking) return;
        ticking = true;
        requestAnimationFrame(function () {
          var y = window.scrollY;
          if (y < 10) {
            shell.classList.remove('nav-hidden');
            lastY = y;
            ticking = false;
            return;
          }
          if (y > lastY && y > 44) shell.classList.add('nav-hidden');
          else if (y < lastY) shell.classList.remove('nav-hidden');
          lastY = y;
          ticking = false;
        });
      },
      { passive: true },
    );
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
