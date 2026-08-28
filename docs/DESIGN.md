# 设计与实现规范

## 一、三条不可妥协的需求，以及各自的实现手段

### 1. 元素不随页面上移

每一节的 DOM 结构固定为「高行程 spacer + sticky 舞台」：

```
<section style="height: N vh">      ← 只提供滚动行程，本身不可见
  <div style="position: sticky; top: 0; height: 100vh">   ← 舞台，被钉在视口
    …内容…
  </div>
</section>
```

内容挂在 sticky 舞台里，所以页面滚动时它在屏幕上的位置不变。
渐显/渐隐带的「轻微上浮」是舞台内部的 `translateY`（±1.2~2rem），与页面位移无关。

实现见 [src/components/Stage.vue](../src/components/Stage.vue)。

### 2. 滚多少动多少 —— 但让过渡看得完整

[src/lib/scroll.ts](../src/lib/scroll.ts) 是唯一的滚动引擎：

- 全局只有一个 `scroll` + 一个 `resize` 监听（`passive`），用 rAF 合并。
- 进度公式 `p = clamp01((smoothY - sectionTop) / (sectionHeight - viewportHeight))`，
  `p=0` 时舞台刚被钉住，`p=1` 时即将解除。
- 每帧先集中读所有 `getBoundingClientRect`，再集中写样式，避免强制同步布局。
- 进度量化到 `1/2000`，值未变则跳过该节的整个更新。
- **不使用 CSS transition / animation**：所有动画量都是进度的纯函数。
- `src/styles/main.css` 里的 `.scroll-driven` 对元素及全部后代强制
  `transition: none !important; animation: none !important`，
  从根上杜绝第三方或复刻件自带的时间驱动过渡。

#### 输入平滑（`smoothY`）

原来的做法是进度严格等于 `window.scrollY`，逐帧对齐、停手即停。
问题出在输入本身：鼠标滚轮是一格一段的跳跃信号，严格对齐就等于
「咔」地切到目标位置，中间的过渡根本没被渲染出来。

所以引擎内部维护一个位置 `smoothY`，以指数衰减追赶真实 `scrollY`，
**所有** section 进度和外壳订阅者拿到的都是 `smoothY`：

```ts
const HALF_LIFE = 120     // 剩余距离减半所需的毫秒数
const SNAP_EPSILON = 0.4  // 差距小于此像素数直接归位并停帧

const dt = min(now - lastTime, 100)
smoothY += (scrollY - smoothY) * (1 - 2 ** (-dt / HALF_LIFE))
```

几点刻意的选择：

- 用「半衰期（毫秒）」而不是「每帧走百分之几」，
  这样 60Hz 和 144Hz 屏幕上的黏滞感一致。
- 追上目标就**立刻停帧**，不留常驻 rAF 空转。
- `dt` 上限 100ms：标签页切回来时不至于一帧跳完。
- `resize` 与 `refreshProgress()` 直接 `snap()` 到真实位置 ——
  尺寸变了构图本来就会跳，再平滑只显得拖沓。
- `prefers-reduced-motion: reduce` 下完全不平滑，退回严格对齐。

所以「滚多少动多少」仍然成立（`smoothY` 只由 `scrollY` 决定，没有自走动画），
但不再要求逐帧严格相等。这是**一处**输入平滑，不是给每个元素各自加过渡 ——
后者会让不同元素的时序互相错开，那才是要避免的。

节奏方面，各节 `:length` 在此基础上又整体乘了 2（合计 6660vh，见 `docs/CONTENT.md`），
同一段切换需要滚更久。

`refreshProgress()` 供外部在文档高度变化后强制重算：
[src/App.vue](../src/App.vue) 在 `window load`、`document.fonts.ready`、挂载后一帧各调一次，
避免首屏进度算在图片/字体加载前的旧高度上。

`observeScrollY(cb)` 是给「不属于任何一节」的站点外壳（顶栏、章节轴、滚动提示）用的订阅口：
它复用同一个监听与同一个 rAF，回调拿到 `(smoothY, viewportHeight)`。
返回值是取消订阅函数；只有 section 与外壳订阅者都清空时才会真正摘掉监听。
外壳组件把进度写成 `smoothY / viewportHeight` 的比例，
这样「滚过第一屏的多少才触发」与窗口尺寸无关。

站内基于时间的东西只有四处，都是输入/输出侧的滤波或界面反馈，而不是内容动画：
`smoothY` 的输入平滑、`ScrubVideo` 播放头的追赶（见「二之三」）、
`ScrollHint` 箭头的浮动（`@keyframes nudge`）、
以及 `SectionRail` 横杠与章节名的悬浮过渡。四者都在
`prefers-reduced-motion: reduce` 下关闭，后两者都在 `<main>` 之外，
不与 `.scroll-driven` 的禁令冲突。

### 3. 任何窗口尺寸下显示效果完全一致

