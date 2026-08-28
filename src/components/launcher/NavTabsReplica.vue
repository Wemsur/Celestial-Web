<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'

import { mix, phase, round, smooth } from '@/lib/ease'

/**
 * 库切换器（NavTabs）复刻件
 *
 * 结构与类名对齐 CelestialLauncher/packages/ui/src/components/base/NavTabs.vue
 * 的 `mode="local"` 分支：圆角胶囊容器 + light-sense 光感边缘 + 选中滑块。
 * Celestial 把原来的「实例分类栏」换成了动态的版本库列表，这里演示的就是它。
 *
 * 滚动动画：容器右侧随进度变长，新的库在新腾出的空间里由模糊渐变清晰。
 */
interface TabSpec {
  label: string
  /** 出现区间 [start, end]；不填表示一直存在 */
  appear?: [number, number]
}

const props = withDefaults(
  defineProps<{
    p: number
    tabs: TabSpec[]
    /** 选中滑块最终停在哪个 tab（配合 slideAt 使用） */
    slideTo?: number
    /** 滑块移动区间 */
    slideAt?: [number, number]
  }>(),
  { slideTo: 0, slideAt: () => [0.62, 0.78] as [number, number] },
)

const PAD = 0.25 // 对应原件的 p-1
const tabEls = ref<HTMLElement[]>([])
/** 每个 tab 的自然宽度，换算成 rem 存储，因此窗口缩放不需要重新测量 */
const widths = ref<number[]>([])

onMounted(() => {
  const rootFontSize = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16
  widths.value = tabEls.value.map((el) => (el ? el.offsetWidth / rootFontSize : 0))
})

/** 每个 tab 的「展开量」0→1：决定它占多少宽度 */
const gates = computed(() =>
  props.tabs.map((t) => (t.appear ? smooth(phase(props.p, t.appear[0], t.appear[1])) : 1)),
)

/** 每个 tab 的清晰度：等空间腾开一半之后才开始显影 */
const inks = computed(() =>
  props.tabs.map((t) => {
    if (!t.appear) return 1
    const [s, e] = t.appear
    return smooth(phase(props.p, mix(s, e, 0.45), e))
  }),
)

const containerWidth = computed(() => {
  if (widths.value.length === 0) return undefined
  const inner = widths.value.reduce((sum, w, i) => sum + w * gates.value[i], 0)
  return `${round(inner + PAD * 2, 3)}rem`
})

/**
 * 每个 tab 在 flex 行里的固定横向偏移（rem）。
 * tab 始终以自然宽度排布，「变长」是靠外层容器宽度增长把它们逐个露出来，
 * 因此偏移是静态的累加值。
 */
const offsets = computed(() => {
  const out: number[] = []
  let acc = 0
  for (const w of widths.value) {
    out.push(acc)
    acc += w
  }
  return out
})

const sliderStyle = computed(() => {
  if (widths.value.length === 0) return { display: 'none' }
  const t = smooth(phase(props.p, props.slideAt[0], props.slideAt[1]))
  const to = Math.min(props.slideTo, widths.value.length - 1)
  const left = mix(offsets.value[0] ?? 0, offsets.value[to] ?? 0, t)
  const width = mix(widths.value[0] ?? 0, widths.value[to] ?? 0, t)
  return {
    left: `${round(left, 3)}rem`,
    width: `${round(width, 3)}rem`,
    top: '0px',
    bottom: '0px',
  }
})

function tabStyle(i: number) {
  const ink = inks.value[i]
  return {
    opacity: String(round(ink)),
    filter: ink < 1 ? `blur(${round((1 - ink) * 5, 2)}px)` : 'none',
  }
}

function labelClass(i: number) {
  const t = smooth(phase(props.p, props.slideAt[0], props.slideAt[1]))
  const active = t > 0.5 ? props.slideTo : 0
  return i === active ? 'text-button-textSelected' : 'text-contrast'
}
</script>

<template>
  <div
    class="replica scroll-driven light-sense overflow-hidden rounded-full border border-solid border-surface-4 bg-bg-raised p-1 text-sm font-bold"
    aria-hidden="true"
    :style="{ width: containerWidth, boxShadow: 'var(--shadow-card)' }"
  >
    <div class="relative flex w-max">
      <div
        v-for="(tab, i) in props.tabs"
        :key="tab.label"
        ref="tabEls"
        class="z-[1] flex shrink-0 flex-row items-center gap-2 px-4 py-2"
        :style="tabStyle(i)"
      >
        <span class="text-nowrap" :class="labelClass(i)">{{ tab.label }}</span>
      </div>

      <div class="pointer-events-none absolute rounded-full bg-button-bgSelected" :style="sliderStyle" />
    </div>
  </div>
</template>
