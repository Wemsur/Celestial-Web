<script setup lang="ts">
/**
 * 截图外框
 *
 * 站点里所有界面截图都用同一个外框：1px 边框 + 16px 圆角 + 一层投影。
 * 刻意只有这一种样式，避免出现「到处堆圆角卡片」的模板感。
 */
withDefaults(
  defineProps<{
    src: string
    alt?: string
    /** 宽度，rem */
    width: number
    /** 投影强度，0 = 不要投影 */
    shadow?: number
  }>(),
  { alt: '', shadow: 1 },
)
</script>

<template>
  <div
    class="overflow-hidden rounded-2xl border border-solid border-surface-5 bg-surface-2"
    :style="{
      width: `${width}rem`,
      boxShadow: shadow > 0 ? `0 ${2 * shadow}rem ${4 * shadow}rem rgb(0 0 0 / ${0.5 * shadow})` : 'none',
    }"
  >
    <img :src="src" :alt="alt" class="block h-auto w-full" draggable="false" />
  </div>
</template>
