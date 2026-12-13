/**
 * strings/runprocess.mjs — RunProcess 项目页文案（对齐 App 仓库 3.6.3 的 README）
 *
 * 这些 key 以 rp. 开头，避免和旧站 locales 里的 detail.runprocess.* 混在一起；
 * 生成时会覆盖 locales 里的同名 key（这里没有同名），优先级高于 strings-extra.mjs。
 */

export const runprocessStrings = {
  'rp.eyebrow': { en: 'macOS App', 'zh-Hans': 'macOS 应用' },
  'rp.tagline': {
    en: 'A Spotlight-style command launcher for macOS.',
    'zh-Hans': 'macOS 上的 Spotlight 风格命令启动器。',
  },
  'rp.intro': {
    en: 'A lightweight launcher in the spirit of the Windows Run dialog, rebuilt around a real shell. One hotkey, a command, and readable output — with ANSI colors, completion, history, aliases, sudo and remote Macs.',
    'zh-Hans':
      '灵感来自 Windows「运行」对话框，但跑在真正的 shell 上。一个快捷键、一条命令、清晰可读的输出——支持 ANSI 颜色、补全、历史、别名、sudo 和远程 Mac。',
  },
  'rp.download': { en: 'Download 3.6.3 for macOS', 'zh-Hans': '下载 3.6.3（macOS）' },
  'rp.note': {
    en: 'macOS 13.0+ · Apple Silicon or Intel · Not notarized, so the first launch may need Open Anyway.',
    'zh-Hans': 'macOS 13.0+ · Apple Silicon 或 Intel · 未公证，首次启动可能需要点「仍要打开」',
  },
  'rp.spec.hotkey': { en: '⌘⌥R (customizable)', 'zh-Hans': '⌘⌥R（可自定义）' },

  'rp.h2.whatsnew': { en: "What's new in 3.6.3", 'zh-Hans': '3.6.3 新内容' },
  'rp.p.whatsnew': {
    en: 'Remote Execution 2.0 with a new pairing protocol, five new interface languages, and a refreshed app icon and menu bar glyph.',
    'zh-Hans': '远程执行 2.0 与新的配对协议、五种新界面语言，以及全新的 App 图标和菜单栏图标。',
  },

  'rp.h2.run': { en: 'Run anything', 'zh-Hans': '直接执行' },
  'rp.p.run': {
    en: 'Any shell command with live output and full ANSI — 8/16/256 colors and 24-bit truecolor. Tab completion covers aliases, history, system commands and file paths; Shift+Enter adds a line, and dragging a file from Finder inserts its escaped path.',
    'zh-Hans':
      '任意 shell 命令，实时输出，完整 ANSI（8/16/256 色与 24 位真彩色）。Tab 补全覆盖别名、历史、系统命令和文件路径；⇧Enter 换行；从 Finder 拖入文件会自动插入转义后的路径。',
  },

  'rp.h2.find': { en: 'Find it again', 'zh-Hans': '快速找回' },
  'rp.p.find': {
    en: 'History is ranked by frecency and walked with ↑ / ↓, then searched with ⌘H fuzzy matching (gst finds git status). Aliases give short names like gs for git status, and custom paths let command-line tools and .app bundles run by name.',
    'zh-Hans':
      '历史按 frecency 排序，用 ↑ / ↓ 浏览，⌘H 模糊搜索（gst 能匹配 git status）。别名给常用命令起短名，比如 gs 代表 git status；自定义路径让命令行工具和 .app 直接按名字运行。',
  },

  'rp.h2.look': { en: 'Feel native', 'zh-Hans': '原生体验' },
  'rp.p.look': {
    en: 'Classic window or a Lite single line that expands only when there is output. None, Frosted Glass, or Liquid Glass on macOS 26 and later; a compact Spotlight-style panel that hides when the app loses focus; and one independent session per window.',
    'zh-Hans':
      '经典窗口，或只有出结果时才展开的极简单行模式。外观可选无、毛玻璃、液态玻璃（macOS 26 及以上）；紧凑的 Spotlight 风格面板，失焦自动隐藏；每个窗口一个独立会话。',
  },

  'rp.h2.control': { en: 'Stay in control', 'zh-Hans': '保持掌控' },
  'rp.p.control': {
    en: 'Sudo passwords live only in memory — never stored or logged — and every sudo command asks again. Always-root mode locks the toggle on, while the optional session shell and custom shell/PATH keep execution predictable.',
    'zh-Hans':
      'sudo 密码只存在于内存，不会被存储或记录，每条 sudo 命令都会重新询问。「默认以 root 执行」会把开关锁定为开；可选的会话 shell 和自定义 shell/PATH 让执行更可预期。',
  },

  'rp.h2.remote': { en: 'Go remote', 'zh-Hans': '远程 Mac' },
  'rp.p.remote': {
    en: 'Pair another Mac and keep one encrypted streaming connection per host, with heartbeat, live output, cancel and timeout. The host owns shell, PATH and timeout, grants capabilities one by one, and enforces blocked words plus an audit log. 3.6.3 speaks protocol v2 — update both Macs and pair again.',
    'zh-Hans':
      '配对另一台 Mac，每台主机一条常驻加密连接，带心跳、流式输出、取消和超时。被控端掌握 shell、PATH 与超时，按能力逐项授权，并支持违禁词和审计日志。3.6.3 使用 v2 协议——两台 Mac 都要更新后重新配对。',
  },

  'rp.h2.yours': { en: 'Make it yours', 'zh-Hans': '按你的习惯来' },
  'rp.p.yours': {
    en: 'App Intents for Shortcuts and Siri, a custom ❯_ menu bar icon, and eight interface languages: English, Simplified and Traditional Chinese, Japanese, Korean, French, German and Spanish.',
    'zh-Hans':
      'App Intents 接入快捷指令和 Siri，自定义 ❯_ 菜单栏图标，支持八种界面语言：英文、简体中文、繁体中文、日文、韩文、法文、德文和西班牙文。',
  },

  'rp.h2.shortcuts': { en: 'Keyboard shortcuts', 'zh-Hans': '快捷键' },
  'rp.shortcut.showHide': { en: 'Show / hide window', 'zh-Hans': '显示 / 隐藏窗口' },
  'rp.shortcut.newWindow': { en: 'New window', 'zh-Hans': '新建窗口' },
  'rp.shortcut.hide': { en: 'Hide window', 'zh-Hans': '隐藏窗口' },
  'rp.shortcut.settings': { en: 'Open Settings', 'zh-Hans': '打开设置' },
  'rp.shortcut.help': { en: 'Open Help', 'zh-Hans': '打开帮助' },
  'rp.shortcut.update': { en: 'Check for updates', 'zh-Hans': '检查更新' },
  'rp.shortcut.quit': { en: 'Quit', 'zh-Hans': '退出' },
  'rp.shortcut.execute': { en: 'Execute', 'zh-Hans': '执行' },
  'rp.shortcut.newline': { en: 'New line', 'zh-Hans': '换行' },
  'rp.shortcut.completion': { en: 'Completion', 'zh-Hans': '补全' },
  'rp.shortcut.history': { en: 'History', 'zh-Hans': '历史' },
  'rp.shortcut.historySearch': { en: 'History search', 'zh-Hans': '历史搜索' },
  'rp.shortcut.rerun': { en: 'Re-run last command', 'zh-Hans': '重新执行上一条' },
  'rp.p.shortcuts': {
    en: '⌘⌥R is configurable in Settings → General.',
    'zh-Hans': '⌘⌥R 可在「设置 → 通用」中自定义。',
  },

  'rp.h2.session': { en: 'Session mode', 'zh-Hans': '会话模式' },
  'rp.p.session': {
    en: 'Off by default: each command starts a fresh shell. Turn it on in Settings → Session (requires zsh) and one shell stays alive per window, so cd and export persist; the title shows RunProcess - Session — <current directory>.',
    'zh-Hans':
      '默认每条命令都新开一个 shell。在「设置 → 会话」开启后（需要 zsh），每个窗口持有一个长驻 shell，cd 和 export 会在后续命令中生效；窗口标题显示 RunProcess - 会话模式 — <当前目录>。',
  },

  'rp.h2.files': { en: 'Paths, aliases, workflows', 'zh-Hans': '路径、别名与工作流' },
  'rp.p.files': {
    en: 'Folders added in Settings → Paths are appended to PATH, so their command-line tools and .app bundles run by name. Aliases and multi-line workflows live alongside them, and history keeps the most recent 500 commands in ~/Library/Application Support/RunProcess.',
    'zh-Hans':
      '「设置 → 路径」里添加的文件夹会追加到 PATH，里面的命令行工具和 .app 都能直接按名字运行。别名和多行工作流在同一个地方管理；历史最多保留 500 条，存在 ~/Library/Application Support/RunProcess。',
  },

  'rp.h2.intents': { en: 'App Intents', 'zh-Hans': '快捷指令' },
  'rp.p.intents': {
    en: 'Six actions for Shortcuts and Siri: Run Command, Search Command History, Add Alias, Clear Command History, Run Remote Command and Search Remote History.',
    'zh-Hans':
      '六个动作接入快捷指令和 Siri：运行命令、搜索命令历史、添加别名、清除命令历史、运行远程命令、搜索远程历史。',
  },

  'rp.h2.install': { en: 'Install', 'zh-Hans': '安装' },
  'rp.p.install': {
    en: 'Download the zip, move RunProcess.app to /Applications, then press ⌘⌥R. Homebrew: brew tap CaoHaoran-Dev/apptap, brew trust CaoHaoran-Dev/apptap, brew install runprocess. Requires macOS 13.0 or later. A Preview build with its own data directory and update feed is also available.',
    'zh-Hans':
      '下载压缩包，把 RunProcess.app 拖进 /Applications，然后按 ⌘⌥R。Homebrew：brew tap CaoHaoran-Dev/apptap、brew trust CaoHaoran-Dev/apptap、brew install runprocess。需要 macOS 13.0 或更高版本。另有使用独立数据目录和更新源的预览版。',
  },

  'rp.h2.updates': { en: 'Updates', 'zh-Hans': '更新' },
  'rp.p.updates': {
    en: 'Delivered through Sparkle with signed packages verified before install. Check from the menu bar or with ⌘U; daily automatic checks and automatic downloads are toggled in Settings → Updates.',
    'zh-Hans':
      '通过 Sparkle 分发，安装前会验证签名。可在菜单栏或按 ⌘U 检查更新；每日自动检查和自动下载在「设置 → 更新」中切换。',
  },

  'rp.h2.demo': { en: 'In the browser', 'zh-Hans': '在线体验' },
  'rp.p.demo': {
    en: 'Process WebHub is a static recreation of both desktop apps — no install required.',
    'zh-Hans': 'Process WebHub 是两个桌面应用的静态复刻，不用安装。',
  },
  'rp.link.demo': { en: 'Open the web demo ›', 'zh-Hans': '打开网页版 ›' },

  'rp.h2.links': { en: 'Links', 'zh-Hans': '链接' },
  'rp.viewRepo': { en: 'Repository ›', 'zh-Hans': '代码仓库 ›' },
  'rp.releases': { en: 'Release notes ›', 'zh-Hans': '发行说明 ›' },

  // 索引卡片
  'rp.stack': {
    en: 'Swift 5 · SwiftUI · Sparkle · macOS 13.0+',
    'zh-Hans': 'Swift 5 · SwiftUI · Sparkle · macOS 13.0+',
  },
  'rp.card2': {
    en: 'Real-time ANSI output, Tab completion, frecency history with ⌘H search, aliases and YAML workflows, plus a persistent session shell.',
    'zh-Hans':
      '实时 ANSI 输出、Tab 补全、按 frecency 排序的历史与 ⌘H 搜索、别名、YAML 工作流，以及持久会话 shell。',
  },
  'rp.card3': {
    en: 'Drives remote Macs over an encrypted protocol v2 link, with per-capability permissions, blocked words and an audit log.',
    'zh-Hans': '通过加密的 v2 链路操作远程 Mac，按能力逐项授权，支持违禁词与审计日志。',
  },
};
