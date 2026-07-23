# 演示关标准二倍速、A+高压与怪物描边修正实施计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 让动画素材演示关保持真实标准二倍速，提高到固定 A+ 高压难度，并移除动画怪物误留的原始圆形属性描边。

**Architecture:** 继续使用 `state.speed` 作为唯一局内时间倍率；演示关难度只通过 `ANIMATION_SHOWCASE_LEVEL` 单点配置；`drawEnemy()` 用现有 `hasMonsterAnimation` 结果决定是否绘制完整的原始怪物视觉层。普通64关、动画素材播放层和 GM 逻辑不变。

**Tech Stack:** HTML5 Canvas、原生 JavaScript、Node.js `node:test`、Playwright/Chromium、现有统一补丁重放与离线发行脚本。

---

### Task 1: 锁定标准二倍速和 A+ 参数

**Files:**
- Modify: `tests/animation-showcase-stage.test.mjs`
- Modify: `tests/release.test.mjs`
- Modify: `index.html`

- [ ] **Step 1: 写 A+ 参数与标准二倍速失败测试**

把动画演示关参数断言更新为：

```js
assert.match(
  source,
  /const ANIMATION_SHOWCASE_LEVEL = Object\.freeze\(\{[\s\S]*?hpMul: 6\.0, spdMul: 1\.0, hpGrow: 1\.24, affixAdd: 0\.40,/,
);
assert.match(source, /wall: 10, obstacles: 4, killTarget: 300, goldMul: 0,/);
assert.match(source, /eliteWave: true/);
assert.match(source, /speed: 2,/);
assert.match(source, /for \(let i = 0; i < state\.speed; i\+\+\) update\(dt\);/);
```

发行测试同步把旧的 `hpMul: 2.0, spdMul: 1.08` 期望更新为：

```js
assert.match(html, /hpMul: 6\.0, spdMul: 1\.0/);
```

- [ ] **Step 2: 运行测试并确认旧 A 档导致失败**

Run:

```powershell
node --test tests/animation-showcase-stage.test.mjs tests/release.test.mjs
```

Expected: FAIL，实际仍为 `2.0 / 1.08 / 1.18 / 0.10 / wall 15 / obstacles 2 / eliteWave false`。

- [ ] **Step 3: 实现最小 A+ 配置**

把 `ANIMATION_SHOWCASE_LEVEL` 更新为：

```js
const ANIMATION_SHOWCASE_LEVEL = Object.freeze({
  key: "animation-showcase", idx: -2, ch: 0, n: 0,
  name: "动画素材演示关", tag: "动画演示", icon: "🎬", color: "#c98aff",
  hpMul: 6.0, spdMul: 1.0, hpGrow: 1.24, affixAdd: 0.40,
  wall: 10, obstacles: 4, killTarget: 300, goldMul: 0,
  field: "guandu", firstGold: 0, bossName: null, bossKit: null,
  eliteWave: true, rules: [], foes: { tri: "badao" },
  desc: "A+高压 · 标准2倍速 · 限定11名动画武将 · 5套怪物复用",
  animationShowcase: true,
});
```

不得修改 `makeLevel()`、`LEVELS` 或 `state.speed`。

- [ ] **Step 4: 运行参数测试并确认通过**

Run:

```powershell
node --test tests/animation-showcase-stage.test.mjs tests/release.test.mjs
```

Expected: PASS。

### Task 2: 移除动画怪物原始圆形属性描边

**Files:**
- Modify: `tests/animation-showcase-stage.test.mjs`
- Modify: `index.html`

- [ ] **Step 1: 写绘制边界失败测试**

增加源码结构测试，要求属性圆形描边位于 `if (!hasMonsterAnimation)` 分支内：

```js
const enemyDraw = source.slice(
  source.indexOf("function drawEnemy(e)"),
  source.indexOf("function drawTopBar()"),
);

assert.match(
  enemyDraw,
  /if \(!hasMonsterAnimation\) \{[\s\S]*?ctx\.arc\(0, 0, e\.r, 0, Math\.PI \* 2\);[\s\S]*?ctx\.stroke\(\);[\s\S]*?ctx\.fillText\(e\.face, 0, 2\);[\s\S]*?\}/,
);
```

同时保留特殊怪范围光环位于分支之外的断言：

```js
assert.match(enemyDraw, /if \(e\.special === "healer" \|\| e\.special === "banner" \|\| e\.special === "warden"\)/);
```

