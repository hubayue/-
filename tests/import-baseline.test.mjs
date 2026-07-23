import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { importBaseline } from "../scripts/import-baseline.mjs";

test("导入 v7.63.0 HTML 时移除保存页面产生的注入尾部并记录来源哈希", async () => {
  const dir = await mkdtemp(join(tmpdir(), "sanguo-import-"));
  const sourcePath = join(dir, "source.html");
  const outputPath = join(dir, "index.html");
  const source = `<!doctype html><html><body><canvas id="game"></canvas><script>
const GAME_VERSION = "7.63.0";
/* 本地作弊功能已退役（2026-07-15 用户裁定：不再需要）——部署不再有剥离步骤 */
</script><div id="acctBox"></div><script src="chrome-extension://example/injected.js"></script>`;

  try {
    await writeFile(sourcePath, source, "utf8");
    const result = await importBaseline({ sourcePath, outputPath });
    const output = await readFile(outputPath, "utf8");

    assert.match(output, /GAME_VERSION = "7\.63\.0"/);
    assert.match(output, /<\/script>\s*<\/body>\s*<\/html>\s*$/);
    assert.doesNotMatch(output, /chrome-extension:\/\//);
    assert.doesNotMatch(output, /<div id="acctBox"><\/div>/);
    assert.equal(result.gameVersion, "7.63.0");
    assert.equal(result.sourceBytes, Buffer.byteLength(source));
    assert.equal(result.sourceSha256, createHash("sha256").update(source).digest("hex").toUpperCase());
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test("无法定位正式脚本结束标记时拒绝生成残缺页面", async () => {
  const dir = await mkdtemp(join(tmpdir(), "sanguo-import-invalid-"));
  const sourcePath = join(dir, "source.html");
  const outputPath = join(dir, "index.html");

  try {
    await writeFile(sourcePath, "<html><script>const GAME_VERSION = \"7.22.0\";</script>", "utf8");
    await assert.rejects(
      importBaseline({ sourcePath, outputPath }),
      /未找到 HTML 正式结束标记/,
    );
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test("正式脚本结束标记出现多处时拒绝猜测导入边界", async () => {
  const dir = await mkdtemp(join(tmpdir(), "sanguo-import-ambiguous-"));
  const sourcePath = join(dir, "source.html");
  const outputPath = join(dir, "index.html");
  const marker = "/* 本地作弊功能已退役";
  const source = `<html><script>
const GAME_VERSION = "7.63.0";
${marker} */
${marker} */
</script></html>`;

  try {
    await writeFile(sourcePath, source, "utf8");
    await assert.rejects(
      importBaseline({ sourcePath, outputPath }),
      /HTML 正式结束标记必须唯一/,
    );
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});
