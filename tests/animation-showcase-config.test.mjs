import test from "node:test";
import assert from "node:assert/strict";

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