- [ ] **Step 2: 运行测试并确认属性描边位置导致失败**

Run:

```powershell
node --test tests/animation-showcase-stage.test.mjs
```

Expected: FAIL，属性描边仍位于原始怪物分支之后。

- [ ] **Step 3: 把原始属性描边并入回退视觉分支**

将以下绘制逻辑移入现有 `if (!hasMonsterAnimation)`：

```js
ctx.strokeStyle = e.tri && ELEMENTS[e.tri] ? ELEMENTS[e.tri].color : "rgba(60,50,30,.7)";
ctx.lineWidth = e.tri ? 3 : 1.5;
ctx.beginPath();
ctx.arc(0, 0, e.r, 0, Math.PI * 2);
ctx.stroke();
```

原始名号文字保留在同一分支内。状态图标、词缀、特殊怪范围光环、护盾与血条不得移入该分支。

- [ ] **Step 4: 运行绘制测试并确认通过**

Run:

```powershell
node --test tests/animation-showcase-stage.test.mjs
```

Expected: PASS。

### Task 3: 同步补丁与发行物

**Files:**
- Modify: `patches/v763-showcase.patch`
- Modify: `dist/index.html`
- Modify: `不一样三国2.0-美术演示版-v0.3.0.zip`

- [ ] **Step 1: 从最终页面反向恢复基线并生成新补丁**

先用当前旧补丁从修改前页面恢复 `v7.63.0` 基线，再针对同一基线和新 `index.html` 生成统一补丁。补丁必须包含 A+ 参数和 `drawEnemy()` 分支调整。

- [ ] **Step 2: 验证完整迁移重放**

Run:

```powershell
node --test tests/animation-showcase-integration.test.mjs
```

Expected: PASS，重放结果与当前 `index.html` 字节一致且再次执行保持幂等。

- [ ] **Step 3: 重建 dist**

Run:

```powershell
node scripts/build-release.mjs
```

Expected: 输出文件数和总字节数，且总大小小于5 MB。

- [ ] **Step 4: 更新固定名称 ZIP**

将 `dist` 内容压缩为：

```text
不一样三国2.0-美术演示版-v0.3.0.zip
```

ZIP 根目录直接包含 `index.html`、`assets/` 和 `js/`，不得额外包一层 `dist`。

### Task 4: 完整验证与交付

**Files:**
- Modify: `artifacts/showcase-a-plus-battle.png`
- Modify: `artifacts/showcase-a-plus-browser-qa.json`

- [ ] **Step 1: 运行完整自动化测试**

Run:

```powershell
node --test tests/*.test.mjs
```

Expected: 全部 PASS。

- [ ] **Step 2: 检查 JavaScript 语法**

从 `index.html` 提取主内联脚本并执行 `node --check`；同时检查 `js/animated-showcase.js` 和 `js/demo-gm.js`。

Expected: 所有检查退出码为0。

- [ ] **Step 3: 浏览器验证真实二倍速**

通过 `file://` 进入动画素材演示关，选主公和开局武将后采样约2秒：

```js
const ratio = (state.time - startGameTime) / ((performance.now() - startWallTime) / 1000);
```

Expected: `state.speed === 2`，`ratio` 位于 `1.9` 到 `2.1`。

- [ ] **Step 4: 浏览器验证 A+ 难度和动画怪显示**

检查：

```js
ANIMATION_SHOWCASE_LEVEL.hpMul === 6.0
ANIMATION_SHOWCASE_LEVEL.spdMul === 1.0
ANIMATION_SHOWCASE_LEVEL.hpGrow === 1.24
ANIMATION_SHOWCASE_LEVEL.affixAdd === 0.40
ANIMATION_SHOWCASE_LEVEL.eliteWave === true
```

截图中动画怪物不得出现贴合身体半径的原始属性圆环；血条和必要状态信息必须保留。

- [ ] **Step 5: 验证离线与网络边界**

Expected: `file://` 可直接运行、无登录层、无外部请求、控制台无错误。

- [ ] **Step 6: 自审并提交**

检查只修改授权范围内的文件，再执行：

```powershell
git add docs tests index.html patches dist "不一样三国2.0-美术演示版-v0.3.0.zip"
git commit -m "fix: 修正演示关倍速难度与怪物描边"
git push -u origin codex/showcase-balance-fix
```

Expected: 分支推送成功，工作区干净。
