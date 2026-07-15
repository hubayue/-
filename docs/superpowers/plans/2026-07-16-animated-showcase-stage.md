# 动画素材演示关卡 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 在不改变普通64城战役逻辑的前提下，增加一个只会抽到11名已匹配骨骼武将、复用5套怪物动画并使用现有子弹和命中特效的离线演示关卡。

**Architecture:** `ChaoBCLI` 全程只读。Godot 4.5.2 在仓库外将 Skeleton2D 场景按固定状态烘焙为透明 WebP 精灵图；网页侧以独立经典脚本预加载和播放，保证 `file://` 双击可用。特殊关卡只通过 `animationShowcase` 标记收紧两处武将卡池并切换表现层，普通关卡继续走原代码路径。

**Tech Stack:** Godot 4.5.2 headless、HTML Canvas 2D、原生 JavaScript、Node.js `node:test`、Playwright。

---

### Task 1: 固定资源与卡池契约

**Files:**
- Create: `scripts/animation-showcase-config.mjs`
- Create: `tests/animation-showcase-config.test.mjs`

- [x] **Step 1: 写失败测试**

测试要求英雄集合恰为 `zhaoyun/taishici/guanyu/xuchu/zhugeliang/zhouyu/luxun/ganning/huangzhong/xiahouyuan/pangde`，怪物场景恰为 `M_10001` 至 `M_10005`，路径均为仓库相对路径且不包含 `.import`。

- [x] **Step 2: 运行测试并确认因缺少配置模块失败**

Run: `node --test tests/animation-showcase-config.test.mjs`

Expected: FAIL，提示找不到 `animation-showcase-config.mjs`。

- [x] **Step 3: 实现最小资源配置**

导出 `ANIMATED_HERO_SPECS`、`ANIMATED_MONSTER_SPECS`、`EFFECT_SPECS`，每项只包含网页 id、显示名、Godot 场景或贴图相对路径和输出文件名。

- [x] **Step 4: 运行测试并确认通过**

Run: `node --test tests/animation-showcase-config.test.mjs`

Expected: PASS。

### Task 2: 生成轻量网页动画资源

**Files:**
- Create: `scripts/bake-animation-assets.gd`
- Create: `scripts/bake-animation-assets.mjs`
- Create: `tests/animation-assets.test.mjs`
- Create: `assets/animations/showcase-assets.js`
- Create: `assets/animations/heroes/*.webp`
- Create: `assets/animations/monsters/*.webp`
- Create: `assets/animations/effects/*.png`

- [x] **Step 1: 写失败测试**

测试要求清单包含11名英雄、5套怪物、子弹与命中效果；每个精灵图存在、可读取且动画资源总量不超过5MB。

- [x] **Step 2: 运行测试并确认资源缺失失败**

Run: `node --test tests/animation-assets.test.mjs`

Expected: FAIL，提示 `showcase-assets.js` 或精灵图不存在。

- [x] **Step 3: 用 Godot 4.5.2 烘焙**

Node 脚本把所需资源复制到仓库外临时 Godot 工程，先以 headless 模式导入，再调用真实 OpenGL 渲染驱动执行烘焙。每个角色输出一张5行×8列、单格128×128的透明 WebP；行顺序为 `idle/run/attack/hurt/dead`。128像素单格为大体型怪物保留裁切安全区，网页显示尺寸仍按局内单位大小缩放；特效保留独立透明 PNG。

- [x] **Step 4: 运行资源测试并确认通过**

Run: `node --test tests/animation-assets.test.mjs`

Expected: PASS。

### Task 3: 增加独立动画播放层

**Files:**
- Create: `js/animated-showcase.js`
- Create: `tests/animated-showcase-runtime.test.mjs`
- Modify: `index.html`

- [x] **Step 1: 写失败测试**

测试通过 Node VM 加载运行时，验证英雄/怪物状态选择、8帧循环与单次动画帧计算、缺图回退均稳定。

- [x] **Step 2: 运行测试并确认运行时缺失失败**

Run: `node --test tests/animated-showcase-runtime.test.mjs`

Expected: FAIL，提示找不到 `js/animated-showcase.js`。

- [x] **Step 3: 实现播放层并接入战场绘制**

`AnimatedShowcase` 负责图片缓存、帧计算、精灵绘制、子弹绘制和命中效果；`index.html` 只在 `state.animationShowcase` 为真时调用它，普通关卡仍使用原圆盘、怪物团子和几何弹道。

- [x] **Step 4: 运行运行时测试并确认通过**

Run: `node --test tests/animated-showcase-runtime.test.mjs`

Expected: PASS。

### Task 4: 增加特殊关卡与限定卡池

**Files:**
- Create: `tests/animation-showcase-stage.test.mjs`
- Modify: `index.html`

- [x] **Step 1: 写失败测试**

测试要求首页存在“动画素材演示关”，特殊关卡带 `animationShowcase: true`，开局与局中新增武将均经过同一11人过滤函数，普通关卡返回完整 `GENERALS`。

- [x] **Step 2: 运行测试并确认特殊关卡尚不存在**

Run: `node --test tests/animation-showcase-stage.test.mjs`

Expected: FAIL。

- [x] **Step 3: 实现入口和隔离规则**

首页新增独立按钮；点击后直接进入该关卡的主公选择。`generalsForCurrentRun()` 仅在特殊关卡过滤11名武将，`startPick()` 和 `buildCardPool()` 共用该入口。怪物机制、数值、波次和结算继续复用现有逻辑，只把外观稳定映射到5套怪物。

- [x] **Step 4: 运行测试并确认通过**

Run: `node --test tests/animation-showcase-stage.test.mjs`

Expected: PASS。

### Task 5: 浏览器、离线与发布验证

**Files:**
- Modify: `progress.md`
- Modify: `README.md`
- Modify: `CHANGELOG.md`
- Modify: `scripts/build-release.mjs`

- [x] **Step 1: 运行全部 Node 测试**

Run: `node --test`

Expected: 全部 PASS，无警告。

- [x] **Step 2: 运行 Playwright 游戏流程**

从首页进入动画素材演示关，完成主公选择、开局三选一、进入战斗和后续选卡；检查 `render_game_to_text()` 显示 `animationShowcase: true`，卡池英雄均在限定集合内。

- [x] **Step 3: 截图目检和控制台检查**

至少检查首页入口、三选一卡面、武将动画、5套怪物复用、子弹飞行和命中画面；控制台不得出现新错误。

- [x] **Step 4: 验证离线包**

Run: `node scripts/build-release.mjs`

Expected: 根目录为 `index.html + js/ + assets/`，双击 `dist/index.html` 可进入特殊关卡，压缩包不超过5MB硬上限。

- [ ] **Step 5: 提交并推送独立仓库**

使用简体中文提交说明，推送 `codex/animated-showcase-stage`，不操作 `D:\ChaoBCLI` 的 Git 状态。
