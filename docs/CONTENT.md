# 内容编排

宣传点来自 `Wemsur/Celestial-Launcher` 的 release 说明，与官方 Modrinth App 的差异项。
顺序即叙事顺序：先说「多出来的能力」，再说「拿掉的东西」，最后落到下载。

`length` 是该节 spacer 的高度（vh）。数值越大，同一段动画需要滚更久，节奏越慢。
坐标是相对每节 100rem × 56.25rem 画布的 rem 值，负值 / 超出即为刻意裁切。

| # | 节 | 宣传点 | 展示物 | 位置与出画边 | length |
| --- | --- | --- | --- | --- | --- |
| 1 | Hero | — | 大图 | 居中，标题在上 | 360 |
| 2 | Libraries | 多版本库 | 切换器复刻件 | 左侧出画，向右生长 | 500 |
| 3 | Migration | 兼容 `.minecraft` | 滚动擦洗视频 | 右侧出画 | 600 |
| 4 | FolderTruth | 文件夹即真相 | 动画 + 双层叠图 | 左动画 / 右图 | 640 |
| 5 | ThemeColor | 自定义主题色 | 主题色滑块 | 滑块左侧出画 / 文案靠右 | 520 |
| 6 | Background | 自定义背景 | 3D 滚轮 + 拖拽框 | 中央大面积 / 右侧出画 | 680 |
| 7 | OfflineLogin | 离线登录 | Accounts card + Modal | 右侧偏上 | 720 |
| 8 | Chinese | 完整中文 | 三张错落截图 | 右下阶梯 | 520 |
| 9 | NoAds | 无广告 | 左右分割对比 | 底部出画 | 600 |
| 10 | AutoUpdate | 自动更新 | 通知卡复刻件 | 右上角，略微裁切 | 560 |
| 11 | Upstream | 跟进上游 | 三张截图 | 左右各出画一张 | 600 |
| 12 | Download | — | 真实下载按钮 | 居中，`noExit` | 360 |

全站合计 6660vh。相邻两节的构图（左右、高低、被裁切的那条边）都不重复，
满足「每一页元素不在同一位置」。

上表是**宽版**。竖屏窄屏（`(max-width: 900px) and (orientation: portrait)`）走另一套构图，
`length` 一律 × 0.62，见下面的「窄版逐节构图」。

节奏经过两轮调整：

1. 淡入淡出窗口曾开得太宽，交界处出现「上一屏淡完、下一屏没开始」的空滚动 ——
   由 `Reveal.vue` 的 `TIGHTEN` 收紧（见 `docs/DESIGN.md`）。
2. 之后整体节奏偏快，上表的数值是在收紧版基础上**再乘 2** 的结果，
   同一段切换需要滚更久。配合引擎里的输入平滑（`smoothY`），
   滚轮一格不再「咔」地切过去，而是把过渡走完。

---

## 逐节时间轴

进度 `p ∈ [0,1]`，下列区间即各动作发生的 `p` 段。

用 `Reveal` 的节，下面写的是传进去的 `inStart` / `inEnd` / `outStart` / `outEnd` 原始值；
实际渲染时 `Reveal` 还会用 `TIGHTEN` 把窗口向两端收紧一次，所以真实的淡入比写的更快、
真实的淡出比写的更晚。出场顺序不受影响。

### 1. HeroSection — 首屏

`p=0` 时必须已完全可见，所以这节**不用** `Reveal`（`Reveal` 从 0 开始渐入会让首屏一进来是空的），
改用局部 `fade(p, start, end, distance)`，只做淡出。因为绕开了 `Reveal`，
`TIGHTEN` 也管不到它，淡出点是手动往后推的。

- 标题 `Celestial Launcher` 5.5rem 居中，`padding-top: 9rem`，`0.52 → 0.80` 淡出上浮。
  字体是花体 Old English Text MT（`font-wordmark`），**全站只有这一行用它**，
  授权与回退见 [docs/ASSETS.md](ASSETS.md) 的「字体」一节。
- 主图 68rem 宽居中于标题下方，`0.68 → 0.96` 淡出，
  `Tilt x=6 xTo=90 perspective=72 origin="50% 0%"`，喂进去的进度是 `phase(p, 0, 0.96)` ——
  绕顶边**向上翻**（`rotateX` 单调增大，等于从右侧视角看的顺时针旋转），
  转到 90°（完全侧过去、看不见了）的那一刻正好也是淡出结束的 `0.96`。
  这是全站唯一的大角度 3D 转动，因为首屏需要一个明确的「开场动作」。