- 基准分辨率 1600×900。根字号 `html { font-size: clamp(9px, min(1vw, 1.7778vh), 30px) }`，
  即取宽度与高度中更紧的那一维，保证等比缩放而不是拉伸。
- 站内**所有**尺寸（字号、间距、位移、图片宽度、复刻件缩放）一律用 `rem`，绝不用 px。
- 每个舞台内是一块固定 100rem × 56.25rem（16:9）的画布，
  `left/top` 都是相对这块画布的 rem 坐标。
  因此「元素只露出一部分」这种刻意裁切，在任何窗口尺寸下裁在完全相同的位置。

这一条说的是「同一套版式在任何窗口尺寸下等比呈现」。竖屏窄屏容不下 16:9 的画布，
走的是另一套版式，见下一节。

---

## 一之二、两套版式

### 为什么必须有第二套

上面那条根字号是「让 100rem 宽的画布正好铺满视口」算出来的。放到 390×844 的手机上：
`1vw = 3.9px`、`1.7778vh = 15px`，取小的一维得 3.9px，被 `clamp` 的下限 9px 顶住。
于是画布按 9px 渲染成 900px 宽，塞进 390px 的视口里 —— 只剩中间约 43% 可见，
正文字号约 9.6px。**不是「小了一点」，是构图被裁掉一大半、字也看不清。**

把画布整体缩到 390px 也不行：那样正文会到 4px 上下。
16:9 的构图与竖屏的比例是矛盾的，只能换版式。

### 唯一的切换点

判据只有一条媒体查询，在 [src/lib/viewport.ts](../src/lib/viewport.ts) 里定义一次：

```ts
export const NARROW_QUERY = '(max-width: 900px) and (orientation: portrait)'
export const narrow = ref(mql.matches)   // 全站共用这一个监听
```

- `orientation: portrait` —— 高 ≥ 宽才算窄版。手机横过来走宽版，
  那正好是 16:9 构图擅长的比例。
- `max-width: 900px` —— 把竖屏平板划进窄版（它同样容不下 100rem 宽的构图），
  同时把竖着摆的桌面显示器（1440×2560 这类）挡在外面。

**CSS 侧的 `@media` 必须与这个串逐字相同**：根字号由 CSS 给，构图分支由 `narrow` 给，
两者对不上就会出现「按窄版排的元素被宽版的根字号放大」这种错位。
目前有五处镜像，每处都写了这句说明：

| 文件 | 作用 |
| --- | --- |
| `src/styles/main.css` | 窄版根字号 |
| `src/components/TopBar.vue` | 顶栏收成图标 |
| `src/components/SectionRail.vue` | 章节轴退化成纯进度指示 |
| `src/components/ScrollHint.vue` | 提示避开 home 指示条 |

（`src/lib/viewport.ts` 自己是第五处，也是源头。）

### 窄版的三个参数

| 项 | 宽版 | 窄版 | 为什么 |
| --- | --- | --- | --- |
| 根字号 | `clamp(9px, min(1vw, 1.7778vh), 30px)` | `clamp(13px, 4.15vw, 18px)` | 只跟宽度走并钳在可读区间。于是**任意手机上一屏都稳定在 24rem 宽**（390/16.2≈24.07，320/13.3≈24.06），构图可以按这个数排；竖屏平板顶到 18px，一屏 42.7rem。 |
| 画布 | 固定 `100rem × 56.25rem` | 流动 `100vw × 100vh` | 移动浏览器的地址栏会吃掉 `100vh` 的下缘，所以窄版内容一律 `justify-center` 垂直居中，不用绝对 `top`。**整组高度请控制在 42rem 以内** —— 这是 375×667 这类老机型的可用高度。 |
| 滚动行程 | `:length` 原值 | `× NARROW_LENGTH_RATIO = 0.62` | 触屏一次滑动比一格滚轮走得远得多，照搬桌面行程会变成「同一屏要划七八次」。 |

`Stage.vue` 同时给了 `narrowLength` prop，个别节可以直接指定而不走折算。

### 窄版怎么保住「每节都不一样」

原始需求里有一条「每一节的展示元素出现在不同位置」。24rem 宽的屏幕做不到这件事：
把方块摆到不同角落，在竖屏里读起来是十二屏一模一样的居中卡片。

所以窄版把「变化」交给**展示物本身**去承担 —— 滚轮在转、分割线在扫、视频在播、
色相条在走、NavTabs 在长、脚本化鼠标在点。这些动作全部是进度的纯函数、
与视口比例无关，所以原样保留。位置上统一成一种排布：
[src/components/MobileStack.vue](../src/components/MobileStack.vue)（文案 + 展示物，上下两块，整组居中）。

差异化的几处例外：

- **文案在上还是展示物在上** —— `visualFirst`。`AutoUpdate` 用它保住宽版「先看到弹窗、
  再读说明」的阅读顺序。
- **允许伸出屏幕** —— `bleed`。`Libraries` 的 NavTabs 按原生尺寸（约 30rem）左对齐，
  长出来的那截伸到屏外，仍然是「版本库会一直往右长」这句话。
