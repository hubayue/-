# v7.63.0 Offline Showcase and GM Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use `test-driven-development` and `develop-web-game` to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 将独立美术演示仓库从玩法 `v7.22.0` 升级到 `v7.63.0`，保留现有美术动画展示改造，并增加纯会话离线模式与三项 GM 快捷操作。

**Architecture:** 使用可重复执行的源码迁移管线生成 `index.html`：先清理浏览器保存页，再依次应用离线模式、美术层、动画展示关和 GM 层。游戏数据继续由新版正式 `meta` 持有；GM 只通过明确函数修改英雄、主公和会话解锁标记，不复制玩法状态。

**Tech Stack:** HTML5 Canvas、原生 JavaScript、Node.js `node:test`、Playwright/Chromium、现有 WebP/PNG 动画资源、Git。

---

### Task 1: 锁定 v7.63.0 导入契约

**Files:**
- Modify: `tests/import-baseline.test.mjs`
- Modify: `scripts/import-baseline.mjs`
- Generate: `index.html`

- [ ] **Step 1: 将导入测试夹具和断言升级到 v7.63.0**

把测试源中的版本改为：

```js
const GAME_VERSION = "7.63.0";
```

断言 `result.gameVersion === "7.63.0"`，并继续要求输出以正式 `</script></body></html>` 结束且不含 `chrome-extension://`、账号运行时 DOM 和保存页注入内容。

- [ ] **Step 2: 运行导入测试并确认旧硬编码导致失败**

Run: `node --test tests/import-baseline.test.mjs`

Expected: FAIL，错误明确指向旧版本断言或旧结束标记。

- [ ] **Step 3: 调整导入器为版本无关且边界唯一**

导入器必须：

```js
const versionMatch = source.match(/const\s+GAME_VERSION\s*=\s*["']([^"']+)["']/);
if (!versionMatch) throw new Error("未找到 GAME_VERSION，无法确认导入基线");
```

结束边界优先定位正式游戏脚本末尾标记；标记缺失或出现多处时拒绝生成。不得按固定字节数截断。

- [ ] **Step 4: 用用户提供文件生成干净基线**

Run:

```powershell
node scripts/import-baseline.mjs --source "C:\Users\admin\Downloads\不一样三国 2.0（塔防肉鸽）.html" --output index.html
```

Expected: JSON 中 `gameVersion` 为 `7.63.0`，输出文件显著小于 3.17 MB 保存页。

- [ ] **Step 5: 再次运行导入测试**

Run: `node --test tests/import-baseline.test.mjs`

Expected: PASS。

### Task 2: 建立 v7.63.0 纯会话离线模式

**Files:**
- Modify: `tests/showcase-mode.test.mjs`
- Modify: `scripts/enable-showcase-mode.mjs`
- Modify: `index.html`

- [ ] **Step 1: 写离线模式失败测试**

测试必须断言输出包含：

```js
const GAMEPLAY_BASE_VERSION = "7.63.0";
const SHOWCASE_VERSION = "0.3.0";
const SHOWCASE_MODE = true;
```

并断言：

- 初始数据直接使用 `normalizeMeta(freshMeta())`；
- `saveMeta()` 不访问服务器或 `localStorage`；
- `api()` 在展示模式返回 `{ ok: false, msg: "离线演示不可用" }`；
- 不启动版本轮询；
- 不初始化账号遮罩；
- 直接 `fetch`、WebSocket 和外链脚本不在展示主路径运行。

- [ ] **Step 2: 运行展示模式测试并确认失败**

Run: `node --test tests/showcase-mode.test.mjs`

Expected: FAIL，至少包含玩法版本、持久化语义和离线 API 结果不匹配。

- [ ] **Step 3: 更新离线转换脚本**

离线入口核心应生成：

```js
const GAMEPLAY_BASE_VERSION = "7.63.0";
const SHOWCASE_VERSION = "0.3.0";
const GAME_VERSION = GAMEPLAY_BASE_VERSION;
const SHOWCASE_MODE = true;

let meta = normalizeMeta(freshMeta());

async function api(route, body) {
  if (SHOWCASE_MODE) return { ok: false, msg: "离线演示不可用" };
  // 保留原在线实现，仅在非展示模式可达。
}
```

所有后台网络入口在 `SHOWCASE_MODE` 下提前返回，且不产生 rejected Promise。

- [ ] **Step 4: 应用离线转换并运行测试**

Run:

```powershell
node scripts/enable-showcase-mode.mjs --file index.html
node --test tests/showcase-mode.test.mjs
```

