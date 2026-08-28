<script setup lang="ts">
withDefaults(
  defineProps<{
    /** 小标签，例如「多版本库」 */
    eyebrow?: string
    /** 主标题 */
    title: string
    /** 正文 */
    body?: string
    /** 补充说明（更小一号，弱化） */
    note?: string
    /** 文字块最大宽度，单位 rem */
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
</script>

<template>
  <div :class="ALIGN_CLASS[align]" :style="{ maxWidth: `${measure}rem` }">
    <p
      v-if="eyebrow"
      class="m-0 mb-3 text-[0.8125rem] font-semibold tracking-[0.18em] text-brand uppercase"
      style="color: var(--color-brand)"
    >
      {{ eyebrow }}
    </p>

    <h2
      class="m-0 text-[2.75rem] font-semibold leading-[1.12] tracking-[-0.015em] text-contrast"
    >
      {{ title }}
    </h2>

    <p v-if="body" class="m-0 mt-5 text-[1.0625rem] leading-[1.7] text-primary">
      {{ body }}
    </p>

    <p v-if="note" class="m-0 mt-4 text-[0.875rem] leading-[1.6] text-secondary">
      {{ note }}
    </p>
  </div>
</template>
