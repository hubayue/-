import test from "node:test";
import assert from "node:assert/strict";
import { readFile, stat } from "node:fs/promises";
import { join } from "node:path";
import { runInNewContext } from "node:vm";
import { fileURLToPath } from "node:url";

const repoRoot = fileURLToPath(new URL("..", import.meta.url));

async function loadAssetManifest() {
  const code = await readFile(join(repoRoot, "assets", "animations", "showcase-assets.js"), "utf8");
  const window = {};
  runInNewContext(code, { window, Object });
  return window.ANIMATED_SHOWCASE_ASSETS;
}

test("网页动画清单包含11名武将、5套怪物和三类战斗特效", async () => {
  const manifest = await loadAssetManifest();

  assert.equal(Object.keys(manifest.heroes).length, 11);
  assert.equal(Object.keys(manifest.monsters).length, 5);
  assert.deepEqual(Object.keys(manifest.effects).sort(), ["hit", "projectile-large", "projectile-small"]);
  assert.equal(manifest.cellSize, 128);
  assert.equal(manifest.framesPerAnimation, 8);
  assert.deepEqual(Object.keys(manifest.animations), ["idle", "run", "attack", "hurt", "dead"]);
});

test("所有动画与特效文件存在且总量不超过5MB", async () => {
  const manifest = await loadAssetManifest();
  const refs = [
    ...Object.values(manifest.heroes).map((item) => item.src),
    ...Object.values(manifest.monsters).map((item) => item.src),
    ...Object.values(manifest.effects).map((item) => item.src),
  ];
  let totalBytes = 0;

  for (const ref of refs) {
    const info = await stat(join(repoRoot, ...ref.split("/")));
    assert.ok(info.isFile(), `${ref} 应为文件`);
    const minBytes = ref.endsWith(".webp") ? 2_000 : 1;
    assert.ok(info.size > minBytes, `${ref} 疑似是全透明空图（${info.size} bytes）`);
    totalBytes += info.size;
  }

  assert.ok(totalBytes <= 5 * 1024 * 1024, `动画资源 ${totalBytes} bytes 超过5MB`);
});
