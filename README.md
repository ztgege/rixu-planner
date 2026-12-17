<div align="center">

# 日序 RIXU

**一天一天，有条不紊**

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Release](https://img.shields.io/badge/release-v1.5.1-7C5CFF)](https://github.com/ztgege/rixu-planner/releases)
[![Platform](https://img.shields.io/badge/platform-Windows%20x64-007AFF)](https://github.com/ztgege/rixu-planner/releases)
[![CI](https://github.com/ztgege/rixu-planner/actions/workflows/ci.yml/badge.svg)](https://github.com/ztgege/rixu-planner/actions/workflows/ci.yml)

</div>

一款 iOS 毛玻璃风格的**本地优先**个人计划桌面应用：计划、循环任务、闹钟式提醒、日/周复盘与统计，都装在一台 Windows 电脑上。

数据全部保存在本机 SQLite，**不联网、无账号、无遥测、不上传**。

> 📌 上传前请把文档与 `package.json` 里的 `ztgege` 换成你的 GitHub 用户名，详见文末[发布到 GitHub](#发布到-github)。

## 目录

- [功能](#功能)
- [截图](#截图)
- [下载与安装](#下载与安装)
- [快速开始（开发）](#快速开始开发)
- [数据存储与隐私](#数据存储与隐私)
- [项目结构](#项目结构)
- [打包说明](#打包说明)
- [常见问题](#常见问题)
- [参与贡献](#参与贡献)
- [开源协议](#开源协议)

## 功能

| 模块 | 说明 |
| --- | --- |
| 今天 | 今日进度环、逾期提醒、**今日循环**（每天/工作日/每周/每月的任务）、今日待办、未来 7 天 |
| 全部任务 | 循环任务单独成组，其余按「逾期 / 今天 / 明天 / 未来 7 天 / 以后 / 未安排 / 已完成」分组，支持搜索与筛选 |
| 计划 | 长线目标卡片，一次性任务决定完成度，循环任务单独统计今日打卡 |
| 计划详情 | 进度环、任务 / 里程碑 / 逾期 / 今日打卡统计、里程碑清单、循环任务、关联任务 |
| 复盘 | 日复盘 / 周复盘：心情、自动汇总完成情况、卡点、明天最重要的一件事（可一键加入明日待办）；记录可切**列表 / 日历**两种视图 |
| 统计 | 今日完成、本周完成、连续天数、总完成率、近 7 天趋势、循环任务打卡率与连续天数、计划完成度 |
| 设置 | 主题、**文字大小**、托盘、**提醒闹钟**（方式/铃声/音量/提前/稍后）、开机自启动、数据统计与备份、**关于我们** |

### 循环任务

新建任务时把「重复」设为 **每天 / 工作日 / 每周 / 每月**，任务就会在某一天自动出现：

- 勾选完成 = 打一次卡，记入 `checkins` 表，任务本身不会消失，**第二天自动变回未完成**
- 行尾 7 个小圆点显示最近 7 天打卡情况，🔥 数字为连续打卡天数
- 循环任务的「日期」是起始日，不会因为放在过去而变成逾期

### 提醒闹钟

任务可以设提醒时间（09:00 / 12:30 / 18:00 / 21:00 快捷选择，或自定义）：

- 到点弹出**置顶闹钟窗口**（居中、always-on-top、任务栏闪烁），铃声持续循环播放
- 窗口是**真正的透明圆角卡片**：卡片四周留了 30px 给阴影扩散，所以看不到矩形边框或硬切口
- 主窗口关到托盘、或压根没打开主窗口，闹钟照样会弹
- 「知道了」= 只关掉闹钟，**不会**把任务标记完成
- 「稍后 N 分钟」= 只是这次再响一次，**不会改动任务原来的提醒时间**（只在内存里排一个临时定时器，不写库）
- 铃声与音量在设置里可调：闹铃（合成三连音）/ 铃声（合成和弦）/ 自定义音乐（mp3、wav、m4a、flac、ogg）/ 系统提示音 / 静音
- 还可设置**提前提醒**（准时 / 5 / 10 / 30 分钟）与**稍后时长**（5 / 10 / 15 分钟）
- 触发用「时间窗」判断：到点后 1 小时内打开软件会补响一次；同一天同一任务只响一次（记录在 `meta.fired`，重启不会重复响）

### 复盘日历

复盘页右侧的「复盘记录」可在 **列表 / 日历** 之间切换：

- 月历里**有复盘的日期显示绿色胶囊**，当天写过周复盘则日期下方多一个紫色小圆点
- 点日历里任意一天，左侧编辑器立刻切到那天的复盘；下方同时给出当天速览（心情、做成了什么、卡在哪里、最重要的一件事）
- 选中的一天用蓝色描边标出，不会和「有复盘」的绿色混淆；今天用浅灰底 + 加粗
- 翻月查看历史，脚注显示当月复盘天数与条数；不在本月时出现「回到今天」

### 其他细节

- **优先级图标**：任务行右侧的三格信号柱，1 格蓝（低）、2 格橙（中）、3 格红（高）
- **复盘空校验**：日/周复盘保存前检查三个输入框，全空且当天还没有记录时会提示「还没写内容，先记两句再保存」
- **桌面能力**：系统托盘（关闭窗口保留后台运行）、开机自启动（HKCU 登录项）、单实例锁
- **快捷键**：`Ctrl + N` 新建任务、`Ctrl + F` 跳到全部任务搜索、`Esc` 关闭弹窗
- 鼠标悬停任务行右侧：编辑、删除（删除后可在提示条中撤销）

## 截图

<!-- 建议把界面截图放到 docs/screenshots/ 后取消注释，GitHub 上直观很多
![今天](docs/screenshots/today.png)
![复盘日历](docs/screenshots/review-calendar.png)
![提醒闹钟](docs/screenshots/alarm.png)
-->

界面为极光背景 + 半透明玻璃卡片（`backdrop-filter`），支持浅色 / 深色 / 跟随系统三种主题。

## 下载与安装

前往 [Releases](https://github.com/ztgege/rixu-planner/releases) 下载最新版，三种产物功能完全一致，**只有启动方式不同**：

| 版本 | 启动 | 说明 |
| --- | --- | --- |
| **绿色免安装.zip**（推荐） | 约 1 秒 | 解压到任意目录，双击 `日序.exe`，不写注册表、不进开始菜单 |
| 安装版.exe | 约 1 秒 | 装到 `%LOCALAPPDATA%`，自动建桌面 / 开始菜单快捷方式 |
| 便携版.exe（单文件） | 3–6 秒 | 每次启动都要把约 230MB 程序解压到临时目录，慢是单文件格式的固有代价；已加**两段式启动动画** |

> 单文件便携版慢的原因：electron-builder 的 portable 目标每次启动都会先 `RMDir /r` 再解压全部文件，无法跳过。所以同时提供绿色 zip。
>
> 打包产物不进仓库（GitHub 单文件上限 100 MB），只通过 Releases 分发。

### 启动动画（仅便携版）

1. **解压阶段**（NSIS）：`build/splash.bmp` 静态启动图，极光背景 + 玻璃卡片 + 图标 + 进度条
2. **Electron 阶段**：`dist/loading.html`（源文件 `public/loading.html`）动画加载窗，图标外圈旋转、进度条来回滑动、「正在启动…」省略号呼吸，内容就绪后（至少展示 500ms）再关掉并显示主窗口

安装版和绿色版不弹启动框，直接进主界面。开发时可用 `FORCE_SPLASH=1` 模拟。

### 品牌与图标

| 项 | 内容 |
| --- | --- |
| 名称 | **日序**（RIXU），slogan「一天一天，有条不紊」 |
| 图形 | 紫 → 蓝 → 青 的极光渐变方块，白色 **3/4 时间环**（一天的循环）+ **对勾**（当天完成），留出的缺口表示「还没走完」 |
| 应用图标 | `build/icon.ico`（16–512 多尺寸）、`build/icon.png`、`build/icon-256.png` |
| 托盘图标 | `build/tray.png`（32×32） |
| 界面内标识 | `src/components/Brand.jsx` 的 `<BrandMark />`，侧栏与「关于我们」共用 |
| 改名迁移 | 数据目录由 `%APPDATA%\个人计划` 改为 `%APPDATA%\日序`，首次启动自动复制旧库，不会丢数据 |

## 快速开始（开发）

需要 Node.js 22 与 npm 10。

```bash
git clone https://github.com/ztgege/rixu-planner.git
cd rixu-planner
npm install
npm start          # 构建前端 + 启动 Electron
```

| 命令 | 作用 |
| --- | --- |
| `npm run dev:web` | 只起 Vite 前端（5178），浏览器里看界面，无 Electron 能力 |
| `npm run build:web` | 构建前端到 `dist/` |
| `npm start` | 构建前端并启动 Electron |
| `npm run dist` | 打包 Windows x64 安装版 + 便携版 |
| `npm run icon` | 重新生成图标（1024 母版 → 各尺寸 PNG / ico / tray.png） |
| `npm run splash` | 重新生成便携版启动画面 `build/splash.bmp` |

技术栈：**Electron 37 + React 18 + Vite 5 + Tailwind CSS 3 + `node:sqlite`**（Electron 内置，无需原生编译）。界面层是自建的 iOS 玻璃拟态 UI Kit：极光背景 + 半透明玻璃卡片 + 浅深双主题令牌。

## 数据存储与隐私

`%APPDATA%\日序\planner.db`（SQLite，WAL 模式；从旧版升级会自动从 `%APPDATA%\个人计划` 迁移）

| 表 | 内容 |
| --- | --- |
| `plans` | 计划与里程碑（里程碑以 JSON 存于 `milestones`） |
| `tasks` | 任务、循环规则 `repeat`、提醒时间 `remind`、子任务 |
| `checkins` | 打卡记录（taskId + date），连续天数与统计都由此计算 |
| `reviews` | 日 / 周复盘 |
| `settings` | 主题、文字大小、托盘、提醒、自启动等设置 |
| `meta` | 初始化标记、提醒去重 `fired` 等 |

备份有两份可选：**JSON**（可读、跨版本迁移）与 **SQLite**（`VACUUM INTO` 导出的完整快照，含打卡与设置）；导入时对话框同时接受 `.json` / `.db`，选到 `.db` 会先校验表结构、备份当前库、再替换并重新打开。

写入采用「单事务全量同步」，数据量很小（几百行），保证一致性；界面任何改动约 220ms 内落盘。从旧版本升级时，会自动把 `planner-data.json` 导入 SQLite 并重命名为 `.bak`。设置页可直接打开数据库目录、查看行数统计，也可导出 / 导入备份。

**隐私**：应用不发起网络请求、没有账号、没有遥测；自定义铃声只读取你选的本地文件。详见 [SECURITY.md](SECURITY.md)。数据只在你自己的电脑上，请定期导出备份。

## 项目结构

```
plan-tracker/
├── electron/              # 主进程
│   ├── main.js            #   窗口/托盘/自启/提醒引擎/闹钟窗口/IPC
│   ├── db.js              #   node:sqlite Store，建表与全量同步
│   └── preload.js         #   window.desktop 安全桥
├── src/
│   ├── components/        # 图标、玻璃组件、任务行、任务弹层、侧栏、复盘日历、品牌
│   ├── views/             # 今天 / 全部任务 / 计划 / 计划详情 / 复盘 / 统计 / 设置
│   ├── lib/               # store（reducer + 派生统计）、date 工具
│   ├── index.css          # iOS 玻璃拟态设计令牌与组件样式
│   ├── main.jsx           # 主界面入口
│   └── reminder.jsx       # 闹钟窗口入口（reminder.html）
├── public/loading.html    # 便携版加载动画
├── build/                 # 图标 / 启动图源素材与生成结果
├── scripts/pack-win.js    # Windows 打包脚本
├── tools/                 # 图标/启动图生成与调试小工具、rcedit
└── .github/               # Issue / PR 模板与 CI
```

## 打包说明

`electron-builder` 默认会下载 `winCodeSign` 来调用 rcedit，而该压缩包内含 macOS 符号链接，在没有「创建符号链接」权限的 Windows 上解压必然失败（exit code 2），且带 sha512 校验无法替换。

因此 `npm run dist` 走的是 `scripts/pack-win.js`：

1. `vite build` 构建前端
2. `electron-builder --dir` 产出未打包目录（`win.signAndEditExecutable=false`，跳过 rcedit）
3. 用项目内置的 `tools/bin/rcedit-x64.exe` 写入图标与版本信息
4. `--prepackaged` 基于该目录生成 NSIS 安装版与便携版

产物在 `release/`（若目录被占用会自动改用 `release-<时间戳>/`），可通过 `PACK_OUT` 环境变量指定输出目录。

> `node:sqlite` 在 Node 22 中仍标记为 experimental，启动时控制台会打印一条 `ExperimentalWarning`，不影响使用。

## 常见问题

**设置了提醒到点没反应？** 确认设置里「提醒」开关是开的、任务填了提醒时间、且软件在运行（可最小化到托盘）。到点后 1 小时内打开软件会补响一次。历史版本曾因 SQL 写法导致扫描不到任务，v1.3.0 起已修复。

**「稍后」会不会改掉任务时间？** 不会。v1.5.1 起只排一个内存定时器，数据库里的 `remind` 保持不变。

**闹钟窗口看着有个方框？** v1.5.0 起关闭了系统窗口阴影并给卡片留白 30px，如果你仍看到硬边，请确认用的是 1.5.0+ 版本。

**便携版为什么慢？** 单文件每次启动要解压约 230MB，换绿色免安装 zip 或安装版即可约 1 秒启动。

**数据在哪 / 换电脑怎么迁移？** `%APPDATA%\日序\planner.db`。用设置页「导出备份」得到 `.db` 或 `.json`，在新机器上「导入备份」。

## 发布到 GitHub

仓库已配好 `.gitignore`（排除 `node_modules/`、`dist/`、`release*/`、`发布/`、`*.db` 及全部 exe/zip）、`.gitattributes`、`.editorconfig`、Issue/PR 模板与 CI。首次推送：

```bash
git remote add origin https://github.com/ztgege/rixu-planner.git
git push -u origin main
```

发布版本时：在 [Releases](https://github.com/ztgege/rixu-planner/releases) 新建标签 `v1.5.1`，把 `发布/` 下的三个产物作为附件上传（不要 commit 进仓库）；建议开启 Discussions、私有漏洞报告与「Require status checks」把 CI 设为必过。

**上传前需要替换的占位符**：`ztgege`（出现在 README、CHANGELOG、CONTRIBUTING、SECURITY、`.github/ISSUE_TEMPLATE/config.yml`、`package.json` 的 repository/bugs/homepage）、`LICENSE` 里的版权署名（当前为 `RIXU contributors`）。若想换协议，MIT 之外常见的选择是 Apache-2.0（含专利条款）或 GPL-3.0（要求衍生作品同样开源）。

## 参与贡献

欢迎 Issue 与 PR，见 [CONTRIBUTING.md](CONTRIBUTING.md)。版本历史见 [CHANGELOG.md](CHANGELOG.md)。

## 开源协议

[MIT](LICENSE) © 2026 RIXU contributors

可以自由使用、修改、商用、分发，只需保留版权声明；软件按「原样」提供，不附带任何担保。
