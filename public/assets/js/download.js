/* download.js — 按设备选择下载包
 * 两处用得到：
 *   1. [data-download-auto="fucklang"]：首页/索引卡片上的下载按钮，直接指向匹配包
 *   2. [data-download-widget]：详情页的「主按钮 + 架构下拉」，默认选中匹配架构
 */
(function () {
  'use strict';

  var RELEASES = {
    fucklang: {
      base: 'https://github.com/CaoHaoran-Dev/FuckLang/releases/latest/download/',
      files: {
        'darwin-arm64': 'fucklang-darwin-arm64',
        'darwin-amd64': 'fucklang-darwin-amd64',
        'linux-arm64': 'fucklang-linux-arm64',
        'linux-amd64': 'fucklang-linux-amd64',
        'linux-riscv64': 'fucklang-linux-riscv64',
        'linux-loong64': 'fucklang-linux-loong64',
        'win-arm64': 'fucklang-windows-arm64.exe',
        'win-amd64': 'fucklang-windows-amd64.exe',
      },
      fallback: 'https://github.com/CaoHaoran-Dev/FuckLang/releases',
    },
  };

  function detectTarget() {
    var ua = navigator.userAgent.toLowerCase();
    var platform = (navigator.platform || '').toLowerCase();

    var isMobile =
      /android|webos|iphone|ipad|ipod|blackberry|iemobile|opera mini/i.test(ua) ||
      (platform === 'macintel' && navigator.maxTouchPoints > 1);
    if (isMobile) return null;

    var isMac = platform.indexOf('mac') > -1 || ua.indexOf('mac') > -1;
    var isWin = platform.indexOf('win') > -1 || ua.indexOf('windows') > -1;
    var isLinux = platform.indexOf('linux') > -1 || ua.indexOf('linux') > -1;
    var isArm = ua.indexOf('arm') > -1 || ua.indexOf('aarch64') > -1 || ua.indexOf('apple silicon') > -1;
    var isRiscv = ua.indexOf('riscv') > -1 || ua.indexOf('risc-v') > -1;
    var isLoong = ua.indexOf('loong') > -1;

    var key = null;
    if (isMac) key = isArm ? 'darwin-arm64' : 'darwin-amd64';
    else if (isWin) key = isArm ? 'win-arm64' : 'win-amd64';
    else if (isLinux) {
      if (isRiscv) key = 'linux-riscv64';
      else if (isLoong) key = 'linux-loong64';
      else key = isArm ? 'linux-arm64' : 'linux-amd64';
    }
    return key;
  }

  function autoLinks() {
    document.querySelectorAll('[data-download-auto]').forEach(function (link) {
      var product = link.getAttribute('data-download-auto');
      var conf = RELEASES[product];
      if (!conf) return;
      var key = detectTarget();
      if (!key) {
        link.href = conf.fallback;
        return;
      }
      var file = conf.files[key];
      if (file) link.href = conf.base + file;
    });
  }

  function widgets() {
    document.querySelectorAll('[data-download-widget]').forEach(function (root) {
      var product = root.getAttribute('data-download-widget');
      var conf = RELEASES[product];
      var select = root.querySelector('select');
      var link = root.querySelector('.split-btn-main');
      var label = link ? link.querySelector('span') : null;
      if (!link || !select || !label) return;

      if (!label.dataset.base) label.dataset.base = label.textContent.trim();

      function update(option) {
        if (!option || !option.value) return;
        link.href = option.value;
        label.textContent = label.dataset.base + ' ' + option.textContent.trim();
      }

      select.addEventListener('change', function () {
        update(select.options[select.selectedIndex]);
      });

      // 初始值：优先设备匹配，否则回到 releases 页
      var key = detectTarget();
      var matched = null;
      if (conf && key && conf.files[key]) {
        var wanted = conf.base + conf.files[key];
        for (var i = 0; i < select.options.length; i += 1) {
          if (select.options[i].value === wanted) {
            matched = select.options[i];
            break;
          }
        }
      }

      if (matched) {
        select.value = matched.value;
        update(matched);
      } else if (conf) {
        link.href = conf.fallback;
      }
    });
  }

  function init() {
    autoLinks();
    widgets();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
