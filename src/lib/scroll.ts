/**
 * 全局滚动引擎
 *
 * 设计约束（来自需求）：
 *  1. 页面元素不随滚动位移 —— 定位由 CSS sticky 完成，这里只输出「进度」。
 *  2. 动画量是「平滑后的滚动位置」的纯函数：滚多少动多少，
 *     但不要求逐帧与滚轮严格相等。鼠标滚轮是一格一段的跳跃输入，
 *     若严格对齐就会「咔」地切到目标位置、看不完过渡；
 *     所以这里让一个内部位置 smoothY 以指数衰减追赶真实 scrollY，
 *     所有进度都由 smoothY 算出。追上之后立刻停帧，不做任何空转。
 *  3. 仍然没有 CSS transition / animation：唯一的时间参与就是这一处追赶，
 *     它是「输入平滑」，不是给每个元素各自加过渡。
 *
 * 一个 section 的结构是：
 *   <section>            高度 N × 100vh，充当滚动行程（spacer）
 *     <div sticky>       高度 100vh，被钉在视口里的「舞台」
 *   </section>
 * 进度 p = (smoothY - sectionTop) / (sectionHeight - viewportHeight)
 * p=0 时舞台刚被钉住，p=1 时舞台即将解除钉住。
 */

type Callback = (progress: number) => void

interface Entry {
  el: HTMLElement
  cb: Callback
  last: number
}

const entries = new Set<Entry>()

/**
 * 页面级滚动量订阅者（顶栏、章节轴、滚动提示等站点外壳用）。
 * 和 section 进度共用同一个 scroll 监听与同一个 rAF，
 * 保证整站始终只有一个滚动监听器。拿到的也是平滑后的位置。
 */
type ScrollCallback = (scrollY: number, viewportHeight: number) => void
const scrollSubscribers = new Set<ScrollCallback>()

let frame = 0
let listening = false

/** 量化步长：1/2000 足够细腻，同时避免浮点噪声引起的无意义重算。 */
const QUANT = 2000

/**
 * 追赶参数。
 *
 * HALF_LIFE 是「剩余距离减半所需的毫秒数」，用它而不是「每帧走百分之几」
 * 是为了让 60Hz 与 144Hz 屏幕上的手感一致。
 * 值越大越黏、过渡看得越完整，代价是跟手感下降。
 */
const HALF_LIFE = 120
/** 距离小于这个像素数就直接归位并停帧，免得永远差一点点、rAF 停不下来。 */
const SNAP_EPSILON = 0.4

/**
 * 对外公开的半衰期，以及这条追赶公式本身。
 *
 * 除了滚动位置，还有别的量需要「追赶目标而不是瞬移过去」——
 * 目前是 `ScrubVideo` 的播放头（见 docs/DESIGN.md「七、追赶式擦洗」）。
 * 把公式放在这里导出，而不是在各处各写一遍，
 * 是为了保证它们的黏滞手感与滚动本身**逐字相同**：
 * 改 HALF_LIFE 这一个数，全站的追赶感一起变。
 */
export const SMOOTH_HALF_LIFE = HALF_LIFE

/**
 * 指数衰减追赶：dt 毫秒后，current 与 target 的剩余距离为 2^(-dt/halfLife)。
 * 纯函数，不含任何全局状态。
 */
export function chase(current: number, target: number, dt: number, halfLife = HALF_LIFE): number {
  return current + (target - current) * (1 - Math.pow(2, -dt / halfLife))
}

/** 无障碍：用户要求减少动效时不做平滑，直接对齐真实滚动位置。 */
const reduceMotion =
  typeof window !== 'undefined' && window.matchMedia
    ? window.matchMedia('(prefers-reduced-motion: reduce)')
    : null

/** 用户是否要求减少动效。追赶类的效果都要读它一次。 */
export function prefersReducedMotion(): boolean {
  return reduceMotion?.matches === true
}

let smoothY = 0
let lastTime = 0
/** 平滑位置是否已初始化（首次注册时对齐当前滚动位置，避免从 0 滑过来）。 */
let primed = false

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v
}

/** 把平滑位置强制对齐到真实滚动位置（初始化、resize、减少动效时用）。 */
function snap(): void {
  smoothY = window.scrollY
  primed = true
}

/**
 * 推进平滑位置，返回是否还没追上（需要继续排帧）。
 */
function advance(now: number): boolean {
  const target = window.scrollY

  if (!primed || reduceMotion?.matches) {
    smoothY = target
    primed = true
    lastTime = now
    return false
  }

  const dt = lastTime === 0 ? 16.7 : Math.min(now - lastTime, 100)
  lastTime = now

  const distance = target - smoothY
  if (Math.abs(distance) <= SNAP_EPSILON) {
    smoothY = target
    return false
  }

  // 指数衰减：dt 毫秒后剩余距离为 2^(-dt/HALF_LIFE)
  smoothY = chase(smoothY, target, dt)
  return true
}

