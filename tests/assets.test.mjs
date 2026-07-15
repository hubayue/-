import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, readFile, rm, stat, writeFile, mkdir } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { ASSET_SPECS, copyAssets } from "../scripts/copy-assets.mjs";

test("资源清单只复制一张背景和二十一张首批角色图", () => {
  assert.equal(ASSET_SPECS.filter((asset) => asset.kind === "map").length, 1);
  assert.equal(ASSET_SPECS.filter((asset) => asset.kind === "hero").length, 21);
  assert.equal(new Set(ASSET_SPECS.map((asset) => asset.target)).size, ASSET_SPECS.length);
  assert.ok(ASSET_SPECS.every((asset) => !asset.source.includes(".import")));
});

test("复制器保留来源追溯信息且不把本机绝对路径写进清单", async () => {
  const dir = await mkdtemp(join(tmpdir(), "sanguo-assets-"));
  const sourceRoot = join(dir, "source");
  const outputRoot = join(dir, "output");

  try {
    for (const asset of ASSET_SPECS) {
      const sourcePath = join(sourceRoot, ...asset.source.split("/"));
      await mkdir(dirname(sourcePath), { recursive: true });
      await writeFile(sourcePath, `asset:${asset.id}`);
    }

    const result = await copyAssets({ sourceRoot, outputRoot });
    const manifest = JSON.parse(await readFile(join(outputRoot, "assets", "manifest.json"), "utf8"));

    assert.equal(result.assetCount, 22);
    assert.equal(manifest.assets.length, 22);
    assert.equal(manifest.sourceProject, "ChaoBCLI");
    assert.ok(manifest.assets.every((asset) => !/^[A-Za-z]:[\\/]/.test(asset.source)));
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test("仓库首批资源齐全且总资源体积低于 2 MB", async () => {
  const repoRoot = fileURLToPath(new URL("..", import.meta.url));
  const manifest = JSON.parse(await readFile(join(repoRoot, "assets", "manifest.json"), "utf8"));
  let totalBytes = 0;

  assert.equal(manifest.assets.length, 22);
  for (const asset of manifest.assets) {
    const info = await stat(join(repoRoot, ...asset.target.split("/")));
    assert.ok(info.isFile(), `${asset.target} 应为文件`);
    totalBytes += info.size;
  }

  assert.ok(totalBytes < 2 * 1024 * 1024, `资源体积 ${totalBytes} bytes 超过 2 MB`);
});