按需求，首屏只有名字和一张大图，没有副标题、没有按钮。

### 2. LibrariesSection — 多版本库

文案在右（`58rem / 13rem`，measure 34）。切换器复刻件在 `-13rem / 33rem`，
`scale(2.35) transform-origin: 0% 50%`——因此它从左边缘出画，并**向右生长**，
正好对上「右侧变长，新库在新腾出的空间里由模糊到清晰渐显」。

| 标签 | 渐显区间 |
| --- | --- |
| 全部实例 | 始终存在 |
| 主线存档 | 0.20 → 0.36 |
| 模组开发 | 0.34 → 0.50 |
| 联机测试 | 0.46 → 0.62 |
| 1.7.10 老版本 | 0.56 → 0.72 |

`0.66 → 0.80` 选中态滑到第 3 个标签（`slideTo=2`）。

### 3. MigrationSection — 兼容 `.minecraft`

文案在左（`4rem / 17rem`）。视频在 `43rem / 11rem`，66rem 宽，从右边缘出画。
`Tilt y=-17 yTo=-2 x=9 xTo=-4 perspective=70 origin="0% 50%"`：倾斜角随滚动单向扫过，
像被慢慢转正对着人，滚动停下角度也停下。

`ScrubVideo` 的行为：`muted playsinline preload="auto" disablepictureinpicture tabindex="-1"`，
**没有 `controls`，永不调用 `play()`**，只把播放头往 `p` 对应的时刻上赶。
`t` 由 `from=0.16 → to=0.86` 映射。视频缺失或解码失败时自动回退到 `poster` 静态图。

播放头是**追赶**目标时刻的，不是直接跳过去 —— 与滚动位置平滑同一条公式、
同一个半衰期（120ms），收敛到 0.008s 内就停帧。理由是解码器只能落到关键帧附近，
硬 seek 会「咔」地换一帧，而旁边的图片和倾斜在连续地走。见
[docs/DESIGN.md](DESIGN.md) 的「二之三、追赶式擦洗」。

### 4. FolderTruthSection — 文件夹即真相

左侧 44×26rem 区域先放文案，`opacity = min(smooth(phase(p,0,0.07)), 1 - smooth(phase(p,0.32,0.42)))`
——即 `0.32 → 0.42` 文案退场，随后**在同一位置**换成 `FolderCopyDemo`（`scale(1.62)`，
局部进度 `demoP = phase(p, 0.42, 0.86)`）。这节也自己算透明度、不走 `Reveal`，
所以窗口是手写收紧的（图框 `0.07 → 0.95` 常驻）。

`FolderCopyDemo` 内部时间轴（局部进度）：

| 区间 | 动作 |
| --- | --- |
| 0.00 → 0.12 | 文件夹 `26.2` 渐显 |
| 0.18 → 0.30 | 选中环 + `Ctrl` `C` 键帽渐显 |
| 0.42 → 0.62 | `26.2 (1)` 的槽位宽度 `0 → 7.5rem`，在 `overflow-hidden` 里生长，`26.2` 不位移 |
| 0.72 → 0.86 | 键帽渐隐 |

键帽是「为什么会多出来一个」的解释，所以它一直留到复制真的长完（0.62）之后才走。

右侧 52rem 截图框在 `47rem / 13rem`，`Tilt y=-16 yTo=-1 x=9 xTo=-5 perspective=58`
（同样是随滚动单向扫过的倾斜，与左侧的复制动作同向）；
图 2 绝对定位**完全叠在图 1 上**，`opacity = smooth(phase(p, 0.6, 0.74))`。
所以图 2 只需是「图 1 + 多一个实例」。

### 5. ThemeColorSection — 自定义主题色

```
hueOf(p)     = mix(38, 360, smooth(phase(p, 0.12, 0.9)))   ← 滑块显示
drivenHue(p) = hueOf(p) % 360                              ← 驱动全站
```

起点 38 是启动器的默认色相，也是本站 `:root` 里 `--brand-hue` 的值，
所以这一节开始时的颜色和刚装好的启动器一致。终点 360 是滑块右端。
曲线单调上升、中途不回头 —— 色相往回走会让人误以为滚错了方向。
结果交给 `<HueDriver>` 写入 `--brand-hue`，整站配色与流体背景随滚动实时改变。

