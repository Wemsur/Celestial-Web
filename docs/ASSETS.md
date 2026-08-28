# 素材替换清单

`src/assets/images/` 下的截图统一是 **WebP**（`scripts/images-to-webp.sh` 转的，`q=92`）。
换素材时可以直接丢 PNG 进去，然后跑一遍那个脚本 —— 它会转格式并删掉 PNG。
文件名保持不变就不需要改任何代码。

```bash
bash scripts/images-to-webp.sh
```

```bash
npm run build
```

## 一、截图

| 文件 | 用在 | 建议构图 | 站内显示宽度 |
| --- | --- | --- | --- |
| `hero.webp` | 首屏 | 启动器最有代表性的整窗截图，最好是首页 | 68rem |
| `folder-truth-1.webp` | 文件夹即真相 · 图 1 | 实例列表 | 52rem |
| `folder-truth-2.webp` | 文件夹即真相 · 图 2 | **与图 1 完全相同，只多出一个实例** | 52rem（叠在图 1 上） |
| `chinese-1.webp` | 完整中文 | 三处最能体现中文化的界面 | 40rem |
| `chinese-2.webp` | 完整中文 | 同上 | 40rem |
| `chinese-3.webp` | 完整中文 | 同上 | 40rem |
| `ads-celestial.webp` | 无广告 · 左半 | Celestial，无广告位 | 76rem |
| `ads-modrinth.webp` | 无广告 · 右半 | 官方 Modrinth App 同一界面，广告可见 | 76rem |
| `upstream-home.webp` | 跟进上游 | 重做的首页 | 40rem |
| `upstream-icon-editor.webp` | 跟进上游 | 实例图标编辑器 | 40rem |
| `upstream-share.webp` | 跟进上游 | 实例分享 | 42rem |
| `placeholder.webp` | 迁移视频的 poster | 视频首帧的静态图 | 66rem |
| `translucency.webp` | **当前无人引用** | 保留备用，或删除 | — |

`hero` 与 `upstream-home` 目前是同一张图，`placeholder` 与 `translucency` 也是；
如果首屏和「跟进上游」要用不同的截图，换掉其中一张即可。

### 两组必须严格对齐的图

**`folder-truth-1/2`** —— 图 2 绝对定位叠在图 1 上，只靠透明度过渡。
所以两张必须**同分辨率、同窗口位置、同滚动位置**，唯一差别是多一个实例。
最好是同一次录制里连续截的两帧。

**`ads-celestial` / `ads-modrinth`** —— 分割线在同一个视窗里左右滑动对比。
两张必须**同分辨率、同页面、同滚动位置**，差别只在广告位。
`ads-modrinth` 需要在官方 Modrinth App 里截，不是在 Celestial 里截。

### 尺寸与体积

- 截图按 16:9 全窗口截取，短边 ≥ 1440px；站点按 rem 缩放，不需要更高。
- 体积交给 `scripts/images-to-webp.sh`。它统一压 `q=92`：这一档对界面小字
  仍然看不出差别，而 2560×1440 的无损 PNG 到 WebP 大约是 **十分之一**
  （实测全套 51 MB → 5.3 MB）。要更狠可以 `QUALITY=85`，再往下小字开始发糊。
- **不要**转 `src/assets/brand/steve.png`：那是靠 CSS 裁 8×8 头像格的皮肤图，
  有损压缩会糊掉像素边缘，而且它只有 1.3 KB。脚本本来就不碰它。

## 二、背景图（3D 滚轮）

`background-1.webp` … `background-9.webp`，用在「自定义背景」那一节的 3D 滚轮。

- 滚轮里单张显示宽度 50rem，且非中心的图会被压暗、缩小、部分裁切，
  所以**短边 1440px 足够**，不需要原始壁纸分辨率。
- 数量可增可减：只需改 [BackgroundSection.vue](../src/sections/BackgroundSection.vue)
  里的 `import` 与 `images` 数组，滚轮的索引映射会自动适配长度。

## 三、迁移视频

**已就位**：`src/assets/video/migration.mp4`，和图片一样走 `import`，
由 Vite 产出带 hash 的文件。**不是** `public/media/` —— 放那里代码引用不到。
未压缩的原片在 `media-src/migration.mp4`（`.gitignore` 里，不入库）。

内容：演示把已有的 `.minecraft` 目录接进 Celestial（选目录 → 识别到已有版本/存档 → 直接可用）。

