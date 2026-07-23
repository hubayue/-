import { readFile, writeFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import { resolve } from "node:path";

function replaceOnce(source, target, replacement, label) {
  const index = source.indexOf(target);
  if (index < 0) throw new Error(`无法应用演示模式补丁：${label}`);
  if (source.indexOf(target, index + target.length) >= 0) {
    throw new Error(`演示模式补丁目标不唯一：${label}`);
  }

  return `${source.slice(0, index)}${replacement}${source.slice(index + target.length)}`;
}

function replaceRegexOnce(source, pattern, replacement, label) {
  const matches = [...source.matchAll(pattern)];
  if (matches.length !== 1) {
    throw new Error(`无法应用演示模式补丁：${label}（匹配数 ${matches.length}）`);
  }

  return source.replace(pattern, replacement);
}

function normalizeShowcaseDocument(source) {
  let output = source.replace(/<!-- saved from url=.*?-->\r?\n?/, "");
  if (!output.includes('<link rel="icon" href="data:,">')) {
    const headEnd = output.indexOf("</head>");
    if (headEnd >= 0) {
      output = `${output.slice(0, headEnd)}<link rel="icon" href="data:,">\n${output.slice(headEnd)}`;
    }
  }

  return output;
}

function hideUnavailableChangelog(output) {
  if (!/if \(!SHOWCASE_MODE\) \{\r?\n    ctx\.globalAlpha = 0\.85;/.test(output)) {
    output = output.replace(
      /  ctx\.globalAlpha = 0\.85;\r?\n  drawButton\(LOG_BTN, "📋 更新日志", "#3a4a58"\);\r?\n  ctx\.globalAlpha = 1;/,
      `  if (!SHOWCASE_MODE) {
    ctx.globalAlpha = 0.85;
    drawButton(LOG_BTN, "📋 更新日志", "#3a4a58");
    ctx.globalAlpha = 1;
  }`,
    );
  }
  output = output.replace(
    'if (inBtn(p, LOG_BTN)) { window.open("changelog.html", "_blank"); return; }',
    'if (!SHOWCASE_MODE && inBtn(p, LOG_BTN)) { window.open("changelog.html", "_blank"); return; }',
  );
  return output;
}

export function enableShowcaseMode(source) {
  let output = normalizeShowcaseDocument(source);
  if (output.includes("const SHOWCASE_MODE = true;")) return hideUnavailableChangelog(output);

  output = replaceOnce(
    output,
    'const GAME_VERSION = "7.63.0";',
    'const GAMEPLAY_BASE_VERSION = "7.63.0";\nconst SHOWCASE_VERSION = "0.3.0";\nconst GAME_VERSION = GAMEPLAY_BASE_VERSION;\nconst SHOWCASE_MODE = true;   // 独立演示版：只使用当前页面会话，不访问账号、存档与云端接口',
    "版本常量",
  );
  output = replaceOnce(
    output,
    'const IS_BROWSER = typeof document !== "undefined" && typeof document.createElement === "function";',
    'const IS_BROWSER = !SHOWCASE_MODE && typeof document !== "undefined" && typeof document.createElement === "function";',
    "浏览器网络能力总开关",
  );
  output = replaceRegexOnce(
    output,
    /function saveMeta\(\) \{\r?\n  meta\.lastPlayed = Date\.now\(\);\r?\n(?:  .*\r?\n){2}\}/g,
    `function saveMeta() {
  meta.lastPlayed = Date.now();
}`,
    "会话存档",
  );
  output = replaceOnce(
    output,
    "const NET = { name: null,",
    'const NET = { name: SHOWCASE_MODE ? "演示账号" : null,',
    "网络身份",
  );
  output = replaceOnce(
    output,
    "async function api(route, body) {\n",
    'async function api(route, body) {\n  if (SHOWCASE_MODE) return { ok: false, msg: "离线演示不可用" };\n',
    "API 门禁",
  );
  output = replaceOnce(
    output,
    "if (!IS_BROWSER || !NET.token || NET.stale) return;",
    "if (!IS_BROWSER || SHOWCASE_MODE || !NET.token || NET.stale) return;",
    "云存档推送门禁",
  );
  output = output.replaceAll(
    "if (!IS_BROWSER || !NET.token) return;",
    "if (!IS_BROWSER || SHOWCASE_MODE || !NET.token) return;",
  );
  output = replaceOnce(
    output,
    "if (!IS_BROWSER) return;\n  fetch(\"/api/version",
    "if (!IS_BROWSER || SHOWCASE_MODE) return;\n  fetch(\"/api/version",
    "版本检查门禁",
  );
  output = replaceOnce(
    output,
    "if (!IS_BROWSER) return null;",
    "if (!IS_BROWSER || SHOWCASE_MODE) return null;",
    "排行榜门禁",
  );
  output = replaceOnce(
    output,
    "ctx.fillText(`v${GAME_VERSION}`, 16, NAV_Y - 14);",
    "ctx.fillText(`玩法 v${GAMEPLAY_BASE_VERSION} · 演示 v${SHOWCASE_VERSION}`, 16, NAV_Y - 14);",
    "标题页版本展示",
  );
  output = replaceOnce(
    output,
    "if (IS_BROWSER) { setTimeout(netCheckNewVer, 20000); setInterval(netCheckNewVer, 90000); }",
    "if (IS_BROWSER && !SHOWCASE_MODE) { setTimeout(netCheckNewVer, 20000); setInterval(netCheckNewVer, 90000); }",
    "定时联网检查",
  );
  output = replaceOnce(
    output,
    "if (IS_BROWSER) acctShow();",
    "if (IS_BROWSER && !SHOWCASE_MODE) acctShow();",
    "退出登录遮罩",
  );
  output = replaceOnce(
    output,
    "if (IS_BROWSER) (function initAcct() {",
    "if (IS_BROWSER && !SHOWCASE_MODE) (function initAcct() {",
    "账号初始化",
  );

  return hideUnavailableChangelog(output);
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const fileArg = process.argv.indexOf("--file");
  if (fileArg < 0 || !process.argv[fileArg + 1]) {
    throw new Error("用法：node scripts/enable-showcase-mode.mjs --file <index.html>");
  }

  const filePath = resolve(process.argv[fileArg + 1]);
  const source = await readFile(filePath, "utf8");
  const output = enableShowcaseMode(source);
  await writeFile(filePath, output, "utf8");
  console.log(JSON.stringify({ filePath, changed: output !== source }, null, 2));
}
