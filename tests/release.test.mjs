import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, readFile, readdir, rm, stat, writeFile, mkdir } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { buildRelease } from "../scripts/build-release.mjs";

async function walkFiles(root, dir = root) {
  const entries = await readdir(dir, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) files.push(...await walkFiles(root, path));
    else files.push(path.slice(root.length + 1).replaceAll("\\", "/"));
  }

  return files.sort();
}

test("发行构建只复制 index.html、assets、动画播放脚本与 GM 脚本", async () => {
  const dir = await mkdtemp(join(tmpdir(), "sanguo-release-"));
  const projectRoot = join(dir, "project");
  const outputRoot = join(dir, "dist");

  try {
    await mkdir(join(projectRoot, "assets", "maps"), { recursive: true });
    await mkdir(join(projectRoot, "js"), { recursive: true });
    await writeFile(join(projectRoot, "index.html"), '<img src="assets/maps/a.jpg">', "utf8");
    await writeFile(join(projectRoot, "assets", "maps", "a.jpg"), "image", "utf8");
    await writeFile(join(projectRoot, "js", "animated-showcase.js"), "window.demo = true;", "utf8");
    await writeFile(join(projectRoot, "js", "demo-gm.js"), "window.demoGm = true;", "utf8");
    await writeFile(join(projectRoot, "README.md"), "development only", "utf8");

    const result = await buildRelease({ projectRoot, outputRoot });
    assert.deepEqual(await walkFiles(outputRoot), ["assets/maps/a.jpg", "index.html", "js/animated-showcase.js", "js/demo-gm.js"]);
    assert.equal(result.fileCount, 4);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test("实际发行包可离线搬运且不超过 5 MB", async () => {
  const projectRoot = fileURLToPath(new URL("..", import.meta.url));
  const outputRoot = join(projectRoot, "dist");
  const result = await buildRelease({ projectRoot, outputRoot });
  const files = await walkFiles(outputRoot);
  let totalBytes = 0;

  assert.ok(files.includes("index.html"));
  assert.ok(files.includes("assets/manifest.json"));
  assert.ok(files.includes("assets/animations/showcase-assets.js"));
  assert.ok(files.includes("js/animated-showcase.js"));
  assert.ok(files.includes("js/demo-gm.js"));
  assert.ok(files.every((file) => file === "index.html" || file.startsWith("assets/") || file.startsWith("js/")));

  for (const file of files) totalBytes += (await stat(join(outputRoot, ...file.split("/")))).size;
  assert.equal(totalBytes, result.totalBytes);
  const html = await readFile(join(outputRoot, "index.html"), "utf8");
  assert.ok(totalBytes < 5 * 1024 * 1024, `发行包 ${totalBytes} bytes 超过 5 MB`);
  assert.doesNotMatch(html, /[A-Za-z]:\\|res:\/\/|chrome-extension:\/\//);
  assert.doesNotMatch(html, /drawHeroPortrait/);
  assert.doesNotMatch(html, /assets\/heroes\//);
  assert.match(html, /const GAMEPLAY_BASE_VERSION = "7\.63\.0"/);
  assert.match(html, /SHOWCASE_MODE = true/);
  assert.match(html, /hpMul: 2\.0, spdMul: 1\.08/);
  const gmScript = await readFile(join(outputRoot, "js", "demo-gm.js"), "utf8");
  assert.match(gmScript, /一键加满金币和钻石/);
  assert.match(gmScript, /currencyMax: 999999/);
  assert.doesNotMatch(gmScript, /earnGold|earnGem/);
});
