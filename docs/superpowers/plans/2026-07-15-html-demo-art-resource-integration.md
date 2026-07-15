# HTML Demo 美术资源接入实施计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use `develop-web-game` to implement this plan task-by-task. This repository is independent from `D:\ChaoBCLI`; the source project must remain read-only.

**Goal:** 将《不一样三国 2.0》v7.22.0 HTML Demo 改造成可离线展示、可独立版本管理、首批接入 ChaoBCLI 美术资源且发行包不超过 5 MB 的网页演示版。

**Architecture:** 保留单 Canvas、单 HTML 的现有运行架构，新增一层极薄的资源注册与绘制适配。开发仓库保存测试、导入脚本、资源来源清单；发行包只包含 `index.html` 与 `assets/`，使用相对路径，可直接双击运行。ChaoBCLI 只作为资源来源，不建立 Git 关联，不修改其文件。

**Tech Stack:** HTML5 Canvas、原生 JavaScript、Node.js 内置 `node:test`、Playwright 浏览器验收、Git。

---

### Task 1: 建立隔离边界与可执行基线

**Files:**
- Create: `progress.md`
- Create: `README.md`
- Create: `.gitignore`
- Create: `tests/import-baseline.test.mjs`
- Create: `scripts/import-baseline.mjs`
- Generate: `index.html`

- [ ] 在 README 明确独立仓库、只读资源来源、双击运行方式和体积上限。
- [ ] 先写导入测试，要求输出保留 `GAME_VERSION = "7.22.0"`，删除浏览器扩展注入节点，并补齐标准 HTML 结束标签。
- [ ] 运行 `node --test tests/import-baseline.test.mjs`，确认测试因导入脚本缺失而失败。
- [ ] 实现最小导入脚本，从本机原始 HTML 截取到正式 `</script>` 并生成干净的 `index.html`。
- [ ] 再次运行测试，确认通过并记录源文件 SHA-256。

### Task 2: 建立无账号、无服务器的演示模式

**Files:**
- Create: `tests/showcase-mode.test.mjs`
- Create: `scripts/enable-showcase-mode.mjs`
- Modify: `index.html`

- [ ] 先写演示模式契约测试：页面不得创建登录遮罩，不得在启动时访问 `/api/version`，默认显示演示身份。
- [ ] 运行测试，确认其针对当前账号/网络代码失败。
- [ ] 以最小补丁增加 `SHOWCASE_MODE`，在演示模式下绕过账号初始化、定时版本检查和云端保存，并继续使用浏览器本地存档。
- [ ] 增加 `GAMEPLAY_BASE_VERSION = "7.22.0"` 与 `SHOWCASE_VERSION = "0.1.0"`，在标题页明确显示演示版版本。
- [ ] 运行静态契约测试，确认通过。

### Task 3: 整理并复制首批轻量美术资源

**Files:**
- Create: `assets/manifest.json`
- Create: `tests/assets.test.mjs`
- Create: `scripts/copy-assets.mjs`
- Create: `assets/maps/battle-bg.jpg`
- Create: `assets/heroes/*.png`

- [ ] 先写资源测试，要求 1 张战斗背景与 21 张武将/首领透明 PNG 存在、来源可追溯、总资源体积不超过 2 MB。
- [ ] 运行测试，确认因资源尚未复制而失败。
- [ ] 从 `D:\ChaoBCLI` 只读复制地图背景与 20 名同名武将、张角首领立绘，统一为 ASCII 文件名。
- [ ] 在 `manifest.json` 记录逻辑名称、Demo id、目标路径和 ChaoBCLI 原始路径。
- [ ] 运行资源测试，确认数量、路径与体积全部通过。

### Task 4: 接入资源注册与 Canvas 绘制

**Files:**
- Create: `tests/art-integration.test.mjs`
- Create: `scripts/integrate-art.mjs`
- Modify: `index.html`

- [ ] 先写集成契约测试，要求存在资源预加载器、背景绘制、单位立绘绘制、武将卡头像绘制和缺图回退。
- [ ] 运行测试，确认当前纯图形版失败。
- [ ] 加入轻量图片缓存；背景加载成功时绘制 Chao 地图，失败时保留原渐变背景。
- [ ] 在战斗单位圆盘中绘制裁切后的透明立绘，并保留兵种、属性、CD、羁绊等战斗信息层。
- [ ] 在升级选牌和武将图鉴卡中绘制头像；未匹配的 25 名武将继续使用文字圆盘回退。
- [ ] 暴露 `window.render_game_to_text()` 与 `window.advanceTime(ms)`，只描述可见游戏状态，不泄漏隐藏信息。
- [ ] 运行全部 Node 测试，确认通过。

### Task 5: 便携发行与真实浏览器验收

**Files:**
- Create: `tests/release.test.mjs`
- Create: `scripts/build-release.mjs`
- Generate: `dist/index.html`
- Generate: `dist/assets/**`
- Modify: `.gitignore`
- Modify: `progress.md`

- [ ] 先写发行测试，要求 `dist/` 仅含网页与资源、所有路径为相对路径、无 `res://`、无本机绝对路径、总大小不超过 5 MB。
- [ ] 运行测试，确认发行脚本尚未实现时失败。
- [ ] 实现无第三方依赖的发行脚本并生成 `dist/`。
- [ ] 通过本地静态服务加载页面，用 Playwright 检查标题页、进入战斗、选卡、单位立绘与背景截图。
- [ ] 检查 `render_game_to_text` 输出和浏览器控制台，确认无错误与缺失资源。
- [ ] 关闭服务器后，以 `file://` 再次打开 `dist/index.html`，确认核心页面和资源仍可用。
- [ ] 记录发行包大小、测试命令、截图结果与已知缺图回退范围。

### Task 6: Git 收口

**Files:**
- Modify: `progress.md`
- Modify: `README.md`

- [ ] 确认 `D:\ChaoBCLI` Git 状态与启动时记录一致。
- [ ] 在独立仓库检查差异和测试结果。
- [ ] 使用简体中文提交说明创建基线/功能提交。
- [ ] 推送 `codex/html-demo-art-resource-integration` 到 `https://github.com/hubayue/-.git`。
- [ ] 汇报文档、代码、验证和收口四个层次的状态，不把未完成项表述成已完成。

## 自审

- 范围只覆盖离线演示版与首批美术替换，不修改玩法规则。
- 不复制字体、Godot 导入缓存、骨骼工程文件或未使用资源。
- 不向 ChaoBCLI 的 GitLab 创建分支、提交或推送。
- 浏览器验收同时覆盖 HTTP 与本地文件两种打开方式。