- **镜头跟着动作走** —— `OfflineLogin` 的复刻件缩放后仍有 7rem 出画，
  于是额外给一段随滚动的横移（`translateX` 从 −3.5rem 走到 +3.5rem），
  先框住右侧的账户卡，鼠标往左走时画面跟着移，正好交接到弹窗上。
- **不走 MobileStack 的三节** —— `Hero`（只有标题 + 大图，没有 `Copy`）、
  `Chinese` 与 `Upstream`（三张图各有各的时间窗口，套一层统一的 `Reveal` 会重复淡入）、
  `FolderTruth`（上块要做「文案隐去、原地换成复制动画」的交接）。

### 窄版的两个反复踩到的坑

1. **`transform: scale()` 不改变布局盒子。** 缩放后的复刻件仍按原尺寸参与竖向布局，
   会把整组顶出一屏。所以凡是缩放的复刻件，外层都写出缩放后的实际占位
   （`OfflineLogin` 的 `31rem × 19.84rem`、`AutoUpdate` 的 `22rem × 16rem`），
   内层 `transform-origin: 0% 0%`。
2. **层叠区的高度要写死。** 几张图先后进出时若让容器自己撑高，
   上面的文案会被顶来顶去（`Chinese` / `Upstream` 都是 `24rem × 22rem`）。

`Tilt` 另外有一个全局的角度衰减 `NARROW_DAMP = 0.5`：同样的 `rotateY`，
68rem 宽的截图转 9° 只是右缘略微后退，26rem 的转 9° 会让右侧三分之一明显压扁、
界面小字糊掉。角度统一按这个系数收，各节不必各自再调一遍。

版式切换时文档高度整体改变，[src/App.vue](../src/App.vue) 里
`watch(narrow, () => nextTick(refreshProgress))` 负责让所有节重测一次。

### 窄版还做了的杂事

- 顶栏：Bilibili / GitHub 只留图标（`title` 仍说明它们是什么），下载按钮保留文字。
- 章节轴：贴到屏幕右缘、整体收窄，章节名彻底不渲染 ——
  触屏没有悬停，留着它只会让手指擦过右缘时误触发跳转。
- `@media (hover: none)` 下取消顶栏的 hover 态，否则点一下会「卡」在 hover 样式里。
  这条写在 TopBar 自己的 `scoped` 样式里而不是全局 —— 放全局会和 scoped 规则同权重，
  结果取决于样式表注入顺序。
- `-webkit-tap-highlight-color: transparent` 去掉点击时的灰块；
  `overscroll-behavior-x: none` 掐掉横向回弹（窄版有几处元素故意伸出屏外）。
- 流体背景的渲染上限降到 `640×480`（宽版 `1280×720`）：
  手机 GPU 弱得多，而背景是压在 0.62 不透明度深灰后面的氛围层，
  分辨率降一半看不出来，掉帧看得出来。
- `index.html` 加 `<meta name="theme-color" content="#1a1a1a">`，
  让地址栏 / 状态栏与页面底色一致。
- 视口 `<meta>` 保持 `width=device-width, initial-scale=1.0`，
  **不加** `maximum-scale` / `user-scalable=no` —— 不阻止双指缩放。

---

## 二、动画原语

| 组件 | 职责 |
| --- | --- |
| [Stage.vue](../src/components/Stage.vue) | spacer + sticky + 固定 rem 画布，作用域插槽把 `p` 交给子内容 |
| [Reveal.vue](../src/components/Reveal.vue) | 渐显 + 上浮进 / 上浮出，可选入场模糊 |
| [Tilt.vue](../src/components/Tilt.vue) | 轻微 3D 倾斜。默认绕基准角做极小来回位移（`drift`）；给了 `xTo` / `yTo` 就改成随 `p` 单向扫到目标角；给了 `perspective` 则自带局部透视 |
| [Copy.vue](../src/components/Copy.vue) | 眉标 + 标题 + 正文 + 小字注解的排版单元 |
| [ImageFrame.vue](../src/components/ImageFrame.vue) | 全站统一的截图边框（圆角 + 描边 + 阴影） |

`Reveal` 的参数与公式：

```ts
{ inStart: 0, inEnd: 0.16, outStart: 0.84, outEnd: 1, distance: 1.6, noExit: false, blur: 0 }

rise      = smooth(phase(p, inStart, inEnd))
fall      = noExit ? 0 : smooth(phase(p, outStart, outEnd))
opacity   = min(rise, 1 - fall)
translateY = mix(distance, 0, rise) - mix(0, distance, fall)
```

`phase(p,a,b)` 把 `p` 归一化到 `[a,b]` 区间，`smooth` 是 smoothstep。
错开各元素的 `inStart/inEnd` 即可得到层次分明的入场，而不需要任何延时。
最后一屏用 `noExit`（页面终点，不该再淡出）。

### `perspective`：为什么大角度旋转会看起来像被压扁

