import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

import { integrateArt } from "../scripts/integrate-art.mjs";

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

test("美术层只接入战斗背景并保留v7.63.0文字头像", () => {
  const source = CLEAN_ART_FIXTURE;
  const output = integrateArt(source);

  assert.notEqual(output, source);
  assert.match(output, /const ART_ASSET_PATHS = Object\.freeze/);
  assert.match(output, /function preloadArtImage\(src\)/);
  assert.match(output, /function drawBattleBackground\(\)/);
  assert.match(output, /drawBattleBackground\(\);\r?\n\r?\n  \/\/ 烽烟点缀/);
  assert.doesNotMatch(output, /drawHeroPortrait/);
  assert.doesNotMatch(output, /heroes: Object\.freeze/);
  assert.match(output, /drawNameDisc\(t\.cls ===/);
  assert.match(output, /drawNameDisc\(card\.unitType\.name/);
  assert.match(output, /drawNameDisc\(g\.name/);
  assert.match(output, /ctx\.fillText\(e\.face, 0, 2\)/);
  assert.match(output, /window\.render_game_to_text = \(\) =>/);
  assert.match(output, /window\.advanceTime = \(ms\) =>/);
  assert.equal(integrateArt(output), output);
});

test("最终页面不再加载英雄头像且保留文字圆盘", async () => {
  const source = await readFile(new URL("../index.html", import.meta.url), "utf8");

  assert.match(source, /const ART_ASSET_PATHS = Object\.freeze/);
  assert.doesNotMatch(source, /D:\\ChaoBCLI|res:\/\//);
  assert.match(source, /battleBg: "assets\/maps\/battle-bg\.jpg"/);
  assert.doesNotMatch(source, /drawHeroPortrait/);
  assert.doesNotMatch(source, /assets\/heroes\//);
  assert.match(source, /drawNameDisc\(t\.cls ===/);
  assert.match(source, /drawNameDisc\(card\.unitType\.name/);
  assert.match(source, /drawNameDisc\(g\.name/);
});
