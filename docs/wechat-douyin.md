# 微信 / 抖音接入与发布说明

本项目是 **纯前端 H5 游戏**，没有任何后端依赖。  
最短上线路径：把整个目录部署到 HTTPS 静态站点 → 把链接放进微信公众号菜单 / 抖音分享页 / 自有 App WebView。

> 如果你要上架「微信小游戏」或「抖音小游戏」，需要把 DOM HUD 改为 Canvas 渲染并接入平台运行时，见第 5 节。

---

## 1. 三种接入方式

| 方式 | 工作量 | 体验 | 适合 |
|---|---|---|---|
| **A. H5 链接**（推荐先做） | 极低，部署静态文件即可 | 微信/抖音内置浏览器直接打开，支持触摸、竖屏 | 快速验证、投放、私域分享 |
| **B. 公众号 / 抖音分享页** | 低，加分享文案与落地页 | H5 + 平台分享卡片 | 拉新、活动页 |
| **C. 小游戏运行时** | 高，需要 Canvas-only UI + 平台 API | 原生小游戏入口、买量、排行榜 | 正式上架、规模化 |

---

## 2. H5 部署清单

### 2.1 必须

- **HTTPS**：微信/抖音 WebView 对非 HTTPS 页面限制较多。
- **移动端 viewport**：已在 `index.html` 配好 `viewport-fit=cover`、禁止缩放。
- **安全区**：CSS 已使用 `env(safe-area-inset-*)`，适配刘海屏 / 底部手势条。
- **音频解锁**：首次触摸后才会启动 WebAudio（浏览器自动播放策略）。代码已在全局 `pointerdown` 中处理。
- **竖屏**：游戏为竖屏战术视角；横屏手机会显示旋转提示（`body.landscape-phone`）。
- **文件路径**：`index.html` 与 `assets/`、`js/`、`css/` 保持相对路径。
- **缓存**：发布时给 `index.html` 里的 `?v=` 与 `assets.js` 的 `V` 同步递增，避免用户拿到旧的 JS/图集。

### 2.2 建议

- 静态资源开 gzip / brotli；图片已压到 WebP，整包约 2–3 MB。
- CDN 加速，首屏 `index.html` 不缓存或短缓存。
- 加 404 回退到 `index.html`（如果使用前端路由；本项目没有路由，可忽略）。
- 在 `server.js` 外再套一层 Nginx/CDN 时，确保 `.webp` 的 MIME 为 `image/webp`。

### 2.3 本地验证

```bash
npm start          # http://localhost:8080
```

手机同一局域网访问 `http://你的电脑IP:8080` 可测试触摸；正式分享必须 HTTPS。

---

## 3. 微信接入

### 3.1 作为 H5 链接

1. 部署到 HTTPS 域名（需在公众号后台配置 **JS 接口安全域名** / **业务域名**）。
2. 公众号自定义菜单添加「开始游戏」→ 跳转游戏 URL。
3. 分享卡片需要 JS-SDK 签名；没有签名时，游戏内分享会退化为「复制战报」。
4. 微信 WebView 中 `navigator.share` 通常不可用，代码会自动走剪贴板兜底。

### 3.2 分享签名（可选，但推荐）

前端在页面加载后请求你的签名接口：

```js
// 示例：需要后端用公众号 AppID/AppSecret 获取 access_token + jsapi_ticket
const { appId, timestamp, nonceStr, signature } = await fetch('/api/wx-sign?url=' + encodeURIComponent(location.href.split('#')[0])).then(r => r.json());
wx.config({
  debug: false,
  appId, timestamp, nonceStr, signature,
  jsApiList: ['updateAppMessageShareData', 'updateTimelineShareData'],
});
wx.ready(() => {
  wx.updateAppMessageShareData({
    title: '星穹防线 · 能源共振塔防',
    desc: '用连线塔阵与机动指挥官守住星穹核心',
    link: location.href.split('?')[0],
    imgUrl: location.origin + '/assets/share-cover.jpg',
  });
  wx.updateTimelineShareData({ title: '星穹防线 · 来挑战我的防线', link: location.href.split('?')[0] });
});
```

> 签名 URL 必须是当前页面去掉 `#` 的完整 URL，且域名与公众号后台一致。  
> 需要一个分享封面图（建议 500×400 JPG）；项目当前未内置，可自行放到 `assets/share-cover.jpg`。

### 3.3 微信内注意事项

- **音频**：必须在用户触摸后初始化；iOS 静音键会影响 WebAudio 输出。
- **全屏**：微信不支持真正的全屏 API，建议使用 `viewport-fit=cover` + 隐藏滚动。
- **缓存**：微信 X5 缓存较激进，发布时务必递增 `?v=`。
- **支付 / 广告**：本项目未接入；需要时使用微信 JSAPI / 小游戏激励视频。

---

## 4. 抖音接入

### 4.1 作为 H5 链接

