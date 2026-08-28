<script setup lang="ts">
import { computed } from 'vue'

import { mix, round } from '@/lib/ease'

/**
 * 演示用鼠标指针。
 * 位置与按下状态全部由滚动进度算出，纯展示，不接收任何事件。
 */
const props = withDefaults(
  defineProps<{
    /** 相对父容器的位置，单位 rem */
    x: number
    y: number
    /** 0 = 松开，1 = 按下 */
    pressed?: number
    /** 点击涟漪的扩散进度 0→1，0 表示不显示 */
    ripple?: number
    opacity?: number
  }>(),
  { pressed: 0, ripple: 0, opacity: 1 },
)

const style = computed(() => ({
  left: `${round(props.x, 3)}rem`,
  top: `${round(props.y, 3)}rem`,
  opacity: String(round(props.opacity)),
  transform: `scale(${round(mix(1, 0.88, props.pressed), 3)})`,
}))

const rippleStyle = computed(() => {
  const r = props.ripple
  const size = mix(0.4, 2.6, r)
  return {
    width: `${round(size, 3)}rem`,
    height: `${round(size, 3)}rem`,
    opacity: String(round((1 - r) * 0.55, 3)),
  }
})
</script>

<template>
  <div class="scroll-driven pointer-events-none absolute z-50" :style="style">
    <!-- 点击涟漪 -->
    <div
      v-if="ripple > 0 && ripple < 1"
      class="absolute rounded-full border border-solid"
      :style="{
        ...rippleStyle,
        left: '0.1rem',
        top: '0.1rem',
        transform: 'translate(-50%, -50%)',
        borderColor: 'var(--color-brand)',
      }"
    />

    <!-- Windows 风格箭头，白填充 + 深色描边，保证在任何底色上都清晰 -->
    <svg
      width="1.5rem"
      height="1.5rem"
      viewBox="0 0 24 24"
      style="display: block; filter: drop-shadow(0 1px 2px rgb(0 0 0 / 0.5))"
      aria-hidden="true"
    >
      <path
        d="M5 2.5 L5 19 L9.3 15 L12.1 21.5 L15.1 20.2 L12.4 13.9 L18.2 13.9 Z"
        fill="#ffffff"
        stroke="#101114"
        stroke-width="1.1"
        stroke-linejoin="round"
      />
    </svg>
  </div>
</template>
