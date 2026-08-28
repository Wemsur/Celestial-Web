<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'

import { clamp01 } from '@/lib/ease'

/**
 * 滚动进度驱动的视频
 *
 * 不自动播放、不显示任何控件；播放位置 = 滚动进度。
 * 视频从不 play()，只改 currentTime，所以停止滚动画面就停住。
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

function seek() {
  const el = video.value
  if (!el || !ready.value) return
  const d = el.duration
  if (!Number.isFinite(d) || d <= 0) return
  // 留出 1 帧余量，避免 seek 到末尾触发 ended 后黑帧
  const target = Math.min(t.value * d, d - 0.05)
  if (Math.abs(el.currentTime - target) > 0.012) el.currentTime = target
}

watch(t, seek)

onMounted(() => {
  const el = video.value
  if (!el || !props.src) {
    failed.value = !props.src
    return
  }
  el.addEventListener('loadedmetadata', () => {
    ready.value = true
    seek()
  })
  el.addEventListener('error', () => {
    failed.value = true
  })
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
