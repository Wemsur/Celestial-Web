<script setup lang="ts">
import { computed, ref } from 'vue'

import { clamp01, round, smooth, unsmooth } from '@/lib/ease'
import { useProgressDrag } from '@/composables/useProgressDrag'

/**
 * 左右分割对比
 *
 * 同一个视窗里叠两张图：底层是右侧的对照（Modrinth App，带广告位），
 * 上层是 Celestial Launcher（无广告），按分割线位置从左侧裁切显示。
 * 分割线位置 = 滚动进度，向下滚动它就从左扫到右。
 *
 * 这条分割线**也可以直接用手拖**。拖动不另开一套状态：它反解下面那条
 * 位置公式，算出对应的进度，再把页面滚到那儿去（见 `useProgressDrag`）。
 * 所以拖完松手接着滚滚轮，分割线从手指离开的地方继续走。
 */
const props = withDefaults(
  defineProps<{
    p: number
    /** 左侧（Celestial，无广告） */
    left: string
    /** 右侧（Modrinth App，有广告） */
    right: string
    leftLabel?: string
    rightLabel?: string
    /** 分割线扫过的进度区间 */
    from?: number
    to?: number
    /**
     * 紧凑版：角标与手柄按更小的尺寸画。
     * 窄版里这张图只有 25rem 宽（宽版 76rem），角标和手柄却是绝对的 rem 尺寸，
     * 照原样画会占掉画面小一半、把要对比的界面本身糊住。
     */
    compact?: boolean
  }>(),
  {
    leftLabel: 'Celestial Launcher',
    rightLabel: 'Modrinth App',
    from: 0.16,
    to: 0.86,
    compact: false,
  },
)

/** 分割线位置，2%–98%，两端各留一点让两侧都始终有一条可见 */
const x = computed(() => {
  const t = smooth(clamp01((props.p - props.from) / (props.to - props.from)))
  return 2 + t * 96
})

const clip = computed(() => ({ clipPath: `inset(0 ${round(100 - x.value, 3)}% 0 0)` }))
const linePos = computed(() => ({ left: `${round(x.value, 3)}%` }))

const leftLabelStyle = computed(() => ({
  opacity: String(round(clamp01((x.value - 16) / 14))),
}))
const rightLabelStyle = computed(() => ({
  opacity: String(round(clamp01((92 - x.value) / 14))),
}))

/** 紧凑版的尺寸表。手柄圆点与角标都按窄版画面等比收小。 */
const size = computed(() =>
  props.compact
    ? { knob: 1.5, icon: 0.75, badge: 'px-2 py-0.5 text-[0.625rem]', inset: 'left-2 top-2', insetR: 'right-2 top-2' }
    : { knob: 2.25, icon: 1.125, badge: 'px-3 py-1 text-sm', inset: 'left-4 top-4', insetR: 'right-4 top-4' },
)

/**
 * 拖动 → 进度。
 *
 * 位置式映射：手指落在图上哪个横向比例，分割线就去那儿 ——
 * 不必先精确抓住那条 2px 的线，整张图都是把手。
 * 反解顺序与 `x` 完全相反：百分比 → 去掉两端留白 → 反解 smoothstep → 回到 p。
 */
const root = ref<HTMLElement | null>(null)
const { dragging } = useProgressDrag(root, {
  progress: () => props.p,
  toProgress: (f) => {
    const t = unsmooth(clamp01((f.fx * 100 - 2) / 96))
    return props.from + t * (props.to - props.from)
  },
})
</script>

<template>
  <div
    ref="root"
    class="scroll-driven relative select-none overflow-hidden rounded-2xl border border-solid border-surface-5 bg-surface-2"
    :style="{
      boxShadow: '0 2rem 4rem rgb(0 0 0 / 0.5)',
      cursor: dragging ? 'grabbing' : 'ew-resize',
    }"
  >
    <!-- 底层：有广告的对照 -->
    <img :src="right" alt="" class="block h-auto w-full" draggable="false" />

    <!-- 上层：无广告，按分割线裁切 -->
    <div class="scroll-driven absolute inset-0" :style="clip">
      <img :src="left" alt="" class="block h-auto w-full" draggable="false" />
    </div>

    <!-- 分割线 -->
    <div
      class="scroll-driven absolute bottom-0 top-0"
      style="width: 2px; margin-left: -1px; background: var(--color-brand); box-shadow: 0 0 1.5rem var(--color-brand-shadow)"
      :style="linePos"
    >
      <div
        class="absolute left-1/2 top-1/2 flex items-center justify-center rounded-full border border-solid"
        :style="{
          width: `${size.knob}rem`,
          height: `${size.knob}rem`,
          transform: 'translate(-50%, -50%)',
          borderColor: 'var(--color-brand)',
          background: 'var(--surface-2)',
          boxShadow: '0 0.25rem 1rem rgb(0 0 0 / 0.5)',
        }"
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
          :style="{ width: `${size.icon}rem`, height: `${size.icon}rem`, color: 'var(--color-brand)' }"
        >
          <polyline points="9 6 4 12 9 18" />
          <polyline points="15 6 20 12 15 18" />
        </svg>
      </div>
    </div>

    <!-- 角标 -->
    <div
      class="scroll-driven absolute rounded-full border border-solid font-semibold"
      :class="[size.inset, size.badge]"
      style="border-color: var(--color-brand); background: rgb(0 0 0 / 0.55); color: var(--color-brand)"
      :style="leftLabelStyle"
    >
      {{ leftLabel }} · 无广告
    </div>
    <div
      class="scroll-driven absolute rounded-full border border-solid border-surface-5 font-semibold text-secondary"
      :class="[size.insetR, size.badge]"
      style="background: rgb(0 0 0 / 0.55)"
      :style="rightLabelStyle"
    >
      {{ rightLabel }} · 内置广告
    </div>
  </div>
</template>
