<script setup lang="ts">
import { ref } from 'vue'

import { useScrollProgress } from '@/composables/useScrollProgress'

const props = withDefaults(
  defineProps<{
    /** 滚动行程，单位 vh。越长 → 同样的动画需要滚更多。 */
    length?: number
    /**
     * 是否把内容裁切在 1600×900 基准画布内。
     * true 时元素可以「只有一部分在页面里」，且在任何窗口比例下裁切位置一致。
     */
    clip?: boolean
    /** 调试用：在角落显示当前进度 */
    debug?: boolean
  }>(),
  { length: 260, clip: true, debug: false },
)

const root = ref<HTMLElement | null>(null)
const progress = useScrollProgress(root)
</script>

<template>
  <section ref="root" class="relative w-full" :style="{ height: `${props.length}vh` }">
    <!-- sticky 舞台：内容被钉在视口里，不随页面上移 -->
    <div class="sticky top-0 flex h-screen w-full items-center justify-center overflow-hidden">
      <!-- 1600×900 基准画布：整体随根字号等比缩放，构图在任何窗口尺寸下一致 -->
      <div
        class="perspective relative"
        :class="props.clip ? 'overflow-hidden' : ''"
        style="width: 100rem; height: 56.25rem"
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