`0.9` 之后滑块停在最右端不动，但驱动值经取模换成等价的 `0`（色相环上 360°≡0°，
所以画面不跳）。`p=1` 时 `<HueDriver :active="p < 1">` 交出控制权，
由下一节从 0 收回默认值 —— 详见 [docs/DESIGN.md](DESIGN.md) 的「色相的闭环」。

**文案靠右**（`right: 4rem; top: 12rem`，`align="right"`，measure 33）：
滑块在 `-14rem / 38rem`，`scale(2.6) origin: 0% 50%`，低色相那一端被裁在左边缘外，
所以文字挪到右缘和它对开，两者不抢位置。滑块拇指始终留在画面内。

**色相条可以直接拖**（这是唯一开了口子的复刻件）。轨道最左侧 10.6%（色相 0→38）
拖不到 —— 这一节从启动器默认的 38 起步，那段没有对应的进度。
拖动改的是滚动位置，见 [docs/DESIGN.md](DESIGN.md) 的「二之二」。

### 6. BackgroundSection — 自定义背景

`hueOf(p) = mix(0, 38, smooth(phase(p, 0.04, 0.4)))`，`<HueDriver :active="p > 0">`。
把上一节绕满一圈后停在 0 的色相收回默认值：后面七节讲的都不是主题色，
停在随机色相上会让人以为那才是产品的默认外观。本节没有色相条，
所以这段变化只体现在界面配色与流体背景上。

文案左上 `4rem / 6rem`。拖拽框在 `62rem / 4rem`，`scale(1.5)`，右侧出画，
`highlighted`（拖入高亮态）在约 `0.15 → 0.29` 之间为真。

`BackgroundWheel` 铺满下方（`left:0; right:0; top:21rem; bottom:0`），9 张背景图，
`width=50 radius=42 step=29`。索引 `index = clamp01((p - 0.08) / 0.84) * (n - 1)`，
对每张图取 `d = i - index`，只渲染 `|d| ≤ 3.2` 的：

```
x       = sin(d·step)·radius            z = (cos(d·step) - 1)·radius
rotateY = -d·step                       scale   = mix(1, 0.88, |d|/3)
opacity = clamp01(1 - max(0,|d|-1.6)/1.6)
filter  = brightness(mix(1, 0.42, min(|d|,2)/2))
zIndex  = 200 - round(|d|·10)
```

**切口的处理。** 相邻两张贴在一起时，靠前那张的边框会直接切在后一张的画面中间，
看起来像一张图被剪开。位置不动，改在切口本身做：

- 每张的左右两条竖边各一条主题色亮线（`0.11rem`），亮线内侧压一小段暗（最后 10%），
  于是那条边读作被打亮的斜面而不是剪开的口子。这是启动器 `.light-sense`
  边缘高光的竖版，换成主题色 —— 这些面板是「在场景里」的，不是界面控件。
- 强度 `k = mix(1, 0.3, clamp01(|d|/2))`：正中那张最亮（它就是做切割的那张），
  越靠后越淡，跟已有的 `brightness` 同步，不然远处会浮出一排亮边。
- 阴影多一层无偏移的 `0 0 2.75rem rgb(0 0 0 / 0.5)`，靠前那张因此把后一张压暗一圈，
  接触处从平口对接变成有前后关系的叠压。

**滚轮可以左右划。** 用的是位移式映射：手指横向走过一张的间距（`sin(29°)×42 ≈ 20.4rem`）
就翻过一张，而不是「按到哪张跳到哪张」—— 圆弧上的图不是线性刻度，
按位置映射会让指下那张跟着手指变形。见 [docs/DESIGN.md](DESIGN.md) 的「二之二」。

### 7. OfflineLoginSection — 离线登录

文案在 `2rem / 15rem`（measure 26）。Demo 在 `31rem / 7rem`，
`Tilt y=-5 x=3`，`scale(1.3) origin: 0% 0%`。

初始两个账号：**Wemsur**（正版，`steve.png` 用 CSS 裁出 8×8 头像格）、
**Alex**（离线，字母色块）。新增的是 **Celestial**（离线）。
离线头像底色沿用启动器算法：字符码哈希 → `hsl(abs(hash % 360), 60%, 45%)`。

