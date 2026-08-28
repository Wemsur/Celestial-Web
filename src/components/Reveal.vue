<script setup lang="ts">
import { computed } from 'vue'

import { mix, phase, round, smooth } from '@/lib/ease'

/**
 * 滚动驱动的渐显 / 渐隐容器。
 *
 * 元素本身不随页面滚动位移（它在 sticky 舞台里），
 * 这里只做「向上浮现 → 停留 → 向上浮走」的轻微位移与透明度变化，
 * 全部是 p 的纯函数，因此停止滚动动画即停在原处。
 */
const props = withDefaults(
  defineProps<{
    /** 所属 section 的滚动进度 */
    p: number
    /** 渐显开始点 */
    inStart?: number
    /** 渐显结束点 */
    inEnd?: number
    /** 渐隐开始点 */
    outStart?: number
    /** 渐隐结束点 */
    outEnd?: number
    /** 浮动距离，单位 rem */
    distance?: number
    /** 不渐隐（最后一屏用） */
    noExit?: boolean
    /** 渐显时附带的轻微模糊，单位 px（在基准尺寸下） */
    blur?: number
  }>(),
  { inStart: 0, inEnd: 0.16, outStart: 0.84, outEnd: 1, distance: 1.6, noExit: false, blur: 0 },
)

/**
 * 淡入淡出窗口的收紧系数。
 *
 * 各节的 inStart / outEnd 决定「出场顺序」，不能动；
 * 但窗口如果开得太宽，section 交界处就会出现一长段「上一屏已经淡完、
 * 下一屏还没开始」的空白滚动。把窗口分别向 inStart 和 outEnd 两端收紧，
 * 内容就会更早出现、更晚离开，交界处的空档随之压缩，出场顺序不受影响。
 *
 * 1 = 用原始区间；越小越紧凑。
 */
const TIGHTEN = 0.5

const inEnd = computed(() => props.inStart + (props.inEnd - props.inStart) * TIGHTEN)
const outStart = computed(() => props.outEnd - (props.outEnd - props.outStart) * TIGHTEN)

const rise = computed(() => smooth(phase(props.p, props.inStart, inEnd.value)))
const fall = computed(() =>
  props.noExit ? 0 : smooth(phase(props.p, outStart.value, props.outEnd)),
)

const opacity = computed(() => round(Math.min(rise.value, 1 - fall.value)))

const translate = computed(() =>
  round(mix(props.distance, 0, rise.value) - mix(0, props.distance, fall.value)),
)

const style = computed(() => {
  const css: Record<string, string> = {
    opacity: String(opacity.value),
    transform: `translate3d(0, ${translate.value}rem, 0)`,
  }
  if (props.blur > 0) {
    css.filter = `blur(${round((1 - opacity.value) * props.blur, 2)}px)`
  }
  return css
})
</script>

<template>
  <div class="scroll-driven will-change-[opacity,transform]" :style="style">
    <slot />
  </div>
</template>
