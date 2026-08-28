<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'

import { SECTIONS } from '@/lib/sections'
import { observeScrollY } from '@/lib/scroll'

/**
 * 右侧章节轴
 *
 * 替代被隐藏的原生滚动条：竖排一列横杠，一杠一节。
 * 滚到哪一节，那一杠加长、变成品牌色，并且填充出该节内部的进度；
 * 悬浮显示章节名，点击跳过去。
 *
 * 高亮位置和进度都来自平滑后的滚动量（observeScrollY），
 * 所以它和页面动画是同一个时间基准，不会出现「动画还在过渡、轴已经跳了」。
 */
const scrollY = ref(0)
const viewport = ref(1)

/** 每节在文档里的 [top, height]，缓存起来，只在尺寸/文档高度变化时重测。 */
const bounds = ref<Array<{ top: number; height: number }>>([])

let stop: (() => void) | null = null
let lastViewport = -1
let lastDocHeight = -1

function sectionEls(): HTMLElement[] {
  return Array.from(document.querySelectorAll<HTMLElement>('main > section'))
}

function measureBounds(): void {
  const scrolled = window.scrollY
  bounds.value = sectionEls().map((el) => {
    const rect = el.getBoundingClientRect()
    return { top: rect.top + scrolled, height: el.offsetHeight }
  })
}

onMounted(() => {
  stop = observeScrollY((y, vh) => {
    scrollY.value = y
    viewport.value = vh || 1

    // 视口高度或文档高度变了（换窗口大小、图片加载完）就重测一次
    const docHeight = document.documentElement.scrollHeight
    if (vh !== lastViewport || docHeight !== lastDocHeight) {
      lastViewport = vh
      lastDocHeight = docHeight
      measureBounds()
    }
  })
})

onBeforeUnmount(() => {
  stop?.()
  stop = null
})

/**
 * 当前所在节：用视口中线判定，而不是顶边 ——
 * 顶边判定会在两节交界处来回抖动，中线不会。
 */
const activeIndex = computed(() => {
  const mid = scrollY.value + viewport.value / 2
  const list = bounds.value
  if (list.length === 0) return 0

  for (let i = 0; i < list.length; i += 1) {
    const b = list[i]
    if (mid < b.top + b.height) return i
  }
  return list.length - 1
})

/** 当前节内部的进度，用来把高亮那一杠「填」出来。 */
const activeFill = computed(() => {
  const b = bounds.value[activeIndex.value]
  if (!b || b.height <= 0) return 0
  const t = (scrollY.value + viewport.value / 2 - b.top) / b.height
  return t < 0 ? 0 : t > 1 ? 1 : t
})

/** 标签取自 SECTIONS，缺就退化成序号，不至于渲染出空 tooltip。 */
const items = computed(() =>
  (bounds.value.length > 0 ? bounds.value : SECTIONS).map((_, i) => ({
    index: i,
    label: SECTIONS[i]?.label ?? `第 ${i + 1} 节`,
  })),
)

/**
 * 点击的落点：该节 `p = 0.7` 处。
 *
 * 落在 `p = 0` 上跳过去看到的是「这一节还没开始」——文案没渐显完、复刻件的动作
 * 一个都没发生，等于跳到一个空场。0.7 是各节动作基本走完、内容最完整的位置。
 *
 * 首屏例外，仍然落在 0：它的 `p = 0` 就是完整的首屏，往后只是淡出。
 */
const JUMP_PROGRESS = 0.7

function jumpTo(index: number): void {
  const b = bounds.value[index]
  if (!b) return
  // 与 Stage 的进度公式同源（lib/scroll.ts 的 measure）：行程是 spacer 高度减一屏
  const range = Math.max(b.height - viewport.value, 0)
  const p = index === 0 ? 0 : JUMP_PROGRESS
  window.scrollTo({ top: Math.round(b.top + p * range), behavior: 'smooth' })
}
</script>

<template>
  <nav class="rail" aria-label="章节导航">
    <button
      v-for="item in items"
      :key="item.index"
      type="button"
      class="tick"
      :class="{ 'tick--active': item.index === activeIndex }"
      :aria-current="item.index === activeIndex ? 'true' : undefined"
      @click="jumpTo(item.index)"
    >
      <span class="label">{{ item.label }}</span>
      <span class="bar">
        <span
          v-if="item.index === activeIndex"
          class="fill"
          :style="{ transform: `scaleX(${activeFill})` }"
        />
      </span>
    </button>
  </nav>
</template>

<style scoped>
.rail {
  position: fixed;
  right: 1.25rem;
  top: 50%;
  transform: translateY(-50%);
  z-index: 30;
  display: flex;
  flex-direction: column;
  gap: 0.55rem;
  /* 轴本身不吃事件，只有横杠吃，免得中间的空隙挡住页面 */
  pointer-events: none;
}

.tick {
  pointer-events: auto;
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 0.6rem;
  margin: 0;
  padding: 0.25rem 0;
  border: 0;
  background: none;
  cursor: pointer;
}

.bar {
  position: relative;
  display: block;
  width: 1.1rem;
  height: 0.125rem;
  border-radius: 999px;
  background: var(--color-text-tertiary);
  opacity: 0.32;
  transition:
    width 160ms ease,
    opacity 160ms ease,
    background-color 160ms ease;
}

.tick:hover .bar,
.tick:focus-visible .bar {
  width: 1.8rem;
  opacity: 0.75;
}

.tick--active .bar {
  width: 2.4rem;
  height: 0.1875rem;
  opacity: 1;
  background: color-mix(in srgb, var(--color-brand) 28%, transparent);
}

/* 当前节内部的进度：从左往右填出品牌色 */
.fill {
  position: absolute;
  inset: 0;
  border-radius: inherit;
  background: var(--color-brand);
  transform-origin: 0% 50%;
}

.label {
  /* 默认隐藏，悬浮 / 键盘聚焦时出现在横杠左侧。
     悬浮反馈是界面控件的即时反馈，不是内容动画，
     所以这里是站内少数允许 transition 的地方。 */
  max-width: 0;
  overflow: hidden;
  white-space: nowrap;
  opacity: 0;
  font-size: 0.8125rem;
  line-height: 1;
  color: var(--color-text-primary);
  transition:
    opacity 140ms ease,
    max-width 140ms ease;
}

.tick:hover .label,
.tick:focus-visible .label {
  max-width: 12rem;
  opacity: 1;
  /* 章节名可能压在截图上，给一层极淡的底避免看不清 */
  padding: 0.25rem 0.5rem;
  border-radius: 0.375rem;
  background: rgb(0 0 0 / 0.55);
}

.tick:focus-visible {
  outline: none;
}

@media (prefers-reduced-motion: reduce) {
  .bar,
  .label {
    transition: none;
  }
}

/* ── 窄版 ──────────────────────────────────────────────────────────────
   这条查询与 src/lib/viewport.ts 的 NARROW_QUERY 一致。
   竖屏里这条轴退化成纯进度指示：贴到屏幕右缘、整体收窄，
   章节名彻底不渲染 —— 触屏没有悬停，那个 tooltip 永远不会出现，
   留着它只会让手指擦过屏幕右缘时误触发跳转。
   横杠本身仍然可点，作为十二节之间的快速跳转。 */
@media (max-width: 900px) and (orientation: portrait) {
  .rail {
    right: 0.5rem;
    gap: 0.45rem;
  }

  .label {
    display: none;
  }

  .bar {
    width: 0.75rem;
  }

  .tick--active .bar {
    width: 1.5rem;
  }
}
</style>
