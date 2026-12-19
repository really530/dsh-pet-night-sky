# 阶段验收记录

验收对象：`dsh-pet-night-sky` 0.1.0  
运行环境：DSH `0.3.0-rc.4`，桌面 profile，macOS  
安装方式：`plugin_manager.install_bundle` 指向本目录（本地 link）；随后通过
`set_plugin` 在同一 profile 内重载验证。

> 视觉截图限制：本次运行环境的 Computer Use 返回
> `PERMISSION_DENIED`（Accessibility 与 Screen Recording 权限均未授予），因此无法
> 截取页面、切换明暗主题或操作设置面板。下文的运行时证据来自已安装页面的真实
> Client 运行：开发时临时在客户端回报状态并写入宿主侧日志，验证后已完全移除探针和
> 日志，不留在交付代码中。没有用模拟页面或 mock 截图代替实机验证。
> 之后新增的桌面独立窗口已通过 Electron 自身的 `capturePage()` 留存预览图
> （系统级屏幕录制仍不可用，见下文）。

| 阶段 | 状态 | 已做的验证 |
|---|---|---|
| 1. 素材与姿态清单 | 通过 | 35 个 PNG 尺寸 1254×1254，SHA-256 与源清单一致；ID 唯一；35 张全部入组；13 个姿态组、7 个阶段组引用无悬空；`manifest.test.mjs` 通过。 |
| 2. 骨架与资源接口 | 通过 | bundle 安装结果为 `applied`、`enabled: true`；插件行 `include:night-sky-pet` 的 `fiberPhase=active`。`routes.test.mjs` 验证清单、PNG、HEAD、版本化缓存、405/403/404、路径穿越拒绝。图标 256×256、约 84 KB；中英文 locale 与 README 说明齐全。 |
| 3. 渲染、透明命中、拖动、持久化 | 通过（无可截图） | 安装后的 Client 真实回报 `hitReady=true` 且生成 CSS `clip-path`（例如 62 个矩形、1968 字符路径）；20 次 `elementFromPoint` 检查中，不透明区中心 20/20 命中桌宠命中层，透明角落 0/20 命中桌宠层而命中下层 DSH 元素。拖动期间坐标连续更新，重载后恢复到最后一次松手坐标（117, 376）。`mask.test.mjs` 覆盖矩形合并与降级路径。 |
| 4. 会话状态与调度 | 通过，少量路径仅单测 | 真实事件流中观察到 `thinking`、`tool`、`waiting`；宿主状态机日志到 `tool → thinking` 与工具防抖；SSE 在插件重载后关闭并由 EventSource 自动重连，重连后收到新阶段。`done` / `failed`、用户中止、并发活动取消停留、待确认轮询由 `activity.test.mjs` 与 `dsh-activity.test.mjs` 验证；本轮会话没有结束时窗口，未在真实页面观察 `done/failed`。 |
| 5. 交互与设置 | 通过，设置面板未截图 | 真实 Client 回报中观察到 `greet / click / pat / sleep / wake` 姿态组、气泡出现与过期、右键菜单状态；`sleep` 后切到睡眠图，`wake` 后回阶段组。设置 slot `night-sky-pet-settings` active；`settings.test.mjs` 验证范围钳制、持久化、通知和重置。设置面板的视觉排版、键盘 Tab 顺序与明暗主题对照未截图验证。 |
| 6. 测试、文档、打包 | 通过（视觉限制见上） | `node --test tests/*.test.mjs`：45 项通过、0 失败。README、DESIGN、ACCEPTANCE、LICENSE、NOTICE 完成；源素材没有改动；可分发 zip 已生成于 workspace 根目录（`dsh-pet-night-sky-0.1.0.zip`，含 35 张原图和源码/测试，不含 node_modules）。 |

## 已修复的真机问题

1. **SSE 订阅过早关闭**：最初在宿主侧也监听了 `IncomingMessage` 的 `close`，当前
   Node 会在 GET 请求读取完后触发它，导致浏览器能收到首帧却收不到后续阶段。现在仅用
   `ServerResponse` 的 `close/error` 判断客户端断开；新增的回归测试会先检查首帧，
   再写入新阶段并断言它被推送。
2. **插件重载后的旧流**：禁用/重载时旧 hub 被销毁但旧 SSE 还开着，客户端会停在旧
   阶段。现在路由清理会结束现有事件流，EventSource 按浏览器默认退避自动重连到新
   hub；真机回报显示断开、重连、新阶段消息依次发生。该清理用
   `routes.closeConnections()` 测试固定下来。