| 区间 | 动作 |
| --- | --- |
| 0.16 → 0.30 | 光标移向「离线登录」（光标的热点是箭头**尖端**） |
| 0.30 → 0.34 | 按下 |
| 0.33 → 0.42 | Modal 入场（同时 Accounts card `brightness` 压到 0.45） |
| 0.44 → 0.62 | 逐字输入 `Celestial` |
| 0.62 → 0.72 | 光标移向「添加」 |
| 0.72 → 0.76 | 按下 |
| 0.75 → 0.82 | Modal 退场 |
| 0.80 → 0.90 | 新行在列表顶部由 `height: 0 → 2.5rem` 展开 |
| > 0.86 | 新账号成为选中态 |

### 8. ChineseSection — 完整中文

文案在 `3rem / 19rem`。三张 40rem 截图阶梯排布 `(34,3) (46,17) (58,31)`，
`inStart/inEnd/outStart` 分别 `(0.06,0.20,0.82) (0.20,0.34,0.86) (0.34,0.48,0.90)`，
入场带 `blur=6`。

### 9. NoAdsSection — 无广告

文案在 `4rem / 5rem`（measure 42）。`SplitCompare` 在 `14rem / 22rem`，76rem 宽，**从底部出画**。

底层是 `right`（Modrinth App，有广告），顶层是 `left`（Celestial，无广告），
用 `clipPath: inset(0 (100-x)% 0 0)` 裁切。
分割线位置 `x = 2 + smooth(clamp01((p-0.2)/(0.84-0.2))) * 96` （百分比），
即随滚动**从左移向右**；分割线右侧露出的是 Modrinth，左侧是 Celestial。
两角的标签胶囊随分割线位置淡入淡出。

**分割线可以直接拖**，把手是**整张图**（不必精确抓那条 2px 的线）：
落点的横向比例反解成进度。见 [docs/DESIGN.md](DESIGN.md) 的「二之二」。

### 10. AutoUpdateSection — 自动更新

通知卡在右上 `54rem / 7rem`，`scale(1.8)`，右侧略微裁切——
呼应启动器里通知本来就出现在右上角。文案在 `4rem / 26rem`。
演示版本号 `3.2.0`，取自启动器 `apps/app-frontend/package.json`。

| 区间 | 动作 |
| --- | --- |
| 0.10 → 0.20 | 「正在下载 Celestial 更新…」滑入（`translate3d(110%→0)`，`scale(0.86→1)`） |
| 0.22 → 0.60 | 进度条 0 → 100% |
| 0.60 → 0.68 | 该卡向右滑出 |
| 0.66 → 0.78 | 「下载完成」滑入，带「重新加载以更新」（品牌色）+「更新日志」两个按钮 |

### 11. UpstreamSection — 跟进上游

三张图：`home (-8, 4, w40, y8)`、`iconEditor (36, 2, w40, y-4)`、`share (56, 30, w42, y-9)`，
左右各有一张出画，中间那张完整可见。渐显区间依次错开
`(0.06,0.20,0.84) (0.18,0.32,0.88) (0.30,0.44,0.92)`。
文案在 `4rem / 32rem`，附「重做的首页 / 实例图标编辑器 / 实例分享」列表。

### 12. DownloadSection — 下载

`Reveal` 带 `noExit`，因为这是页面终点，渐显之后不再渐隐。
居中彩色 logo + 「下载 Celestial Launcher」，然后是**一个**主按钮 ——
只给当前系统那一个安装包，图标也跟着换（Windows / Apple / Linux）。
副标题是 `v{版本} · {体积} · {系统提示}`。

安装包来自 git.gay 的 `releases/latest`，和启动器自己的更新渠道同源（见 `src/lib/release.ts`）。
主按钮下面一行是同平台的其他格式（按扩展名大写标注）加「其他平台与历史版本」→ 发布页。
读不到 release 时按钮退化成指向发布页，不会变成死链。
再下面是一个次级按钮「在 Modrinth App 官网查看其他特性」→ `https://modrinth.com/app`：
本站通篇只讲 Celestial 相对上游的差异项，共有特性交给上游自己介绍，不重复搬运。
（`src/assets/brand/modrinth.svg` 复制自启动器 `apps/app/icons/apple.icon/Assets/`。）
然后是当前系统那一组安装说明小字，最后是 GitHub / 宣传片链接。