- 抖音内置浏览器可以直接打开 H5；布局、触摸、音频逻辑与微信一致。
- 普通 H5 无法直接调用抖音分享 SDK。`AB.Platform.share()` 会优先尝试宿主注入的 `tt.shareAppMessage`，否则复制战报。
- 若要分享卡片，需要在抖音开放平台创建应用/落地页，或走小游戏运行时。

### 4.2 抖音小游戏（正式上架）

抖音小游戏不是浏览器环境，**没有 DOM / CSS**。当前项目的 HUD、按钮、弹窗全部是 DOM，因此不能直接 `require` 进小游戏。迁移步骤：

1. **UI Canvas 化**
   - 把 `ui.js` 的 HUD（顶栏、波次条、塔栏、选中面板、结算弹窗）改为 Canvas 绘制 + 命中测试。
   - 或者保留 HUD 作为一张预渲染的 Canvas UI 层，用 `drawImage` 绘制。
2. **平台 API 适配**
   - 音频：`wx.createInnerAudioContext()` / `tt.createInnerAudioContext()`，或继续用 WebAudio（小游戏支持情况随版本变化，需实测）。
   - 存储：`wx.setStorageSync` / `tt.setStorageSync` 替换 `localStorage`。
   - 震动：`wx.vibrateShort` / `tt.vibrateShort`（`platform.js` 已做能力检测）。
   - 分享：`tt.shareAppMessage`（`platform.js` 已做能力检测）。
   - 生命周期：`tt.onShow` / `tt.onHide` 替代 `visibilitychange`。
3. **入口文件**
   - `game.js` + `game.json` + `project.config.json`（抖音开发者工具）。
   - 资源需要打包进小游戏包；大图建议放 CDN + `tt.downloadFile`，或使用子包。
4. **渲染**
   - `canvas.getContext('2d')` 可用；把 `main.js` 的 `requestAnimationFrame` 循环搬过去即可。
   - 触摸事件改为 `tt.onTouchStart/Move/End`，坐标需要按 `canvas.width / 屏幕宽` 换算。
5. **合规**
   - 版号 / 类目 / 实名 / 防沉迷按平台要求办理；塔防通常属于「策略」类。
   - 首包体积、隐私政策、用户协议、适龄提示。

> 一句话：**H5 版本可以直接跑在抖音/微信 WebView；小游戏版本是一次 UI 层重写，不是改个配置就能上架。** 本项目已经把游戏逻辑与渲染分离，迁移成本主要在 HUD。

---

## 5. 平台适配层

`js/platform.js` 已提供：

```js
AB.Platform.isWeChat      // 是否微信
AB.Platform.isDouyin      // 是否抖音
AB.Platform.share(text, url)   // 原生分享 → tt/wx → 剪贴板
AB.Platform.vibrate(ms)        // tt/wx/navigator.vibrate
AB.Platform.copy(text)         // 可靠剪贴板
```

游戏内分享按钮已接入；结算页「分享」会按平台能力自动降级。

---

## 6. 留存与数据（可选）

项目内置：

- **每日挑战**：按日期种子生成固定关卡 + 2 条随机词缀，记录连击与最佳分。
- **无尽试炼**：每 10 波 BOSS，记录最佳波数。
- **三星 / 章节解锁 / 星核科技**：本地存档，重复可玩。

如果要接后端 / 买量，建议上报这些事件（当前未内置埋点）：

| 事件 | 参数 |
|---|---|
| `level_start` | level_id, mode, hero_id |
| `level_end` | level_id, win, stars, duration, leaks, coins |
| `tower_build` | tower_id, level, cell |
| `tower_branch` | tower_id, branch |
| `wave_clear` | level_id, wave, early_call |
| `daily_done` | streak, score |
| `endless_end` | wave |
| `share` | channel, result |

接微信/抖音数据后台时，把事件补到 `AB.UI.onEvent` 或 `AB.Game.emit` 即可。

---

## 7. 发布前检查

- [ ] HTTPS 可访问，手机 4G 实测首屏 < 5s
- [ ] 微信 / 抖音内置浏览器各打一局，确认音频、触摸、竖屏、安全区
- [ ] 分享按钮在无 SDK 时能复制战报
- [ ] 清除 localStorage 后从第 1 关开始，教程提示正常
- [ ] 30 关可通关，BOSS 不漏检、不卡死
- [ ] 低端机（或 Chrome Performance 4× CPU）满屏特效 ≥ 45 FPS
- [ ] `?v=` 已递增，旧缓存不会串版本
- [ ] 小游戏版本另行完成 UI Canvas 化与平台 API 替换

---

## 8. 已知限制

- 小游戏原生运行时未直接支持（当前为 H5）。
- 排行榜 / 云存档 / 好友挑战需要后端，当前只有本地记录。
- 分享卡片图片需要自行补 `assets/share-cover.jpg` 并配置 SDK。
- 游戏内文案为简体中文；多语言需要另做文案表。