舞台（`main.css` 的 `.perspective`）统一给 `perspective: 160rem`。这个距离对
「桌面上的实物」那种几度的小倾斜是够的，但相对元素自身尺寸太远了 ——
一张 68rem 宽的图放在 160rem 远处，投影已经接近正交，`rotateX` 的效果几乎只剩
纵向缩短，近的那条边并没有明显变大，于是看起来是「被压扁」而不是「在转」。

所以 `Tilt` 有一个可选的 `perspective`（rem），给了就在 transform 列表的**最前面**
写出 `perspective(Nrem)`（必须是第一个函数，否则不作用于后面的旋转）。
它以元素自己的 `transform-origin` 为消失点，距离近得多，盖过舞台那个远距离透视，
近大远小就出来了。经验值取元素自身宽度上下：首屏主图 68rem 宽用 72rem，
Migration 视频 66rem 用 70rem，FolderTruth 截图 52rem 用 58rem。

只有真正需要「转面」的元素才给，其余保持舞台的统一透视。

### `TIGHTEN`：节与节之间的空档

原来节交界处会出现一长段「上一屏已经淡完、下一屏还没开始」的空白滚动。
舞台覆盖本身是没有缝的（第 N 节 `p=1` 时它的 sticky 舞台正好铺满视口，
第 N+1 节接手），问题全在淡入淡出窗口开得太宽。

各节的 `inStart` / `outEnd` 决定出场顺序，不能动。所以 `Reveal` 里加了一个收紧系数：

```ts
const TIGHTEN = 0.5
inEnd    = inStart + (inEnd - inStart) * TIGHTEN
outStart = outEnd - (outEnd - outStart) * TIGHTEN
```

窗口分别向 `inStart` 和 `outEnd` 两端收紧，内容更早到位、更晚离开，
交界处的空档随之压缩，而出场顺序完全不变。`1` = 用原始区间，越小越紧凑。

绕开 `Reveal` 自己算透明度的两节（`HeroSection` 因为 `p=0` 必须已完全可见，
`FolderTruthSection` 因为要在同一位置做文案→动画的交接）拿不到 `TIGHTEN`，
它们的区间是手写收紧的。改动这两节时要记得同步。

另外，所有 section 的 `:length` 也整体乘了 2（合计 6660vh），见 `docs/CONTENT.md`。

缓动函数集中在 [src/lib/ease.ts](../src/lib/ease.ts)：`clamp01 / phase / smooth / unsmooth / mix / window01 / floatY / round`。

---

## 二之二、可拖动的展示物

三个展示物可以直接用手拖：**无广告的对比条**、**自定义背景的滚轮**、**主题色的色相条**。

### 拖动没有绕开「一切都是滚动的函数」

关键在于拖动**不驱动动画**，它只改滚动位置：

```
手指位置 → 反解该节的位置公式 → 得到进度 p → scrollTo(该节 p 处) → 照旧由 p 算画面
```

所以拖完松手、接着滚滚轮，元素从手指离开的地方继续走；右侧章节轴上的进度条
也跟着一起动 —— 拖动与滚动始终是同一个量，不存在两套状态需要对齐。

反解那一步需要缓动曲线的反函数，`ease.ts` 里的 `unsmooth`：

```
smoothstep  y = x²(3-2x)   在 [0,1] 单调，闭式反函数
反函数      x = 1/2 - sin(asin(1 - 2y) / 3)
```

少了这一步，手指按在 43% 处、松手后画面会跳到别处 —— 那就不是同一个量了。

### 具体实现

| 件 | 文件 | 作用 |
| --- | --- | --- |
| 反解公式 | `lib/ease.ts` `unsmooth` | smoothstep 的反函数 |
| 反向驱动 | `lib/scroll.ts` `seekProgress(el, p)` | 解 `measure()` 那条进度公式的逆，`scrollTo` 过去再 `refreshProgress()` |
| 指针管线 | `composables/useProgressDrag.ts` | `setPointerCapture`、归一化坐标、`touch-action` |

`useProgressDrag` 用 `el.closest('[data-stage]')` 现场找所属的 section ——
`Stage` 的根 `<section>` 带 `data-stage` 标记，也正是 `observeProgress` 观察的那个元素。
**不用 provide / inject**：可拖动的组件写在作用域插槽里，注入链未必如直觉那样穿过 `Stage`；
DOM 上的父子关系是确定的。

**为什么是标记而不是 `closest('section')`。** 复刻件自身可能就是 `<section>` ——
`HueSlider` 照抄了启动器的标签，于是 `closest('section')` 会先匹配到复刻件自己，
`seekProgress` 拿它的 `offsetHeight` 减视口高算出负行程，撞上 `if (range <= 0) return`，
**静静地什么都不做**。对比条与滚轮中间没有 `<section>`，所以当初只有色相条拖不动。
标记把「哪个元素是一节」这件事写成显式约定，不再依赖标签名的巧合。

两条刻意的选择：

