Original prompt: 梳理 D:\ChaoBCLI 的美术资源，将其轻量化接入《不一样三国 2.0（塔防肉鸽）》v7.22.0 HTML Demo；成品主要用于本周汇报展示，可在其他电脑离线打开，并使用用户新建的独立 GitHub 仓库进行版本管理，不能影响正在开发的 ChaoBCLI 工程。

## 2026-07-15

- 已确认远程仓库 `https://github.com/hubayue/-.git` 为空仓库，并克隆到 `D:\SanguoHtmlArtDemo`。
- 已创建独立分支 `codex/html-demo-art-resource-integration`。
- 已记录原 HTML：2,913,861 bytes，SHA-256 `7AD1E375B3BC3613830788FAF346F86F0C0899E95E9B4653152AAA94C2F87693`。
- 已记录 ChaoBCLI 初始 Git 状态；后续仅只读复制美术资源。
- 已确认当前 HTML 内部版本为 `GAME_VERSION = "7.22.0"`，文件尾包含浏览器保存时注入的运行时 DOM 与扩展内容，需要净化后再作为基线。
- 已用测试先行方式完成 HTML 导入器；2 项导入测试通过。
- 已生成干净的 `index.html`：661,328 bytes，保留玩法版本 `7.22.0`，未带入浏览器扩展注入尾部。
- 已建立演示模式：不显示账号登录，不启动版本轮询或云存档；默认身份为“演示账号”，进度只保存在当前浏览器本地。
- 已从 ChaoBCLI 只读复制 1 张战斗背景、20 名同名武将和 1 张张角首领图，共 1,115,064 bytes。
- 已完成背景、战斗单位、选牌卡、图鉴头像和张角首领接入；未匹配武将保留文字圆盘回退。
- 已生成 `dist/` 离线发行包：24 个文件，1,788,473 bytes。
- 已通过 11 项 Node 自动化测试；HTML 脚本语法检查通过。
- 已通过真实 Chrome 验收：HTTP 标题页、讨贼地图、主公选择、武将选牌与实际战斗均可运行；控制台无错误。
- 已通过 `file://` 直接打开 `dist/index.html` 的标题页和战斗流程；背景与 21 张角色图全部加载完成，控制台无错误。
- 已生成可直接转发的 `不一样三国2.0-美术演示版-v0.1.0.zip`：1,353,254 bytes，SHA-256 `89678D38001C10888A08673A0AB3A54BEF4304AEE23F2DF05FF4AC3930E23328`；压缩包根目录即 `index.html + assets/`。
- 已提交并推送分支 `codex/html-demo-art-resource-integration`，并推送标签 `sanguo-html-art-demo-v0.1.0`；远程仓库为用户独立创建的 `https://github.com/hubayue/-.git`。

## 待完成

- 第二批 UI、城池和技能特效资源尚未接入；本周 v0.1.0 演示范围已经收口。
