import { cp, mkdir, readdir, rm, stat } from "node:fs/promises";
import { basename, join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

async function releaseFiles(root, dir = root) {
  const entries = await readdir(dir, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) files.push(...await releaseFiles(root, path));
    else files.push(path);
  }

  return files;
}

export async function buildRelease({ projectRoot, outputRoot }) {
  const source = resolve(projectRoot);
  const output = resolve(outputRoot);
  if (source === output || basename(output).toLowerCase() !== "dist") {
    throw new Error("发行目录必须是独立的 dist 目录");
  }

  // 只重建明确命名的 dist，避免清理到项目目录或用户的其他文件夹。
  await rm(output, { recursive: true, force: true });
  await mkdir(output, { recursive: true });
  await cp(join(source, "index.html"), join(output, "index.html"));
  await cp(join(source, "assets"), join(output, "assets"), { recursive: true });
  await cp(join(source, "js"), join(output, "js"), { recursive: true });

  const files = await releaseFiles(output);
  let totalBytes = 0;
  for (const file of files) totalBytes += (await stat(file)).size;

  if (totalBytes >= 5 * 1024 * 1024) {
    throw new Error(`发行包 ${totalBytes} bytes 超过 5 MB 上限`);
  }

  return { outputRoot: output, fileCount: files.length, totalBytes };
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const projectRoot = resolve(process.cwd());
  const outputRoot = join(projectRoot, "dist");
  console.log(JSON.stringify(await buildRelease({ projectRoot, outputRoot }), null, 2));
}