- **拖动不走 `smoothY` 输入平滑，直接 `snap()`。** 手指按在 43% 的位置上，
  画面就该在 43%，落后半拍会让人觉得元素粘手。平滑是为了补偿滚轮的跳跃输入，
  拖动本来就是连续输入 —— 这与 `resize` 直接 `snap()` 是同一个理由。
- **`touch-action: pan-y`。** 横向手势被元素接走，竖着滑仍然翻页。
  否则手指落在对比条上就再也滚不动了。

### 三处各自的映射

| 展示物 | 映射方式 | 公式 |
| --- | --- | --- |
| `SplitCompare` | 位置式 | `t = unsmooth((fx·100 - 2) / 96)`，`p = from + t·(to - from)` |
| `BackgroundWheel` | 位移式 | 相邻两张的屏幕间距 `sin(step)·radius` rem，`Δindex = -dx / 间距` |
| `HueSlider` | 位置式（去掉 thumb 死区） | `f = (fx - inset/2) / (1 - inset)`，`inset = 18px / offsetWidth` |

**为什么滚轮用位移式而不是位置式。** 圆弧上的图不是一条线性刻度，
「按到哪张就跳到哪张」会让指下的那张图跟着手指一起变形、往后退，很怪。
改成「手指横向走过一张的间距就翻过一张」，指下的画面跟着手走。
（验算：`step=29° radius=42rem` 时一张的间距是 `sin29°×42 ≈ 20.4rem`，
横拖这么远正好换一张。）

对比条与色相条反过来 —— 它们本来就是一条线性刻度，位置式才符合直觉。
对比条的把手是**整张图**，不必先精确抓住那条 2px 的线。

**色相条最左侧 10.6% 拖不到。** 这一节的色相从启动器默认的 38 起步（`38/360 = 10.6%`），
那段区间没有对应的进度，拖过去一律停在本节起点。滚动时同样不会出现那一段，
所以这不是缺陷。

### 与「复刻件不可点击」的关系

色相条是复刻件（`.replica`），其余两个不是。`main.css` 因此开了一个窄口子：

```css
.replica .replica-drag { pointer-events: auto !important; cursor: ew-resize !important; }
```

两个类名的特异性高于 `.replica *`，所以在同为 `!important` 的声明里胜出。

**只放开这一层，不放开后代。** 没有 `.replica-drag *` 那条 —— 里面那个
`<input type="range">` 必须继续吃 `.replica *` 的 `pointer-events: none`，
否则浏览器会把它当真滑块自己拖起来（`readonly` 对 `range` 是无效的），
和 `useProgressDrag` 抢同一个手势。拦掉之后指针直接落在轨道容器上，只有一个处理者。

这没有把复刻件变成真控件：那个 `<input type="range">` 仍然是 `readonly`、
仍然只由 `hue` prop 决定，拖动改的是**滚动位置**而不是控件的值。
点它不会有任何界面反应 —— 能拖的是页面，不是滑块。

---

## 二之三、追赶式擦洗（视频）

`ScrubVideo` 的播放头不再直接赋成进度对应的时刻，而是**追赶**它。

原因是视频与别的元素不是一回事：其余元素每帧都能画出任意中间态，
而解码器只能落到关键帧附近，一次跳跃式的 seek 看起来就是「咔」地换了一帧，
旁边的图片、倾斜、渐显却在连续地走 —— 同一屏里出现两种时间感。

用的是**与滚动位置平滑完全同一条公式、同一个半衰期**：

```ts
// lib/scroll.ts —— 导出给需要追赶的地方共用，改 HALF_LIFE 一处，全站手感一起变
export const SMOOTH_HALF_LIFE = 120
export function chase(current, target, dt, halfLife = HALF_LIFE) {
  return current + (target - current) * (1 - Math.pow(2, -dt / halfLife))
}
```

这是有意加的**第二道**滤波：`p` 本身已经平滑过一次，视频再滤一次，
于是它的黏滞感与整页一致，而不是比整页更跳。

仍然没有自走的时间线：追赶的目标始终只由 `p` 决定，
收敛到目标（差值 ≤ 0.008s）就**停止排帧**，静止时零开销；
`prefers-reduced-motion` 下退回直接对齐。

站内基于时间的东西因此变成四处，都是「输入/输出的滤波或界面反馈」，
不是内容动画：`smoothY` 的输入平滑、`ScrubVideo` 的播放头追赶、
`ScrollHint` 箭头的浮动、`SectionRail` 的悬浮过渡。

---

## 三、启动器 UI 复刻规范

需求要求「展示元素时必须参考启动器代码以获得完全相同的显示效果」。做法：

1. **照抄 token 与类名**。启动器的 Tailwind preset 与 `variables.scss` 里的
   色值 / 圆角 / 阴影已搬进 [src/styles/main.css](../src/styles/main.css) 的 `@theme` 与 `:root`，
   复刻件里直接写 `bg-bg-raised`、`border-surface-5`、`text-contrast` 等同名类。
