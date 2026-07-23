import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import vm from "node:vm";

const gmSource = await readFile(new URL("../js/demo-gm.js", import.meta.url), "utf8").catch(() => "");
const pageSource = await readFile(new URL("../index.html", import.meta.url), "utf8");

function loadFactory() {
  const context = { console };
  context.globalThis = context;
  vm.runInNewContext(gmSource, context, { filename: "demo-gm.js" });
  return context.createDemoGm;
}

test("GM 可把全部武将升到三转60级且可重复执行", () => {
  const createDemoGm = loadFactory();
  assert.equal(typeof createDemoGm, "function");
  const meta = { heroes: { a: { lv: 8, rb: 0, xp: 99 } }, lords: {}, weekClears: {} };
  const api = createDemoGm({
    getMeta: () => meta,
    getGenerals: () => [{ id: "a" }, { id: "b" }],
    getLords: () => [],
    heroBaseLevelMax: 30,
    heroRebirthMax: 3,
    lordLevelMax: 40,
    stageCount: 64,
  });

  api.maxAllHeroes();
  api.maxAllHeroes();

  assert.equal(meta.heroes.a.lv, 60);
  assert.equal(meta.heroes.a.rb, 3);
  assert.equal(meta.heroes.a.xp, 0);
  assert.equal(meta.heroes.b.lv, 60);
  assert.equal(meta.heroes.b.rb, 3);
  assert.equal(meta.heroes.b.xp, 0);
  assert.equal(api.summary().heroesMaxed, 2);
});

test("GM 可把全部主公升到40级且可重复执行", () => {
  const createDemoGm = loadFactory();
  const meta = { heroes: {}, lords: { caocao: { lv: 7, xp: 30 } }, weekClears: {} };
  const api = createDemoGm({
    getMeta: () => meta,
    getGenerals: () => [],
    getLords: () => [{ id: "caocao" }, { id: "liubei" }],
    heroBaseLevelMax: 30,
    heroRebirthMax: 3,
    lordLevelMax: 40,
    stageCount: 64,
  });

  api.maxAllLords();
  api.maxAllLords();

  assert.equal(meta.lords.caocao.lv, 40);
  assert.equal(meta.lords.caocao.xp, 0);
  assert.equal(meta.lords.liubei.lv, 40);
  assert.equal(meta.lords.liubei.xp, 0);
  assert.equal(api.summary().lordsMaxed, 2);
});

test("GM 可把金币和钻石余额加满且不改累计收入与充值", () => {
  const createDemoGm = loadFactory();
  const meta = {
    gold: 12,
    gem: 34,
    goldTotal: 567,
    gemTotal: 89,
    heroes: {},
    lords: {},
  };
  const api = createDemoGm({
    getMeta: () => meta,
    getGenerals: () => [],
    getLords: () => [],
    heroBaseLevelMax: 30,
    heroRebirthMax: 3,
    lordLevelMax: 40,
    stageCount: 64,
    currencyMax: 999999,
  });

  api.fillCurrencies();
  api.fillCurrencies();

  assert.equal(meta.gold, 999999);
  assert.equal(meta.gem, 999999);
  assert.equal(meta.goldTotal, 567);
  assert.equal(meta.gemTotal, 89);
  assert.equal(api.summary().gold, 999999);
  assert.equal(api.summary().gems, 999999);
});

test("解锁全部关卡只改变当前会话门禁，不伪造通关、星级或分数", () => {
  const createDemoGm = loadFactory();
  const meta = {
    heroes: {},
    lords: {},
    weekClears: { 0: 1 },
    weekStars: { 0: 2 },
    weekBest: { 0: { score: 123 } },
  };
  const before = JSON.stringify(meta);
  const api = createDemoGm({
    getMeta: () => meta,
    getGenerals: () => [],
    getLords: () => [],
    heroBaseLevelMax: 30,
    heroRebirthMax: 3,
    lordLevelMax: 40,
    stageCount: 64,
  });

  api.unlockAllStages();
  api.unlockAllStages();

  assert.equal(api.allStagesUnlocked, true);
  assert.equal(api.summary().lockedStages, 0);
  assert.equal(JSON.stringify(meta), before);
  assert.doesNotMatch(gmSource, /weekClears|weekStars|weekBest/);
});

test("页面接入右上角 GM 面板、关卡门禁和自动化摘要", () => {
  const gmAt = pageSource.indexOf('src="js/demo-gm.js"');
  const mainCloseAt = pageSource.indexOf("</script>", pageSource.indexOf("window.render_game_to_text"));

  assert.ok(gmAt > mainCloseAt);
  assert.match(pageSource, /globalThis\.DEMO_GM\?\.allStagesUnlocked/);
  assert.match(pageSource, /gm:\s*globalThis\.DEMO_GM\?\.summary\(\)/);
  assert.match(gmSource, /id = "demo-gm-toggle"/);
  assert.match(gmSource, /id = "demo-gm-panel"/);
  assert.match(gmSource, /一键满级全部武将/);
  assert.match(gmSource, /一键满级全部主公/);
  assert.match(gmSource, /一键解锁全部关卡/);
  assert.match(gmSource, /一键加满金币和钻石/);
  assert.match(gmSource, /currencyMax: 999999/);
  assert.doesNotMatch(gmSource, /earnGold|earnGem/);
});
