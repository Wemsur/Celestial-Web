import { onBeforeUnmount, onMounted, shallowRef, type Ref, type ShallowRef } from 'vue'

import { observeProgress } from '@/lib/scroll'

/**
 * 把一个 section 元素的滚动进度暴露成响应式值。
 *
 * 同时也会在该元素上写入 CSS 变量 `--p`，纯 CSS 的动画可以直接
 * `calc(var(--p) * ...)`，无需经过 Vue 的渲染。
 */
export function useScrollProgress(el: Ref<HTMLElement | null>): ShallowRef<number> {
  const progress = shallowRef(0)
  let stop: (() => void) | null = null

  onMounted(() => {
    if (!el.value) return
    stop = observeProgress(el.value, (p) => {
      progress.value = p
    })
  })

  onBeforeUnmount(() => {
    stop?.()
    stop = null
  })

  return progress
}