**这一屏的链接是真链接，故意不加 `.replica`，可以点击。**

---

## 窄版逐节构图

架构与取舍见 `docs/DESIGN.md` 的「一之二、两套版式」。这里只记每节实际排成什么样。

一屏 24rem 宽 × 约 52rem 高（375×667 的老机型只有 42.9rem，所以每节的
**整组高度都压在 42rem 以内**）。所有时间曲线与宽版共用 —— 窄版改的只有位置和尺寸，
`p` 上发生什么事、什么时候发生，两套版式完全一致。

下表的「实测高度」是 `p=0` 时整组内容的实际占位，用来确认不会超出一屏。

| # | 节 | 排布 | 展示物尺寸 | 实测高度 |
| --- | --- | --- | --- | --- |
| 1 | Hero | 专用分支（无 `Copy`）：字标 2.5rem 居中 + 大图 | 图 26rem，左右各微微出画 | 19.8rem |
| 2 | Libraries | `MobileStack` + `bleed` | NavTabs 原生尺寸（约 30rem）左对齐，向右出画 | 20.1rem |
| 3 | Migration | `MobileStack` + `bleed` | 视频 27rem，略微出画 | 30.5rem |
| 4 | FolderTruth | 专用分支：上块「文案 → 复制动画」同位交接（高度写死 21rem），下块叠图 | 复制动画 `scale 0.85`，图 26rem | 38.6rem |
| 5 | ThemeColor | `MobileStack` + `bleed` | 色相条 `scale 0.68`（34→23.1rem），**完整在屏内** | 23.5rem |
| 6 | Background | `MobileStack` + `bleed`，**不渲染拖放框** | 滚轮 `width 22 / radius 19 / step 29`，容器高 18rem | 31.6rem |
| 7 | OfflineLogin | `MobileStack` + `bleed` + 随滚动横移 | 复刻件 `scale 0.62`（50×32 → 31×19.84rem），`translateX` −3.5 → +3.5rem（`phase(p, 0.22, 0.45)`） | 34.5rem |
| 8 | Chinese | 专用分支：文案 + 层叠区（写死 24×22rem） | 三张各 19rem，`left` 0/2.5/5rem，`top` 0/5/10rem | 35.4rem |
| 9 | NoAds | `MobileStack` + `bleed` | 对比图 25rem，`compact` 角标与手柄，角标文字缩短成「Celestial」/「Modrinth App」 | 29.5rem |
| 10 | AutoUpdate | `MobileStack` + `visualFirst` | 通知卡 `scale 0.8`（27.5×20 → 22×16rem） | 31.2rem |
| 11 | Upstream | 专用分支：文案 + 三项列表 + 层叠区（写死 24×22rem） | 三张 19/19/20rem，`left` 0/2.5/5rem，`top` 0/5/10rem | 39.1rem |
| 12 | Download | 本来就是居中一列，只收字号与间距 | 标题 3.25→2.125rem，段落 `max-w` 38→30rem | 42.0rem |

### 窄版与宽版的内容差异

只有三处，其余节的文案、图、动作完全相同：

1. **Background 不渲染拖放框。** 文案 + 滚轮已经占满一屏的纵向余量，
   再塞一个 32rem 宽的框只能缩到看不清里面写了什么 ——
   而「拖一张图进去」这件事文案已经说明了。宽版保留。
2. **NoAds 的角标文字缩短。** 25rem 宽放不下「Celestial Launcher · 无广告」一行。
3. **Download 多一句提醒**：「Celestial Launcher 是电脑上的桌面程序，手机无法安装。
   可以先把这个页面发到电脑上再下载。」
   判据用 `narrow` 而**不是** `detectPlatform()` —— 后者把无法识别的桌面 UA 也归到
   `unknown`，那种情况下这句话是错的。

### ThemeColor 与 OfflineLogin 为什么反着做

这两节的取舍正好相反，值得记一下：

- ThemeColor 的滑块**必须完整在屏内**。这一节要让人看清的是「滑块在走、
  整站颜色跟着变」，滑块本身出画就没了因果关系。所以宽版的「从左边缘出画」在窄版被放弃。
- OfflineLogin 的复刻件**必须出画**。把 50rem × 32rem 缩进 24rem 会让弹窗里的
  输入框和提示文字糊成一片。所以改成「镜头跟着鼠标走」：缩到 0.62 之后仍出画 7rem，
  再给一段随滚动的横移把两个焦点依次框进画面。

