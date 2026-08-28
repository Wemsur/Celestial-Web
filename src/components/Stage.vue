<script setup lang="ts">
import { computed, ref } from 'vue'

import { useScrollProgress } from '@/composables/useScrollProgress'
import { NARROW_LENGTH_RATIO, narrow } from '@/lib/viewport'

const props = withDefaults(
  defineProps<{
    /** 滚动行程，单位 vh。越长 → 同样的动画需要滚更多。 */
    length?: number
    /**
     * 窄版的滚动行程。不给就按 NARROW_LENGTH_RATIO 折算。
     * 折短是因为触屏的一次滑动比一格滚轮走得远得多，
     * 照搬桌面行程会变成「同一屏要划七八次」。
     */
    narrowLength?: number
    /**
     * 是否把内容裁切在基准画布内。
     * true 时元素可以「只有一部分在页面里」，且在任何窗口比例下裁切位置一致。
     */
    clip?: boolean
    /** 调试用：在角落显示当前进度 */
    debug?: boolean
  }>(),
  { length: 260, narrowLength: undefined, clip: true, debug: false },
)

const root = ref<HTMLElement | null>(null)
const progress = useScrollProgress(root)

const length = computed(() =>
  narrow.value
    ? (props.narrowLength ?? Math.round(props.length * NARROW_LENGTH_RATIO))
    : props.length,
)

/**
 * 基准画布。
 *
 * 宽版是固定的 100rem × 56.25rem（1600×900 的 16:9），根字号让它正好铺满视口，
 * 所以构图在任何窗口尺寸下完全一致。
 *
 * 窄版不能用固定 rem 尺寸：手机的宽高比从 1:1.6 到 1:2.2 都有，钉死一个比例
 * 就总有一边留白或被裁。所以画布直接取视口本身（100vw × 100vh），
 * 窄版构图按「宽约 24rem」来排（见 main.css 里窄版根字号的说明），
 * 纵向则靠居中而不是绝对 top 定位 —— 移动浏览器的地址栏会吃掉 100vh 的下缘，
 * 居中的内容不受影响，按 top 排的会被切。
 */
const canvas = computed(() =>
  narrow.value
    ? { width: '100vw', height: '100vh' }
    : { width: '100rem', height: '56.25rem' },
)
</script>

<template>
  <!-- data-stage 是给 useProgressDrag 找「我属于哪一节」用的标记。
       不能靠 closest('section')：复刻件自己也可能是 <section>
       （HueSlider 就照抄了启动器的标签），那样会找到复刻件本身。 -->
  <section ref="root" data-stage class="relative w-full" :style="{ height: `${length}vh` }">
    <!-- sticky 舞台：内容被钉在视口里，不随页面上移 -->
    <div class="sticky top-0 flex h-screen w-full items-center justify-center overflow-hidden">
      <div
        class="perspective relative"
        :class="props.clip ? 'overflow-hidden' : ''"
        :style="canvas"
      >
        <slot :p="progress" />
      </div>

      <div
        v-if="props.debug"
        class="pointer-events-none absolute bottom-4 right-4 font-mono text-xs text-secondary"
      >
        p = {{ progress.toFixed(3) }}
      </div>
    </div>
  </section>
</template>
