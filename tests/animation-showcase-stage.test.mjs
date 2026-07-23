import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const source = await readFile(new URL("../index.html", import.meta.url), "utf8");

test("首页提供独立动画素材演示关且演示版本升级为0.3.0", () => {
  assert.match(source, /const SHOWCASE_VERSION = "0\.3\.0"/);
  assert.match(source, /动画素材演示关/);
  assert.match(source, /const ANIMATION_SHOWCASE_LEVEL = Object\.freeze/);
  assert.match(source, /animationShowcase: true/);
  assert.match(source, /const ANIMATION_SHOWCASE_BTN =/);
});

test("动画演示关使用A+高压参数并保持标准二倍速", () => {
  assert.match(
    source,
    /const ANIMATION_SHOWCASE_LEVEL = Object\.freeze\(\{[\s\S]*?hpMul: 6\.0, spdMul: 1\.0, hpGrow: 1\.24, affixAdd: 0\.40,/,
  );
  assert.match(source, /wall: 10, obstacles: 4, killTarget: 300, goldMul: 0,/);
  assert.match(source, /eliteWave: true, rules: \[\], foes: \{ tri: "badao" \}/);
  assert.match(source, /desc: "A\+高压 · 标准2倍速 · 限定11名动画武将 · 5套怪物复用"/);
  assert.match(source, /speed: 2,\s+\/\/ 固定2倍速/);
  assert.match(source, /for \(let i = 0; i < state\.speed; i\+\+\) update\(dt\);/);
});

test("动画演示关不改普通64城生成公式", () => {
  assert.match(source, /hpMul: \+\(0\.95 \* Math\.pow\(6\.0 \/ 0\.95, t\)/);
});

test("开局和局中抽卡共用同一限定武将入口", () => {
  assert.match(source, /const ANIMATED_SHOWCASE_HERO_IDS = new Set\(\[/);
  assert.match(source, /function generalsForCurrentRun\(\)/);
  assert.equal((source.match(/for \(const t of generalsForCurrentRun\(\)\)/g) || []).length, 1);
  assert.equal((source.match(/\[\.\.\.generalsForCurrentRun\(\)\]/g) || []).length, 1);
  assert.match(source, /animationShowcase:\s*!!diff\.animationShowcase/);
});

test("普通战役仍保留完整武将池和原有入口", () => {
  assert.match(source, /return state\.animationShowcase\s*\? GENERALS\.filter/);
  assert.match(source, /:\s*availableGenerals\(\);/);
  assert.match(source, /gotoLevelSelect\(\)/);
});

test("网页按顺序加载动画清单和独立播放层", () => {
  const manifestAt = source.indexOf('src="assets/animations/showcase-assets.js"');
  const runtimeAt = source.indexOf('src="js/animated-showcase.js"');
  const mainAt = source.indexOf("const canvas = document.getElementById");

  assert.ok(manifestAt >= 0);
  assert.ok(runtimeAt > manifestAt);
  assert.ok(mainAt > runtimeAt);
});

test("演示关为已移除单位保留可见的死亡动画队列", () => {
  assert.match(source, /animatedCorpses:\s*\[\]/);
  assert.match(source, /state\.animatedCorpses\.push\(\{\s*kind:\s*"hero"/);
  assert.match(source, /state\.animatedCorpses\.push\(\{\s*kind:\s*"monster"/);
  assert.match(source, /AnimatedShowcase\.drawHero\([^\n]+"dead"/);
  assert.match(source, /AnimatedShowcase\.drawMonster\([^\n]+"dead"/);
});

test("动画武将不绘制角标且普通回退武将保持原坐标", () => {
  assert.match(source, /const STANDARD_UNIT_BADGE_LAYOUT = Object\.freeze/);
  assert.match(source, /profession: Object\.freeze\(\{ x: 19, y: -18, radius: 11, textY: -17 \}\)/);
  assert.match(source, /element: Object\.freeze\(\{ x: -19, y: 18, radius: 10, textY: 19 \}\)/);
  assert.match(source, /if \(!hasAnimation\) \{\s*const professionBadge = STANDARD_UNIT_BADGE_LAYOUT\.profession;/);
  assert.doesNotMatch(source, /AnimatedShowcase\.badgeLayout\(\)/);
});

test("动画怪物不绘制原始圆形本体、属性描边和名号", () => {
  const start = source.indexOf("function drawEnemy(e)");
  const end = source.indexOf("function drawDmgPanel()", start);
  const enemyDraw = source.slice(start, end);
  const fallbackAt = enemyDraw.indexOf("if (!hasMonsterAnimation) {");
  const fallbackEnd = enemyDraw.indexOf("\n  }\n", fallbackAt);
  const fallbackBlock = enemyDraw.slice(fallbackAt, fallbackEnd);

  assert.ok(start >= 0 && end > start);
  assert.equal((enemyDraw.match(/if \(!hasMonsterAnimation\)/g) || []).length, 1);
  assert.match(fallbackBlock, /ctx\.arc\(0, 0, e\.r, 0, Math\.PI \* 2\);\s*ctx\.stroke\(\);/);
  assert.match(fallbackBlock, /ctx\.fillText\(e\.face, 0, 2\);/);
  assert.ok(enemyDraw.indexOf('if (e.special === "healer"', fallbackEnd) > fallbackEnd);
  assert.match(enemyDraw, /if \(e\.boss && !hasMonsterAnimation\) \{[\s\S]*?ctx\.strokeText\(e\.bossName/);
});
