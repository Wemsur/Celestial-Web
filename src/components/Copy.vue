<script setup lang="ts">
import { computed } from 'vue'

import { narrow } from '@/lib/viewport'

const props = withDefaults(
  defineProps<{
    /** 小标签，例如「多版本库」 */
    eyebrow?: string
    /** 主标题 */
    title: string
    /** 正文 */
    body?: string
    /** 补充说明（更小一号，弱化） */
    note?: string
    /** 文字块最大宽度，单位 rem。窄版忽略：那里由外层的列宽决定 */
    measure?: number
    align?: 'left' | 'center' | 'right'
  }>(),
  { eyebrow: undefined, body: undefined, note: undefined, measure: 30, align: 'left' },
)

/** right 时还要把块本身推到容器右缘，否则 max-width 会让它停在左边。 */
const ALIGN_CLASS = {
  left: 'text-left',
  center: 'text-center mx-auto',
  right: 'text-right ml-auto',
} as const

/**
 * 窄版的字号阶。
 *
 * 不能直接沿用宽版：宽版标题 2.75rem 是放在 30rem 宽的文字块里的，
 * 窄版的列宽只有 21rem 上下，同样的 2.75rem 会让一句中文标题拆成四五行。
 * 同时窄版的一屏要同时放下文案和展示物，行高也要收一点。
 *
 * 窄版一律左对齐：align 的 right / center 是为了在宽画布上和展示物错开位置，
 * 窄版是上下堆叠，没有这个需求，而居中的长段中文正文更难读。
 */
const cls = computed(() =>
  narrow.value
    ? {
        wrap: 'text-left',
        eyebrow: 'mb-2 text-[0.6875rem] tracking-[0.16em]',
        title: 'text-[1.75rem] leading-[1.3]',
        body: 'mt-3 text-[0.9375rem] leading-[1.7]',
        note: 'mt-3 text-[0.8125rem] leading-[1.6]',
      }
    : {
        wrap: ALIGN_CLASS[props.align],
        eyebrow: 'mb-3 text-[0.8125rem] tracking-[0.18em]',
        title: 'text-[2.75rem] leading-[1.12]',
        body: 'mt-5 text-[1.0625rem] leading-[1.7]',
        note: 'mt-4 text-[0.875rem] leading-[1.6]',
      },
)

const wrapStyle = computed(() => (narrow.value ? {} : { maxWidth: `${props.measure}rem` }))
</script>

<template>
  <div :class="cls.wrap" :style="wrapStyle">
    <p
      v-if="eyebrow"
      class="m-0 font-semibold uppercase"
      :class="cls.eyebrow"
      style="color: var(--color-brand)"
    >
      {{ eyebrow }}
    </p>

    <h2 class="m-0 font-semibold tracking-[-0.015em] text-contrast" :class="cls.title">
      {{ title }}
    </h2>

    <p v-if="body" class="m-0 text-primary" :class="cls.body">
      {{ body }}
    </p>

    <p v-if="note" class="m-0 text-secondary" :class="cls.note">
      {{ note }}
    </p>
  </div>
</template>
