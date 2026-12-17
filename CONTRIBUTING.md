# 参与贡献

谢谢你愿意帮日序变得更好。这是一个个人向的本地桌面应用，目标是**简单、可靠、不联网**，因此提需求时也会按这个标准取舍。

## 环境要求

| 项 | 版本 |
| --- | --- |
| Node.js | 22.x（主进程用到 `node:sqlite`） |
| npm | 10.x |
| 操作系统 | Windows 10/11 x64（打包目标）；仅跑前端则 macOS / Linux 也可 |

```bash
git clone https://github.com/ztgege/rixu-planner.git
cd rixu-planner
npm install
npm start          # 构建前端并启动 Electron
```

不需要额外装 SQLite：`node:sqlite` 由 Electron 内置。首次启动控制台会打印一条 `ExperimentalWarning`，属正常现象。

## 常用命令

| 命令 | 作用 |
| --- | --- |
| `npm run dev:web` | 只起 Vite 前端（端口 5178），可用浏览器看界面，无 Electron 能力 |
| `npm run build:web` | 构建前端到 `dist/` |
| `npm start` | 构建前端 + 启动 Electron |
| `npm run dist` | 打包 Windows x64 安装版与便携版 |
| `npm run icon` | 由 `build/icon.html` 重新生成全部图标 |
| `npm run splash` | 重新生成 `build/splash.bmp` |

打包细节见 [README 的打包说明](README.md#打包说明)。`npm run dist` 依赖仓库内的 `tools/bin/rcedit-x64.exe`。

## 代码约定

- 2 空格缩进、UTF-8、LF 行尾（见 `.editorconfig` / `.gitattributes`）
- 注释与文档用中文，标识符用英文
- 界面样式优先复用 `src/index.css` 里的玻璃令牌和 `.ios-card` / `.sheet` / `.seg` 等类，不要在组件里散落硬编码颜色
- 主进程与渲染层只通过 `electron/preload.js` 暴露的 `window.desktop` 通信，不要在渲染层直接 `require`
- 数据库改动必须兼容已有库：新列用 `ALTER TABLE ... ADD COLUMN` 幂等处理，并在 `electron/db.js` 里保持「单事务全量同步」的写法
- 任何数据文件（`*.db`、`planner-data.json`）和打包产物都不要提交，`.gitignore` 已覆盖

## 提交与 PR

提交信息建议用 Conventional Commits：

```
feat(review): 复盘日历支持翻月
fix(reminder): 稍后提醒不再改写任务提醒时间
docs: 补充开源协议与贡献指南
```

PR 请说明：改了什么、为什么改、怎么验证（尤其是提醒 / 数据库相关的改动，最好附验证步骤）。PR 会跑一次前端构建校验。

## 提 Issue

- Bug 请附：版本、Windows 版本、复现步骤、期望与实际结果、截图或日志
- 涉及个人数据时，请先脱敏，**不要**粘贴 `planner.db` 或复盘原文
- 新功能请先说明使用场景；与「本地优先 / 不联网」冲突的功能（云同步、账号体系、在线协作）大概率不会合入
