<script setup lang="ts">
import { computed, ref } from 'vue'

import { clamp01, mix, round } from '@/lib/ease'
import { useProgressDrag } from '@/composables/useProgressDrag'

/**
 * 自定义背景 3D 滚轮
 *
 * 数张背景截图沿一段圆弧排布，正中一张正对镜头，两侧向后退并侧转。
 * 滚动进度直接映射到「当前第几张」，进度回退轮子就反向转。
 *
 * 轮子**也可以左右划**。与对比条不同，这里用的是位移式映射：手指横向走过
 * 一张图的间距就翻过一张，不是「按到哪儿就跳到哪儿」—— 圆弧上的图不是
 * 一条线性刻度，按位置映射会让指下的那张图跟着手指变形，很怪。
 * 划动同样只是改滚动位置，见 `useProgressDrag`。
 */
const props = withDefaults(
  defineProps<{
    p: number
    images: string[]
    /** 相邻两张之间的夹角，度 */
    step?: number
    /** 圆弧半径，rem */
    radius?: number
    /** 单张图宽度，rem */
    width?: number
  }>(),
  { step: 30, radius: 40, width: 44 },
)

const RAD = Math.PI / 180

/** 索引映射的区间；`index` 与拖动的反解都读这两个常量，改一处即可。 */
const INDEX_FROM = 0.08
const INDEX_SPAN = 0.84

/** 进度 → 浮点索引；首尾留一点余量，进出场时轮子不会已经转过头 */
const index = computed(() => {
  const t = clamp01((props.p - INDEX_FROM) / INDEX_SPAN)
  return t * (props.images.length - 1)
})

interface Slide {
  src: string
  key: number
  style: Record<string, string>
  edge: Record<string, string>
}

/**
 * 相邻两张贴在一起时，靠前那张的边框会直接切在后一张的画面中间，
 * 看起来像一张图被剪开而不是两块面板在空间里错开。
 *
 * 不动位置，改在「切口」本身做处理：每张的左右两条竖边各得一条
 * 主题色亮线，亮线内侧再压一小段暗，于是那条边读作被打亮的斜面。
 * 这是启动器 `.light-sense`（variables.scss）那条边缘高光的竖版，
 * 只是换成主题色 —— 这些面板是「在场景里」的，不是界面控件。
 *
 * 强度随景深衰减：正中那张最亮（它就是做切割的那张），越靠后越淡，
 * 跟已有的 brightness 压暗同步，不然远处会浮出一排亮边。
 */
function edgeStyle(ad: number): Record<string, string> {
  const k = mix(1, 0.3, clamp01(ad / 2))
  const rim = round(52 * k, 1)
  const dark = round(0.45 * k, 3)
  const RIM = `color-mix(in srgb, var(--color-brand) ${rim}%, transparent)`
  const DARK = `rgb(0 0 0 / ${dark})`

  // 列表里靠前的在上层：先亮线，再内侧压暗
  return {
    background: [
      `linear-gradient(to right, transparent calc(100% - 0.11rem), ${RIM} 100%)`,
      `linear-gradient(to left, transparent calc(100% - 0.11rem), ${RIM} 100%)`,
      `linear-gradient(to right, transparent 90%, ${DARK} 100%)`,
      `linear-gradient(to left, transparent 90%, ${DARK} 100%)`,
    ].join(', '),
  }
}

const slides = computed<Slide[]>(() => {
  const out: Slide[] = []
  for (let i = 0; i < props.images.length; i++) {
    const d = i - index.value
    const ad = Math.abs(d)
    if (ad > 3.2) continue

    const a = d * props.step * RAD
    const x = Math.sin(a) * props.radius
    const z = (Math.cos(a) - 1) * props.radius
    const dim = Math.min(ad, 2)

    out.push({
      src: props.images[i],
      key: i,
      edge: edgeStyle(ad),
      style: {
        width: `${props.width}rem`,
        transform: [
          `translate3d(${round(x, 3)}rem, 0, ${round(z, 3)}rem)`,
          `rotateY(${round(-d * props.step, 2)}deg)`,
          `scale(${round(mix(1, 0.88, clamp01(ad / 3)), 4)})`,
        ].join(' '),
        opacity: String(round(clamp01(1 - Math.max(0, ad - 1.6) / 1.6), 3)),
        filter: `brightness(${round(mix(1, 0.42, dim / 2), 3)})`,
        zIndex: String(200 - Math.round(ad * 10)),
      },
    })
  }
  return out
})

/**
 * 划动 → 进度。
 *
 * 相邻两张的**屏幕**横向间距是 `sin(step) × radius` rem（圆弧的弦在 x 上的投影），
 * 所以手指横向走过这么远就等于翻过一张。除掉 `f.scale` 是因为外层可能套着
 * `transform: scale()`，`getBoundingClientRect` 给的是变换后的像素。
 * 拖动方向与轮子相反（手往左推，后面的图过来），所以取负。
 */
const root = ref<HTMLElement | null>(null)
const { dragging } = useProgressDrag(root, {
  progress: () => props.p,
  toProgress: (f) => {
    const last = props.images.length - 1
    if (last <= 0) return f.startP
    const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16
    const spacing = Math.sin(props.step * RAD) * props.radius * rem * f.scale
    if (spacing <= 0) return f.startP
    const startIndex = clamp01((f.startP - INDEX_FROM) / INDEX_SPAN) * last
    const target = clamp01((startIndex - f.dx / spacing) / last)
    return INDEX_FROM + target * INDEX_SPAN
  },
})
</script>

<template>
  <div
    ref="root"
    class="perspective scroll-driven relative flex h-full w-full items-center justify-center"
    :style="{ cursor: dragging ? 'grabbing' : 'grab' }"
  >
    <div
      v-for="s in slides"
      :key="s.key"
      class="scroll-driven absolute overflow-hidden rounded-2xl border border-solid border-surface-5 bg-surface-2"
      style="
        box-shadow:
          0 2rem 4rem rgb(0 0 0 / 0.55),
          0 0 2.75rem rgb(0 0 0 / 0.5);
        transform-style: preserve-3d;
      "
      :style="s.style"
    >
      <img :src="s.src" alt="" class="block h-auto w-full" draggable="false" />
      <!-- 竖边的亮线 + 内侧压暗，见 edgeStyle 的注释 -->
      <div class="absolute inset-0" :style="s.edge" />
    </div>
  </div>
</template>