换视频：把新原片放到 `media-src/migration.mp4`，然后

```bash
bash scripts/video-optimize.sh
```

技术要求（因为是**滚动擦洗**播放，不是正常播放）：

| 项 | 要求 | 原因 |
| --- | --- | --- |
| 关键帧间隔 | 密，脚本用 `-g 12`（24fps 下 0.5s 一个） | 擦洗靠 `seek`，关键帧稀疏会卡顿跳帧 |
| 时长 | 6 ~ 12s | 整节行程 600vh，`0.16 → 0.86` 段映射到全片 |
| 分辨率 | 1920×1080 或 1600×900 | 显示宽度 66rem |
| 音轨 | **不要** | 站点静音播放，音轨纯属浪费体积 |
| 编码 | H.264 + `faststart` | 兼容性最好，`moov` 在前才能边下边 seek |
| 体积 | 目标 ≤ 8 MB | 当前 3.9 MB |

`-g 12 -keyint_min 12 -sc_threshold 0` 是关键：强制固定间隔的关键帧，让 seek 平滑。
再密（`-g 3`）实测会涨到 7.7 MB，比原片还大，不值得。
`ScrubVideo` 在文件缺失或解码失败时会回退到 `placeholder.webp`，所以哪怕视频出问题
那一节也只是变成静态图，不会报错。

## 四、品牌资源（已就位，不用动）

| 文件 | 用途 |
| --- | --- |
| `src/assets/brand/celestial.svg` | 单色 logo |
| `src/assets/brand/celestial-colored.svg` | 彩色 logo，用在下载页 |
| `src/assets/brand/steve.png` | 64×64 皮肤，用 CSS 裁出离线登录演示里的头像。**保持 PNG** |

## 五、首屏字标

首屏那一行 `Celestial Launcher` 是花体（Old English Text MT），但**站点里没有这个字体**——
它被烤成了 SVG 轮廓：[src/components/Wordmark.vue](../src/components/Wordmark.vue)，
一个内联 `<svg fill="currentColor">`，8.4 KB。

| 件 | 说明 |
| --- | --- |
| `src/components/Wordmark.vue` | 生成物，**不要手改** |
| `scripts/wordmark-to-svg.py` | 生成脚本，依赖 `fontTools` |
| 字体本身 | **不入库**，本机装了就有（Windows 自带） |

```bash
python scripts/wordmark-to-svg.py "/c/Windows/Fonts/OLDENGL.TTF"
```

第二个参数可以换文字（默认 `Celestial Launcher`）。脚本做三件事：按 `kern` 表排好字距
（这支 1992 年的字体没有 GPOS）、把墨迹范围量出来当 viewBox（所以外部给的 `width`
就是字标看起来的宽度，没有字体自带的上下留白）、y 轴翻转成 SVG 坐标系。
量出的墨迹是 15350 × 1799 单位，宽高比 8.5325。

用法是给 rem 宽度，高度自动按比例算：宽版 `:width="46"`，窄版 `:width="21"`
（窄版因此从原来的两行文字变成一行字标）。外层仍是 `<h1>`，可读文本由 svg 的
`aria-label` 提供，所以文档结构和读屏软件都没有损失。

**为什么烤轮廓而不是 `@font-face`。** 两条理由，授权是主要的：

> Typeface © of The Monotype Corporation plc. Data © of The Monotype Corporation plc /
> Type Solutions Inc. 1990-92. Portions © 1992 Microsoft Corp.

Old English Text MT 是随 Windows 分发的**商业字体**，那份授权只覆盖本机使用；
把 ttf 当站点资源公开托管属于再分发字体软件，需要 Monotype 的 web 授权。
烤成轮廓之后页面里没有字体软件，只有一张「这两个词长这样」的图形，
也没人能从站点把字体扒回去 —— 这是字体授权普遍区分的两件事（分发字体 vs. 用字体做东西）。

顺带解决的：不必再等一个 91 KB 的字体文件下载完（`font-display` 怎么设都有取舍），
字标随首屏 HTML 一起到；`fill="currentColor"` 让它照旧继承 `text-contrast`，
主题色一节改 `--brand-hue` 时字标跟着变，活字体也只能做到这样。

要换成开源花体（比如 [UnifrakturMaguntia](https://fonts.google.com/specimen/UnifrakturMaguntia)，OFL）
就拿那个 ttf 重跑一次脚本，别处不用动。
