<script setup lang="ts">
/**
 * 单色图标，尺寸跟随 font-size（1em × 1em），颜色跟随 currentColor。
 * 图标来源见 @/lib/brand-icons。
 */
import { BRAND_ICONS, type BrandIconName } from '@/lib/brand-icons'

const props = defineProps<{ name: BrandIconName }>()
</script>

<template>
  <span class="brand-icon" aria-hidden="true" v-html="BRAND_ICONS[props.name]" />
</template>

<style scoped>
.brand-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 1em;
  height: 1em;
  flex: none;
}

.brand-icon :deep(svg) {
  width: 100%;
  height: 100%;
  display: block;
}

/* 上游 svg 自带 <title>，内联后会被当作可见文本，隐藏掉 */
.brand-icon :deep(title) {
  display: none;
}
</style>
