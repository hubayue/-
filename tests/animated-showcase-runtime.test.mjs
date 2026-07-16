import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { runInNewContext } from "node:vm";

const manifest = {
  cellSize: 128,
  framesPerAnimation: 8,
  animations: {
    idle: { row: 0, duration: 1.3, loop: true },
    run: { row: 1, duration: 0.6, loop: true },
    attack: { row: 2, duration: 0.7, loop: false },
    hurt: { row: 3, duration: 0.4, loop: false },
    dead: { row: 4, duration: 0.9, loop: false },
  },
  heroes: { zhaoyun: { src: "hero.webp" } },
  monsters: Object.fromEntries([1, 2, 3, 4, 5].map((n) => [`M_1000${n}`, { src: `m${n}.webp` }])),
  effects: { hit: { src: "hit.png" }, "projectile-small": { src: "small.png" }, "projectile-large": { src: "large.png" } },
};

async function loadRuntime(imageState = {}) {
  const code = await readFile(new URL("../js/animated-showcase.js", import.meta.url), "utf8");
  class FakeImage {
    constructor() {
      this.complete = imageState.complete ?? false;
      this.naturalWidth = imageState.naturalWidth ?? 0;
      this.naturalHeight = imageState.naturalHeight ?? 0;
    }
  }
  const window = { ANIMATED_SHOWCASE_ASSETS: manifest };
  runInNewContext(code, { window, Image: FakeImage, Math, Object });
  return window.AnimatedShowcase;
}

test("循环动画和单次动画都稳定落在0到7帧", async () => {
  const runtime = await loadRuntime();

  assert.equal(runtime.frameIndex("idle", 0), 0);
  assert.equal(runtime.frameIndex("idle", 1.3), 0);
  assert.equal(runtime.frameIndex("idle", 1.3 * 7 / 8), 7);
  assert.equal(runtime.frameIndex("attack", 0), 0);
  assert.equal(runtime.frameIndex("attack", 0.7), 7);
  assert.equal(runtime.frameIndex("attack", 99), 7);
});

test("武将和怪物状态优先级保持攻击、受击、移动/待机", async () => {
  const runtime = await loadRuntime();

  assert.equal(runtime.heroAnimation({ hp: 10, animAttackT: 0.2, hurtFlash: 1 }), "attack");
  assert.equal(runtime.heroAnimation({ hp: 10, animAttackT: 0, hurtFlash: 1 }), "hurt");
  assert.equal(runtime.heroAnimation({ hp: 10, animAttackT: 0, hurtFlash: 0 }), "idle");
  assert.equal(runtime.monsterAnimation({ dead: false, animAttackT: 0, hitFlash: 0 }), "run");
  assert.equal(runtime.monsterAnimation({ dead: true }), "dead");
});

test("怪物机制稳定复用五套外观且缺图时返回回退信号", async () => {
  const runtime = await loadRuntime();

  assert.equal(runtime.monsterIdFor({ visualVariant: "M_10004" }), "M_10004");
  assert.equal(runtime.monsterIdFor({ boss: true }), "M_10003");
  assert.equal(runtime.monsterIdFor({ special: "cata" }), "M_10005");
  assert.equal(runtime.monsterIdFor({ big: true }), "M_10004");
  assert.equal(runtime.monsterIdFor({ cls: "archer" }), "M_10002");
  assert.equal(runtime.monsterIdFor({}), "M_10001");
  assert.equal(runtime.drawHero({}, "missing", 0, 0, 80, "idle", 0), false);
});

test("动画武将角标使用左右对称的顶部布局", async () => {
  const runtime = await loadRuntime();
  const animated = runtime.badgeLayout();

  assert.equal(animated.profession.x, -animated.element.x);
  assert.equal(animated.profession.y, animated.element.y);
  assert.ok(Math.abs(animated.profession.x) >= 32);
  assert.ok(animated.profession.y <= -28);
});

test("运行时区分加载中、加载失败与加载完成的武将动画", async () => {
  const pendingRuntime = await loadRuntime();
  const failedRuntime = await loadRuntime({ complete: true });
  const readyRuntime = await loadRuntime({ complete: true, naturalWidth: 1024, naturalHeight: 640 });

  assert.deepEqual(Array.from(pendingRuntime.heroIds()), ["zhaoyun"]);
  assert.deepEqual(Array.from(pendingRuntime.pendingHeroIds()), ["zhaoyun"]);
  assert.deepEqual(Array.from(pendingRuntime.missingHeroIds()), []);
  assert.deepEqual(Array.from(failedRuntime.pendingHeroIds()), []);
  assert.deepEqual(Array.from(failedRuntime.missingHeroIds()), ["zhaoyun"]);
  assert.deepEqual(Array.from(readyRuntime.readyHeroIds()), ["zhaoyun"]);
  assert.deepEqual(Array.from(readyRuntime.missingHeroIds()), []);
});