function measure(now: number): void {
  frame = 0
  const moving = advance(now)

  const viewportHeight = window.innerHeight
  const scrollY = window.scrollY
  const y = smoothY

  // 先集中读取几何信息，再统一写回，避免读写交错导致的强制同步布局。
  const pending: Array<[Entry, number]> = []

  for (const entry of entries) {
    const rect = entry.el.getBoundingClientRect()
    // 用真实 scrollY 还原文档坐标，再用平滑位置算进度
    const sectionTop = rect.top + scrollY
    const range = entry.el.offsetHeight - viewportHeight

    let progress: number
    if (range <= 0) {
      progress = sectionTop - y <= 0 ? 1 : 0
    } else {
      progress = (y - sectionTop) / range
    }

    const quantized = Math.round(clamp01(progress) * QUANT) / QUANT
    if (quantized !== entry.last) {
      entry.last = quantized
      pending.push([entry, quantized])
    }
  }

  for (const [entry, progress] of pending) {
    entry.el.style.setProperty('--p', String(progress))
    entry.cb(progress)
  }

  for (const cb of scrollSubscribers) cb(y, viewportHeight)

  // 还没追上目标就继续排帧；追上了立刻停，不空转。
  if (moving) schedule()
}

function schedule(): void {
  if (frame !== 0) return
  frame = requestAnimationFrame(measure)
}

function onResize(): void {
  // 尺寸变化时构图会跳，再做平滑只会显得拖沓
  snap()
  for (const entry of entries) entry.last = Number.NaN
  schedule()
}

function ensureListening(): void {
  if (listening) return
  listening = true
  if (!primed) snap()
  window.addEventListener('scroll', schedule, { passive: true })
  window.addEventListener('resize', onResize, { passive: true })
}

function teardownIfIdle(): void {
  if (entries.size > 0 || scrollSubscribers.size > 0 || !listening) return
  listening = false
  window.removeEventListener('scroll', schedule)
  window.removeEventListener('resize', onResize)
  if (frame !== 0) {
    cancelAnimationFrame(frame)
    frame = 0
  }
  lastTime = 0
  primed = false
}

/** 注册一个 section，返回注销函数。注册后会立即算一次初始进度。 */
export function observeProgress(el: HTMLElement, cb: Callback): () => void {
  const entry: Entry = { el, cb, last: Number.NaN }
  entries.add(entry)
  ensureListening()
  schedule()

  return () => {
    entries.delete(entry)
    teardownIfIdle()
  }
}

/** 供外部（如窗口尺寸变化后重排、图片加载完成）主动触发一次重算。 */
export function refreshProgress(): void {
  snap()
  for (const entry of entries) entry.last = Number.NaN
  schedule()
}

/**
 * 反向操作：把某个 section 的进度**直接设成** p。
 *
 * 站内有三个展示物可以用手拖（对比条、背景滚轮、色相条）。它们不是
 * 「另一套动画」—— 拖动只是换了个方式改滚动位置，改完之后一切照旧由
 * 进度算出来。所以这里做的事就是解 measure() 里那条公式的逆：
 *
 *   p = (y - sectionTop) / (offsetHeight - viewportHeight)
 *   ⇒ y = sectionTop + p × (offsetHeight - viewportHeight)
 *
 * 然后 `scrollTo` 过去、`refreshProgress()` 立刻对齐。
 * **拖动不走输入平滑**：手指按在 43% 的位置上，画面就该在 43%，
 * 落后半拍会让人觉得元素粘手。这与 resize 直接 snap() 是同一个理由 ——
 * 平滑是为了补偿滚轮的跳跃输入，而拖动本来就是连续输入。
 *
 * @param el section 元素（`Stage` 的根，也就是 observeProgress 观察的那个）
 */
export function seekProgress(el: HTMLElement, p: number): void {
  const range = el.offsetHeight - window.innerHeight
  if (range <= 0) return
  const sectionTop = el.getBoundingClientRect().top + window.scrollY
  const y = sectionTop + clamp01(p) * range
  window.scrollTo(0, Math.round(y))
  refreshProgress()
}

/**
 * 订阅平滑后的页面滚动量本身（而不是某个 section 的进度）。
 * 注册后立即回调一次当前值，返回注销函数。
 */
export function observeScrollY(cb: ScrollCallback): () => void {
  scrollSubscribers.add(cb)
  ensureListening()
  cb(smoothY, window.innerHeight)
  schedule()

  return () => {
    scrollSubscribers.delete(cb)
    teardownIfIdle()
  }
}
