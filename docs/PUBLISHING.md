# 发布与收录

仓库：<https://github.com/really530/dsh-pet-night-sky>  
包名：`dsh-pet-night-sky`  
版本：`0.1.0`

当前状态（2026-12-19）：公开仓库已创建并推送，About description / homepage 与
topics 已设置；dsh-market 收录 PR 已打开：
<https://github.com/awesome-dsh-plugin/awesome-dsh-plugin/pull/24507>。
该 PR 在仓库创建满 24 小时前会被 age gate 挡住，检查会在达标后自动重跑。

## 已准备的公开资源

- GitHub topic：`dsh-plugin`（以及 `dsh`、`desktop-pet` 等发现用标签）
- 包关键词：`dsh-plugin`、`dsh`、`deepseek-harness`
- 截图：`docs/screenshots/`，商店清单为根目录的 `screenshots.json`（5 张实际窗口
  截图 + 1 张全姿态联系表）
- 4 张以上是 `capturePage()` 从实际运行的 Electron 桌面窗口捕获；姿态由真实
  ActivityHub 阶段驱动，不是静态拼图
- `dsh.bundle` + `cordis.patch.yml` 已具备；`engines.dsh` 已声明
- MIT 许可证、README 安装说明、开发与已知限制均在仓库内
- 构建产物已提交，从 GitHub 源码安装无需在用户机器上运行构建

## dsh-market（dshmarket）

dsh-market 的应用仓库不接收插件条目 PR，它从
[awesome-dsh-plugin/awesome-dsh-plugin](https://github.com/awesome-dsh-plugin/awesome-dsh-plugin)
的精选 registry 拉取插件。

提交时只需要在 registry 加一个文件：
`data/plugins/really530__dsh-pet-night-sky.yml`

```yaml
url: https://github.com/really530/dsh-pet-night-sky
name: really530/dsh-pet-night-sky
category: fun
description:
  en: Night-sky-girl desktop pet for DeepSeek Harness with 35 illustrated poses, desktop mode on by default, and a transparent always-on-top window. Turn desktop mode off for the in-page pet; looks best in dark mode.
  zh: 星夜少女桌宠：35 张姿态图，默认桌面模式，关闭后回到 DSH 页面内显示。暗黑模式下效果更好。
icon: https://raw.githubusercontent.com/really530/dsh-pet-night-sky/main/icon.png
```

规则来源：[contributing.md](https://github.com/awesome-dsh-plugin/awesome-dsh-plugin/blob/main/contributing.md)。

- 仓库必须是公开 GitHub 仓库，并带有 `dsh-plugin` topic。
- 仓库需创建满 **1 天**（自动检查）；新仓库当天提交会暂时被这个条件挡住。
- 描述必须和实际功能一致；这个仓库的 1 天门槛到期后再跑 PR 检查。
- 不接受直接改生成的 README；只改 `data/plugins/<owner>__<repo>.yml`。
- npm 包是可选加分项。发布 npm 时，包名的 `repository` 必须指回上述 GitHub 仓库，
  market 才会自动关联下载数据。

## 其他可提交渠道（社区，不是 DeepSeek 官方）

| 渠道 | 提交方式 | 特别要求 / 当前备注 |
|---|---|---|
| [DSH-Plugin-Market](https://github.com/chnjames/dsh-plugin-market)（`dsh-plugin-market.vercel.app`） | GitHub topic / npm keyword 自动发现 | 默认扫描 GitHub `dsh-plugin` topic 和 npm `dsh-plugin` 关键词；加 topic 后等下一轮同步 |
| [dshfind](https://github.com/hikariming/dshfind) | 自动发现 | 每天 02:17 UTC 扫描带 `dsh-plugin` 的公开仓库，通常约一天内出现 |
| [dsh.so](https://www.dsh.so/zh/submit/) | 网页粘贴仓库地址 / npm 包名提交，自动安全扫描 | 要求 DSH 兼容信号、README 安装命令、SPDX 许可证、可扫描源码；仓库名符合 `^[a-z0-9]+(-[a-z0-9]+)*$`；本包满足前半部分，提交前按站点检查器结果为准 |
| [DSH Plugin Hub](https://dsh-plugin.org/zh/submit) | 添加 `dsh-plugin` topic；按页面 Issue 模板提交 | 要求 README 显式收录声明；想进其「插件中心」还需要 npm 包，只有 GitHub 也能在网站展示 |
| [WhaleHub](https://github.com/vvlife/whalehub-dsh) | Issue 表单或 PR 到 `registry/plugins.json` | 社区目录；按对方的提交模板填仓库、安装命令、许可证 |
| [DSH-Store](https://github.com/AI-Scarlett/DSH-Store) | Issue 提交公开 GitHub 项目 | 要求「Runtime Verified」时需绑定 DSH 版本、系统、profile 与时间的公开证据；单元测试不算 |

DSH-Plugin-Market 和 dshfind 的入口本质都是 GitHub topic，设置好 topic 即可被扫到；
其他几家可以在核心渠道完成后再补。dsh.so、DSH Plugin Hub、WhaleHub 的提交需要各自的
账号/表单，仓库公开后可以直接从上面链接进入。

## 发布到 npm（可选，但推荐）

包名 `dsh-pet-night-sky` 当前未在 npm 发布。发布后可把 README 的源码安装命令换成
`dsh plugin --profile <profile> add dsh-pet-night-sky`，也会让 dsh-plugin.org 的
「插件中心」和 dsh-market 的下载量显示工作起来。发布前需要 `npm login`：

```bash
npm login
npm pack --dry-run
npm publish --access public
```

发布后等 registry 的 `latest` 与 tarball 可读再提交各市场，避免出现「条目已收录但
安装包还读不到」的空窗。首次新包从 `npm publish` 返回到真正可装可能有延迟。

## 发布 checklist

- [x] 包名、`repository`、`homepage`、`bugs`、作者、关键词、许可证
- [x] 5 张桌面窗口截图 + 全姿态 contact sheet，`screenshots.json`
- [x] README 安装命令与截图
- [x] 45 项测试通过，构建产物同步
- [x] 本地 main 分支提交
- [x] 创建公开 GitHub 仓库并推送
- [x] 给仓库设置 description、topics
- [x] 提交 awesome-dsh-plugin registry PR #24507（仓库满 1 天后 check 会自动通过）
- [ ] 视需要发布 npm / 提交其他渠道