## 体验审查后的补强

独立只读子代理完成了 UI/UX 与代码审查，结论为「无 Blocker，主流程连贯」。已落实：

- 右键菜单的换姿势、摸头、哄睡/叫醒后，焦点回到桌宠本体；焦点移出菜单也会关闭菜单。
- 新增键盘移动：焦点在桌宠上时 Alt+方向键移动 12px，加 Shift 为 48px，并钳制在视口内。
- 点击隐藏后显示 10 秒的「重新显示」提示，键盘焦点落到该恢复按钮；设置里仍可恢复。
- 姿态变化增加 `aria-live` 文本公告，屏幕阅读器不再只能听到静态按钮名。
- 「减少动态效果」现在同时停掉自动换姿势、小动作定时器，并跟随系统
  `prefers-reduced-motion`。
- 目标姿态图加载失败时出现可重试的错误条，不再无声地留在上一张图。
- README 明确说明 64×64 alpha 采样并外扩一格是近似剪影，不声称逐像素精确。
- 初次问候的其中一句提示拖动与右键菜单；设置页与无障碍标签写明键盘操作。

补强完成后已再次禁用/启用插件取得真实 Client 状态回报：`OverlayRoot` 回报
`visible: true`，`ActivePet` 成功挂载并回报 `hitReady: true`、`poseError: false`，
新 hook 没有导致渲染崩溃；自动测试为 45 项通过。

## 后续修复：切换姿态时的透字闪烁

用户反馈点击切换姿态时，角色背后的 DSH 文字会短暂闪现。原因是旧图 `.nsp-pose-out`
淡出与新图 `.nsp-pose-in` 淡入同时进行：过渡中段两层都只有部分不透明度，叠起来仍
小于 1，页面背景文字便从角色躯干处透出来。

第一次修复删除了旧图淡出动画，让旧图保持不透明垫在下面；用户反馈切换效果不好，希望
保留旧图淡出动画，但终点停在由用户控制的不透明度。

最终方案：

- 用户进一步要求半透明只在动画期间存在，不能在动画结束后留下重影。
- 旧图 `.nsp-pose-out` 在 `.24s` 内从 opacity 1 淡出到 `--nsp-fade-end`；终点值来自
  新设置 `oldPoseOpacity`（设置页「旧图淡出终点」，0–100%，默认 20%）。
- 新图 `.nsp-pose-in` 同时从 opacity 0 淡入。`.28s` 后清理定时器把 `layers.previous`
  置空，旧图 DOM 随即移除；终点不透明度只在动画期间存在，结束后不会留下重影。
- 新图用 `ease-out` 更快到达不透明，旧图用 `ease-in` 较慢开始淡出，进一步减少中段
  组合不透明度下降。
- 开启「减少动态效果」或系统要求减少动态效果时，不播放旧图残留动画。
- 设置值即时生效并持久化；旧版 localStorage 没有该字段时，sanitize 会自动补上默认
  20%。调高终点可减少切换中段透出页面文字，但上一张姿态残影更明显。
- `tests/transition.test.mjs` 与 `settings.test.mjs` 覆盖终点变量、残留层、设置范围
  和默认值。完整测试为 45 项通过。

## 桌面独立窗口（新功能）

实现采用 Electron 辅助窗口，不复用已绑定 Live2D 协议的桌面二进制：

- `lib/desktop-controller.js`：解析本机 Electron，管理子进程和一次性 token；
  启动前移除 `ELECTRON_RUN_AS_NODE`，单独设置 Electron userData 目录；
  插件卸载或 Host 停止时终止子进程。
- `lib/desktop-routes.js`：`/api/night-sky-pet/desktop` 控制接口和
  `/api/night-sky-pet/desktop-session/<token>/...` 桌面会话。后者
  `auth:'anonymous'` 但先验证本机回环，再校验 token，并提供 view/bundle、manifest、
  pose、events；已有 DSH 页面资源路由继续走原认证。
- `desktop/main.cjs` + `preload.cjs`：透明、无边框、`alwaysOnTop`、不抢焦点、
  `skipTaskbar` 的 300×372 窗口（72px 留给气泡）；鼠标穿透、原生右键菜单、
  拖动位置保存到 `~/.dsh/night-sky-pet-desktop-window.json`。
- `src/desktop.js` 打包成 `desktop/renderer.bundle.js`：独立页面复用
  scheduler/mask/i18n/styles，跟随同一个 ActivityHub 的阶段 SSE，支持姿态切换、
  气泡、点击/菜单/睡眠和空闲轮换。
