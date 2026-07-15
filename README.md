# 不一样三国 2.0 · 轻量美术演示版

这是一个独立维护的 HTML 游戏演示仓库，用于把 `D:\ChaoBCLI` 中经过筛选的美术资源接入《不一样三国 2.0（塔防肉鸽）》Demo。

## 使用方式

1. 下载或解压完整文件夹。
2. 双击根目录的 `index.html`。
3. 不需要登录账号，不需要安装 Godot、Node.js 或 Python，也不依赖线上服务器。

需要直接转发时，使用本地生成的 `不一样三国2.0-美术演示版-v0.1.0.zip`；解压后双击 `index.html` 即可。GitHub 下载仓库 ZIP 后也能直接打开根目录 `index.html`。

如果浏览器对本地文件有限制，可在文件夹内启动任意静态网页服务；这只用于开发验收，不是演示必需条件。

## 版本关系

- 玩法基线：`7.22.0`
- 美术演示版：`0.1.0`
- 原始 HTML SHA-256：`7AD1E375B3BC3613830788FAF346F86F0C0899E95E9B4653152AAA94C2F87693`

玩法版本与演示版本分别管理：美术替换不会冒充玩法版本升级。

## 仓库边界

- 本仓库的唯一远程地址是 `https://github.com/hubayue/-.git`。
- `D:\ChaoBCLI` 只作为美术来源，禁止在其中创建分支、提交或推送。
- 不复制 Godot `.import`、`.tres`、`.tscn`、字体和骨骼工程文件。
- 演示发行包目标不超过 3 MB，硬上限 5 MB。

资源盘点、已接入范围与缺图名单见 [docs/art-resource-inventory.md](docs/art-resource-inventory.md)。

## 开发验证

```powershell
node --test
node scripts/build-release.mjs
```

实施与验收记录见 [progress.md](progress.md)，详细计划见 [docs/superpowers/plans/2026-07-15-html-demo-art-resource-integration.md](docs/superpowers/plans/2026-07-15-html-demo-art-resource-integration.md)。
