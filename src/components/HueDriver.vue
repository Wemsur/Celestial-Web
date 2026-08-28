<script setup lang="ts">
import { onBeforeUnmount, watchEffect } from 'vue'

import { resetBrandHue, setBrandHue } from '@/lib/theme'

/**
 * 把传入的色相写回 documentElement 的 --brand-hue，同时同步 lib/theme 的共享 ref。
 *
 * 单独抽成组件是为了让「写 DOM」发生在副作用里而不是渲染函数里，
 * 同时组件卸载时能干净地把变量还给 CSS 默认值。
 *
 * `active` 是给「多个节先后接管色相」用的闸门。所有 section 从头到尾都挂载着，
 * 所以两个 HueDriver 会同时存在；如果都无条件写，谁最后更新谁说话，
 * 顺序还取决于组件更新次序 —— 那就不可控了。
 * 约定：每个节只在自己真正负责的进度区间里 `active`，区间之外交出控制权。
 * 两节之间那段没人 active 的空档里，变量保持上一个写入值不动，
 * 正好就是「停在那里」的效果。
 */
const props = withDefaults(defineProps<{ hue: number; active?: boolean }>(), { active: true })

watchEffect(() => {
  if (props.active) setBrandHue(props.hue)
})

onBeforeUnmount(resetBrandHue)
</script>

<template>
  <span class="hidden" aria-hidden="true" />
</template>
