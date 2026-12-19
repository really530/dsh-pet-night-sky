# 设计说明

## 为什么是新插件

`dsh-pet-live2d` 的核心是 Live2D 模型读取、参数、动作组和表情槽位。当前素材是 35 张
独立的透明 PNG，没有 `.moc3` 或动作数据。把 PNG 硬接到 Live2D expression/motion
体系里既不能得到真正的连续动画，也会让配置和状态语义失真。

本插件因此采用「派生式重写」：

- 继续使用 DSH 的 `shell.overlay`、`settings.section`、`webServer`、会话事件订阅。
- 原创实现姿态清单、姿态选择、透明剪影命中、渲染与活动状态机。
- 不使用 `dsh-pet-live2d` 的代码路径作为运行时依赖，不共享它的 ID、路由或存储。

## 分层

```
35 张 PNG + manifest.json
        │  只读 ID 路由（本机回环）
        ▼
src/client.js
  ├─ 姿态渲染：预加载、双层交叉淡入、alpha 采样 → CSS clip-path 命中
  ├─ 姿态调度：阶段→姿态组、权重、避免当前图、完成反应回落
  ├─ 交互：拖动/点击/摸头/睡觉/隐藏/菜单/键盘
  └─ 设置：localStorage store，overlay 与 settings.section 共用一份
        ▲
        │  EventSource /api/night-sky-pet/events
index.js + lib/dsh-activity.js + lib/activity.js
  └─ agent/status、tools/pre-execute|post-execute、agent/error、待确认列表 → 阶段
```

### 宿主侧

- `lib/activity.js`：不依赖 Cordis/HTTP 的活动状态机，可注入时钟。
  - `thinking`：新一轮开始。
  - `tool`：`tools/pre-execute` 立即进入；`tools/post-execute` 后 1.2 秒内没有新工具才回
    `thinking`。
  - `waiting` / `asking`：`typertGateway.getPendingRemoteEvents()` 的审批/提问列表；
    列表消失后回到 `thinking`。
  - `done` / `failed`：`agent/status: idle` 时读该 agent 最近 `turn/end` 的 reason；
    用户主动中止不算失败，直接回 idle。
- `lib/dsh-activity.js`：只订阅 Host 的公开 Event；waterfall 监听始终调用 `next()`，
  不改变工具/审批链。
- `lib/asset-server.js`：构建三条路由；只查 manifest 的 ID 表，不接受路径。
- `index.js`：注册路由，订阅活动，负责上下文释放。

### 客户端侧

- 客户端工厂 `client.js` 是 `scripts/build-client.mjs` 用 esbuild 从 `src/client.js`
  生成的 ModuleLoader 包，`react` 来自页面模块表。
- 透明命中：把当前显示图 alpha 采样为 64×64 网格，合并成归一化矩形；按显示像素大小
  转成 CSS `path()` 交给 `.nsp-hit` 的 `clip-path`。命中区在 mask 对应新图前暂时
  `pointer-events:none`，不会用上一张图的轮廓误拦截。
- 图片切换：目标图先经 `Image` 预加载，成功后才换层。旧图在 `.24s` 内从 opacity 1
  淡出到 `settings.oldPoseOpacity`（0–100，默认 20，可用设置页滑块调整），新图同时
  从 0 淡入（`ease-out`；旧图为 `ease-in`）。`.28s` 的清理定时器把 `layers.previous`
  置空，旧图 DOM 随即卸载——淡出终点只存在于动画期间，不会留下常驻重影。
  终点越高，切换中段组合不透明度下降得越少，但过渡时旧姿态的残影越明显；终点为 0
  即完全淡出。`tests/transition.test.mjs` 固定变量、移除行为、范围和默认值。
  网络失败保留上一张好图，避免出现空桌宠。
- 位置：`settings.x/y` 决定；初始在视口右下，视口变化时钳制在可视范围。拖动过程用
  局部状态，松手才写 store/localStorage，避免每一帧写存储。
- 设置：`src/settings.js` 负责默认值、范围钳制与 store；两个 slot 组件通过订阅共享。
- 减少动态效果：关闭浮动、淡入淡出和菜单动画，同时尊重系统
  `prefers-reduced-motion`；此时不播放旧图残留动画。

## 桌面独立窗口

页面外显示没有复用 `dsh-pet-live2d` 的桌面二进制：那是与 Live2D 模型和
`/api/live2d-pet` 协议绑定的 Rust/Tauri 壳，没有可替换成 PNG 姿态渲染的入口。
这里新增一个独立的 Electron 辅助窗口：

```
DSH Host（index.js）
  ├─ createDesktopController → 启动/关闭 Electron 子进程（~/.dsh/electron/Electron.app）
  ├─ POST/GET /api/night-sky-pet/desktop → 设置页控制
  └─ /api/night-sky-pet/desktop-session/<随机token>/...
         ├─ view → desktop/view.html（透明底）
         ├─ renderer.bundle.js → 由 src/desktop.js 打包的独立渲染页
         └─ manifest / pose / events → 复用 createAssetService
               └─ 同一 ActivityHub（与页面内宠物同一套会话阶段）
```

