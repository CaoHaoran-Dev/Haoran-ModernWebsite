/**
 * seed/index.mjs — 内容源汇总
 * 改内容只动 seed/ 下的文件，然后 npm run db:migrate:local|remote。
 */

import * as site from './site.mjs';
import { pages } from './pages.mjs';
import { homeBlocks } from './home.mjs';
import { projectsIndexBlocks } from './projects-index.mjs';
import { aboutBlocks } from './about.mjs';
import { commentsBlocks } from './comments.mjs';

import runprocess from './projects/runprocess.mjs';
import processsh from './projects/processsh.mjs';
import swiftZip from './projects/swift-zip-manager.mjs';
import taskview from './projects/taskview.mjs';
import fucklang from './projects/fucklang.mjs';
import fucklangVscode from './projects/fucklang-vscode.mjs';
import remotelinkkit from './projects/remotelinkkit.mjs';
import runprocessWebdemo from './projects/runprocess-webdemo.mjs';

export const siteData = site;
export { pages, homeBlocks, projectsIndexBlocks, aboutBlocks, commentsBlocks };

export const projects = [
  runprocess,
  processsh,
  swiftZip,
  taskview,
  fucklang,
  fucklangVscode,
  remotelinkkit,
  runprocessWebdemo,
];

/** 静态页面 target → 区块数组 */
export const staticPages = [
  { target: 'home', blocks: homeBlocks },
  { target: 'projects', blocks: projectsIndexBlocks },
  { target: 'about', blocks: aboutBlocks },
  { target: 'comments', blocks: commentsBlocks },
];
