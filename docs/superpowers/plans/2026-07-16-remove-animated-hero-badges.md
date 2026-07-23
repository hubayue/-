# 移除动画武将角标 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 动画素材演示关成功绘制武将动画时不再显示兵种和属性角标，同时保持星级、选中反馈以及普通圆盘回退表现不变。

**Architecture:** `drawUnit` 继续以 `hasAnimation` 作为表现分支边界；动画分支只绘制动画本体和通用战斗反馈，普通分支继续使用既有 `STANDARD_UNIT_BADGE_LAYOUT`。删除动画播放层中不再被消费的角标布局接口，避免留下失效配置。

**Tech Stack:** HTML Canvas 2D、原生 JavaScript、Node.js `node:test`

---

### Task 1: 移除动画武将角标

**Files:**
- Modify: `tests/animation-showcase-stage.test.mjs`
- Modify: `tests/animated-showcase-runtime.test.mjs`
- Modify: `index.html`
- Modify: `js/animated-showcase.js`

- [x] **Step 1: 写失败测试**

将舞台测试改为要求角标绘制位于 `if (!hasAnimation)` 分支，并要求源码不再调用 `AnimatedShowcase.badgeLayout()`；将运行时测试改为要求播放层不再导出 `badgeLayout`。

- [x] **Step 2: 运行测试并确认因旧角标接口仍存在而失败**

Run: `node --test tests/animation-showcase-stage.test.mjs tests/animated-showcase-runtime.test.mjs`

Expected: FAIL，失败原因分别指向动画角标布局仍被调用、运行时仍导出 `badgeLayout`。

- [x] **Step 3: 写最小实现**

在 `drawUnit` 中仅当 `!hasAnimation` 时绘制兵种和属性角标；删除 `js/animated-showcase.js` 的动画角标布局常量、getter 和导出项。

- [x] **Step 4: 验证测试与发行构建**

Run: `node --test`

Expected: 全部 PASS。

Run: `node scripts/build-release.mjs`

Expected: 退出码 0，`dist/` 同步为无动画武将角标版本，发行体积仍低于 5 MB。
