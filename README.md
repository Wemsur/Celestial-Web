# Celestial Web

Celestial Launcher 官方宣传站。Vue 3 + Vite + Tailwind CSS v4，纯静态、无后端。

## 开发

```bash
npm install
```

```bash
npm run dev
```

```bash
npm run build
```

构建产物在 `dist/`，可直接托管在任意静态服务器。`vite.config.ts` 里 `base: './'`，
所以放在域名根目录或子路径都能用（子路径要带结尾斜杠）。

## 部署

站点现在托管在 **Vercel**，由 Vercel 监听 `push` 自己构建，无需额外配置。

下面的 pages.gay 路径**保留但已停用自动触发**，作为备用发布路径 ——
GitHub Actions 那份工作流只剩 `workflow_dispatch`，需要时在 Actions 页面手动 Run workflow；
本地 `npm run deploy` 仍随时可用。要恢复自动部署，把
[.github/workflows/deploy-pages.yml](.github/workflows/deploy-pages.yml) 里注释掉的
`push` 触发器放回来即可。

### pages.gay（备用）

pages.gay 不跑构建，它只把某个分支的**根目录**当站点根。所以流程是构建、
把 `dist/` 的内容作为该分支的唯一一次提交推上去。不保留历史：产物没有值得追溯的
历史，而几 MB 的图片和视频逐次累积会让仓库很快克隆不动。

两种站点形态，选一种：

- **用户站** `<用户名>.pages.gay` —— git.gay 上建一个公开仓库叫 `pages`，
  内容放 `main` 分支。**推荐**：站点在域名根，相对路径不会踩子路径的结尾斜杠问题。
- **项目站** —— 在现有仓库里建一个空分支 `pages`，内容放那里。

仓库必须是公开的。pages.gay 有缓存层，推完几分钟才生效，`Ctrl+Shift+R` 强制刷新。

#### 方式一：本地推

```bash
git remote add pages https://git.gay/<用户名>/pages.git
```

```bash
PAGES_BRANCH=main npm run deploy
```

[scripts/deploy-pages.sh](scripts/deploy-pages.sh) 会构建、在临时 worktree 里生成孤儿提交、
`--force` 推到目标分支。`PAGES_REMOTE`（默认 `pages`）和 `PAGES_BRANCH`（默认 `pages`）可覆盖。

#### 方式二：GitHub Actions 推

[.github/workflows/deploy-pages.yml](.github/workflows/deploy-pages.yml)：
在 GitHub 上构建，再把产物推到 git.gay。**自动触发已停用**，只能手动 Run workflow。
Settings → Secrets and variables → Actions 里配四项：

| 类型 | 名称 | 值 |
| --- | --- | --- |
| secret | `GITGAY_TOKEN` | git.gay 的 access token，勾 `write:repository` |
| variable | `GITGAY_USER` | token 所属用户名 |
| variable | `GITGAY_REPO` | 目标仓库，形如 `Wemsur/pages` |
| variable | `PAGES_BRANCH` | 用户站填 `main`，项目站填 `pages` |

两种方式产出完全一样，可以并存。git.gay 自己也是 Forgejo，如果那边开了 Actions，
可以直接在 git.gay 上跑同样的步骤，不必绕 GitHub。

自定义域名不用 `CNAME`，改用 `.domains` 文件，而且它必须放在**本仓库根目录**
（当前内容：`celestial.wemsur.top`，一行一个域名），两种部署方式都会把它复制进产物。
**不要**在 git.gay 那边手工建 `.domains`：部署是 `--force` 推一条孤儿提交，
整个分支的树被 `dist/` 替换，手工加的文件会直接消失。
DNS 侧子域名 `CNAME` 指向 `<分支>.<仓库>.<用户名>.pages.gay`；根域名用 `A` / `AAAA`
加一条内容相同的 `TXT`（具体 IP 见 pages.gay 首页，会变）。

## 素材

图片一律 WebP，转换脚本 [scripts/images-to-webp.sh](scripts/images-to-webp.sh)（`q=92`，
全套 51 MB → 5.3 MB）。迁移视频用 [scripts/video-optimize.sh](scripts/video-optimize.sh)
压成适合滚动擦洗的形态（密关键帧、无音轨、`faststart`）。细节见
[docs/ASSETS.md](docs/ASSETS.md)。


## 文档

| 文件 | 内容 |
| --- | --- |
| [docs/DESIGN.md](docs/DESIGN.md) | 滚动引擎、缩放体系、两套版式、可拖动的展示物、组件职责、复刻件规范、下载与系统识别 |
| [docs/CONTENT.md](docs/CONTENT.md) | 12 节的宣传点 → 内容/元素映射，逐节时间轴，窄版逐节构图，站点外壳 |
| [docs/ASSETS.md](docs/ASSETS.md) | 素材替换清单（截图、背景图、迁移视频） |

## 当前状态

站点结构与动画已全部完成，截图与迁移视频都已就位（`dist/` 约 8.7 MB）。
手机端适配已完成：竖屏窄屏走第二套版式（`(max-width: 900px) and (orientation: portrait)`），
12 节各有窄版构图，详见 [docs/DESIGN.md](docs/DESIGN.md) 的「一之二、两套版式」
与 [docs/CONTENT.md](docs/CONTENT.md) 的「窄版逐节构图」。
剩下的可选项：`hero` 与 `upstream-home` 目前是同一张图，`translucency.webp` 无人引用。
见 [docs/ASSETS.md](docs/ASSETS.md)。

## 硬性约束

- 启动器项目 `../CelestialLauncher` **只读**：本站只从中读取代码与复制素材，从不写入。
- 站内所有「启动器 UI 复刻件」不可点击（`.replica` 强制 `pointer-events: none`）。
  可点击的只有顶栏、右侧章节轴、首屏的下载按钮，以及最后一屏的下载 / GitHub / Bilibili /
  Modrinth 真实链接。首屏和最后一屏用的是同一个 `DownloadButton` 组件。
- 有三个展示物**可以用手拖**：无广告的对比条、自定义背景的滚轮、主题色的色相条。
  这不是「可点击的复刻件」——拖动改的是**滚动位置**，画面照旧由进度算出来，
  所以拖动与滚动始终是同一个量。见 [docs/DESIGN.md](docs/DESIGN.md) 的「二之二」。
- 所有动画量都是滚动位置的纯函数，没有自走的时间线。滚动位置本身做了一层输入平滑
  （滚轮是跳跃输入，严格对齐会让过渡看不到），视频播放头再做一层同参数的追赶，
  细节与例外见 [docs/DESIGN.md](docs/DESIGN.md)。

## 第三方声明

站内的流体背景基于 [Paper Shaders](https://shaders.paper.design)（`@paper-design/shaders`，
Apache-2.0）。按其 NOTICE 要求署名：

> Powered by Paper Shaders: https://shaders.paper.design

背景的构图（MeshGradient + Dithering 双层 soft-light 叠加）参考了开源音乐播放器
[Folia](https://github.com/chthollyphile/folia-major) 的「隐现」背景，
参数调子沿用它的默认值；本站改为由滚动位置驱动，见
[docs/DESIGN.md](docs/DESIGN.md) 的「流体背景」一节。
