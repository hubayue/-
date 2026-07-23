import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

import * as artIntegration from "../scripts/integrate-art.mjs";

const { integrateArt } = artIntegration;

const CLEAN_ART_FIXTURE = `
const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
function drawBackground() {
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);

  // 烽烟点缀
}
function drawUnit(t, skn) {
  drawNameDisc(t.cls === "egg" ? "蛋" : t.cls === "dragon" ? "龍" : t.name, 21, 0, 1, heroLv(t.id) >= MILE_STAR2, skn && skn.txt);
}
function drawCard(card, x, y, rc, csk) {
      drawNameDisc(card.unitType.name, 20, x + rc.w / 2, y + 35, heroLv(card.unitType.id) >= MILE_STAR2, csk && csk.txt);
}
function drawGallery(g, r, cx, cy, skn) {
  drawNameDisc(g.name, r, cx, cy + 1, heroLv(g.id) >= MILE_STAR2, skn && skn.txt);
}
function drawEnemy(e) {
  // 边框：三角属性色（v6.0）——贼是什么系一眼可辨
  ctx.strokeStyle = e.tri && ELEMENTS[e.tri] ? ELEMENTS[e.tri].color : "rgba(60,50,30,.7)";
  const fcs = [...e.face].length;
  const ffs = fcs >= 3 ? e.r * 0.58 : fcs === 2 ? e.r * 0.74 : e.r * 1.0;
  ctx.font = \`bold \${Math.round(ffs)}px sans-serif\`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.strokeStyle = "rgba(0,0,0,.65)";
  ctx.lineWidth = 3;
  ctx.strokeText(e.face, 0, 2);
  ctx.fillStyle = e.boss ? "#ffd24a" : "#fff";
  ctx.fillText(e.face, 0, 2);
}
_uiReady = true;   // v7.21.0 常量全声明完毕
`;

test("v7.63.0 的皮肤头像调用点可独立接入美术头像并保留文字回退", () => {
  assert.equal(typeof artIntegration.integrateV763PortraitCalls, "function");
  const source = `
  drawNameDisc(t.cls === "egg" ? "蛋" : t.cls === "dragon" ? "龍" : t.name, 21, 0, 1, heroLv(t.id) >= MILE_STAR2, skn && skn.txt);
      drawNameDisc(card.unitType.name, 20, x + rc.w / 2, y + 35, heroLv(card.unitType.id) >= MILE_STAR2, csk && csk.txt);
  drawNameDisc(g.name, r, cx, cy + 1, heroLv(g.id) >= MILE_STAR2, skn && skn.txt);
`;

  const output = artIntegration.integrateV763PortraitCalls(source);

  assert.match(output, /const hasPortrait = drawHeroPortrait\(t\.id, 0, 0, 21/);
  assert.match(output, /if \(!hasPortrait\) drawNameDisc\(t\.cls ===/);
  assert.match(output, /const hasPortrait = drawHeroPortrait\(card\.unitType\.id/);
  assert.match(output, /const hasPortrait = drawHeroPortrait\(g\.id, cx, cy, r/);
});

test("美术补丁首次应用覆盖全部锚点，第二次执行保持幂等", () => {
  const source = CLEAN_ART_FIXTURE;
  const output = integrateArt(source);

  assert.notEqual(output, source);
  assert.match(output, /const ART_ASSET_PATHS = Object\.freeze/);
  assert.match(output, /function preloadArtImage\(src\)/);
  assert.match(output, /function drawBattleBackground\(\)/);
  assert.match(output, /function drawHeroPortrait\(id, cx, cy, r/);
  assert.match(output, /drawBattleBackground\(\);\r?\n\r?\n  \/\/ 烽烟点缀/);
  assert.match(output, /const hasPortrait = drawHeroPortrait\(t\.id, 0, 0, 21/);
  assert.match(output, /const hasPortrait = drawHeroPortrait\(card\.unitType\.id/);
  assert.match(output, /const hasPortrait = drawHeroPortrait\(g\.id, cx, cy, r/);
  assert.match(output, /e\.bossName\.includes\("张角"\).*drawHeroPortrait\("zhangjiao"/s);
  assert.match(output, /window\.render_game_to_text = \(\) =>/);
  assert.match(output, /window\.advanceTime = \(ms\) =>/);
  assert.equal(integrateArt(output), output);
});

test("资源路径保持相对地址并保留缺图文字回退", async () => {
  const source = await readFile(new URL("../index.html", import.meta.url), "utf8");

  assert.match(source, /const ART_ASSET_PATHS = Object\.freeze/);
  assert.doesNotMatch(source, /D:\\ChaoBCLI|res:\/\//);
  assert.match(source, /battleBg: "assets\/maps\/battle-bg\.jpg"/);
  assert.match(source, /if \(!hasPortrait\) drawNameDisc/);
});
