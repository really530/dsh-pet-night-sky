# 星夜桌宠

一个独立的 DSH 桌宠插件，由 35 张星夜少女姿态插画驱动。默认开启桌面模式，只显示
DSH 窗口外的独立桌面窗口；关闭桌面模式后回到 DSH 页面内显示。**暗黑模式下效果更好。**
它保留了
`dsh-pet-live2d` 已验证的 DSH 接入与桌宠交互方式，但**不含 Live2D 运行时、
模型或动作系统**：这里切换的是一张张完整姿态图，而不是骨骼动画。

## 截图

下面截图来自实际运行的 Electron 桌面窗口，通过窗口自身的 `capturePage()` 生成。

| Greeting | Thinking |
| --- | --- |
| <img src="docs/screenshots/01-greet.png" width="280" alt="Greeting pose with a speech bubble"> | <img src="docs/screenshots/02-thinking.png" width="280" alt="Thinking pose with a speech bubble"> |

| Tool use | Waiting | Done |
| --- | --- | --- |
| <img src="docs/screenshots/03-tool.png" width="220" alt="Tool-use pose with a speech bubble"> | <img src="docs/screenshots/04-waiting.png" width="220" alt="Waiting pose with a speech bubble"> | <img src="docs/screenshots/05-done.png" width="220" alt="Done pose with a speech bubble"> |

<details>
<summary>全部 35 个姿态预览</summary>

![Contact sheet of all 35 supplied night-sky-girl poses](docs/screenshots/poses-contact-sheet.jpg)

</details>

## 功能

- 35 张透明底 PNG 全部随插件提供，图像共用 1254 × 1254 画布坐标系。
- `shell.overlay` 插槽挂载，不往 `document.body` 追加节点，也不遮挡 DSH 的常规布局。
- 透明像素点击穿透：把当前图 alpha 采样为 64×64 网格生成 CSS `clip-path` 命中区，
  轮廓外再扩一格采样，透明角落不挡页面。命中区是近似剪影，很小的发丝/指缝间隙仍可能
  算在角色上，详见「已知限制」。
- 拖动换位置、设置里改大小；位置、大小和全部设置存在 localStorage，刷新后保留。
- 跟随 DSH 会话活动：`thinking` / `tool` / `waiting` / `asking` / `done` / `failed`。
- 待机随机轮播全部 35 张，轮内不重复（若互动刚展示了本轮最后一张，则计为已展示）；其他姿态组带权重选择，避免连续重复同一张；`done` / `failed` 短暂反应后回到 `idle`。
- 空闲时按设置慢换姿势、做小动作；可手动哄睡和叫醒。
- 点击、摸头反应与气泡；右键菜单有换一换、摸摸头、睡觉/叫醒；页面内菜单还提供隐藏。
- 设置页「星夜桌宠」可调桌面模式、大小、换姿势间隔、小动作间隔、气泡、旧图淡出终点、
  减少动态效果等。
- **桌面模式（默认开启）**：只显示 DSH 窗口外的透明、无边框、始终置顶桌宠，页面内
  自动隐藏；关闭桌面模式后，只显示 DSH 页面内的桌宠。
- 中文、英文界面；无声音，不联网拉取素材。

## 使用

- **移动**：在角色剪影上按住左键拖动。
- **点击**：点击剪影触发一次 click 反应；点透明区域会穿透到下面的 DSH 页面。
- **右键**：打开桌宠菜单。
- **键盘**：焦点在桌宠上时，Enter / 空格互动，左右方向键换姿势，Shift+F10 或
  ContextMenu 键打开菜单；Alt+方向键移动 12px，再加 Shift 可移动 48px；菜单内支持
  方向键、Home、End 和 Escape。
- **设置**：打开 DSH 的「设置」，选择「星夜桌宠」。
- **隐藏后恢复**：右键菜单「隐藏桌宠」后，右下角会出现 10 秒的「重新显示」提示；
  之后或任何时候都可在「设置 → 星夜桌宠 → 显示桌宠」重新打开。

桌面模式默认开启，所以安装后会先在主屏右下出现独立的桌面窗口。关闭桌面模式后，
页面内桌宠显示在页面右下区域。第一次出现会先用 greeting 姿态打招呼约 3.6 秒，
然后跟随当前会话状态。暗黑模式下效果更好。

### 桌面模式与页面内模式