---

## 站点外壳

这两个组件不在 `<main>` 里，不属于任何一节，进度直接来自 `observeScrollY`
（平滑后的滚动量 ÷ 视口高度，所以窗口大小变了「滚过第一屏多少才触发」也不变）。

### TopBar

固定在顶部，3.5rem 高。左侧彩色图标 + `Celestial`，右侧 Bilibili、GitHub，
再加一个品牌色下载按钮（同样只显示当前系统）。

首屏未滚动时完全不显示；滚动量到 `0.35` 视口高度开始出现、`0.85` 处完全出现，
同时从 `-2.5rem` 落到原位。透明度低于 0.5 时 `pointer-events: none`，不挡下面的内容。

窄版收成 3.25rem 高，Bilibili / GitHub 只留图标（`title` 仍说明它们是什么），
版本号不显示，下载按钮保留文字 —— 它是这一栏存在的目的。

### ScrollHint

首屏底部居中的「向下滚动」+ 下箭头，滚动量 `0.02 → 0.18` 视口高度之间淡出。
窄版文案改成「上滑浏览」，并且贴得离下缘更近、避开 iPhone 的 home 指示条
（`env(safe-area-inset-bottom)`）。

箭头的上下浮动是基于时间的（`@keyframes nudge`，1.9s）。
理由：它是「请往下滚」的邀请，不是内容动画；一开始滚就淡掉；
`prefers-reduced-motion` 下关闭。它放在 `<main>` 外面，
所以 `.scroll-driven * { animation: none !important }` 不会误杀它。

### SectionRail

右侧的章节轴，**替代被隐藏的原生滚动条**（`html { scrollbar-width: none }`）。
竖排 12 根横杠，一杠一节：

- 当前节那一杠加长、变成品牌色，并且从左往右填出**该节内部的进度**（`scaleX`）。
- 悬浮 / 键盘聚焦时在横杠左侧展开章节名。
- 点击 `scrollTo` 到该节 spacer 的起点，也就是它 `p=0` 的位置。

判定当前节用的是**视口中线**而不是顶边：顶边判定会在两节交界处来回抖动。

章节名来自 [src/lib/sections.ts](../src/lib/sections.ts) 的 `SECTIONS`，
**按 index** 配到 `main > section` 的第 index 个元素上 ——
增删或调换 section 时这个数组必须一起改，没有别的绑定方式。
每节的 `[top, height]` 缓存起来，只在视口高度或文档高度变化时重测。

横杠与章节名的悬浮过渡是站内允许 transition 的少数位置之一：
它是界面控件的即时反馈，不是内容动画，且同样在 `prefers-reduced-motion` 下关闭。

窄版退化成纯进度指示：贴到屏幕右缘、整体收窄，章节名**彻底不渲染** ——
触屏没有悬停，那个 tooltip 永远不会出现，留着它只会让手指擦过屏幕右缘时误触发跳转。
横杠本身仍然可点。

### FluidBackground

铺在所有内容之下的流体背景，`position: fixed`，不属于任何一节。
两层 Paper Shaders（流体色团 + 抖动像素点）叠 soft-light，再压一层深灰。
颜色以主题色为主、深灰为底、近白只占一格作为高光，并随「自定义主题色」一节实时改色。

它订阅同一个 `observeScrollY`，把滚动量当作着色器时间 ——
滚动时流动，停手即停，静止时不排 rAF。参数、配色与层叠细节见
[docs/DESIGN.md](DESIGN.md) 的「五、流体背景」。

窄版把渲染上限从 `1280×720` 降到 `640×480`：手机 GPU 弱得多，
而背景是压在 0.62 不透明度深灰后面的氛围层 —— 分辨率降一半看不出来，掉帧看得出来。

---

## 未采用的宣传点

- **世界管理**：已弃用，不作为宣传点（用户确认）。
- **窗口半透明**：未单独成节。占位图 `src/assets/images/translucency.webp` 目前无人引用，
  留着以备后续加节，否则可以删。

## 已知的上游文案问题

启动器的 zh-CN 语言包、某个 release 标题、以及原始素材文件名里都把
Celestial 拼成了 **Celetial**。宣传站统一用正确拼写；
如果要修，那是启动器项目那边的事（本项目对启动器只读）。
