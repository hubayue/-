import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";

import {
  integrateAnimationShowcaseStage,
  revertUnifiedPatch,
} from "../scripts/integrate-animation-showcase-stage.mjs";

test("动画展示关和 GM 层可从 v7.63.0 美术基线完整重放且保持幂等", async () => {
  const finalSource = await readFile(new URL("../index.html", import.meta.url), "utf8");
  const patchSource = await readFile(new URL("../patches/v763-showcase.patch", import.meta.url), "utf8");
  const baseline = revertUnifiedPatch(finalSource, patchSource);

  assert.doesNotMatch(baseline, /ANIMATION_SHOWCASE_LEVEL/);
  assert.doesNotMatch(baseline, /js\/demo-gm\.js/);
  assert.match(baseline, /GAMEPLAY_BASE_VERSION = "7\.63\.0"/);
  assert.equal(
    createHash("sha256").update(baseline).digest("hex").toUpperCase(),
    "7C5763E328413A09629D1D3A9777073F2F140EBDA030E4EA0045CFF0647C5D73",
  );

  const integrated = await integrateAnimationShowcaseStage(baseline, patchSource);
  assert.equal(integrated, finalSource.replace(/\r\n/g, "\n"));
  assert.equal(await integrateAnimationShowcaseStage(integrated, patchSource), integrated);
});

test("页面保留入口标记但关键动画代码损坏时拒绝静默跳过", async () => {
  const finalSource = await readFile(new URL("../index.html", import.meta.url), "utf8");
  const patchSource = await readFile(new URL("../patches/v763-showcase.patch", import.meta.url), "utf8");
  const damagedSource = finalSource.replace(
    "const ANIMATED_SHOWCASE_HERO_IDS = new Set([",
    "const REMOVED_SHOWCASE_HERO_IDS = new Set([",
  );

  assert.match(damagedSource, /ANIMATION_SHOWCASE_LEVEL/);
  assert.match(damagedSource, /js\/demo-gm\.js/);
  await assert.rejects(
    integrateAnimationShowcaseStage(damagedSource, patchSource),
    /无法应用动画展示补丁/,
  );
});
