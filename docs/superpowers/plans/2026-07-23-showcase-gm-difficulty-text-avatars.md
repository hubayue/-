# 演示版 GM 货币、A档难度与文字头像实施计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 为 `v7.63.0 / showcase v0.3.0` 离线演示版增加金币钻石一键加满，将动画素材演示关提高到 A 档难度，并把四类头像圆盘统一恢复为文字名称。

**Architecture:** 货币操作继续收口在独立的 `js/demo-gm.js`，只修改当前会话余额；动画关难度仍由 `ANIMATION_SHOWCASE_LEVEL` 单点配置；头像回退通过更新美术集成层和可重放展示补丁完成，不触碰普通64城规则和动画播放层。每项先增加行为测试，再修改实现，并用完整导入管线、Chromium 和 `file://` 验证最终页面。

**Tech Stack:** HTML5 Canvas、原生 JavaScript、Node.js `node:test`、Playwright/Chromium、现有离线构建脚本。

---

### Task 1: 为 GM 增加金币和钻石一键加满

**Files:**
- Modify: `tests/demo-gm.test.mjs`
- Modify: `js/demo-gm.js`
- Modify: `index.html`

- [ ] **Step 1: 写货币 GM 失败测试**

在 `tests/demo-gm.test.mjs` 增加独立测试，构造含累计字段的 `meta`：

```js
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
```

在现有页面接入测试中增加：

```js
assert.match(gmSource, /一键加满金币和钻石/);
assert.match(gmSource, /currencyMax: 999999/);
assert.doesNotMatch(gmSource, /earnGold|earnGem/);
```

- [ ] **Step 2: 运行测试并确认失败原因正确**

Run:

```powershell
node --test tests/demo-gm.test.mjs
```

Expected: FAIL，提示 `api.fillCurrencies is not a function` 或缺少新按钮文案。

- [ ] **Step 3: 实现最小货币 GM 领域函数**

在 `createDemoGm(config)` 中增加：

```js
function fillCurrencies() {
  const meta = config.getMeta();
  meta.gold = config.currencyMax;
  meta.gem = config.currencyMax;
  return summary();
}
```

`summary()` 返回对象增加：

```js
gold: meta.gold || 0,
gems: meta.gem || 0,
```

导出的冻结 API 增加 `fillCurrencies`。浏览器初始化配置增加：

```js
currencyMax: 999999,
```

- [ ] **Step 4: 接入第四个 GM 按钮**

在面板 HTML 的关卡按钮后增加：

```html
<button type="button" data-gm-action="currencies">一键加满金币和钻石</button>
```

`actionMap` 增加：

```js
currencies: {
  run: () => api.fillCurrencies(),
  message: (state) => `金币和钻石已加满：${state.gold} / ${state.gems}`,
},
```

- [ ] **Step 5: 运行 GM 测试并确认通过**

Run:

```powershell
node --test tests/demo-gm.test.mjs
```

Expected: PASS；累计收入和累计充值字段保持原值。

### Task 2: 将动画素材演示关提高到 A 档

**Files:**
- Modify: `tests/animation-showcase-stage.test.mjs`
- Modify: `index.html`

- [ ] **Step 1: 写 A 档配置失败测试**

在 `tests/animation-showcase-stage.test.mjs` 增加：

```js
test("动画演示关使用A档中高压参数且不改普通64城生成公式", () => {
  assert.match(source, /const ANIMATION_SHOWCASE_LEVEL = Object\.freeze\(\{[\s\S]*?hpMul: 2\.0, spdMul: 1\.08, hpGrow: 1\.18, affixAdd: 0\.10,/);
  assert.match(source, /wall: 15, obstacles: 2, killTarget: 300, goldMul: 0,/);
  assert.match(source, /desc: "中高压 · 限定11名动画武将 · 5套怪物复用 · 子弹与命中特效"/);
  assert.match(source, /hpMul: \+\(0\.95 \* Math\.pow\(6\.0 \/ 0\.95, t\)/);
});
```

- [ ] **Step 2: 运行测试并确认旧展示参数导致失败**

Run:

```powershell
node --test tests/animation-showcase-stage.test.mjs
```

Expected: FAIL，实际仍为 `0.92 / 0.92 / 1.13 / -0.08 / 180`。

- [ ] **Step 3: 只更新动画演示关固定配置**