- 显示模式后来改为默认桌面模式：`settings.desktopMode` 默认 `true`，`visible` 是
  两种模式共用的「显示桌宠」开关。`OverlayRoot` 用 `desktopPhase` 状态机在
  `checking / starting / desktop / fallback / stopping / inline` 间切换：启动响应确认
  窗口已运行后才进入 desktop；之后每 2s 用 `GET /desktop` 检查，启动失败、缺少
  Electron 或运行中意外退出进入 fallback 并显示页面内桌宠（`visible` 为 true 时）。
  关闭桌面模式或隐藏时等待 `POST close` 完成再进入 inline，避免两只同时出现。
  设置页用「桌面模式」开关替代原来的打开/关闭按钮，并恢复「显示桌宠」为全局开关。
  桌面窗口的右键菜单只保留换姿势、摸头、睡眠/叫醒；关闭统一走设置开关。
  修改 size/fade/bubbles/reduceMotion/idle 设置后，仍需关闭再开启桌面模式来应用新快照。

### 实测结果

- 45 项自动测试通过，新增桌面会话测试覆盖：token 错误 404、额外路径 404、桌面
  bundle 200 且包含 `nightSkyPetDesktop`、控制 API 的 GET/POST 以及设置透传。
- 通过 `scripts/desktop-smoke.mjs` 在 macOS 实际启动 Electron 43.3.0 辅助窗口
  （需要让 bash 离开 workspace-write 沙箱，因为 Chromium 需要初始化它自己的沙箱）：
  `bounds={x:1028,y:419,width:300,height:372}`，`alwaysOnTop:true`，
  `visible:true`；渲染页回报 `pose:"open-arms-goodnight", group:"greet",
  phase:"idle", reactionActive:true, maskRuns:64, hitReady:true, padTop:72`。
  Electron `capturePage()` 捕获到 RGBA 600×744 PNG（透明覆盖 38.9%，截图见
  `docs/screenshots/01-greet.png`）。窗口和子进程由脚本在测试尾清理。
- 安装到 DSH 后，插件行 `include:night-sky-pet` 为 `active`；实际 HTTP 探测中，
  错误的桌面会话 token 得到 404，控制接口未带 DSH 认证得到 401，说明两条路由已装载
  且保持各自的认证边界。

### 未验证 / 限制

- 受当前 Computer Use 权限限制，未通过设置页按钮在 DSH 内实际点击打开；控制器启动、
  透明窗口和渲染页由真实 Electron smoke 验证，设置页代码与浏览器 bundle 由构建/测试
  验证，但没有做最终的人工点击验收。
- 未用真实系统鼠标验证剪影内/外的 OS 级点击穿透、拖动和原生菜单的实际操作感受；
  验证了窗口 `alwaysOnTop`、透明 alpha、渲染遮罩/命中状态与 IPC 代码路径，没有做
  系统级输入回放或屏幕录屏。
- 目前只支持并验证 macOS arm64 + 本机 Electron 运行时；DSH Host 退出/禁用插件会
  关闭窗口，不能脱离 DSH 独立常驻。Windows/Linux 未验证。
- 桌面窗口设置是打开时快照，不是实时同步；不能聚焦，所以桌面窗口没有键盘操作。
- 同一套 64×64 近似 alpha 剪影限制同样适用于桌面窗口。

## 明确未验证

- 实际截图的构图、清晰度、明暗主题与 390px 窄屏显示（系统未授权屏幕录制）。
- 设置面板、插件详情页、图标在页面内的渲染外观（文件和 slot 注册已检查）。
- 真实页面中的键盘焦点环、屏幕阅读器朗读、右键菜单的实际视觉位置。
- 上述体验补强已确认能挂载，但未逐项用键盘实按或截屏验证菜单焦点恢复、Alt+方向键
  移动、隐藏恢复条和屏幕阅读器公告的实际体验。
- 真实会话自然结束时的 `done` / `failed` 画面（逻辑与定时器有测试）。
- 真实空闲窗口里的自动换姿势、小动作：本次会话一直有活动，未观察到；姿态排除重复、
  权重、计时效果由选择器/设置测试覆盖。
复现命令（在插件目录）：

```bash
node scripts/build-client.mjs
node scripts/build-desktop.mjs
node --test tests/*.test.mjs
# 真实 Electron 冒烟（需本机 GUI 权限，结束后自动关窗）
node scripts/desktop-smoke.mjs /tmp/nsp-desktop-window.png
```
