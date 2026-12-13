/**
 * build-preview.mjs — 把 Worker 打成单文件，供 scripts/preview.mjs 在纯 Node 里跑
 *
 * 直接调用 esbuild 的可执行文件（stdio: inherit），不经过 npm/npx，
 * 这样在受限环境里也能跑。
 */

import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const PLATFORM_PATHS = {
  'win32-x64': ['@esbuild/win32-x64', 'esbuild.exe'],
  'win32-arm64': ['@esbuild/win32-arm64', 'esbuild.exe'],
  'win32-ia32': ['@esbuild/win32-ia32', 'esbuild.exe'],
  'darwin-x64': ['@esbuild/darwin-x64', 'bin/esbuild'],
  'darwin-arm64': ['@esbuild/darwin-arm64', 'bin/esbuild'],
  'linux-x64': ['@esbuild/linux-x64', 'bin/esbuild'],
  'linux-arm64': ['@esbuild/linux-arm64', 'bin/esbuild'],
  'linux-ia32': ['@esbuild/linux-ia32', 'bin/esbuild'],
};

function resolveEsbuild() {
  const entry = PLATFORM_PATHS[`${process.platform}-${process.arch}`];
  if (!entry) return null;
  const candidate = path.join(ROOT, 'node_modules', entry[0], entry[1]);
  return existsSync(candidate) ? candidate : null;
}

async function main() {
  const esbuild = resolveEsbuild();
  if (!esbuild) {
    console.error(
      `找不到 esbuild 可执行文件（${process.platform}-${process.arch}）。请先 npm install，并允许 esbuild 的 install script。`,
    );
    process.exitCode = 1;
    return;
  }

  const outDir = path.join(ROOT, '.preview');
  await mkdir(outDir, { recursive: true });

  const result = spawnSync(
    esbuild,
    [
      path.join(ROOT, 'src', 'worker', 'index.ts'),
      '--bundle',
      '--format=esm',
      '--target=es2022',
      '--outfile=' + path.join(outDir, 'worker.mjs'),
      '--log-level=warning',
    ],
    { stdio: 'inherit', cwd: ROOT },
  );

  if (result.status !== 0) {
    process.exitCode = result.status ?? 1;
    return;
  }
  console.log('✓ .preview/worker.mjs 打包完成');
}

main();
