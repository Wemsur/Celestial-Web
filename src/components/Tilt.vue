<script setup lang="ts">
import { computed } from 'vue'

import { mix, round } from '@/lib/ease'
import { narrow } from '@/lib/viewport'

/**
 * 轻微的 3D 倾斜容器。
 *
 * 站点里每一屏的图片 / 复刻元素都套一层，用来制造「实物摆在桌面上」的
 * 层次感 —— 幅度刻意压得很小（个位数度），避免出现模板化的夸张 3D 卡片。
 *
 * 两种随滚动变化的方式：
 *
 *  - drift：绕基准角做极小的来回位移（-drift → +drift），
 *    用来让画面在停留段不显得完全死板。不给 xTo / yTo 时默认用它。
 *  - xTo / yTo：给了就改成「从基准角单向扫到目标角」，
 *    该轴上的 drift 让位给这个扫动。用来做明确能看出来的转面，
 *    例如首屏主图随滚动向上翻。
 *
 * 两种都是 p 的纯函数，没有自走的时间线。
 *
 * 关于 perspective：舞台（`.perspective`）统一给 160rem，对「桌面上的实物」
 * 这种小角度倾斜够用，但那个距离相对元素本身太远 —— 投影接近正交，
 * rotateX 看起来只是纵向被压扁，没有近大远小。所以真正要「转面」的元素
 * 可以自己给一个更近的 perspective：本组件会把它作为 transform 的第一个函数写出来，
 * 以元素自己的 transform-origin 为消失点，从而盖过舞台那个远距离透视。
 */
const props = withDefaults(
  defineProps<{
    /** 绕 Y 轴（左右翻），正值 = 右边后退。这是 p=0 时的基准角 */
    y?: number
    /** 绕 X 轴（上下翻），正值 = 顶边后退（向上翻）。这是 p=0 时的基准角 */
    x?: number
    /** 绕 Z 轴（平面内旋转） */
    z?: number
    /** 给了就让 rotateX 从 x 单向扫到 xTo，并停用 X 轴上的 drift */
    xTo?: number
    /** 给了就让 rotateY 从 y 单向扫到 yTo，并停用 Y 轴上的 drift */
    yTo?: number
    /** 滚动进度；给了才会有 drift / 扫动 */
    p?: number
    /** drift 幅度（度） */
    drift?: number
    /** 局部透视距离（rem）。给了才有明显的近大远小；一般取元素自身宽度上下 */
    perspective?: number
    /** 变换原点 */
    origin?: string
  }>(),
  {
    y: -6,
    x: 2,
    z: 0,
    xTo: undefined,
    yTo: undefined,
    p: undefined,
    drift: 1.2,
    perspective: undefined,
    origin: '50% 50%',
  },
)

/** X 轴上的 drift 比 Y 轴更小：上下翻一点点就很明显，容易显得晃。 */
const X_DRIFT_RATIO = 0.35

/**
 * 窄版的角度衰减。
 *
 * 同样的 rotateY 角度，元素越宽越只是「侧了一点」，越窄就越接近把自己折起来：
 * 一张 68rem 的截图转 9° 只是右缘略微后退，一张 26rem 的转 9° 会让右侧三分之一
 * 明显压扁、界面小字糊掉。角度统一按这个系数收，各节不必各自再调一遍。
 */
const NARROW_DAMP = 0.5

const style = computed(() => {
  const t = props.p === undefined ? 0.5 : props.p
  const k = narrow.value ? NARROW_DAMP : 1
  const d = mix(-props.drift, props.drift, t) * k

  const rx =
    props.xTo === undefined
      ? props.x * k + d * X_DRIFT_RATIO
      : mix(props.x, props.xTo, t) * k
  const ry = props.yTo === undefined ? props.y * k + d : mix(props.y, props.yTo, t) * k

  // perspective() 必须是列表里的第一个函数，否则不作用于后面的旋转
  const lens = props.perspective === undefined ? '' : `perspective(${props.perspective}rem) `

  return {
    transform: `${lens}rotateX(${round(rx, 3)}deg) rotateY(${round(ry, 3)}deg) rotateZ(${round(props.z, 3)}deg)`,
    transformOrigin: props.origin,
  }
})
</script>

<template>
  <div class="scroll-driven [transform-style:preserve-3d]" :style="style">
    <slot />
  </div>
</template>