把 `ANIMATION_SHOWCASE_LEVEL` 改为：

```js
const ANIMATION_SHOWCASE_LEVEL = Object.freeze({
  key: "animation-showcase", idx: -2, ch: 0, n: 0,
  name: "动画素材演示关", tag: "动画演示", icon: "🎬", color: "#c98aff",
  hpMul: 2.0, spdMul: 1.08, hpGrow: 1.18, affixAdd: 0.10,
  wall: 15, obstacles: 2, killTarget: 300, goldMul: 0,
  field: "guandu", firstGold: 0, bossName: null, bossKit: null,
  eliteWave: false, rules: [], foes: { tri: "badao" },
  desc: "中高压 · 限定11名动画武将 · 5套怪物复用 · 子弹与命中特效",
  animationShowcase: true,
});
```

不得修改 `makeLevel()`、`LEVELS` 或普通战役入口。

- [ ] **Step 4: 运行演示关测试并确认通过**

Run:

```powershell
node --test tests/animation-showcase-stage.test.mjs
```

Expected: PASS。

### Task 3: 恢复文字头像并停止运行时预加载立绘

**Files:**
- Modify: `tests/art-integration.test.mjs`
- Modify: `scripts/integrate-art.mjs`
- Modify: `index.html`

- [ ] **Step 1: 写文字头像失败测试**

把美术集成测试的期望改为：

```js
test("美术层只接入战斗背景并保留v7.63.0文字头像", () => {
  const output = integrateArt(CLEAN_ART_FIXTURE);

  assert.match(output, /battleBg: "assets\/maps\/battle-bg\.jpg"/);
  assert.match(output, /drawBattleBackground\(\)/);
  assert.doesNotMatch(output, /drawHeroPortrait/);
  assert.doesNotMatch(output, /heroes: Object\.freeze/);
  assert.match(output, /drawNameDisc\(t\.cls ===/);
  assert.match(output, /drawNameDisc\(card\.unitType\.name/);
  assert.match(output, /drawNameDisc\(g\.name/);
  assert.match(output, /ctx\.fillText\(e\.face, 0, 2\)/);
  assert.equal(integrateArt(output), output);
});
```

对最终 `index.html` 增加同样的 `doesNotMatch` 断言。

- [ ] **Step 2: 运行美术测试并确认旧头像层导致失败**

Run:

```powershell
node --test tests/art-integration.test.mjs
```

Expected: FAIL，页面仍包含 `drawHeroPortrait()` 和英雄头像路径表。

- [ ] **Step 3: 收窧美术运行时为单背景资源**

把 `ART_ASSET_PATHS` 收紧为：

```js
const ART_ASSET_PATHS = Object.freeze({
  battleBg: "assets/maps/battle-bg.jpg",
});
```

把 `ART` 收紧为：

```js
const ART = {
  battleBg: preloadArtImage(ART_ASSET_PATHS.battleBg),
};
```

删除 `drawHeroPortrait()` 和 `integrateV763PortraitCalls()`。`integrateArt()` 不再替换战斗单位、选牌、图鉴和张角文字绘制锚点，只保留资源入口、战斗背景与自动化桥接。

自动化状态中的美术摘要改为：

```js
art: {
  backgroundReady: artImageReady(ART.battleBg),
},
```

- [ ] **Step 4: 在最终页面恢复四类原始文字绘制**

在 `index.html` 恢复：

```js
drawNameDisc(t.cls === "egg" ? "蛋" : t.cls === "dragon" ? "龍" : t.name, 21, 0, 1, heroLv(t.id) >= MILE_STAR2, skn && skn.txt);
drawNameDisc(card.unitType.name, 20, x + rc.w / 2, y + 35, heroLv(card.unitType.id) >= MILE_STAR2, csk && csk.txt);
drawNameDisc(g.name, r, cx, cy + 1, heroLv(g.id) >= MILE_STAR2, skn && skn.txt);
```

张角首领恢复无条件绘制 `e.face` 的原始文字块。删除运行时英雄头像路径表和 `drawHeroPortrait()`。

- [ ] **Step 5: 运行美术与动画表现测试**

Run:

```powershell
node --test tests/art-integration.test.mjs tests/animated-showcase-runtime.test.mjs tests/animation-showcase-stage.test.mjs
```