「设置 → 星夜桌宠 → 桌面模式」默认开启。开启时只显示 DSH 窗口外的独立桌面窗口，
页面内桌宠自动隐藏；把桌面模式关掉，桌面窗口会关闭，只显示 DSH 页面内桌宠。两个
位置不会同时出现。无法启动桌面窗口（例如缺少 Electron 运行时）时，会自动回退到
DSH 页面内显示。显示模式及显示/隐藏状态保存在本机 Host 侧，重启后恢复上一次选择；
连接暂时中断不会额外显示页面内桌宠。

- 始终置顶；鼠标落在角色剪影外时窗口穿透，落在角色上时可以点击、拖动。
- 左键拖动会移动窗口并记住位置；点击剪影触发 click 反应。
- 右键打开原生菜单：换一换、摸摸头、睡一会儿/叫醒她。要关闭桌面窗口，在 DSH 设置
  里关闭「桌面模式」。
- 桌面窗口在打开时读取当前的大小、淡出终点、气泡、工作状态换姿势间隔、空闲换姿势和减少动态效果设置。
  更改这些值后，关闭再开启一次桌面模式即可应用。
- DSH Host 必须保持运行；禁用插件或退出 DSH 时窗口会关闭。独立窗口启用单实例保护，
  Host 退出时即使没有执行正常清理，也会通过父进程管道关闭。窗口位置保存在
  `~/.dsh/night-sky-pet-desktop-window.json`。
- 当前只实现并验证了 **macOS arm64**。它使用本机已有的 Electron 运行时
  （默认 `~/.dsh/electron/Electron.app`，可用 `NIGHT_SKY_PET_ELECTRON` 指定
  可执行文件）；没有可用运行时会自动回退到 DSH 页面内显示。
- 桌面窗口不可聚焦，因此没有键盘快捷键；鼠标和右键菜单可用。窗口在动画/阶段上
  与页面内桌宠一致，但不共享页面内的位置或 localStorage。

## 会话阶段与姿态

| DSH 活动 | 姿态组 |
|---|---|
| idle | 全部 35 张素材随机轮播，每轮遍历一次 |
| thinking | 托腮、数星星、蹲下抬头等 |
| tools/pre-execute | 整理帽檐/徽章/蝴蝶结、穿鞋、踮脚够星星等 |
| 等待审批 | 抱抱自己、双手后撑、回头望等 |
| 等待回答 | 托腮、招手、数星星等 |
| 完成 | 招手、张开双臂、伸懒腰、晃脚、转圈等 |
| 失败/中断 | 抱抱自己、蹲下抬头、双手托腮、揉眼等 |

`tool` 相位在最后一次工具结束后有 1.2 秒缓冲，避免连续工具调用时姿态快速闪烁。
两种显示模式还对思考与工具姿势之间的切换限速：默认最短 12 秒，可在设置中调至 5–60 秒；
间隔内只保留最近的工作状态，完成、失败、审批和提问仍即时显示。
完成/失败分别停留约 3.5 / 4.5 秒，再回落到 idle。新的思考、工具或等待事件会
取消尚未结束的完成停留。所有阶段最终都回到 idle。

完整名单、权重和图片校验值在 [`manifest.json`](./manifest.json)；
布局说明见 [`docs/DESIGN.md`](./docs/DESIGN.md)。

## 安装与开发

这是 DSH bundle，包名 `dsh-pet-night-sky`。从 GitHub 安装：

```bash
dsh plugin --profile desktop add github:really530/dsh-pet-night-sky
# 或者用你的 profile 名：--profile web
```

也可以在 DSH 插件页选择 **Add plugin**，填入上面的 GitHub 地址，或把仓库克隆到本地后
选择本目录安装。本包的路径、存储键、请求路径和插件行 ID 都是独立的，可以和
`dsh-pet-live2d` 并存：

- 插件行：`night-sky-pet`
- 客户端：`dsh-pet-night-sky` / `shell.overlay` 条目 `night-sky-pet`
- 设置页：`settings.section` 条目 `night-sky-pet-settings`
- HTTP：`/api/night-sky-pet/...`
- localStorage：`dsh-night-sky-pet.settings.v1`

开发命令：

```bash
pnpm install --ignore-scripts   # 仅 esbuild（客户端打包用）
pnpm run build                  # 重新生成 manifest.json、client.js 和桌面渲染包
pnpm test                       # 清单、调度、设置、活动、路由、桌面接口与 bundle 测试
# 可选：实际启动 Electron 桌面窗口冒烟并截图（需 GUI 权限）
node scripts/desktop-smoke.mjs /tmp/nsp-desktop-window.png
```

