import { copyFile, mkdir, readFile, stat, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { dirname, join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

export const ASSET_SPECS = [
  { kind: "map", id: "battle-bg", displayName: "战斗背景", source: "res/map/style/1/bj.jpg", target: "assets/maps/battle-bg.jpg" },
  { kind: "hero", id: "zhangfei", displayName: "张飞", source: "gameres/hero_test/张飞（张肥）.png", target: "assets/heroes/zhangfei.png" },
  { kind: "hero", id: "luxun", displayName: "陆逊", source: "gameres/hero_test/陆逊（鹿巡）.png", target: "assets/heroes/luxun.png" },
  { kind: "hero", id: "lvbu", displayName: "吕布", source: "gameres/hero_test/吕布（鼠布）.png", target: "assets/heroes/lvbu.png" },
  { kind: "hero", id: "taishici", displayName: "太史慈", source: "gameres/hero_test/太史慈（太史猴）.png", target: "assets/heroes/taishici.png" },
  { kind: "hero", id: "xuchu", displayName: "许褚", source: "gameres/hero_test/许褚.png", target: "assets/heroes/xuchu.png" },
  { kind: "hero", id: "weiyan", displayName: "魏延", source: "gameres/hero_test/魏延.png", target: "assets/heroes/weiyan.png" },
  { kind: "hero", id: "zhouyu", displayName: "周瑜", source: "gameres/hero_test/周瑜（粥鱼）.png", target: "assets/heroes/zhouyu.png" },
  { kind: "hero", id: "zhugeliang", displayName: "诸葛亮", source: "gameres/hero_test/诸葛亮（诸鸽亮）.png", target: "assets/heroes/zhugeliang.png" },
  { kind: "hero", id: "zhoutai", displayName: "周泰", source: "gameres/hero_test/周泰.png", target: "assets/heroes/zhoutai.png" },
  { kind: "hero", id: "huatuo", displayName: "华佗", source: "gameres/hero_test/华佗（花驼）.png", target: "assets/heroes/huatuo.png" },
  { kind: "hero", id: "xiaoqiao", displayName: "小乔", source: "gameres/hero_test/小乔.png", target: "assets/heroes/xiaoqiao.png" },
  { kind: "hero", id: "huanggai", displayName: "黄盖", source: "gameres/hero_test/黄盖.png", target: "assets/heroes/huanggai.png" },
  { kind: "hero", id: "xuhuang", displayName: "徐晃", source: "gameres/hero_test/徐晃.png", target: "assets/heroes/xuhuang.png" },
  { kind: "hero", id: "huangyueying", displayName: "黄月英", source: "gameres/hero_test/黄月英（黄月鹰）.png", target: "assets/heroes/huangyueying.png" },
  { kind: "hero", id: "caiwenji", displayName: "蔡文姬", source: "gameres/hero_test/蔡文姬（菜文鸡）.png", target: "assets/heroes/caiwenji.png" },
  { kind: "hero", id: "zhurong", displayName: "祝融夫人", source: "gameres/hero_test/祝融夫人.png", target: "assets/heroes/zhurong.png" },
  { kind: "hero", id: "wutugu", displayName: "兀突骨", source: "gameres/hero_test/兀突骨.png", target: "assets/heroes/wutugu.png" },
  { kind: "hero", id: "simayi", displayName: "司马懿", source: "gameres/hero_test/司马懿（司马蚁）.png", target: "assets/heroes/simayi.png" },
  { kind: "hero", id: "yanyan", displayName: "严颜", source: "gameres/hero_test/严颜.png", target: "assets/heroes/yanyan.png" },
  { kind: "hero", id: "caohong", displayName: "曹洪", source: "gameres/hero_test/曹洪.png", target: "assets/heroes/caohong.png" },
  { kind: "hero", id: "zhangjiao", displayName: "张角", source: "gameres/hero_test/张角（张饺）.png", target: "assets/heroes/zhangjiao.png" },
];

export async function copyAssets({ sourceRoot, outputRoot }) {
  const assets = [];

  for (const asset of ASSET_SPECS) {
    const sourcePath = join(sourceRoot, ...asset.source.split("/"));
    const targetPath = join(outputRoot, ...asset.target.split("/"));
    await mkdir(dirname(targetPath), { recursive: true });
    await copyFile(sourcePath, targetPath);

    const [info, content] = await Promise.all([stat(targetPath), readFile(targetPath)]);
    assets.push({
      ...asset,
      bytes: info.size,
      sha256: createHash("sha256").update(content).digest("hex"),
    });
  }

  const manifest = {
    schemaVersion: 1,
    sourceProject: "ChaoBCLI",
    usage: "仅用于独立 HTML 美术演示版",
    assets,
  };
  const manifestPath = join(outputRoot, "assets", "manifest.json");
  await mkdir(dirname(manifestPath), { recursive: true });
  await writeFile(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`, "utf8");

  return {
    assetCount: assets.length,
    totalBytes: assets.reduce((sum, asset) => sum + asset.bytes, 0),
    manifestPath,
  };
}

function argValue(name) {
  const index = process.argv.indexOf(name);
  return index >= 0 ? process.argv[index + 1] : null;
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const sourceRoot = argValue("--source-root");
  const outputRoot = argValue("--output-root");
  if (!sourceRoot || !outputRoot) {
    throw new Error("用法：node scripts/copy-assets.mjs --source-root <ChaoBCLI> --output-root <Demo仓库>");
  }

  const result = await copyAssets({ sourceRoot: resolve(sourceRoot), outputRoot: resolve(outputRoot) });
  console.log(JSON.stringify(result, null, 2));
}
