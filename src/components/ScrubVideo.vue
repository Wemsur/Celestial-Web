<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'

import { clamp01 } from '@/lib/ease'
import { chase, prefersReducedMotion } from '@/lib/scroll'

/**
 * 滚动进度驱动的视频
 *
 * 不自动播放、不显示任何控件；播放位置 = 滚动进度。
 * 视频从不 play()，只改 currentTime，所以停止滚动画面就停住。
 *
 * ## 播放头是「追赶」的，不是直接跳过去的
 *
 * 早先的做法是把 `currentTime` 直接赋成进度对应的时刻。问题在于视频 seek
 * 与别的动画不是一回事：其余元素每帧都能画出任意中间态，而解码器只能落到
 * 关键帧附近，一次跳跃式的 seek 看起来就是「咔」地换了一帧，
 * 旁边的图片、倾斜、渐显却在连续地走 —— 同一屏里两种时间感。
 *
 * 所以这里让播放头自己以指数衰减去追目标时刻，用的是**与滚动位置平滑
 * 完全同一条公式、同一个半衰期**（`chase` / `SMOOTH_HALF_LIFE`，见 lib/scroll.ts）。
 * 这是有意加的第二道滤波：`p` 本身已经平滑过一次，视频再滤一次，
 * 于是它的黏滞感与整页一致，而不是比整页更"跳"。
 *
 * 仍然没有违反「动画量是滚动位置的纯函数」这条：追赶的目标始终只由 `p` 决定，
 * 手一停，播放头收敛到目标就**停止排帧**（不留常驻 rAF），没有任何自走的时间线。
 * `prefers-reduced-motion` 下退回直接对齐。
 *
 * 注意：seek 的流畅度取决于编码的关键帧密度，
 * 建议导出时用「每 0.1s 一个关键帧」（见 docs/ASSETS.md）。
 */
const props = withDefaults(
  defineProps<{
    p: number
    src?: string
    /** 视频不可用时显示的占位图 */
    poster?: string
    /** 进度映射区间：区间外分别停在首帧与末帧 */
    from?: number
    to?: number
  }>(),
  { from: 0.12, to: 0.88 },
)

const video = ref<HTMLVideoElement | null>(null)
const ready = ref(false)
const failed = ref(false)

const t = computed(() => clamp01((props.p - props.from) / (props.to - props.from)))

/** 收敛判据（秒）。约半个 60fps 帧，肉眼分辨不出，用来停帧。 */
const SNAP_SECONDS = 0.008
/** 小于这个差值就不写 currentTime，免得同一帧反复 seek。 */
const SEEK_EPSILON = 0.012

/** 当前播放头，秒。-1 表示还没定位过（首次直接落到目标，不从 0 追过来）。 */
let playhead = -1
let frame = 0
let lastTime = 0

/** 目标时刻：留出 1 帧余量，避免 seek 到末尾触发 ended 后黑帧。 */
function targetTime(duration: number): number {
  return Math.min(t.value * duration, duration - 0.05)
}

function tick(now: number): void {
  frame = 0
  const el = video.value
  if (!el || !ready.value) return
  const d = el.duration
  if (!Number.isFinite(d) || d <= 0) return

  const want = targetTime(d)

  if (playhead < 0 || prefersReducedMotion()) {
    playhead = want
    lastTime = 0
  } else {
    const dt = lastTime === 0 ? 16.7 : Math.min(now - lastTime, 100)
    lastTime = now
    playhead = chase(playhead, want, dt)
    if (Math.abs(want - playhead) <= SNAP_SECONDS) {
      playhead = want
      lastTime = 0
    }
  }

  if (Math.abs(el.currentTime - playhead) > SEEK_EPSILON) el.currentTime = playhead

  // 没追上就继续排帧；追上了立刻停，静止时零开销
  if (playhead !== want) schedule()
}

function schedule(): void {
  if (frame !== 0) return
  frame = requestAnimationFrame(tick)
}

watch(t, schedule)

onMounted(() => {
  const el = video.value
  if (!el || !props.src) {
    failed.value = !props.src
    return
  }
  el.addEventListener('loadedmetadata', () => {
    ready.value = true
    schedule()
  })
  el.addEventListener('error', () => {
    failed.value = true
  })
})

onBeforeUnmount(() => {
  if (frame !== 0) {
    cancelAnimationFrame(frame)
    frame = 0
  }
})
</script>

<template>
  <div
    class="scroll-driven pointer-events-none relative select-none overflow-hidden rounded-2xl border border-solid border-surface-5 bg-surface-2"
    style="box-shadow: 0 2rem 4rem rgb(0 0 0 / 0.5)"
  >
    <video
      v-if="src && !failed"
      ref="video"
      class="block h-auto w-full"
      :src="src"
      :poster="poster"
      muted
      playsinline
      preload="auto"
      disablepictureinpicture
      tabindex="-1"
    />
    <!-- 视频尚未放入时的占位，保证版式在制作阶段也成立 -->
    <img v-else-if="poster" :src="poster" alt="" class="block h-auto w-full" draggable="false" />
    <div
      v-else
      class="flex items-center justify-center text-sm text-secondary"
      style="aspect-ratio: 16 / 9"
    >
      待放入演示视频
    </div>
  </div>
</template>
