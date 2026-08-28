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

/** 无障碍：用户要求减少动效时不做平滑，直接对齐真实滚动位置。 */
const reduceMotion =
  typeof window !== 'undefined' && window.matchMedia
    ? window.matchMedia('(prefers-reduced-motion: reduce)')
    : null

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
  smoothY += distance * (1 - Math.pow(2, -dt / HALF_LIFE))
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