`scripts/source-manifest.json` 是用户提供素材的清单元数据快照。`build-manifest.mjs`
读取它，校验 PNG 尺寸、SHA-256、分组引用后生成运行时 `manifest.json`。新增姿态时
改 `scripts/build-manifest.mjs` 里的分组/英文名，再运行构建。

本次安装实测、已修复问题和未验证项见 [`docs/ACCEPTANCE.md`](./docs/ACCEPTANCE.md)。
其他可投递的 DSH 插件市场和上架要求见 [`docs/PUBLISHING.md`](./docs/PUBLISHING.md)。

## 宿主接口

只接受本机回环访问。姿态资源接口为只读；桌面窗口控制接口有 POST 操作：

| 方法 | 路径 | 用途 |
|---|---|---|
| GET / HEAD | `/api/night-sky-pet/manifest` | 姿态清单（不含本地绝对路径） |
| GET / HEAD | `/api/night-sky-pet/pose/<pose-id>?v=<hash前16位>` | 返回清单中该 ID 对应的 PNG |
| GET | `/api/night-sky-pet/events` | SSE：当前活动和后续阶段变化 |
| GET | `/api/night-sky-pet/desktop` | 桌面窗口状态（是否支持、运行中、PID、错误） |
| POST | `/api/night-sky-pet/desktop` | `{action:"open"|"close", settings?}` 打开/关闭独立窗口 |
| GET | `/api/night-sky-pet/desktop-session/<token>/...` | 桌面窗口专用页面、脚本、清单、姿态图和 SSE；随机 token 只在窗口 URL 中 |

资源路由没有文件名或路径参数，只接受清单里的稳定 ID；`..`、额外段、未知 ID 都
404，写方法 405，非回环来源 403。带正确内容哈希版本的图片来源使用 immutable 缓存。
`desktop-session` 路由不依赖 DSH 页面 cookie，但要求本机回环和本次 Host 生命周期内
的随机 token；其它路由仍走 DSH 的正常认证。

## 已知限制

- 素材是完整静态姿态图，因此没有 Live2D 式连续眨眼、呼吸、口型、视线跟随。切换姿态时
  旧图从完全不透明淡出到「设置 → 星夜桌宠 → 旧图淡出终点」指定的不透明度（默认 20%），
  动画结束后旧图立即移除，不会留下持续重影；新图同时淡入。调高终点能减少切换中段
  透出页面文字，但过渡时旧姿态的残影会更明显；设为 0% 即完全淡出。另有轻微整体浮动，
  不会把静态图伪装成骨骼动画。
- 桌面模式依赖 DSH Host 存活，禁用插件或退出 DSH 后不会独立常驻；目前也只验证了
  macOS arm64 及本机 Electron 运行时，Windows/Linux 未验证。
- 桌面窗口打开后不会热更新设置，需要关闭再开启桌面模式；它也不聚焦，因此不支持键盘
  操作。「显示桌宠」开关在两种模式下都可用。
- 活动相位是全插件一份的最新状态，不按每个会话分别养一只；多个会话同时活动时，
  以最后到达的事件为准。
- 没有提示音/语音、模型上传、装扮系统或用户自定义姿态导入。
- 点击穿透使用 64×64 alpha 采样并外扩一格，不是逐像素的精确边界；细小透明缝隙可能仍
  会响应点击。命中区不会延伸到整张方形画布之外。
- 只在本机回环接口提供资源，因此从另一台机器打开同一 DSH 时桌宠不会加载。
- 页面内位置和设置使用浏览器 localStorage；清空站点数据会把它们恢复默认。桌面窗口
  的位置另存于 `~/.dsh/night-sky-pet-desktop-window.json`，并不同步页面内的 x/y。
- 本次交付没有在系统中获得屏幕录制/辅助功能权限，因此页面截图、明暗主题和设置面板
  的视觉排版未完成截图验收；已通过安装后的真实 Client 状态回报验证挂载、姿态、阶段、
  点击命中与持久化。详见验收记录。

上方桌面窗口截图由 Electron 自带的 `capturePage` 捕获（不需要系统录屏权限），对应
`docs/screenshots/` 中的文件；商店截图清单位于 [`screenshots.json`](./screenshots.json)。

## 许可

代码为 MIT，见 [`LICENSE`](./LICENSE)。`poses/` 中的插画由用户提供，不在代码许可
范围内，见 [`NOTICE.md`](./NOTICE.md)。
