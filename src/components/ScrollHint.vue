<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'

import BrandIcon from '@/components/BrandIcon.vue'
import { clamp01, round, smooth } from '@/lib/ease'
import { observeScrollY } from '@/lib/scroll'
import { narrow } from '@/lib/viewport'

/**
 * 首屏底部的「向下滚动」提示。
 *
 * 只在页面尚未滚动时出现，一开始下滚就随滚动量淡出（0.02vh → 0.18vh）。
 *
 * 箭头本身的上下浮动是唯一一处基于时间的动画：它不是内容动画，
 * 而是一个「请往下滚」的邀请 —— 静止的箭头没人会注意到。
 * 一旦开始滚动它就淡出，所以不会和「停止滚动即停止」的观感冲突；
 * 并且尊重 prefers-reduced-motion。
 */
const FADE_OUT_FROM = 0.02
const FADE_OUT_TO = 0.18

const scrollY = ref(0)
const viewport = ref(1)
let stop: (() => void) | null = null

onMounted(() => {
  stop = observeScrollY((y, vh) => {
    scrollY.value = y
    viewport.value = vh || 1
  })
})

onBeforeUnmount(() => {
  stop?.()
  stop = null
})

const opacity = computed(() => {
  const ratio = scrollY.value / viewport.value
  return round(1 - smooth(clamp01((ratio - FADE_OUT_FROM) / (FADE_OUT_TO - FADE_OUT_FROM))))
})
</script>

<template>
  <div
    class="hint"
    :style="{ opacity: String(opacity), visibility: opacity <= 0.01 ? 'hidden' : 'visible' }"
    aria-hidden="true"
  >
    <span class="label">{{ narrow ? '上滑浏览' : '向下滚动' }}</span>
    <span class="arrow"><BrandIcon name="arrow-down" /></span>
  </div>
</template>

<style scoped>
.hint {
  position: fixed;
  left: 50%;
  bottom: 2.25rem;
  transform: translateX(-50%);
  z-index: 30;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.625rem;
  pointer-events: none;
  user-select: none;
  color: var(--color-text-tertiary);
  /* 不透明度由滚动量直接写入 */
  transition: none;
}

.label {
  font-size: 0.8125rem;
  letter-spacing: 0.08em;
}

.arrow {
  font-size: 1.25rem;
  display: inline-flex;
  animation: nudge 1.9s ease-in-out infinite;
}

@keyframes nudge {
  0%,
  100% {
    transform: translateY(-0.1875rem);
    opacity: 0.55;
  }
  50% {
    transform: translateY(0.3125rem);
    opacity: 1;
  }
}

@media (prefers-reduced-motion: reduce) {
  .arrow {
    animation: none;
    opacity: 0.8;
  }
}

/* 窄版：贴得离下缘近一些，并躲开 iPhone 的 home 指示条。
   这条查询与 src/lib/viewport.ts 的 NARROW_QUERY 一致。 */
@media (max-width: 900px) and (orientation: portrait) {
  .hint {
    bottom: calc(1.5rem + env(safe-area-inset-bottom, 0px));
  }
}
</style>
