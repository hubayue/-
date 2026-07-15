import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

import { integrateArt } from "../scripts/integrate-art.mjs";

test("美术补丁同时覆盖背景、战斗单位、选牌、图鉴头像与张角首领", async () => {
  const source = await readFile(new URL("../index.html", import.meta.url), "utf8");
  const output = integrateArt(source);

  assert.match(output, /const ART_ASSET_PATHS = Object\.freeze/);
  assert.match(output, /function preloadArtImage\(src\)/);
  assert.match(output, /function drawBattleBackground\(\)/);
  assert.match(output, /function drawHeroPortrait\(id, cx, cy, r/);
  assert.match(output, /drawBattleBackground\(\);\n\n  \/\/ 烽烟点缀/);
  assert.match(output, /const hasPortrait = drawHeroPortrait\(t\.id, 0, 0, 21/);
  assert.match(output, /const hasPortrait = drawHeroPortrait\(card\.unitType\.id/);
  assert.match(output, /const hasPortrait = drawHeroPortrait\(g\.id, cx, cy, r/);
  assert.match(output, /e\.bossName\.includes\("张角"\).*drawHeroPortrait\("zhangjiao"/s);
  assert.match(output, /window\.render_game_to_text = \(\) =>/);
  assert.match(output, /window\.advanceTime = \(ms\) =>/);
});

test("资源路径保持相对地址并保留缺图文字回退", async () => {
  const source = await readFile(new URL("../index.html", import.meta.url), "utf8");
  const output = integrateArt(source);

  assert.doesNotMatch(output, /D:\\ChaoBCLI|res:\/\//);
  assert.match(output, /battleBg: "assets\/maps\/battle-bg\.jpg"/);
  assert.match(output, /if \(!hasPortrait\) drawNameDisc/);
});
