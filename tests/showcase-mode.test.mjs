import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

import { enableShowcaseMode } from "../scripts/enable-showcase-mode.mjs";

test("v7.63.0 演示模式使用纯会话数据并将服务器接口收口为离线结果", () => {
const source = `
const GAME_VERSION = "7.63.0";   // 云端版本
let meta = normalizeMeta(freshMeta());
function saveMeta() {
  meta.lastPlayed = Date.now();
  localStorage.setItem(CACHE_KEY, JSON.stringify(meta));
  netPushSoon();
}
const IS_BROWSER = typeof document !== "undefined" && typeof document.createElement === "function";
const NET = { name: null, token: null, epoch: 0, timer: 0, board: null, boardAt: 0, stale: false };   // network
async function api(route, body) {
  return fetch(route);
}
function netPushSoon() {
  if (!IS_BROWSER || !NET.token || NET.stale) return;
}
function netResync() {
  if (!IS_BROWSER || !NET.token) return;
}
function netLogBattle(type) {
  if (!IS_BROWSER || !NET.token) return;
}
function netCheckNewVer() {
  if (!IS_BROWSER) return;
  fetch("/api/version");
}
async function netFetchBoard(force = false) {
  if (!IS_BROWSER) return null;
}
ctx.fillText(\`v\${GAME_VERSION}\`, 16, NAV_Y - 14);
if (IS_BROWSER) { setTimeout(netCheckNewVer, 20000); setInterval(netCheckNewVer, 90000); }
if (IS_BROWSER) acctShow();
if (IS_BROWSER) (function initAcct() {
})();`;

  const output = enableShowcaseMode(source);

  assert.match(output, /const GAMEPLAY_BASE_VERSION = "7\.63\.0"/);
  assert.match(output, /const SHOWCASE_VERSION = "0\.3\.0"/);
  assert.match(output, /const SHOWCASE_MODE = true/);
  assert.match(output, /let meta = normalizeMeta\(freshMeta\(\)\)/);
  assert.match(output, /const IS_BROWSER = !SHOWCASE_MODE && typeof document/);
  assert.match(output, /function saveMeta\(\) \{\s*meta\.lastPlayed = Date\.now\(\);\s*\}/);
  assert.doesNotMatch(output, /localStorage\.setItem\(CACHE_KEY/);
  assert.doesNotMatch(output, /localStorage\.getItem\(CACHE_KEY\)/);
  assert.match(output, /name: SHOWCASE_MODE \? "演示账号" : null/);
  assert.match(output, /if \(SHOWCASE_MODE\) return \{ ok: false, msg: "离线演示不可用" \}/);
  assert.match(output, /if \(IS_BROWSER && !SHOWCASE_MODE\) \(function initAcct\(\)/);
  assert.match(output, /玩法 v\$\{GAMEPLAY_BASE_VERSION\} · 演示 v\$\{SHOWCASE_VERSION\}/);
});

test("仓库中的 index.html 关闭离线包里不可用的更新日志入口", async () => {
  const source = await readFile(new URL("../index.html", import.meta.url), "utf8");
  const output = enableShowcaseMode(source);

  assert.match(output, /SHOWCASE_MODE = true/);
  assert.match(output, /<link rel="icon" href="data:,">/);
  assert.match(output, /if \(!IS_BROWSER \|\| SHOWCASE_MODE\) return/);
  assert.match(output, /if \(IS_BROWSER && !SHOWCASE_MODE\) \{ setTimeout\(netCheckNewVer/);
  assert.match(output, /if \(!SHOWCASE_MODE\) \{\s*ctx\.globalAlpha = 0\.85;\s*drawButton\(LOG_BTN/);
  assert.match(output, /if \(!SHOWCASE_MODE && inBtn\(p, LOG_BTN\)\)/);
});