Expected: PASS；动画战场精灵仍存在，头像圆盘全部为文字。

### Task 4: 同步可重放迁移补丁和完整管线

**Files:**
- Modify: `patches/v763-showcase.patch`
- Modify: `tests/animation-showcase-integration.test.mjs`
- Modify: `scripts/integrate-animation-showcase-stage.mjs` only if patch validation requires adjustment

- [ ] **Step 1: 先让完整重放测试暴露成品漂移**

Run:

```powershell
node --test tests/animation-showcase-integration.test.mjs
```

Expected: FAIL，因为补丁仍描述旧难度、旧 GM 和旧头像层。

- [ ] **Step 2: 从用户源文件重建新的阶段三基线**

Run:

```powershell
node scripts/import-baseline.mjs --source "C:\Users\admin\Downloads\不一样三国 2.0（塔防肉鸽）.html" --output artifacts/v763-stage3.html
node scripts/enable-showcase-mode.mjs --file artifacts/v763-stage3.html
node scripts/integrate-art.mjs --file artifacts/v763-stage3.html
```

Expected: 阶段三页面为 `v7.63.0` 离线模式、背景已接入、无英雄头像预加载。

- [ ] **Step 3: 重新生成展示补丁**

Run:

```powershell
git diff --no-index --unified=3 --output=patches/v763-showcase.patch -- artifacts/v763-stage3.html index.html
```

接受 Git 的差异退出码 `1`，但其他错误必须停止。

- [ ] **Step 4: 更新阶段三基线哈希并运行重放测试**

计算标准化 LF 后的 SHA-256，把 `tests/animation-showcase-integration.test.mjs` 中的固定阶段三哈希更新为新值。随后运行：

```powershell
node --test tests/animation-showcase-integration.test.mjs
```

Expected: PASS；首次重放精确生成 `index.html`，二次执行不变化，破坏任一关键补丁块时拒绝静默通过。

- [ ] **Step 5: 运行真实完整迁移并逐字比较**

Run:

```powershell
node scripts/import-baseline.mjs --source "C:\Users\admin\Downloads\不一样三国 2.0（塔防肉鸽）.html" --output artifacts/v763-replay.html
node scripts/enable-showcase-mode.mjs --file artifacts/v763-replay.html
node scripts/integrate-art.mjs --file artifacts/v763-replay.html
node scripts/integrate-animation-showcase-stage.mjs --file artifacts/v763-replay.html
```

用 Node 读取两个文件、统一 CRLF 为 LF 后断言 `artifacts/v763-replay.html === index.html`。

### Task 5: 更新发行契约和项目记录

**Files:**
- Modify: `tests/release.test.mjs`
- Modify: `README.md`
- Modify: `CHANGELOG.md`
- Modify: `progress.md`

- [ ] **Step 1: 更新发行测试的头像资源运行时契约**

发行包仍可保留仓库已有 PNG，但最终 HTML 必须满足：

```js
assert.doesNotMatch(html, /drawHeroPortrait/);
assert.doesNotMatch(html, /assets\/heroes\//);
assert.match(html, /一键加满金币和钻石/);
assert.match(html, /hpMul: 2\.0, spdMul: 1\.08/);
```

- [ ] **Step 2: 运行全量 Node 测试**

Run:

```powershell
node --test
```

Expected: 全部 PASS，退出码0。

- [ ] **Step 3: 检查脚本语法和差异**

Run:

```powershell
node --check js/demo-gm.js
node --check js/animated-showcase.js
node --check scripts/integrate-art.mjs
node --check scripts/integrate-animation-showcase-stage.mjs
git diff --check
```

Expected: 全部退出码0。嵌套统一补丁中的标准上下文空行如被 Git 作为补丁内容报告，单独排除 `patches/v763-showcase.patch` 后其余文件必须无空白错误。

- [ ] **Step 4: 构建发行目录并更新文档**

Run:

```powershell
node scripts/build-release.mjs
```

记录文件数和字节数。README、CHANGELOG 和 `progress.md` 写明：

- 第四项货币 GM；
- A档参数；
- 文字头像回退但动画保留；
- Node、HTTP、`file://` 和网络验证结果；
- 新发行目录大小。

### Task 6: Chromium 与 file:// 真实验收

