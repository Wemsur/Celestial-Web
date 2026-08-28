<script setup lang="ts">
import Copy from '@/components/Copy.vue'
import Reveal from '@/components/Reveal.vue'

/**
 * 窄版的通用堆叠
 *
 * 宽版每一节都是「文案在一侧、展示物在另一侧，各自出画」。竖屏没有这个横向
 * 余量，所以窄版统一改成上下两块：文案 + 展示物，整组在视口里垂直居中。
 *
 * 只有这一种排布 —— 换句话说窄版的构图变化交给「展示物本身」去承担
 * （滚轮在转、分割线在扫、视频在播、复刻件在长），而不是靠每节把方块摆到
 * 不同角落。竖屏里后者做不出差别，只会变成十二屏一模一样的居中卡片。
 *
 * 纵向靠 justify-center 而不是绝对 top：移动浏览器的地址栏会吃掉 100vh 的下缘，
 * 居中的内容不受影响。整组高度请控制在 42rem 以内。
 */
withDefaults(
  defineProps<{
    /** 所属 section 的滚动进度 */
    p: number
    eyebrow?: string
    title: string
    body?: string
    note?: string
    /** 文案的渐显结束点 / 渐隐开始点 */
    textIn?: number
    textOut?: number
    /** 展示物的渐显结束点 / 渐隐开始点 */
    visualIn?: number
    visualOut?: number
    /** 展示物放在文案上方 */
    visualFirst?: boolean
    /** 两块之间的间距，rem */
    gap?: number
    /** 展示物允许伸出屏幕（滚轮、宽复刻件用）。false 时和文案同一列宽 */
    bleed?: boolean
  }>(),
  {
    eyebrow: undefined,
    body: undefined,
    note: undefined,
    textIn: 0.12,
    textOut: 0.9,
    visualIn: 0.18,
    visualOut: 0.92,
    visualFirst: false,
    gap: 2.25,
    bleed: false,
  },
)

/** 文案与非 bleed 展示物的列宽：左右各留 1.5rem 边距，最宽 30rem。
 *  30rem 是给竖屏平板的上限 —— 那里一屏有 40rem 宽，铺满会让一行中文长到难读。 */
const COLUMN = 'width: 100%; max-width: 30rem; padding-left: 1.5rem; padding-right: 1.5rem'
</script>

<template>
  <div class="absolute inset-0 flex flex-col items-center justify-center">
    <div
      class="flex w-full items-center"
      :style="{ gap: `${gap}rem`, flexDirection: visualFirst ? 'column-reverse' : 'column' }"
    >
      <div :style="COLUMN">
        <Reveal :p="p" :in-end="textIn" :out-start="textOut">
          <Copy :eyebrow="eyebrow" :title="title" :body="body" :note="note" />
        </Reveal>
      </div>

      <div class="flex w-full justify-center" :style="bleed ? '' : COLUMN">
        <Reveal :p="p" :in-end="visualIn" :out-start="visualOut" :distance="1.2">
          <slot />
        </Reveal>
      </div>
    </div>
  </div>
</template>
