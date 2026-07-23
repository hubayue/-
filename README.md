# 不一样三国 2.0 · 轻量美术演示版

这是一个独立维护的 HTML 游戏演示仓库，用于把 `D:\ChaoBCLI` 中经过筛选的美术资源接入《不一样三国 2.0（塔防肉鸽）》Demo。

## 使用方式

1. 下载或解压完整文件夹。
2. 双击根目录的 `index.html`。
3. 不需要登录账号，不需要安装 Godot、Node.js 或 Python，也不依赖线上服务器。

需要直接转发时，使用本地生成的 `不一样三国2.0-美术演示版-v0.3.0.zip`；解压后双击 `index.html` 即可。GitHub 下载仓库 ZIP 后也能直接打开根目录 `index.html`。

如果浏览器对本地文件有限制，可在文件夹内启动任意静态网页服务；这只用于开发验收，不是演示必需条件。

## 版本关系

- 玩法基线：`7.63.0`
- 美术演示版：`0.3.0`
- 原始 HTML SHA-256：`63F658180AD53E4554CCBB96A6B9891E8B5AE4CFCBD5BE300ADD28E1055DB99B`

玩法版本与演示版本分别管理：美术替换不会冒充玩法版本升级。

## 仓库边界

- 本仓库的唯一远程地址是 `https://github.com/hubayue/-.git`。
- `D:\ChaoBCLI` 只作为美术来源，禁止在其中创建分支、提交或推送。
- 不复制 Godot `.import`、`.tres`、`.tscn`、字体和骨骼工程文件。
- 可转发 ZIP 目标控制在约 3.5 MB，解压后的离线发行目录硬上限 5 MB。

## 动画素材演示关

首页的“动画素材演示关”是独立入口，不修改普通64城战役。该关卡的开局与局中武将卡池只会出现11名已接入动画的武将；敌人仍使用原机制与数值，但循环复用5套怪物动画，并替换普通子弹、法术子弹与命中特效。

动画由 Godot `4.5.2.stable` 烘焙为透明 WebP 精灵图。发行包只携带网页可直接读取的精灵图和 PNG，不需要在演示电脑上安装 Godot。

资源盘点、已接入范围与缺图名单见 [docs/art-resource-inventory.md](docs/art-resource-inventory.md)。

## 离线 GM

右上角 `GM` 面板提供三项当前会话快捷操作：

- 全部50名武将升至三转60级；
- 全部8名主公升至40级；
- 解除64城顺序锁定。

关卡解锁不会写入通关、星级或最高分；刷新页面后所有 GM 结果自然重置。

## 发行信息

- `dist/`：46个文件，共3,988,382 bytes。
- `不一样三国2.0-美术演示版-v0.3.0.zip`：3,338,034 bytes。
- ZIP SHA-256：`A18F22B4EF7AF89CD199D3ADEBB024C496282726548AE6D9AED02F721CA8F5E6`。

## 开发验证

```powershell
node --test
node scripts/build-release.mjs
```

实施与验收记录见 [progress.md](progress.md)，本次升级计划见 [docs/superpowers/plans/2026-07-23-update-v763-offline-gm.md](docs/superpowers/plans/2026-07-23-update-v763-offline-gm.md)。