2. **图标 SVG 路径逐字复制**，见 [LauncherIcon.vue](../src/components/launcher/LauncherIcon.vue)。
3. **文案取自启动器的 zh-CN 语言包**，不自己编。
4. **原生 1:1 尺寸构建，再用外层 `transform: scale(N)` 放大**到宣传所需的视觉体量，
   并显式指定 `transform-origin` 来控制它从哪条边出画。
5. **不可点击**：根节点带 `.replica`，强制 `pointer-events: none` / `user-select: none`。
   唯一的例外是主题色滑块的轨道，它带 `.replica-drag` 以便用手拖 ——
   拖的是滚动位置而不是控件的值，那个 `<input>` 仍然 `readonly`，
   点它不会有任何界面反应。细节见「二之二、可拖动的展示物」。
6. **对辅助技术隐藏**：复刻件根节点带 `aria-hidden="true"`。
   它们是「界面示意图」，语义由旁边的正文承担；
   否则屏幕阅读器会把假的账号列表、假的通知、假的滑块当成真控件念出来。

复刻件清单：

| 组件 | 对应启动器位置 |
| --- | --- |
| [NavTabsReplica.vue](../src/components/launcher/NavTabsReplica.vue) | 顶部实例库切换器 |
| [HueSlider.vue](../src/components/launcher/HueSlider.vue) | 外观设置 · 主题色滑块 |
| [BackgroundDropZone.vue](../src/components/launcher/BackgroundDropZone.vue) | 外观设置 · 自定义背景拖拽框 |
| [OfflineLoginDemo.vue](../src/components/launcher/OfflineLoginDemo.vue) | 右侧栏 Accounts card + 离线登录 Modal |
| [UpdateToastDemo.vue](../src/components/launcher/UpdateToastDemo.vue) | `PopupNotificationPanel` + `ProgressBar` |
| [FolderCopyDemo.vue](../src/components/launcher/FolderCopyDemo.vue) | 非复刻：手绘的文件管理器示意（用于「文件夹即真相」） |
| [Cursor.vue](../src/components/launcher/Cursor.vue) | 非复刻：动画用的鼠标指针 |

### 测量陷阱（已踩过）

复刻件外层套了 `scale()` / `rotateY()`，`getBoundingClientRect()` 返回的是**变换后**的坐标，
而动画里的光标位置是**未变换的局部 rem**。所以 `OfflineLoginDemo` 里的 `centerOf()`
用 `offsetLeft` / `offsetTop` / `offsetParent` 逐层累加，只依赖布局、不受变换影响。

还有两个坑，都表现为「光标停在按钮旁边而不是按钮上」：

- **光标的热点是箭头尖端，不是它的盒子左上角。** `Cursor.vue` 的 SVG 是 1.5rem 见方、
  viewBox 24 单位，path 起点（尖端）在 `(5, 2.5)`，也就是盒子内 `(0.3125rem, 0.15625rem)` 处。
  按盒子左上角对位会让整个箭头往右下偏那么多 —— 在放大 1.3~2.6 倍的复刻件上肉眼可见。
  现在 `x` / `y` 指的是尖端，`transform-origin` 也设到尖端（否则按下时的 `scale(0.88)`
  会把尖端一起挪走），点击涟漪同样以尖端为圆心。
- **锚点只量一次会永远错下去。** `onMounted` 那一刻未必是最终布局：图标 SVG、
  Steve 头像、本机装了 Inter 时的字体替换都可能在挂载之后才改盒子尺寸。
  现在 `measure()` 有三个触发点：`resize`、`document.fonts.ready`、
  以及「进度进入 `0.1 → 0.8` 这段」的那一帧（只在布尔值翻转时触发，不会每帧强制布局）。
  第三个能兜住前两个盖不到的情况，比如版式在宽窄之间切换后 rem 变了。

---

## 四、主题色联动

调色板由单个自定义属性 `--brand-hue` 驱动。
[HueDriver.vue](../src/components/HueDriver.vue) 在副作用里（而不是渲染函数里）
把当前 hue 写到 `document.documentElement`，卸载时移除——
于是「自定义主题色」那一节向下滚动会实时改变整站配色。

初始值 `38` 抄的是启动器的默认色相（`use-theme.ts` 里 `hueValue` 的默认值），
所以页面刚打开时的配色与刚装好的启动器一致。

### 色相的闭环：38 → 360 ≡ 0 → 38

整条色相旅程跨两节，是一个闭环：

| 阶段 | 谁负责 | 值 |
| --- | --- | --- |
| 绕圈 | `ThemeColorSection` `p` 0.12→0.9 | `38 → 360`，单调上升 |
| 到顶 | `ThemeColorSection` `p` 0.9→1 | 滑块停在最右端；**驱动值换成 0** |
| 空档 | 两节之间约一屏 | 保持 0 不动 |
| 收回 | `BackgroundSection` `p` 0.04→0.4 | `0 → 38` |