- `lib/desktop-controller.js`：随机 token（每次 Host 生命周期重新生成）；解析本机
  Electron（`NIGHT_SKY_PET_ELECTRON` 优先，其次 `$DSH_HOME/electron`）；启动子进程前
  移除继承来的 `ELECTRON_RUN_AS_NODE`，设置独立的 userData 目录；退出/插件卸载时
  SIGTERM（1.5 秒后 SIGKILL）。`lib/desktop-routes.js` 的会话路由是
  `auth: 'anonymous'`，但 handler 先查本机回环、再以定长比较 token，且只提供该桌面
  会话需要的文件；它不会暴露控制接口。
- `desktop/main.cjs`：`BrowserWindow` 设置 `transparent:true, frame:false,
  hasShadow:false, alwaysOnTop:true, skipTaskbar:true, focusable:false`，并且
  `setAlwaysOnTop(true,'floating')` + `setVisibleOnAllWorkspaces(...)`。窗口大小是
  `size × (size + 72)`，上方 72px 留给气泡。
- 系统级透明穿透：窗口初始 `setIgnoreMouseEvents(true,{forward:true})`，渲染页仍能收到
  mousemove；`src/desktop.js` 用当前姿态的 64×64 alpha 掩码判断指针是否在剪影内，
  通过 IPC 调 `setIgnoreMouseEvents(false)`，离开剪影恢复忽略。因为窗口没有焦点，
  鼠标点击/右键菜单仍可工作。
- 拖动：pointerdown 后主进程用 `screen.getCursorScreenPoint()` 每 16ms 读一次光标，
  以窗口起点 + 光标位移 `setPosition`；按住时间上限 20 秒做兜底。子进程在
  `$DSH_HOME/night-sky-pet-desktop-window.json` 保存 x/y。DPI 坐标使用 Electron
  的 DIP，无需换算 retina 像素。
- 右键菜单：渲染页通过 IPC 发送菜单项，主进程用原生 `Menu.popup` 弹出并把选项 id
  回传（不使用会被 300px 窗口裁切的 HTML 菜单）。关闭窗口不在菜单里：模式的唯一
  入口是设置页，否则页面无从知道窗口已关闭，会出现两边状态不一致。
- 显示模式：`settings.desktopMode` 默认 `true`，`visible` 是两种模式共用的显示开关。
  `OverlayRoot` 用一个本地状态机：`desktopMode && visible` 时发
  `POST /desktop {action:"open", settings}` 并隐藏页面内桌宠；调用响应确认窗口已启动
  后才进入 `desktop`。随后每 2s 用 `GET /desktop` 检查；启动失败、缺少 Electron 或
  运行中意外退出进入 `fallback`，只显示页面内那只（`visible` 仍须为 true）。关闭桌面
  模式或隐藏时会等待 `action:"close"` 完成后才进入 `inline`，避免切换瞬间两只同时
  出现。设置页用 `SettingsToggle` 控制同一个 `desktopMode` 与 `visible`，并从
  `GET /desktop` 轮询状态。
- 修改大小、淡出终点、气泡等设置后，当前窗口不会热更新；关闭再开启一次桌面模式即可
  把新快照通过 URL 的 `config` 交给桌面渲染页。渲染页复用 `src/scheduler.js`、
  `src/mask.js`、`src/i18n.js`。
- 独立截图：`scripts/desktop-smoke.mjs` 启一个只含本次路由的临时本地 HTTP 服务，
  启动真实 Electron 辅助窗口，读取 `webContents.capturePage()` 的透明 PNG 和
  `window.__nightSkyPetDesktopState()` 的渲染状态后清理。因为截的是自身容器，
  不依赖系统屏幕录制权限；因此能看到窗口自己的透明 alpha，而不是验证它叠在桌面
  其他窗口上的采屏效果。

## 对齐

35 张图都是 1254 × 1254、人物位于同一画布坐标系，因此不需要逐张缩放或平移。
`alphaBBox` 用于气泡锚点与 mask 不适用时的矩形降级命中区；真实轮廓仍以图片 alpha 为准。
这也避免把坐姿和站姿按边界框强行等比例缩放，导致人物体型来回变化。

## 姿态清单

运行时 `manifest.json` 包含：

| 字段 | 说明 |
|---|---|
| `poses[]` | `id`、相对 `file`、双语 `title`、原始描述、尺寸、`alphaBBox`、SHA-256 |
| `groups` | 13 个姿态组，35 张图每张至少位于一组 |
| `weights` | 组内权重，缺省 1 |
| `phases` | 7 个会话阶段 → 姿态组 |
| `interactions` | greet/click/pat/fidget/sleep/wake → 姿态组 |

服务器不扫描目录、不通过 `file` 参数取文件：启动时把 manifest 的 ID 和校验值建成表，
HTTP 路由只查表。因此未知 ID、大小写不符、斜杠、编码的 `..` 都不会变成文件路径。

## 恢复与卸载

- 路由注册、事件订阅、locale 字典、SSE 监听、菜单全局监听、浮动/换姿势定时器都在
  插件或组件的 effect 中创建并清理。
- 宿主重载时 `routes.closeConnections()` 会结束仍打开的事件流，浏览器 EventSource
  会按原生退避重连到新 hub；不要把 `IncomingMessage` 的 `close` 当作 SSE 断开信号，
  它在当前 Node 上可能代表请求读完而不是客户端离开。
- 隐藏桌宠会卸载渲染组件与 SSE 连接；重新显示会重新读取清单，不会在后台持续轮询。
- 插件被禁用/卸载后，slot 注册由 DSH 收回；下一次安装会以新的 Context 重新登记。
