import { readFile, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { pathToFileURL } from "node:url";
import { resolve } from "node:path";

const END_MARKER = "/* 本地作弊功能已退役";

export async function importBaseline({ sourcePath, outputPath }) {
  const source = await readFile(sourcePath, "utf8");
  const markerCount = source.split(END_MARKER).length - 1;
  if (markerCount === 0) {
    throw new Error("未找到 HTML 正式结束标记，已停止导入以避免生成残缺页面");
  }
  if (markerCount > 1) {
    throw new Error(`HTML 正式结束标记必须唯一，当前找到 ${markerCount} 处`);
  }

  const markerIndex = source.indexOf(END_MARKER);
  const scriptEndIndex = markerIndex >= 0 ? source.indexOf("</script>", markerIndex) : -1;

  if (scriptEndIndex < 0) {
    throw new Error("未找到 HTML 正式结束标记，已停止导入以避免生成残缺页面");
  }

  const versionMatch = source.match(/const\s+GAME_VERSION\s*=\s*["']([^"']+)["']/);
  if (!versionMatch) {
    throw new Error("未找到 GAME_VERSION，无法确认导入基线");
  }

  // 浏览器“另存为”会把运行时 DOM 和扩展节点追加在正式脚本之后；这里只保留源代码本体。
  const cleanSource = `${source.slice(0, scriptEndIndex + "</script>".length).trimEnd()}\n</body>\n</html>\n`;
  await writeFile(outputPath, cleanSource, "utf8");

  return {
    gameVersion: versionMatch[1],
    sourceBytes: Buffer.byteLength(source),
    sourceSha256: createHash("sha256").update(source).digest("hex").toUpperCase(),
    outputBytes: Buffer.byteLength(cleanSource),
  };
}

function parseArgs(argv) {
  const values = new Map();
  for (let i = 0; i < argv.length; i += 2) {
    const key = argv[i];
    const value = argv[i + 1];
    if (!key?.startsWith("--") || value == null) {
      throw new Error("用法：node scripts/import-baseline.mjs --source <原HTML> --output <目标HTML>");
    }

    values.set(key.slice(2), value);
  }

  if (!values.get("source") || !values.get("output")) {
    throw new Error("必须同时提供 --source 与 --output");
  }

  return { sourcePath: resolve(values.get("source")), outputPath: resolve(values.get("output")) };
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const result = await importBaseline(parseArgs(process.argv.slice(2)));
  console.log(JSON.stringify(result, null, 2));
}
