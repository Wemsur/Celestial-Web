<script setup lang="ts">
import { computed } from 'vue'

import { mix, round } from '@/lib/ease'

/**
 * 演示用鼠标指针。
 * 位置与按下状态全部由滚动进度算出，纯展示，不接收任何事件。
 *
 * `x` / `y` 指的是**箭头尖端**（热点），不是这个 div 的左上角。
 * 真实鼠标就是尖端落在按钮上的，按盒子左上角对位会让整个箭头往右下偏
 * 约 0.3rem —— 在放大 1.3~2.6 倍的复刻件上肉眼可见，看起来像"没点准"。
 */
const props = withDefaults(
  defineProps<{
    /** 箭头尖端相对父容器的位置，单位 rem */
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

/**
 * 箭头尖端在图形里的偏移。
 * SVG 是 1.5rem 见方、viewBox 24 单位，path 的起点（尖端）在 (5, 2.5)。
 */
const GLYPH = 1.5
const TIP_X = (5 / 24) * GLYPH
const TIP_Y = (2.5 / 24) * GLYPH

const style = computed(() => ({
  left: `${round(props.x - TIP_X, 3)}rem`,
  top: `${round(props.y - TIP_Y, 3)}rem`,
  opacity: String(round(props.opacity)),
  transform: `scale(${round(mix(1, 0.88, props.pressed), 3)})`,
  // 按下时的缩放必须以尖端为原点，默认的 50% 50% 会把尖端一起挪走
  transformOrigin: `${round(TIP_X, 3)}rem ${round(TIP_Y, 3)}rem`,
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
    <!-- 点击涟漪：以箭头尖端为圆心，也就是「点在哪儿」的那个点 -->
    <div
      v-if="ripple > 0 && ripple < 1"
      class="absolute rounded-full border border-solid"
      :style="{
        ...rippleStyle,
        left: `${TIP_X}rem`,
        top: `${TIP_Y}rem`,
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
