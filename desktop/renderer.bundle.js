(() => {
  // src/i18n.js
  var ZH = {
    nav: "\u661F\u591C\u684C\u5BA0",
    "pet.label": "\u661F\u591C\u5C11\u5973\u684C\u5BA0\u3002\u6309\u56DE\u8F66\u548C\u5979\u4E92\u52A8\uFF0C\u5DE6\u53F3\u65B9\u5411\u952E\u6362\u59FF\u52BF\uFF0C\u6309\u4F4F Alt \u518D\u6309\u65B9\u5411\u952E\u79FB\u52A8\u4F4D\u7F6E\uFF08Shift \u52A0\u901F\uFF09\uFF0C\u6309 Shift+F10 \u6253\u5F00\u83DC\u5355\u3002",
    loading: "\u661F\u591C\u5C11\u5973\u51C6\u5907\u4E2D\u2026",
    "loadError": "\u684C\u5BA0\u6CA1\u6709\u52A0\u8F7D\u51FA\u6765\u3002",
    retry: "\u91CD\u8BD5",
    "menu.label": "\u684C\u5BA0\u83DC\u5355",
    "menu.pick": "\u6362\u4E00\u6362",
    "menu.pat": "\u6478\u6478\u5934",
    "menu.sleep": "\u7761\u4E00\u4F1A\u513F",
    "menu.wake": "\u53EB\u9192\u5979",
    "menu.hide": "\u9690\u85CF\u684C\u5BA0",
    "settings.intro": "\u4E00\u53EA\u5F85\u5728 DSH \u754C\u9762\u4E0A\u7684\u661F\u591C\u5C11\u5973\u3002\u62D6\u52A8\u53EF\u4EE5\u6362\u4F4D\u7F6E\uFF0C\u53F3\u952E\u53EF\u4EE5\u4E92\u52A8\uFF1B\u952E\u76D8\u4E0A\u53EF\u7528 Alt+\u65B9\u5411\u952E\u5FAE\u8C03\u4F4D\u7F6E\u3002",
    "settings.desktop": "\u684C\u9762\u6A21\u5F0F",
    "settings.desktopHint": "\u9ED8\u8BA4\u5F00\u542F\uFF1A\u53EA\u663E\u793A DSH \u7A97\u53E3\u5916\u7684\u900F\u660E\u7F6E\u9876\u684C\u5BA0\uFF0C\u9875\u9762\u5185\u684C\u5BA0\u81EA\u52A8\u9690\u85CF\u3002\u5173\u95ED\u540E\u5207\u56DE DSH \u9875\u9762\u5185\u684C\u5BA0\uFF1B\u66F4\u6539\u5927\u5C0F\u6216\u52A8\u753B\u8BBE\u7F6E\u540E\uFF0C\u91CD\u65B0\u5F00\u5173\u684C\u9762\u6A21\u5F0F\u5373\u53EF\u5E94\u7528\u3002",
    "settings.desktopRunning": "\u684C\u9762\u6A21\u5F0F\u5DF2\u5F00\u542F \xB7 \u7A97\u53E3\u8FD0\u884C\u4E2D",
    "settings.desktopStopped": "\u684C\u9762\u6A21\u5F0F\u5DF2\u5173\u95ED \xB7 \u4F7F\u7528 DSH \u9875\u9762\u5185\u684C\u5BA0",
    "settings.desktopUnsupported": "\u6CA1\u6709\u627E\u5230\u53EF\u7528\u7684 Electron \u8FD0\u884C\u65F6\uFF0C\u5DF2\u56DE\u9000\u5230 DSH \u9875\u9762\u5185\u663E\u793A\u3002",
    "settings.desktopFailed": "\u684C\u9762\u7A97\u53E3\u542F\u52A8\u5931\u8D25\uFF0C\u5DF2\u56DE\u9000\u5230 DSH \u9875\u9762\u5185\u663E\u793A\u3002",
    "settings.desktopStarting": "\u684C\u9762\u7A97\u53E3\u672A\u8FD0\u884C\uFF1B\u6B63\u5728\u542F\u52A8\uFF0C\u5931\u8D25\u65F6\u663E\u793A DSH \u9875\u9762\u5185\u684C\u5BA0\u3002",
    "settings.visibility": "\u663E\u793A\u684C\u5BA0",
    "settings.visibilityHint": "\u63A7\u5236\u4E24\u79CD\u6A21\u5F0F\u662F\u5426\u663E\u793A\uFF1A\u684C\u9762\u6A21\u5F0F\u4E0B\u663E\u793A\u6216\u9690\u85CF\u684C\u9762\u7A97\u53E3\uFF0C\u5173\u95ED\u684C\u9762\u6A21\u5F0F\u540E\u663E\u793A\u6216\u9690\u85CF DSH \u9875\u9762\u5185\u684C\u5BA0\u3002",
    "settings.size": "\u5927\u5C0F",
    "settings.idle": "\u5F85\u673A\u65F6\u6162\u6162\u6362\u59FF\u52BF",
    "settings.idleEvery": "\u6362\u59FF\u52BF\u95F4\u9694",
    "settings.workEvery": "\u5DE5\u4F5C\u72B6\u6001\u6362\u59FF\u52BF\u95F4\u9694",
    "settings.workHint": "\u9650\u5236 AI \u601D\u8003\u548C\u4F7F\u7528\u5DE5\u5177\u65F6\u7684\u81EA\u52A8\u6362\u59FF\u52BF\u8282\u594F\u3002\u5B8C\u6210\u3001\u5931\u8D25\u548C\u7B49\u5F85\u786E\u8BA4\u4ECD\u5373\u65F6\u663E\u793A\u3002\u684C\u9762\u6A21\u5F0F\u4E0B\u8BF7\u5148\u5173\u95ED\u5E76\u7B49\u5F85\u7A97\u53E3\u9000\u51FA\uFF0C\u518D\u91CD\u65B0\u5F00\u542F\u3002",
    "settings.idleHint": "\u4F1A\u8BDD\u7A7A\u95F2\u4E14\u5979\u6CA1\u6709\u5728\u505A\u5C0F\u52A8\u4F5C\u65F6\uFF0C\u968F\u673A\u8F6E\u64AD\u5168\u90E8 35 \u5F20\u59FF\u52BF\uFF0C\u6BCF\u8F6E\u4E0D\u91CD\u590D\u3002",
    "settings.fidget": "\u7A7A\u95F2\u65F6\u505A\u5C0F\u52A8\u4F5C",
    "settings.fidgetEvery": "\u5C0F\u52A8\u4F5C\u95F4\u9694",
    "settings.fidgetHint": "\u6574\u7406\u5E3D\u6A90\u3001\u6570\u661F\u661F\uFF0C\u6216\u8005\u5728\u539F\u5730\u8F6C\u4E00\u5C0F\u5708\u3002",
    "settings.bubbles": "\u663E\u793A\u6C14\u6CE1",
    "settings.reduceMotion": "\u51CF\u5C11\u52A8\u6001\u6548\u679C",
    "settings.reduceMotionHint": "\u5173\u95ED\u6DE1\u5165\u6DE1\u51FA\u3001\u6D6E\u52A8\u548C\u83DC\u5355\u52A8\u753B\uFF0C\u5E76\u6682\u505C\u81EA\u52A8\u6362\u59FF\u52BF\u548C\u5C0F\u52A8\u4F5C\u3002",
    "settings.oldPoseOpacity": "\u65E7\u56FE\u6DE1\u51FA\u7EC8\u70B9",
    "settings.oldPoseOpacityHint": "0% \u4E3A\u5B8C\u5168\u6DE1\u51FA\uFF1B\u6570\u503C\u8D8A\u9AD8\uFF0C\u4E0A\u4E00\u5F20\u59FF\u6001\u7684\u6DE1\u5F71\u4FDD\u7559\u5F97\u8D8A\u591A\uFF0C\u5207\u6362\u65F6\u4E5F\u66F4\u4E0D\u5BB9\u6613\u900F\u51FA\u9875\u9762\u6587\u5B57\u3002",
    "settings.reset": "\u6062\u590D\u9ED8\u8BA4\u8BBE\u7F6E",
    "settings.resetHint": "\u540C\u65F6\u628A\u4F4D\u7F6E\u6062\u590D\u4E3A\u9ED8\u8BA4\u4F4D\u7F6E\u3002",
    "settings.note": "\u8BBE\u7F6E\u4F1A\u81EA\u52A8\u4FDD\u5B58\u5728\u8FD9\u53F0\u8BBE\u5907\u4E0A\u3002",
    "poseError": "\u8FD9\u5F20\u59FF\u6001\u6CA1\u6709\u52A0\u8F7D\u51FA\u6765\u3002",
    "hiddenNotice": "\u684C\u5BA0\u5DF2\u9690\u85CF\u3002",
    "restore": "\u91CD\u65B0\u663E\u793A",
    "unit.px": "\u50CF\u7D20",
    "unit.sec": "\u79D2",
    "line.greet.1": "\u4ECA\u665A\u4E5F\u4E00\u8D77\u770B\u661F\u661F\u5427\u3002",
    "line.greet.2": "\u4F60\u6765\u5566\uFF01\u62D6\u6211\u6362\u4F4D\u7F6E\uFF0C\u53F3\u952E\u53EF\u4EE5\u6253\u5F00\u83DC\u5355\u3002",
    "line.idle.1": "\u4ECA\u665A\u7684\u661F\u661F\u5F88\u5B89\u9759\u3002",
    "line.idle.2": "\u518D\u966A\u4F60\u5F85\u4E00\u4F1A\u513F\u3002",
    "line.idle.3": "\u8981\u4E00\u8D77\u6570\u661F\u661F\u5417\uFF1F",
    "line.thinking.1": "\u8BA9\u6211\u60F3\u4E00\u60F3\u2026\u2026",
    "line.thinking.2": "\u55EF\uFF0C\u5148\u7406\u4E00\u7406\u601D\u8DEF\u3002",
    "line.tool.1": "\u6211\u5728\u5FD9\u8FD9\u4E2A\uFF0C\u7A0D\u7B49\u4E00\u4E0B\u3002",
    "line.tool.2": "\u624B\u4E0A\u7684\u4E8B\u5FEB\u505A\u5B8C\u5566\u3002",
    "line.waiting.1": "\u8FD9\u4E00\u6B65\u8981\u7B49\u4F60\u786E\u8BA4\u3002",
    "line.waiting.2": "\u6211\u5728\u8FD9\u513F\u7B49\u4F60\u3002",
    "line.asking.1": "\u6211\u6709\u4E2A\u5C0F\u95EE\u9898\u60F3\u95EE\u4F60\u3002",
    "line.asking.2": "\u60F3\u542C\u542C\u4F60\u7684\u7B54\u6848\u3002",
    "line.done.1": "\u505A\u597D\u5566\uFF01",
    "line.done.2": "\u8FD9\u4E00\u8F6E\u5B8C\u6210\u3002",
    "line.failed.1": "\u6CA1\u5173\u7CFB\uFF0C\u6211\u4EEC\u518D\u6765\u4E00\u6B21\u3002",
    "line.failed.2": "\u8FD9\u6B21\u6CA1\u6210\uFF0C\u5148\u6B47\u4E00\u53E3\u6C14\u3002",
    "line.pat.1": "\u563F\u563F\uFF0C\u6478\u5934\u4F1A\u8BA9\u4EBA\u5B89\u5FC3\u3002",
    "line.pat.2": "\u5E3D\u5B50\u8981\u88AB\u4F60\u63C9\u4E71\u5566\u3002",
    "line.click.1": "\u55EF\uFF1F\u6211\u5728\u542C\u3002",
    "line.click.2": "\u70B9\u5230\u6211\u4E86\u3002",
    "line.sleep.1": "\u665A\u5B89\uFF0C\u505A\u4E2A\u597D\u68A6\u3002",
    "line.sleep.2": "\u6211\u5148\u772F\u4E00\u4F1A\u513F\u3002",
    "line.wake.1": "\u6211\u9192\u5566\u3002",
    "line.wake.2": "\u55EF\u2026\u2026\u65E9\u4E0A\u597D\u3002"
  };
  var EN = {
    nav: "Night-sky pet",
    "pet.label": "Night-sky girl pet. Press Enter to play with her, the left and right arrows to change pose, Alt plus an arrow key to move her with Shift for a larger step, and Shift+F10 to open the menu.",
    loading: "Getting the night-sky girl ready\u2026",
    loadError: "The pet could not be loaded.",
    retry: "Retry",
    "menu.label": "Pet menu",
    "menu.pick": "Another pose",
    "menu.pat": "Pat her head",
    "menu.sleep": "Let her sleep",
    "menu.wake": "Wake her up",
    "menu.hide": "Hide the pet",
    "settings.intro": "A night-sky girl who lives in the DSH interface. Drag her to move her; right-click to interact. On a keyboard, use Alt plus an arrow key to nudge her position.",
    "settings.desktop": "Desktop mode",
    "settings.desktopHint": "On by default: shows only the transparent, always-on-top pet outside DSH and hides the in-page pet. Turn it off to use the in-page pet. After changing size or animation settings, toggle desktop mode off and on to apply them.",
    "settings.desktopRunning": "Desktop mode is on \xB7 window running",
    "settings.desktopStopped": "Desktop mode is off \xB7 using the in-page pet",
    "settings.desktopUnsupported": "No usable Electron runtime was found, so the in-page pet is shown instead.",
    "settings.desktopFailed": "The desktop window failed to start, so the in-page pet is shown instead.",
    "settings.desktopStarting": "The desktop window is not running; starting it now, with the in-page pet as fallback.",
    "settings.visibility": "Show the pet",
    "settings.visibilityHint": "Controls visibility in both modes: when desktop mode is on it shows or hides the desktop window; when off it shows or hides the DSH page pet.",
    "settings.size": "Size",
    "settings.idle": "Change pose slowly while idle",
    "settings.idleEvery": "Pose interval",
    "settings.workEvery": "Working pose interval",
    "settings.workHint": "Limits automatic changes between thinking and tool poses. Completion, failure and confirmation requests are still shown immediately. In desktop mode, turn it off, wait for the window to close, then turn it on again.",
    "settings.idleHint": "While the session is idle and she is not doing a little activity, rotates through all 35 poses in random order without repeats in each cycle.",
    "settings.fidget": "Little activities while idle",
    "settings.fidgetEvery": "Activity interval",
    "settings.fidgetHint": "Adjusts her hat, counts stars, or gives a little twirl.",
    "settings.bubbles": "Show speech bubbles",
    "settings.reduceMotion": "Reduce motion",
    "settings.reduceMotionHint": "Turns off fades, floating, and menu animations, and pauses automatic pose rotation and little activities.",
    "settings.oldPoseOpacity": "Old pose fade-out end",
    "settings.oldPoseOpacityHint": "0% fades the old pose out completely. Higher values keep more of the previous pose and reduce page text showing through during the swap.",
    "settings.reset": "Reset to defaults",
    "settings.resetHint": "Also returns her to the default position.",
    "settings.note": "Settings are saved automatically on this device.",
    "poseError": "This pose could not be loaded.",
    "hiddenNotice": "The pet is hidden.",
    "restore": "Show again",
    "unit.px": "px",
    "unit.sec": "s",
    "line.greet.1": "Let's watch the stars together tonight.",
    "line.greet.2": "You're here! Drag me to move, or right-click me for the menu.",
    "line.idle.1": "The stars are quiet tonight.",
    "line.idle.2": "I'll stay with you a little longer.",
    "line.idle.3": "Shall we count the stars?",
    "line.thinking.1": "Let me think\u2026",
    "line.thinking.2": "Hmm, let me sort out my thoughts.",
    "line.tool.1": "I'm working on this\u2014one moment.",
    "line.tool.2": "Almost done with this little task.",
    "line.waiting.1": "This step needs your OK.",
    "line.waiting.2": "I'm waiting right here for you.",
    "line.asking.1": "I have a little question for you.",
    "line.asking.2": "I'd love to hear your answer.",
    "line.done.1": "All done!",
    "line.done.2": "That round is complete.",
    "line.failed.1": "It's okay. Let's try again.",
    "line.failed.2": "That didn't work. Let's take a breath first.",
    "line.pat.1": "Hehe, a head pat feels nice.",
    "line.pat.2": "You're going to mess up my hat.",
    "line.click.1": "Hmm? I'm listening.",
    "line.click.2": "You found me.",
    "line.sleep.1": "Goodnight, sweet dreams.",
    "line.sleep.2": "I'll close my eyes for a bit.",
    "line.wake.1": "I'm awake.",
    "line.wake.2": "Mm\u2026 good morning."
  };
  var LINE_INTENTS = {
    greet: 2,
    idle: 3,
    thinking: 2,
    tool: 2,
    waiting: 2,
    asking: 2,
    done: 2,
    failed: 2,
    pat: 2,
    click: 2,
    sleep: 2,
    wake: 2
  };

  // src/desktop-layout.js
  var DESKTOP_PAD_TOP = 72;

  // src/mask.js
  function alphaRuns(pixels, columns, rows, threshold = 24) {
    const rectangles = [];
    let previousRow = [];
    for (let y = 0; y < rows; y += 1) {
      const spans = [];
      let start2 = -1;
      for (let x = 0; x <= columns; x += 1) {
        const alpha = x < columns ? pixels[(y * columns + x) * 4 + 3] : 0;
        if (alpha >= threshold && start2 === -1) start2 = x;
        else if (alpha < threshold && start2 !== -1) {
          spans.push({
            x0: Math.max(0, start2 - 1),
            x1: Math.min(columns, x + 1)
          });
          start2 = -1;
        }
      }
      const currentRow = [];
      const rowStart = y / rows;
      const rowEnd = (y + 1) / rows;
      for (const span of spans) {
        const matching = previousRow.find(
          (rect) => Math.round(rect.x0 * columns) === span.x0 && Math.round(rect.x1 * columns) === span.x1 && rect.y1 === rowStart
        );
        if (matching !== void 0) {
          matching.y1 = rowEnd;
          currentRow.push(matching);
        } else {
          const rect = {
            x0: span.x0 / columns,
            y0: rowStart,
            x1: span.x1 / columns,
            y1: rowEnd
          };
          rectangles.push(rect);
          currentRow.push(rect);
        }
      }
      previousRow = currentRow;
    }
    return rectangles;
  }
  function fallbackMask(bbox, width, height) {
    const [x0, y0, x1, y1] = bbox;
    return [{
      x0: x0 / width,
      y0: y0 / height,
      x1: x1 / width,
      y1: y1 / height
    }];
  }
  function runsToPath(runs, width, height) {
    const number = (value) => Math.round(value * 100) / 100;
    return runs.map((rect) => {
      const x0 = number(rect.x0 * width);
      const y0 = number(rect.y0 * height);
      const x1 = number(rect.x1 * width);
      const y1 = number(rect.y1 * height);
      return `M${x0} ${y0}H${x1}V${y1}H${x0}Z`;
    }).join("");
  }

  // src/scheduler.js
  function pickPose(group, options = {}) {
    if (!Array.isArray(group) || group.length === 0) return void 0;
    const weights = options.weights ?? {};
    const avoid = options.avoid;
    const random = typeof options.random === "function" ? options.random : Math.random;
    let candidates = group;
    if (avoid !== void 0 && group.length > 1) {
      const without = group.filter((id) => id !== avoid);
      if (without.length > 0) candidates = without;
    }
    const weightOf = (id) => {
      const value = Number(weights[id]);
      return Number.isFinite(value) && value > 0 ? value : 1;
    };
    const total = candidates.reduce((sum, id) => sum + weightOf(id), 0);
    let roll = Math.min(Math.max(Number(random()) || 0, 0), 0.999999999999);
    roll *= total;
    for (const id of candidates) {
      roll -= weightOf(id);
      if (roll < 0) return id;
    }
    return candidates[candidates.length - 1];
  }
  function poseForGroup(manifest2, groupName, options = {}) {
    const group = manifest2?.groups?.[groupName];
    return pickPose(group, {
      weights: manifest2?.weights?.[groupName] ?? {},
      avoid: options.avoid,
      random: options.random
    });
  }
  function createIdlePosePicker(random = Math.random) {
    let group;
    let remaining = [];
    return (manifest2, avoid) => {
      const next = manifest2?.groups?.idle;
      if (next !== group) {
        group = next;
        remaining = [];
      }
      if (!group?.length) return void 0;
      if (remaining.length === 1 && remaining[0] === avoid) remaining = [];
      if (remaining.length === 0) remaining = [...group];
      const id = pickPose(remaining, { avoid, random });
      remaining = remaining.filter((member) => member !== id);
      return id;
    };
  }
  function groupForPhase(manifest2, phase) {
    return manifest2?.phases?.[phase] ?? "idle";
  }

  // src/phase-pacer.js
  var phases = /* @__PURE__ */ new Set(["idle", "thinking", "tool", "waiting", "asking", "done", "failed"]);
  var working = (phase) => phase === "thinking" || phase === "tool";
  var systemClock = { now: () => Date.now(), set: (fn, ms) => setTimeout(fn, ms), clear: (id) => clearTimeout(id) };
  function createPhasePacer(show, intervalMs, clock = systemClock) {
    let displayed = "idle";
    let latest = displayed;
    let shownAt = clock.now();
    let timer;
    const cancel = () => {
      if (timer !== void 0) clock.clear(timer);
      timer = void 0;
    };
    const flush = () => {
      cancel();
      if (latest === displayed) return;
      if (working(displayed) && working(latest)) {
        const delay = intervalMs() - (clock.now() - shownAt);
        if (delay > 0) {
          timer = clock.set(flush, delay);
          return;
        }
      }
      displayed = latest;
      shownAt = clock.now();
      show(displayed);
    };
    return {
      update(phase) {
        if (!phases.has(phase)) return;
        latest = phase;
        flush();
      },
      refresh: flush,
      markShown(phase) {
        if (phase !== displayed || !working(phase)) return;
        shownAt = clock.now();
        flush();
      },
      dispose: cancel
    };
  }

  // src/settings.js
  var SETTINGS_LIMITS = Object.freeze({
    size: { min: 200, max: 520 },
    idleEverySec: { min: 8, max: 120 },
    workEverySec: { min: 5, max: 60 },
    fidgetEverySec: { min: 15, max: 240 },
    oldPoseOpacity: { min: 0, max: 100 }
  });
  var DEFAULT_SETTINGS = Object.freeze({
    version: 1,
    desktopMode: true,
    visible: true,
    size: 300,
    x: null,
    y: null,
    idleRotation: true,
    idleEverySec: 22,
    workEverySec: 12,
    fidgetEnabled: true,
    fidgetEverySec: 42,
    bubbles: true,
    reduceMotion: false,
    oldPoseOpacity: 20
  });
  var boolKeys = ["desktopMode", "visible", "idleRotation", "fidgetEnabled", "bubbles", "reduceMotion"];
  var numberKeys = ["size", "idleEverySec", "workEverySec", "fidgetEverySec", "oldPoseOpacity"];
  function clamp(value, min, max) {
    return Math.min(max, Math.max(min, value));
  }
  function sanitizeSettings(input) {
    const source = input !== null && typeof input === "object" ? input : {};
    const result = { ...DEFAULT_SETTINGS };
    for (const key of boolKeys) {
      if (typeof source[key] === "boolean") result[key] = source[key];
    }
    for (const key of numberKeys) {
      const value = Number(source[key]);
      if (Number.isFinite(value)) {
        const limit = SETTINGS_LIMITS[key];
        result[key] = Math.round(clamp(value, limit.min, limit.max) * 100) / 100;
      }
    }
    for (const key of ["x", "y"]) {
      const value = source[key];
      if (value === null || value === void 0) result[key] = null;
      else if (Number.isFinite(Number(value))) result[key] = Math.round(Number(value));
    }
    return result;
  }

  // src/styles.js
  var CSS = `
.nsp-root {
  position: fixed;
  inset: 0;
  z-index: 40;
  pointer-events: none;
  color: var(--dsw-alias-label-primary, #1f2430);
  font-family: inherit;
  -webkit-font-smoothing: antialiased;
}
.nsp-pet {
  position: absolute;
  pointer-events: none;
  touch-action: none;
}
.nsp-motion {
  position: absolute;
  inset: 0;
  animation: nsp-float 5.6s ease-in-out infinite;
  will-change: transform;
}
.nsp-pose {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: contain;
  pointer-events: none;
  user-select: none;
  -webkit-user-drag: none;
  will-change: opacity;
}
/* The incoming pose comes up faster than the old one leaves. This keeps the
   combined coverage high mid-swap without losing the old pose's fade-out. */
.nsp-pose-in { animation: nsp-pose-in .24s ease-out both; }
.nsp-pose-out { animation: nsp-pose-out .24s ease-in both; }
.nsp-hit {
  position: absolute;
  inset: 0;
  background: transparent;
  border: 0;
  padding: 0;
  margin: 0;
  cursor: grab;
  outline: none;
  -webkit-tap-highlight-color: transparent;
  touch-action: none;
}
.nsp-pet.is-dragging .nsp-hit,
.nsp-hit:active { cursor: grabbing; }
.nsp-focus-ring {
  position: absolute;
  inset: 7%;
  border: 2px solid var(--dsw-alias-brand-primary, #7d91ff);
  border-radius: 32px;
  opacity: 0;
  pointer-events: none;
}
.nsp-hit:focus-visible + .nsp-focus-ring { opacity: .9; }
.nsp-sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
}
.nsp-bubble {
  position: absolute;
  max-width: min(260px, 70vw);
  width: max-content;
  padding: 7px 12px;
  border: 1px solid var(--dsw-alias-border-l2, rgba(120, 130, 160, .28));
  border-radius: 14px;
  background: var(--dsw-alias-bg-overlay, #ffffff);
  color: var(--dsw-alias-label-primary, #1f2430);
  box-shadow: 0 5px 18px rgba(24, 32, 64, .14);
  font-size: 13px;
  line-height: 1.5;
  text-align: center;
  white-space: normal;
  overflow-wrap: anywhere;
  pointer-events: none;
  animation: nsp-bubble-in .18s ease both;
}
.nsp-bubble::after {
  content: "";
  position: absolute;
  left: 50%;
  bottom: -5px;
  width: 9px;
  height: 9px;
  margin-left: -5px;
  border-right: 1px solid var(--dsw-alias-border-l2, rgba(120, 130, 160, .28));
  border-bottom: 1px solid var(--dsw-alias-border-l2, rgba(120, 130, 160, .28));
  background: var(--dsw-alias-bg-overlay, #ffffff);
  transform: rotate(45deg);
}
.nsp-menu {
  position: fixed;
  z-index: 12;
  min-width: 184px;
  max-width: min(240px, calc(100vw - 16px));
  padding: 6px;
  border: 1px solid var(--dsw-alias-border-l2, rgba(120, 130, 160, .3));
  border-radius: 12px;
  background: var(--dsw-alias-bg-overlay, #ffffff);
  color: var(--dsw-alias-label-primary, #1f2430);
  box-shadow: 0 10px 30px rgba(24, 32, 64, .2);
  pointer-events: auto;
  outline: none;
  animation: nsp-menu-in .12s ease both;
}
.nsp-menu button {
  display: block;
  width: 100%;
  padding: 8px 10px;
  border: 0;
  border-radius: 8px;
  background: transparent;
  color: inherit;
  font: inherit;
  font-size: 13px;
  line-height: 1.4;
  text-align: left;
  cursor: pointer;
}
.nsp-menu button:hover,
.nsp-menu button:focus-visible {
  background: var(--dsw-alias-interactive-bg-hover, rgba(127, 145, 200, .14));
  outline: none;
}
.nsp-notice {
  position: fixed;
  right: 24px;
  bottom: 24px;
  display: flex;
  align-items: center;
  gap: 10px;
  max-width: min(320px, calc(100vw - 32px));
  padding: 9px 14px;
  border: 1px solid var(--dsw-alias-border-l2, rgba(120, 130, 160, .28));
  border-radius: 12px;
  background: var(--dsw-alias-bg-overlay, #ffffff);
  color: var(--dsw-alias-label-primary, #1f2430);
  box-shadow: 0 5px 18px rgba(24, 32, 64, .12);
  font: inherit;
  font-size: 13px;
  pointer-events: auto;
}
.nsp-notice button {
  border: 1px solid var(--dsw-alias-border-l2, rgba(120, 130, 160, .28));
  border-radius: 7px;
  padding: 3px 9px;
  background: var(--dsw-alias-button-elevated-fill, transparent);
  color: inherit;
  font: inherit;
  cursor: pointer;
}
.nsp-notice button:hover {
  background: var(--dsw-alias-interactive-bg-hover, rgba(127, 145, 200, .14));
}
.nsp-notice button:focus-visible {
  outline: 2px solid var(--dsw-alias-brand-primary, #7d91ff);
  outline-offset: 2px;
}
.nsp-reduced .nsp-motion,
.nsp-reduced .nsp-pose-in,
.nsp-reduced .nsp-pose-out,
.nsp-reduced .nsp-bubble,
.nsp-reduced .nsp-menu { animation: none !important; }
.nsp-reduced .nsp-pose-out { display: none; }
.nsp-settings {
  display: grid;
  gap: 12px;
  max-width: 720px;
  color: var(--dsw-alias-label-primary, #1f2430);
  font-size: 14px;
  line-height: 1.5;
}
.nsp-settings-card {
  padding: 4px 16px;
  border: 1px solid var(--dsw-alias-border-l1, rgba(120, 130, 160, .22));
  border-radius: 12px;
  background: var(--dsw-alias-bg-layer-1, transparent);
}
.nsp-settings-intro {
  margin: 0;
  padding: 12px 0;
  color: var(--dsw-alias-label-secondary, #5d6475);
}
.nsp-settings-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20px;
  padding: 12px 0;
}
.nsp-settings-row + .nsp-settings-row {
  border-top: 1px solid var(--dsw-alias-border-l1, rgba(120, 130, 160, .22));
}
.nsp-settings-copy {
  display: grid;
  gap: 2px;
  min-width: 0;
}
.nsp-settings-label {
  font-weight: 500;
  color: var(--dsw-alias-label-primary, #1f2430);
}
.nsp-settings-hint {
  color: var(--dsw-alias-label-secondary, #5d6475);
  font-size: 12px;
  line-height: 1.45;
}
.nsp-settings-control {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 10px;
  flex: 0 0 auto;
}
.nsp-settings-value {
  min-width: 54px;
  color: var(--dsw-alias-label-secondary, #5d6475);
  font-variant-numeric: tabular-nums;
  text-align: right;
  white-space: nowrap;
}
.nsp-settings input[type="checkbox"] {
  width: 18px;
  height: 18px;
  margin: 0;
  accent-color: var(--dsw-alias-brand-primary, #667eea);
  cursor: pointer;
}
.nsp-settings input[type="range"] {
  width: 170px;
  max-width: 38vw;
  accent-color: var(--dsw-alias-brand-primary, #667eea);
  cursor: pointer;
}
.nsp-settings input:disabled {
  opacity: .45;
  cursor: default;
}
.nsp-settings input:focus-visible,
.nsp-settings button:focus-visible {
  outline: 2px solid var(--dsw-alias-brand-primary, #7d91ff);
  outline-offset: 2px;
}
.nsp-settings-actions {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 10px 14px;
  padding: 4px 0;
}
.nsp-button {
  padding: 6px 12px;
  border: 1px solid var(--dsw-alias-border-l2, rgba(120, 130, 160, .28));
  border-radius: 8px;
  background: var(--dsw-alias-button-elevated-fill, transparent);
  color: var(--dsw-alias-label-primary, #1f2430);
  font: inherit;
  cursor: pointer;
}
.nsp-button:hover {
  background: var(--dsw-alias-interactive-bg-hover, rgba(127, 145, 200, .14));
}
.nsp-button:disabled {
  opacity: .5;
  cursor: default;
}
.nsp-desktop-status {
  padding: 0 0 12px;
}
.nsp-settings-note {
  margin: 0;
  color: var(--dsw-alias-label-secondary, #5d6475);
  font-size: 12px;
}
@keyframes nsp-float {
  0%, 100% { transform: translateY(0); }
  50% { transform: translateY(-3px); }
}
@keyframes nsp-pose-in {
  from { opacity: 0; }
  to { opacity: 1; }
}
@keyframes nsp-pose-out {
  from { opacity: 1; }
  to { opacity: var(--nsp-fade-end, .2); }
}
@keyframes nsp-bubble-in {
  from { opacity: 0; transform: translate(-50%, calc(-100% - 2px)); }
  to { opacity: 1; transform: translate(-50%, calc(-100% - 8px)); }
}
@keyframes nsp-menu-in {
  from { opacity: 0; transform: translateY(-3px); }
  to { opacity: 1; transform: translateY(0); }
}
@media (prefers-reduced-motion: reduce) {
  .nsp-motion,
  .nsp-pose-in,
  .nsp-pose-out,
  .nsp-bubble,
  .nsp-menu { animation: none !important; }
  .nsp-pose-out { display: none; }
}
@media (max-width: 560px) {
  .nsp-settings-row {
    align-items: flex-start;
    flex-direction: column;
    gap: 6px;
  }
  .nsp-settings-control {
    justify-content: flex-start;
    width: 100%;
  }
  .nsp-settings input[type="range"] {
    flex: 1 1 auto;
    width: auto;
    max-width: none;
  }
}
`;

  // src/desktop.js
  var dict = (navigator.language || "").toLowerCase().startsWith("zh") ? ZH : EN;
  var t = (key) => dict[key] ?? EN[key] ?? key;
  var apiBase = new URL("./", location.href).href;
  var api = (path) => new URL(path, apiBase).href;
  var reducedBySystem = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches ?? false;
  function readConfig() {
    try {
      const value = new URL(location.href).searchParams.get("config");
      return value === null ? { ...DEFAULT_SETTINGS } : sanitizeSettings(JSON.parse(value));
    } catch {
      return { ...DEFAULT_SETTINGS };
    }
  }
  var settings = readConfig();
  var reduceMotion = settings.reduceMotion || reducedBySystem;
  var desktop = window.nightSkyPetDesktop;
  if (!desktop) throw new Error("Night-sky pet desktop bridge is unavailable");
  var stageSize = window.innerWidth;
  var stageTop = DESKTOP_PAD_TOP;
  var root = document.getElementById("root");
  root.className = `nsp-root nsp-desktop${reduceMotion ? " nsp-reduced" : ""}`;
  var style = document.createElement("style");
  style.textContent = CSS;
  document.head.appendChild(style);
  var pet = document.createElement("div");
  pet.className = "nsp-pet";
  pet.style.cssText = `left:0;top:${stageTop}px;width:${stageSize}px;height:${stageSize}px;`;
  var motion = document.createElement("div");
  motion.className = "nsp-motion";
  var hit = document.createElement("div");
  hit.className = "nsp-hit";
  hit.setAttribute("role", "button");
  hit.setAttribute("aria-label", t("pet.label"));
  hit.style.pointerEvents = "none";
  var focusRing = document.createElement("span");
  focusRing.className = "nsp-focus-ring";
  focusRing.setAttribute("aria-hidden", "true");
  var bubble = document.createElement("div");
  bubble.className = "nsp-bubble";
  bubble.setAttribute("role", "status");
  bubble.hidden = true;
  var announcement = document.createElement("span");
  announcement.className = "nsp-sr-only";
  announcement.setAttribute("aria-live", "polite");
  announcement.setAttribute("aria-atomic", "true");
  pet.append(motion, hit, focusRing, announcement, bubble);
  root.append(pet);
  var imageCache = /* @__PURE__ */ new Map();
  var maskCache = /* @__PURE__ */ new Map();
  function imageUrl(pose) {
    return api(`pose/${encodeURIComponent(pose.id)}?v=${pose.sha256.slice(0, 16)}`);
  }
  function loadImage(pose) {
    if (imageCache.has(pose.id)) return imageCache.get(pose.id);
    const promise = new Promise((resolve, reject) => {
      const image = new Image();
      image.decoding = "async";
      image.onload = () => resolve(image);
      image.onerror = () => {
        imageCache.delete(pose.id);
        reject(new Error(`pose image failed: ${pose.id}`));
      };
      image.src = imageUrl(pose);
    });
    imageCache.set(pose.id, promise);
    return promise;
  }
  function computeMask(pose, image) {
    if (maskCache.has(pose.id)) return maskCache.get(pose.id);
    const promise = Promise.resolve().then(() => {
      const columns = 64;
      const rows = 64;
      const canvas = document.createElement("canvas");
      canvas.width = columns;
      canvas.height = rows;
      const context = canvas.getContext("2d", { willReadFrequently: true });
      if (!context) throw new Error("2d context unavailable");
      context.clearRect(0, 0, columns, rows);
      context.drawImage(image, 0, 0, columns, rows);
      const runs = alphaRuns(context.getImageData(0, 0, columns, rows).data, columns, rows);
      return runs.length > 0 ? runs : fallbackMask(pose.alphaBBox, pose.width, pose.height);
    });
    maskCache.set(pose.id, promise);
    return promise;
  }
  function poseTitle(pose) {
    return dict === ZH ? pose.title.zh : pose.title.en;
  }
  function lineFor(intent) {
    const count = LINE_INTENTS[intent];
    if (!count) return "";
    return t(`line.${intent}.${1 + Math.floor(Math.random() * count)}`);
  }
  var manifest;
  var pickIdlePose = createIdlePosePicker();
  var poseById = /* @__PURE__ */ new Map();
  var currentId = null;
  var currentPose = null;
  var currentMask = null;
  var displayGroup = "greet";
  var hostPhase = "idle";
  var phasePacer = createPhasePacer(onHostPhase, () => settings.workEverySec * 1e3);
  var reactionActive = true;
  var manualSleep = false;
  var reactionTimer = null;
  var bubbleTimer = null;
  var pointerState = null;
  var pointerOnPet = false;
  var switchSequence = 0;
  var nextIdleAt = 0;
  var nextFidgetAt = 0;
  var bubbleShownAt = 0;
  function pointerInMask(x, y) {
    if (!currentMask) return false;
    const nx = x / stageSize;
    const ny = (y - stageTop) / stageSize;
    if (nx < 0 || nx > 1 || ny < 0 || ny > 1) return false;
    return currentMask.some((rect) => nx >= rect.x0 && nx <= rect.x1 && ny >= rect.y0 && ny <= rect.y1);
  }
  function refreshHover(x, y) {
    if (pointerState !== null) return;
    const hit2 = pointerInMask(x, y);
    if (hit2 === pointerOnPet) return;
    pointerOnPet = hit2;
    desktop.setIgnore(!hit2);
  }
  async function syncHoverFromCursor() {
    if (pointerState !== null) return;
    try {
      const point = await desktop.cursorInWindow();
      if (point) refreshHover(point.x, point.y);
    } catch {
    }
  }
  function placeBubble() {
    if (!currentPose || bubble.hidden) return;
    const bbox = currentPose.alphaBBox;
    bubble.style.left = `${(bbox[0] + bbox[2]) / 2 / currentPose.width * stageSize}px`;
    bubble.style.top = `${bbox[1] / currentPose.height * stageSize}px`;
    bubble.style.transform = "translate(-50%, calc(-100% - 8px))";
  }
  function showBubble(intent) {
    if (!settings.bubbles) return;
    const text = lineFor(intent);
    if (text === "") return;
    bubble.textContent = text;
    bubble.hidden = false;
    bubbleShownAt = Date.now();
    placeBubble();
    if (bubbleTimer !== null) clearTimeout(bubbleTimer);
    bubbleTimer = window.setTimeout(() => {
      bubbleTimer = null;
      bubble.hidden = true;
    }, 4200);
  }
  function announcePose() {
    announcement.textContent = currentPose ? poseTitle(currentPose) : "";
  }
  function removeOldLayers(keep) {
    for (const node of [...motion.children]) {
      if (node !== keep) node.remove();
    }
  }
  async function selectPose(id, options = {}) {
    if (!manifest || id === void 0 || id === currentId) return;
    const pose = poseById.get(id);
    if (!pose) return;
    const sequence = ++switchSequence;
    let image;
    try {
      image = await loadImage(pose);
    } catch {
      showBubble("failed");
      return;
    }
    if (sequence !== switchSequence) return;
    const oldImage = motion.lastElementChild instanceof HTMLImageElement ? motion.lastElementChild : null;
    const oldId = currentId;
    currentId = id;
    currentPose = pose;
    currentMask = null;
    hit.style.pointerEvents = "none";
    if (pointerState === null) {
      pointerOnPet = false;
      desktop.setIgnore(true);
    }
    const nextImage = document.createElement("img");
    nextImage.className = "nsp-pose";
    nextImage.src = imageUrl(pose);
    nextImage.alt = poseTitle(pose);
    nextImage.draggable = false;
    if (oldImage && oldId !== null && !reduceMotion && options.animate !== false) {
      removeOldLayers(oldImage);
      oldImage.className = "nsp-pose nsp-pose-out";
      oldImage.style.setProperty("--nsp-fade-end", String(settings.oldPoseOpacity / 100));
      nextImage.classList.add("nsp-pose-in");
      motion.append(nextImage);
      window.setTimeout(() => oldImage.remove(), 280);
    } else {
      removeOldLayers(null);
      oldImage?.remove();
      motion.append(nextImage);
    }
    announcePose();
    placeBubble();
    try {
      const runs = await computeMask(pose, image);
      if (sequence !== switchSequence) return;
      currentMask = runs;
      hit.style.clipPath = `path("${runsToPath(runs, stageSize, stageSize)}")`;
      hit.style.webkitClipPath = hit.style.clipPath;
      hit.style.pointerEvents = "auto";
      await syncHoverFromCursor();
    } catch {
      hit.style.pointerEvents = "none";
    }
  }
  function applyGroup(groupName, options = {}) {
    if (!manifest) return;
    const avoid = options.avoid === false ? void 0 : currentId;
    const id = groupName === "idle" ? pickIdlePose(manifest, avoid) : poseForGroup(manifest, groupName, { avoid });
    if (id === void 0) return;
    displayGroup = groupName;
    void selectPose(id);
  }
  function currentBaseGroup() {
    return manualSleep ? "sleep" : groupForPhase(manifest, hostPhase);
  }
  function applyBase() {
    if (!manifest || reactionActive) return;
    applyGroup(currentBaseGroup());
    if (!manualSleep) phasePacer.markShown(hostPhase);
  }
  function clearReaction() {
    if (reactionTimer !== null) {
      clearTimeout(reactionTimer);
      reactionTimer = null;
    }
  }
  function beginReaction(groupName, duration, lineIntent = null) {
    clearReaction();
    reactionActive = true;
    displayGroup = groupName;
    if (manifest) {
      const id = poseForGroup(manifest, groupName, { avoid: currentId });
      if (id !== void 0) void selectPose(id);
    }
    if (lineIntent !== null) showBubble(lineIntent);
    reactionTimer = window.setTimeout(() => {
      reactionTimer = null;
      reactionActive = false;
      if (manualSleep) {
        displayGroup = "sleep";
        if (manifest) {
          const id = poseForGroup(manifest, "sleep", { avoid: currentId });
          if (id !== void 0) void selectPose(id);
        }
      } else {
        applyBase();
      }
      schedulePassive();
    }, duration);
  }
  function pickAnother() {
    if (!manifest) return;
    if (reactionActive) {
      clearReaction();
      reactionActive = false;
      applyBase();
      schedulePassive();
      return;
    }
    applyGroup(currentBaseGroup(), { avoid: true });
    schedulePassive();
  }
  function toggleSleep() {
    if (!manifest) return;
    if (manualSleep) {
      manualSleep = false;
      beginReaction("wake", 1800, "wake");
    } else {
      clearReaction();
      reactionActive = false;
      manualSleep = true;
      displayGroup = "sleep";
      const id = poseForGroup(manifest, "sleep", { avoid: currentId });
      if (id !== void 0) void selectPose(id);
      showBubble("sleep");
      schedulePassive();
    }
  }
  function schedulePassive() {
    nextIdleAt = 0;
    nextFidgetAt = 0;
  }
  function passiveTick() {
    if (!manifest || reduceMotion || reactionActive || pointerState !== null) {
      nextIdleAt = 0;
      nextFidgetAt = 0;
      return;
    }
    const now = Date.now();
    if (manualSleep) {
      nextFidgetAt = 0;
      if (!settings.idleRotation) {
        nextIdleAt = 0;
        return;
      }
      if (nextIdleAt === 0) {
        nextIdleAt = now + settings.idleEverySec * 1400 * (0.8 + Math.random() * 0.4);
        return;
      }
      if (now >= nextIdleAt) {
        const id = poseForGroup(manifest, "sleep", { avoid: currentId });
        if (id !== void 0) void selectPose(id);
        nextIdleAt = 0;
      }
      return;
    }
    if (hostPhase !== "idle" || displayGroup !== "idle") {
      nextIdleAt = 0;
      nextFidgetAt = 0;
      return;
    }
    if (nextIdleAt === 0) nextIdleAt = now + settings.idleEverySec * 1e3 * (0.8 + Math.random() * 0.4);
    if (nextFidgetAt === 0) nextFidgetAt = now + settings.fidgetEverySec * 1e3 * (0.75 + Math.random() * 0.5);
    if (settings.idleRotation && now >= nextIdleAt) {
      const id = pickIdlePose(manifest, currentId);
      if (id !== void 0) void selectPose(id);
      nextIdleAt = 0;
      return;
    }
    if (settings.fidgetEnabled && now >= nextFidgetAt) {
      beginReaction("fidget", 5200);
      nextFidgetAt = 0;
    }
  }
  function onHostPhase(phase) {
    if (phase === hostPhase) return;
    hostPhase = phase;
    if (!manualSleep && !reactionActive) applyBase();
    if (LINE_INTENTS[phase]) showBubble(phase);
    schedulePassive();
  }
  async function openMenu() {
    const items = [
      { id: "pick", label: t("menu.pick") },
      { id: "pat", label: t("menu.pat") },
      { id: "sleep", label: manualSleep ? t("menu.wake") : t("menu.sleep") }
    ];
    const action = await desktop.showMenu(items);
    pointerOnPet = false;
    await syncHoverFromCursor();
    if (!action) return;
    if (action === "pick") pickAnother();
    else if (action === "pat") beginReaction("pat", 2200, "pat");
    else if (action === "sleep") toggleSleep();
  }
  hit.addEventListener("pointerdown", (event) => {
    if (event.button !== 0) return;
    event.preventDefault();
    pointerOnPet = true;
    try {
      hit.setPointerCapture(event.pointerId);
    } catch {
    }
    pointerState = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      screenX: event.screenX,
      screenY: event.screenY,
      moved: false
    };
    desktop.dragStart();
  });
  hit.addEventListener("pointermove", (event) => {
    if (pointerState === null || pointerState.pointerId !== event.pointerId) return;
    if (Math.hypot(event.screenX - pointerState.screenX, event.screenY - pointerState.screenY) > 3) {
      pointerState.moved = true;
    }
  });
  function finishPointer(event, cancelled) {
    if (pointerState === null || pointerState.pointerId !== event.pointerId) return;
    const moved = pointerState.moved;
    pointerState = null;
    desktop.dragEnd();
    if (event.pointerId !== void 0) {
      try {
        hit.releasePointerCapture(event.pointerId);
      } catch {
      }
    }
    if (!cancelled && !moved) beginReaction("click", 2e3, "click");
    void syncHoverFromCursor();
  }
  hit.addEventListener("pointerup", (event) => finishPointer(event, false));
  hit.addEventListener("pointercancel", (event) => finishPointer(event, true));
  hit.addEventListener("contextmenu", (event) => {
    event.preventDefault();
    if (pointerState !== null) return;
    void openMenu();
  });
  window.addEventListener("contextmenu", (event) => event.preventDefault());
  window.addEventListener("mousemove", (event) => {
    if (pointerState === null) refreshHover(event.clientX, event.clientY);
  });
  window.addEventListener("mouseleave", () => {
    if (pointerState === null) refreshHover(-1, -1);
  });
  desktop.onDragMoved(() => {
    if (pointerState !== null) pointerState.moved = true;
  });
  async function loadManifest() {
    for (; ; ) {
      try {
        const response = await fetch(api("manifest"), { cache: "no-store" });
        if (!response.ok) throw new Error(`manifest HTTP ${response.status}`);
        const value = await response.json();
        if (value && Array.isArray(value.poses) && value.poses.length > 0) return value;
      } catch {
      }
      await new Promise((resolve) => setTimeout(resolve, 1200));
    }
  }
  async function start() {
    manifest = await loadManifest();
    poseById = new Map(manifest.poses.map((pose) => [pose.id, pose]));
    const greetId = poseForGroup(manifest, "greet") ?? manifest.defaultPose;
    await selectPose(greetId, { animate: false });
    showBubble("greet");
    reactionTimer = window.setTimeout(() => {
      reactionTimer = null;
      reactionActive = false;
      applyBase();
      schedulePassive();
    }, 3600);
    try {
      const source = new EventSource(api("events"));
      window.addEventListener("pagehide", () => {
        source.close();
        phasePacer.dispose();
      }, { once: true });
      source.onmessage = (event) => {
        try {
          const payload = JSON.parse(event.data);
          if (typeof payload?.phase === "string") phasePacer.update(payload.phase);
        } catch {
        }
      };
    } catch {
    }
    window.setInterval(passiveTick, 500);
    void syncHoverFromCursor();
  }
  window.__nightSkyPetDesktopState = () => ({
    pose: currentId,
    group: displayGroup,
    phase: hostPhase,
    reactionActive,
    sleep: manualSleep,
    maskRuns: currentMask === null ? 0 : currentMask.length,
    hitReady: currentMask !== null,
    pointerOnPet,
    width: window.innerWidth,
    height: window.innerHeight,
    padTop: stageTop
  });
  void start().catch((error) => {
    console.error(`[night-sky-pet] desktop renderer failed: ${String(error)}`);
    bubble.hidden = false;
    bubble.textContent = t("loadError");
  });
})();