`38 → 360` **中途不回头**：色相往回走会让人误以为自己滚错了方向。
到顶那一步用的是取模，`drivenHue = hueOf(p) % 360`，只在正好 360 的端点上生效 ——
色相环上 360° 与 0° 是同一个颜色，所以画面上什么都不跳，
只是把「已经绕完一整圈、回到起点」落实到数值上。
滑块显示仍读未取模的 `hueOf`，所以它停在最右端而不是跳回最左端。

`BackgroundSection` 把值收回默认色相，是因为它后面的七节讲的都不是主题色，
停在一个随机色相上会让人以为那才是产品的默认外观。那一节没有色相条，
所以这段变化只体现在界面配色与流体背景上。

### 为什么 `HueDriver` 需要 `active`

所有 section 从头到尾都挂载着，所以两个 `HueDriver` 同时存在。
若都无条件写 `--brand-hue`，谁最后更新谁说话，顺序还取决于组件更新次序 —— 不可控。
约定是每个节只在自己真正负责的进度区间里 `active`：
`ThemeColorSection` 用 `p < 1`，`BackgroundSection` 用 `p > 0`。
两者不可能同时成立（前者 `p=1` 之后后者才 `p>0`），
而中间那段没人 `active` 的空档里变量保持上一个写入值不动 ——
那正好就是「停在最头上」的那一屏。

`@theme` 里的 `--color-brand` 必须写成字面表达式（`var(--color-green-500)`）
而不是 `var(--color-brand)`，否则会与 `:root` 的同名声明构成自引用循环。

`--brand-hue` 还有一个 JS 侧的孪生体：[src/lib/theme.ts](../src/lib/theme.ts) 的 `brandHue` ref。
WebGL 背景拿不到 CSS 变量（它要的是具体颜色字符串），而每帧
`getComputedStyle(documentElement)` 会白白触发样式重算。所以 `HueDriver` 一次写两处，
需要颜色值的地方读这个 ref。**唯一的写入方是 `HueDriver`**，
`DEFAULT_BRAND_HUE` 必须与 `main.css` 的 `:root { --brand-hue }` 保持一致。

---

## 五、流体背景

