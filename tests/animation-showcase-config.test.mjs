import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { runInNewContext } from "node:vm";

const EXPECTED_HERO_IDS = [
  "zhaoyun", "taishici", "guanyu", "xuchu", "zhugeliang", "zhouyu",
  "luxun", "ganning", "huangzhong", "xiahouyuan", "pangde",
];
const EXPECTED_MONSTER_IDS = ["M_10001", "M_10002", "M_10003", "M_10004", "M_10005"];

test("动画演示资源配置固定为11名已匹配武将和5套怪物", async () => {
  const { ANIMATED_HERO_SPECS, ANIMATED_MONSTER_SPECS, EFFECT_SPECS } =
    await import("../scripts/animation-showcase-config.mjs");

  assert.deepEqual(ANIMATED_HERO_SPECS.map((item) => item.id), EXPECTED_HERO_IDS);
  assert.deepEqual(ANIMATED_MONSTER_SPECS.map((item) => item.id), EXPECTED_MONSTER_IDS);
  assert.equal(new Set(ANIMATED_HERO_SPECS.map((item) => item.id)).size, 11);
  assert.equal(new Set(ANIMATED_MONSTER_SPECS.map((item) => item.id)).size, 5);
  assert.ok(EFFECT_SPECS.some((item) => item.id === "projectile-small"));
  assert.ok(EFFECT_SPECS.some((item) => item.id === "projectile-large"));
  assert.ok(EFFECT_SPECS.some((item) => item.id === "hit"));
});

test("动画来源只使用ChaoBCLI仓库相对路径", async () => {
  const { ANIMATED_HERO_SPECS, ANIMATED_MONSTER_SPECS, EFFECT_SPECS } =
    await import("../scripts/animation-showcase-config.mjs");
  const specs = [...ANIMATED_HERO_SPECS, ...ANIMATED_MONSTER_SPECS, ...EFFECT_SPECS];

  for (const spec of specs) {
    assert.ok(!/^[A-Za-z]:[\\/]/.test(spec.source), `${spec.id} 不应使用绝对路径`);
    assert.ok(!spec.source.includes(".import"), `${spec.id} 不应复制 Godot .import 文件`);
    assert.ok(!spec.source.includes(".."), `${spec.id} 不应越出来源根目录`);
  }
});

test("演示关卡池、导出配置与网页资源清单保持同一组11名武将", async () => {
  const { ANIMATED_HERO_SPECS } = await import("../scripts/animation-showcase-config.mjs");
  const html = await readFile(new URL("../index.html", import.meta.url), "utf8");
  const manifestSource = await readFile(new URL("../assets/animations/showcase-assets.js", import.meta.url), "utf8");
  const poolMatch = html.match(/const ANIMATED_SHOWCASE_HERO_IDS = new Set\(\[([\s\S]*?)\]\);/);
  assert.ok(poolMatch, "应能读取动画演示关武将池");

  const poolIds = [...poolMatch[1].matchAll(/"([^"]+)"/g)].map((match) => match[1]);
  const context = { window: {} };
  runInNewContext(manifestSource, context);
  const manifestIds = Object.keys(context.window.ANIMATED_SHOWCASE_ASSETS.heroes);
  const configIds = ANIMATED_HERO_SPECS.map((item) => item.id);

  assert.deepEqual(poolIds, EXPECTED_HERO_IDS);
  assert.deepEqual(manifestIds, EXPECTED_HERO_IDS);
  assert.deepEqual(configIds, EXPECTED_HERO_IDS);
});