**Files:**
- Modify: `artifacts/v763-browser-qa.mjs` only as ignored local validation helper
- Generate: `artifacts/showcase-a-gm-panel.png`
- Generate: `artifacts/showcase-a-battle.png`
- Generate: `artifacts/showcase-a-text-cards.png`

- [ ] **Step 1: 启动本地静态服务并运行 develop-web-game 客户端**

使用本机 Python 在 `D:\SanguoHtmlArtDemo` 启动临时静态服务。使用：

```powershell
node C:\Users\admin\.codex\skills\develop-web-game\scripts\web_game_playwright_client.js --url http://127.0.0.1:8000/index.html --actions-json "{\"steps\":[{\"buttons\":[],\"frames\":1}]}" --iterations 1 --pause-ms 300 --screenshot-dir artifacts/showcase-a-title
```

Expected: 标题页状态为 `gameplayVersion: "7.63.0"`、`showcaseVersion: "0.3.0"`，无登录遮罩。

- [ ] **Step 2: 验证第四项 GM 完整交互**

打开 GM 面板并点击“一键加满金币和钻石”，断言：

```js
meta.gold === 999999
meta.gem === 999999
```

重复点击后数值不变，`goldTotal` 和 `gemTotal` 不变化。截图确认第四个按钮、结果文案和面板布局均可见。

- [ ] **Step 3: 验证文字头像**

分别进入动画演示关的主公选择和三选一，以及一个普通关卡，截图确认：

- 选牌圆盘显示文字名称；
- 图鉴圆盘显示文字名称；
- 战斗中普通圆盘显示文字名称；
- 张角显示原始首领文字；
- 页面没有请求 `assets/heroes/*.png`。

- [ ] **Step 4: 验证 A 档实际战斗**

进入动画素材演示关实际战斗，检查 `render_game_to_text()` 与页面状态：

- `animationShowcase === true`
- `phase === "play"`
- 动画资源全部就绪
- 第一波敌人生命值高于旧版
- 武将、怪物、子弹、命中和死亡动画仍可见

连续推进短时间，确认战斗不会在第一波瞬间清空，且控制台无错误。

- [ ] **Step 5: 验证 file://**

直接打开 `dist/index.html`，验证 GM 货币、文字头像和动画演示关可用。记录：

- 账号遮罩不存在；
- 外部请求为0；
- 控制台错误为0。

- [ ] **Step 6: 人工检查全部新截图**

必须用图像查看工具打开 GM 面板、文字选牌和 A 档战斗三张截图，确认无遮挡、无乱码、文字头像一致且动画仍清晰。

### Task 7: 复审、提交和推送

**Files:**
- Modify: all files above

- [ ] **Step 1: 运行最终验证**

Run:

```powershell
node --test
node scripts/build-release.mjs
git status --short --branch
git diff --check -- . ":(exclude)patches/v763-showcase.patch"
```

Expected: 测试和构建退出码0；只有本任务文件发生变化。

- [ ] **Step 2: 请求代码复审**

复审重点：

- GM 不改累计字段；
- A档只影响 `ANIMATION_SHOWCASE_LEVEL`；
- 页面无英雄头像运行时调用；
- 完整迁移管线精确重放；
- 普通64城和动画播放层无回归。

- [ ] **Step 3: 提交实现**

Run:

```powershell
git add CHANGELOG.md README.md index.html js/demo-gm.js progress.md scripts/integrate-art.mjs patches/v763-showcase.patch tests
git commit -m "feat: 增强演示关难度与GM能力"
```

Expected: 提交成功，提交说明使用简体中文。

- [ ] **Step 4: 推送指定独立仓库分支**

Run:

```powershell
git push origin codex/animated-showcase-stage
```

Expected: `origin/codex/animated-showcase-stage` 指向新提交；不得在 `D:\ChaoBCLI` 创建提交或推送。

## Self-Review

- 三项用户需求各有独立失败测试、实现和浏览器验收步骤。
- 货币上限固定为 `999999`，余额与累计字段边界明确。
- A档五个参数和描述均为精确值，普通64城被显式保护。
- 头像回退覆盖战斗圆盘、选牌、图鉴与张角，动画战场精灵不回退。
- 可重放补丁、阶段三哈希和真实用户源文件重放均纳入验证。
- 计划不修改或提交 `D:\ChaoBCLI`。