Expected: PASS。

### Task 3: 让美术接入脚本兼容新基线

**Files:**
- Modify: `tests/art-integration.test.mjs`
- Modify: `scripts/integrate-art.mjs`
- Modify: `index.html`

- [ ] **Step 1: 增加 v7.63.0 结构契约测试**

断言美术脚本应用到新 `index.html` 后仍存在：

```js
drawBattleBackground();
drawHeroPortrait(t.id, 0, 0, 21, ...);
drawHeroPortrait(card.unitType.id, ...);
drawHeroPortrait(g.id, ...);
window.render_game_to_text = ...;
window.advanceTime = ...;
```

并断言脚本第二次执行不重复注入。

- [ ] **Step 2: 运行美术测试并确认新锚点失败**

Run: `node --test tests/art-integration.test.mjs`

Expected: FAIL，错误明确指出变化的源码锚点。

- [ ] **Step 3: 更新结构化补丁锚点**

只调整被 `v7.63.0` 改动的目标片段；每个目标必须唯一。自动验收桥的 `visibleAutomationState()` 增加：

```js
gm: {
  heroesAtMax: globalThis.DEMO_GM?.summary?.().heroesAtMax ?? 0,
  lordsAtMax: globalThis.DEMO_GM?.summary?.().lordsAtMax ?? 0,
  lockedStages: globalThis.DEMO_GM?.summary?.().lockedStages ?? 64,
}
```

- [ ] **Step 4: 应用美术层并运行测试**

Run:

```powershell
node scripts/integrate-art.mjs --file index.html
node --test tests/art-integration.test.mjs
```

Expected: PASS。

### Task 4: 将动画演示关变成可重放集成层

**Files:**
- Create: `scripts/integrate-animation-showcase-stage.mjs`
- Modify: `tests/animation-showcase-stage.test.mjs`
- Modify: `tests/animated-showcase-runtime.test.mjs`
- Preserve: `js/animated-showcase.js`
- Modify: `index.html`

- [ ] **Step 1: 用当前工作区行为写失败测试**

测试必须覆盖：

- 首页存在独立动画演示关；
- 开局和局中三选一只使用同一组 11 名动画武将；
- 普通 64 城不收缩武将池；
- 动画成功绘制时不画兵种和属性角标；
- 动画回退路径继续使用 `STANDARD_UNIT_BADGE_LAYOUT`；
- 页面按顺序加载 `showcase-assets.js`、`animated-showcase.js`、`demo-gm.js`。

- [ ] **Step 2: 在干净 v7.63.0 基线上运行测试并确认失败**

Run:

```powershell
node --test tests/animation-showcase-stage.test.mjs tests/animated-showcase-runtime.test.mjs
```

Expected: FAIL，因为新版基线尚未重新注入动画演示关。

- [ ] **Step 3: 实现幂等的动画演示关集成脚本**

脚本应导出：

```js
export function integrateAnimationShowcaseStage(source) {
  if (source.includes("const ANIMATION_SHOWCASE_MODE = true;")) return source;
  // 应用唯一锚点补丁并返回完整 HTML。
}
```

把当前分支已经验证过的入口、限定卡池、动画绘制、怪物轮换、子弹/命中、死亡队列和无角标行为迁入新基线。

- [ ] **Step 4: 应用动画层并运行相关测试**

Run:

```powershell
node scripts/integrate-animation-showcase-stage.mjs --file index.html
node --test tests/animation-showcase-stage.test.mjs tests/animated-showcase-runtime.test.mjs
```

Expected: PASS。

### Task 5: 实现 GM 面板与正式状态修改

**Files:**
- Create: `js/demo-gm.js`
- Create: `tests/demo-gm.test.mjs`
- Modify: `scripts/enable-showcase-mode.mjs`
- Modify: `scripts/integrate-animation-showcase-stage.mjs`
- Modify: `index.html`

- [ ] **Step 1: 写 GM 失败测试**

Node VM 测试构造最小 `meta`、`GENERALS`、`LORD_RULERS`、等级常量后，断言：

```js
DEMO_GM.maxAllHeroes();
DEMO_GM.maxAllLords();
DEMO_GM.unlockAllStages();
```

结果为所有英雄 `lv: 60, rb: 3, xp: 0`，所有主公 `lv: 40, xp: 0`，`allStagesUnlocked === true`；重复执行结果不变化。

- [ ] **Step 2: 运行 GM 测试并确认缺少脚本失败**

Run: `node --test tests/demo-gm.test.mjs`

