import { readFile, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const SCRIPT_DIR = dirname(fileURLToPath(import.meta.url));
const DEFAULT_PATCH_PATH = resolve(SCRIPT_DIR, "../patches/v763-showcase.patch");

function normalizeLineEndings(source) {
  return source.replace(/\r\n/g, "\n");
}

function parseUnifiedPatch(patchSource) {
  const lines = normalizeLineEndings(patchSource).split("\n");
  const hunks = [];
  let hunk = null;

  for (const line of lines) {
    if (line.startsWith("@@ ")) {
      hunk = { oldLines: [], newLines: [] };
      hunks.push(hunk);
      continue;
    }
    if (!hunk || line === "\\ No newline at end of file") continue;

    const prefix = line[0];
    const content = line.slice(1);
    if (prefix === " " || prefix === "-") hunk.oldLines.push(content);
    if (prefix === " " || prefix === "+") hunk.newLines.push(content);
  }

  if (!hunks.length) throw new Error("动画展示补丁中没有可应用的变更块");
  return hunks;
}

function replaceUnique(source, target, replacement, label) {
  const firstIndex = source.indexOf(target);
  if (firstIndex < 0) {
    if (source.includes(replacement)) return source;
    throw new Error(`无法应用动画展示补丁：${label}`);
  }
  if (source.indexOf(target, firstIndex + target.length) >= 0) {
    throw new Error(`动画展示补丁目标不唯一：${label}`);
  }

  return `${source.slice(0, firstIndex)}${replacement}${source.slice(firstIndex + target.length)}`;
}

export function applyUnifiedPatch(source, patchSource) {
  let output = normalizeLineEndings(source);
  const hunks = parseUnifiedPatch(patchSource);

  for (const [index, hunk] of hunks.entries()) {
    output = replaceUnique(
      output,
      hunk.oldLines.join("\n"),
      hunk.newLines.join("\n"),
      `第 ${index + 1} 个变更块`,
    );
  }

  return output;
}

export function revertUnifiedPatch(source, patchSource) {
  let output = normalizeLineEndings(source);
  const hunks = parseUnifiedPatch(patchSource).reverse();

  for (const [index, hunk] of hunks.entries()) {
    output = replaceUnique(
      output,
      hunk.newLines.join("\n"),
      hunk.oldLines.join("\n"),
      `反向第 ${index + 1} 个变更块`,
    );
  }

  return output;
}

export async function integrateAnimationShowcaseStage(source, patchSource = null) {
  const patch = patchSource ?? await readFile(DEFAULT_PATCH_PATH, "utf8");
  return applyUnifiedPatch(source, patch);
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const fileArg = process.argv.indexOf("--file");
  if (fileArg < 0 || !process.argv[fileArg + 1]) {
    throw new Error("用法：node scripts/integrate-animation-showcase-stage.mjs --file <index.html>");
  }

  const filePath = resolve(process.argv[fileArg + 1]);
  const source = await readFile(filePath, "utf8");
  const output = await integrateAnimationShowcaseStage(source);
  await writeFile(filePath, output, "utf8");
  console.log(JSON.stringify({ filePath, changed: output !== source }, null, 2));
}