[src/components/FluidBackground.vue](../src/components/FluidBackground.vue)。
构图参考开源音乐播放器 [Folia](https://github.com/chthollyphile/folia-major) 的
「隐现 / latent」背景，实现用 [Paper Shaders](https://shaders.paper.design)
（`@paper-design/shaders`，Apache-2.0，零传递依赖）。

三层，自下而上：

| 层 | 内容 |
| --- | --- |
| 流体 | `meshGradientFragmentShader`，6 色的色团在有机噪声里游动（`distortion 0.8` / `swirl 0.1` / `grainOverlay 0.01`），外层 `scale(1.025)` 让切口落在视口外，`saturate(1.04) brightness(0.94)` |
| 像素 | `ditheringFragmentShader`，`shape=warp` + `type=4x4` 的有序抖动点阵（`pxSize 2.5`），`scale(1.015)`，`mix-blend-mode: soft-light`，不透明度 `0.55` |
| 压暗 | 一层纯 `--surface-1`，不透明度 `0.62` |

soft-light 是关键：点阵混进流体的明暗里，看起来是「流体自己的颗粒」，
而不是盖在上面的一张网。除压暗层的数值外，参数都沿用 Folia 的
`DEFAULT_LATENT_BACKGROUND_TUNING`。压暗从它的 `0.35` 提到 `0.62`，
因为 Folia 的背景后面是大字歌词，本站正文只有 1rem 上下，色团必须退到氛围的位置。

### 配色（对应需求「主题色为主 + 少量高光白 + 大量深灰」）

流体层六格里深灰占三格，所以色团大部分时间是暗的：

```
hsl(h, 56%, 62%)   ← --color-green-500，启动器品牌色本身
hsl(h, 31%, 26%)   ← 同色相压暗，品牌色到深灰之间的过渡
#1a1a1a            ← --surface-1
#202020            ← --surface-2
#111111            ← 比页面底色更暗，留出真正的暗区
hsl(h, 26%, 93%)   ← --color-text-primary，唯一的高光格
```

像素层 `colorBack: #1a1a1a` / `colorFront:` 品牌色 —— 点阵是「主题色的颗粒」。
`h` 来自 `brandHue` ref，`watch` 到它变化就 `setUniforms` 重新上色，
于是「自定义主题色」那一节滚动时背景跟着整站一起改色。

`getShaderColorFromString` 的 hsl 正则只吃逗号写法且分量必须是整数，
所以颜色一律经 `lib/theme.ts` 的 `hsl()` 拼装（内部 `Math.round`）——
`ThemeColorSection` 的 `hueOf` 返回的是两位小数。

### 时间来自滚动，不是墙上时钟

Folia 靠音频与 rAF 推进 `u_time`。本站的铁律是「动画量是滚动位置的纯函数」，
所以两个 `ShaderMount` 都以 `speed = 0` 创建，改由 `observeScrollY` 推：

```ts
const MESH_FRAME_PER_PX = 0.36
const DITHER_FRAME_PER_PX = 0.12

stopScroll = observeScrollY((smoothY) => {
  meshMount?.setFrame(smoothY * MESH_FRAME_PER_PX)
  ditherMount?.setFrame(smoothY * DITHER_FRAME_PER_PX)
})
```

读 `shader-mount.js` 确认这条路是干净的：`render()` 里
`if (this.currentSpeed !== 0) { … } else { this.rafId = null }`，
即 **speed 0 时内部 rAF 完全不排队**；而 `setFrame(ms)` 直接赋 `currentFrame`
并同步重绘一次。于是「流动」等于「在滚」，手一停画面就停，静止时零开销。

两个速率的比例 `0.36 : 0.12` 沿用 Folia 默认的 `meshSpeed 0.3 : ditheringSpeed 0.1`：
流体走得快、点阵走得慢，两层不会同步得像一整块。
想换成参考实现那种自走的缓慢漂移，把两个常量改成 `setSpeed` 的入参即可，是一行的事。

背景本身 `position: fixed`，不随文档滚动 —— 它的「运动」全部由着色器时间承担，
与第 1 条「元素不随页面上移」是同一条规矩。`maxPixelCount = 1280×720`、
`minPixelRatio = 1`，够铺满基准分辨率又不至于在 4K 上白烧 GPU。

### 层叠：为什么 `body` 要 `isolation: isolate`

背景用 `-z-10` 铺在所有内容后面。`body` 若不是层叠上下文，这个负层级会一路冒到
根元素的层叠上下文里 —— 按绘制顺序，`body` 自己的 `--surface-1` 底色反而画在它上面，
背景被遮死。`main.css` 因此给 `body` 加了 `isolation: isolate`：
只造层叠上下文，不像 `position: relative` 那样改变后代绝对定位的包含块。

各节舞台本身是透明的，只有 `HeroSection` 与 `FolderTruthSection` 的图片框
带 `bg-surface-2`（那是截图边框，本来就该是实心的）。

---

## 六、下载与系统识别

### 发布源

安装包直接来自 git.gay 上的 `celestial-launcher/Celestial`，
和启动器自己的自动更新**同一个渠道**（对照启动器的
`apps/app-frontend/src/helpers/update.ts`：`REPO_OWNER` / `REPO_NAME` / `releases/latest`）。

[src/lib/release.ts](../src/lib/release.ts) 在浏览器里直接打
`https://git.gay/api/v1/repos/celestial-launcher/Celestial/releases/latest`。
Forgejo 这个接口回 `Access-Control-Allow-Origin: *`，所以静态站不需要任何代理或构建期烘焙。

- 模块级 ref + `started` 兜底，`useRelease()` 被多个组件调用也只请求一次。
- 跳过 `draft` / `prerelease`。
- 任何一步失败（网络、WAF、字段缺失）都退化成指向发布页 `RELEASES_PAGE`，
  下载入口不会变成死链。
- `failed` 为真时页面上会多一行说明，而不是静默失败。

启动器的 `apps/app/src/main.rs` 里有条注释提到 git.gay 前面挂着 WAF，
会对没有 / 伪造 User-Agent 的请求回 403。那是 Rust 端下载器的事，
浏览器 `fetch` 自带正常 UA，实测可用。

### 系统识别

[src/lib/platform.ts](../src/lib/platform.ts) 先看 `navigator.userAgentData.platform`，
不可用时退回 `userAgent` 字符串。

含移动端关键字的一律判为 `unknown` —— Android 的 UA 里带 `linux`，
不做这层拦截手机访客会被推荐一个 AppImage。`unknown` 时按钮变成「查看全部安装包」。

各系统按扩展名优先级挑主推包：

| 系统 | 优先顺序 |
| --- | --- |
| Windows | `-setup.exe` → `.exe` → `.msi` |
| macOS | `.dmg` → `.app.tar.gz` |
| Linux | `.appimage` → `.deb` → `.rpm` |

同平台没被选中的格式进 `alternates`，在主按钮下面按扩展名大写列出。

### 图标

`src/assets/icons/` 里的 `windows / apple / linux / github` 逐字复制自启动器
`packages/assets/external/`，`arrow-down` 来自 `packages/assets/icons/`；
`bilibili` 上游没有，是手写的。

它们用 `?raw` 导入再 `v-html` 内联（见 [brand-icons.ts](../src/lib/brand-icons.ts) 与
[BrandIcon.vue](../src/components/BrandIcon.vue)），
这样 `fill="currentColor"` 还有效、能跟着 `color` 走；
`<img>` 做不到。`BrandIcon` 尺寸写成 `1em × 1em` 以跟随 `font-size`，
并且 `:deep(title) { display: none }` —— 上游 SVG 带 `<title>`，内联后会当可见文字渲染出来。

品牌图标（`celestial-colored.svg` / `celestial.svg`）与启动器
`apps/app-frontend/src/assets/` 下的同名文件逐字节一致。
站内一律用彩色版，包括 `index.html` 的 favicon。