Expected: FAIL，提示 `js/demo-gm.js` 不存在或 `DEMO_GM` 未定义。

- [ ] **Step 3: 实现 GM 领域函数和 DOM 面板**

核心接口：

```js
globalThis.DEMO_GM = Object.freeze({
  maxAllHeroes: demoMaxAllHeroes,
  maxAllLords: demoMaxAllLords,
  unlockAllStages: demoUnlockAllStages,
  summary: demoGmSummary,
});
```

UI 固定在右上角，包含 GM 按钮、三个操作、关闭入口和 `aria-live` 结果提示；不得覆盖 Canvas 导航。

- [ ] **Step 4: 将关卡锁定接入会话标记**

离线转换脚本把锁定函数改为：

```js
function weekLocked(k) {
  if (globalThis.DEMO_GM?.allStagesUnlocked) return false;
  return k > 0 && !meta.weekClears[k - 1];
}
```

GM 只改解锁标记，不写 `weekClears`、`weekStars` 或 `weekBest`。

- [ ] **Step 5: 加载 GM 脚本并运行测试**

Run:

```powershell
node --test tests/demo-gm.test.mjs tests/showcase-mode.test.mjs tests/animation-showcase-stage.test.mjs
```

Expected: PASS。

### Task 6: 全量自动化与真实浏览器验证

**Files:**
- Modify: `tests/release.test.mjs`
- Modify: `progress.md`
- Generate: `dist/**`

- [ ] **Step 1: 更新发行测试**

发行包必须包含 `js/demo-gm.js`，总大小小于 5 MB，HTML 不含本机绝对路径、`res://`、`chrome-extension://`，并包含 `GAMEPLAY_BASE_VERSION = "7.63.0"`。

- [ ] **Step 2: 运行全量 Node 测试**

Run: `node --test`

Expected: 全部 PASS，退出码 0。

- [ ] **Step 3: 构建发行目录**

Run: `node scripts/build-release.mjs`

Expected: 退出码 0；输出文件数和总字节数被记录。

- [ ] **Step 4: 使用 develop-web-game 客户端验证主流程**

依次验证：

1. 主界面无登录遮罩；
2. GM 面板打开/关闭；
3. 三项 GM 操作及重复点击；
4. 末尾城池可进入且未伪造通关；
5. 普通城池进入战斗；
6. 动画演示关进入主公选择、限定三选一和实际战斗；
7. `render_game_to_text()` 与截图状态一致；
8. 控制台无新增错误；
9. 网络记录无外部请求。

- [ ] **Step 5: 人工查看截图**

至少检查主界面、GM 面板、64 城解锁状态、普通战斗和动画演示战斗截图。发现遮挡、错位、素材缺失或乱码时修复并重跑。

- [ ] **Step 6: 验证 file://**

直接打开 `dist/index.html`，确认页面、GM 和实际战斗可用。Canvas 截图若受本地图片污染限制，可用 HTTP 截图，但离线运行本身必须通过。

### Task 7: 文档、提交与推送

**Files:**
- Modify: `README.md`
- Modify: `CHANGELOG.md`
- Modify: `progress.md`

- [ ] **Step 1: 更新版本和交付说明**

记录：

- 玩法基线 `v7.63.0`；
- 演示版 `0.3.0`；
- 原始 HTML SHA-256；
- Node、Chromium、HTTP、`file://`、网络零请求和截图检查结果；
- 仍未接入的美术范围。

- [ ] **Step 2: 检查仓库边界**

确认：

```powershell
git -C D:\ChaoBCLI log -1 --oneline
git -C D:\SanguoHtmlArtDemo branch --show-current
git -C D:\SanguoHtmlArtDemo remote -v
```

Expected: `D:\ChaoBCLI` 没有本任务提交；目标分支为 `codex/animated-showcase-stage`；远程为 GitHub 独立仓库。

- [ ] **Step 3: 审查并提交**

只暂存本任务和明确保留的动画无角标改动。提交说明使用简体中文，例如：

```powershell
git commit -m "feat: 升级 v7.63.0 离线美术演示版"
```

- [ ] **Step 4: 推送正确分支**

Run:

```powershell
git push origin codex/animated-showcase-stage
```

Expected: 推送成功，远程分支更新。

## Self-Review

- 设计中的离线、GM、动画保留和不伪造通关要求均有对应任务。
- 计划不修改或提交 `D:\ChaoBCLI`。
- 所有实现任务先写失败测试，再修改生成管线或运行时代码。
- 发行、真实浏览器、`file://`、网络零请求和视觉截图均有独立验证步骤。
