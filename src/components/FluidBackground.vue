<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import {
  DitheringShapes,
  DitheringTypes,
  ShaderFitOptions,
  ShaderMount,
  defaultObjectSizing,
  ditheringFragmentShader,
  getShaderColorFromString,
  meshGradientFragmentShader,
} from '@paper-design/shaders'

import { observeScrollY } from '@/lib/scroll'
import { brandHue, hsl } from '@/lib/theme'
import { narrow } from '@/lib/viewport'

/**
 * 流体背景
 *
 * 参考 Folia（chthollyphile/folia-major）的「隐现 / latent」背景：
 * 两层 Paper Shaders 叠在一起 —— 下层 MeshGradient 是流体色团，
 * 上层 Dithering（shape=warp, type=4x4）是有序抖动出来的像素点阵，
 * 用 soft-light 混进流体里，再压一层深灰把整体亮度收下来。
 * 参数（distortion 0.8 / swirl 0.1 / 像素 2.5 / soft-light 0.55）沿用它的默认调子。
 *
 * 与 Folia 的两处关键差别：
 *
 * 1. **时间来自滚动，不是墙上时钟。** Folia 靠音频与 rAF 推进 u_time；
 *    本站的铁律是「动画量是滚动位置的纯函数」，所以两层都 setSpeed(0)，
 *    改由 observeScrollY 每帧 setFrame(平滑后的滚动量 × 速率)。
 *    于是「流动」等于「在滚」，手一停画面就停 —— 而且 speed=0 时
 *    ShaderMount 内部的 rAF 完全不排队，静止时零开销。
 * 2. **压得更暗。** Folia 的背景后面是大字歌词，本站正文字号只有 1rem 上下，
 *    所以 overlay 从它的 0.35 提到 0.62，色团只作为氛围出现在文字后面。
 *
 * 颜色按需求分配：主题色是主角（且随「自定义主题色」一节实时改色），
 * 大量深灰打底，近白只占一格作为高光。
 */

/** 每 1px 滚动推进多少 ms 的着色器时间。
 *  比例 0.36 : 0.12 沿用 Folia 默认的 meshSpeed 0.3 : ditheringSpeed 0.1，
 *  流体走得快、像素点走得慢，两层不会同步得像一整块。 */
const MESH_FRAME_PER_PX = 0.36
const DITHER_FRAME_PER_PX = 0.12

/** 压暗用的深灰与不透明度。深灰取 --surface-1，与页面底色同一个值。 */
const SCRIM = '#1a1a1a'
const SCRIM_OPACITY = 0.62

/** 像素层的混入强度，对齐 Folia 的 ditheringOpacity */
const DITHER_OPACITY = 0.55

/** 着色器渲染上限，够铺满 1600×900 又不至于在 4K 上白烧 GPU。
 *  窄版另给一档：手机 GPU 弱得多，而竖屏视口本身也只有 400×900 上下，
 *  按桌面的上限渲染纯属浪费 —— 背景是压在 0.62 不透明度的深灰后面的氛围层，
 *  分辨率降一半看不出来，掉帧看得出来。 */
const MAX_SHADER_PIXELS = narrow.value ? 640 * 480 : 1280 * 720

const meshHost = ref<HTMLDivElement | null>(null)
const ditherHost = ref<HTMLDivElement | null>(null)

let meshMount: ShaderMount | null = null
let ditherMount: ShaderMount | null = null
let stopScroll: (() => void) | null = null

/**
 * 六格调色：主题色 2 格、深灰 3 格、近白 1 格。
 * 深灰占多数格位，所以 MeshGradient 的色团大部分时间是暗的，
 * 主题色像光斑一样游进来，近白只在某些位置擦一下边。
 */
function meshColors(hue: number): string[] {
  return [
    hsl(hue, 56, 62), // --color-green-500，启动器的品牌色本身
    hsl(hue, 31, 26), // 同色相压暗，做品牌色到深灰之间的过渡
    '#1a1a1a', // --surface-1
    '#202020', // --surface-2
    '#111111', // 比页面底色更暗，留出真正的暗区
    hsl(hue, 26, 93), // --color-text-primary，唯一的高光格
  ]
}

/** 像素层：底色用页面深灰，笔色用主题色，所以点阵是「主题色的颗粒」。 */
function ditherColors(hue: number): { back: string; front: string } {
  return { back: '#1a1a1a', front: hsl(hue, 56, 62) }
}

function applyColors(hue: number): void {
  meshMount?.setUniforms({
    u_colors: meshColors(hue).map(getShaderColorFromString),
    u_colorsCount: 6,
  })
  const { back, front } = ditherColors(hue)
  ditherMount?.setUniforms({
    u_colorBack: getShaderColorFromString(back),
    u_colorFront: getShaderColorFromString(front),
  })
}

/** 两层共用的取景参数：铺满视口（cover），不旋转不偏移。 */
const sizing = {
  u_fit: ShaderFitOptions.cover,
  u_scale: defaultObjectSizing.scale,
  u_rotation: defaultObjectSizing.rotation,
  u_originX: defaultObjectSizing.originX,
  u_originY: defaultObjectSizing.originY,
  u_offsetX: defaultObjectSizing.offsetX,
  u_offsetY: defaultObjectSizing.offsetY,
  u_worldWidth: defaultObjectSizing.worldWidth,
  u_worldHeight: defaultObjectSizing.worldHeight,
}

onMounted(() => {
  if (!meshHost.value || !ditherHost.value) return

  const hue = brandHue.value
  const { back, front } = ditherColors(hue)

  // speed 传 0：ShaderMount 内部不排 rAF，时间只由下面的 setFrame 推。
  meshMount = new ShaderMount(
    meshHost.value,
    meshGradientFragmentShader,
    {
      ...sizing,
      u_colors: meshColors(hue).map(getShaderColorFromString),
      u_colorsCount: 6,
      u_distortion: 0.8, // 沿用 Folia 的 meshDistortion
      u_swirl: 0.1, // 沿用 Folia 的 meshSwirl
      u_grainMixer: 0,
      u_grainOverlay: 0.01,
    },
    undefined,
    0,
    0,
    1,
    MAX_SHADER_PIXELS,
  )

  ditherMount = new ShaderMount(
    ditherHost.value,
    ditheringFragmentShader,
    {
      ...sizing,
      u_colorBack: getShaderColorFromString(back),
      u_colorFront: getShaderColorFromString(front),
      u_shape: DitheringShapes.warp,
      u_type: DitheringTypes['4x4'],
      u_pxSize: 2.5, // 沿用 Folia 的 ditheringSize
    },
    undefined,
    0,
    0,
    1,
    MAX_SHADER_PIXELS,
  )

  // 滚动即时间。observeScrollY 复用全站唯一的那个 scroll 监听与 rAF，
  // 拿到的是平滑后的 smoothY，所以停手之后画面还会跟着惯性收一下再停。
  stopScroll = observeScrollY((smoothY) => {
    meshMount?.setFrame(smoothY * MESH_FRAME_PER_PX)
    ditherMount?.setFrame(smoothY * DITHER_FRAME_PER_PX)
  })
})

// 「自定义主题色」那一节滚动时 hue 在变，色团要跟着改色。
watch(brandHue, applyColors)

onBeforeUnmount(() => {
  stopScroll?.()
  stopScroll = null
  meshMount?.dispose()
  ditherMount?.dispose()
  meshMount = null
  ditherMount = null
})
</script>

<template>
  <!-- fixed 铺满视口而不是随文档滚动：背景本身不该有位移，
       它的「运动」全部由着色器时间承担，与「元素不随页面上移」是同一条规矩。 -->
  <div
    class="scroll-driven fixed inset-0 -z-10 overflow-hidden bg-[var(--surface-1)]"
    aria-hidden="true"
  >
    <!-- 流体层。轻微放大是为了让边缘的色团切口落在视口外 -->
    <div ref="meshHost" class="absolute inset-0 scale-[1.025] [filter:saturate(1.04)_brightness(0.94)]" />
    <!-- 像素层。soft-light 混进流体，于是点阵是「流体自己的颗粒」而不是盖在上面的一张网 -->
    <div
      ref="ditherHost"
      class="absolute inset-0 scale-[1.015] [mix-blend-mode:soft-light]"
      :style="{ opacity: DITHER_OPACITY }"
    />
    <!-- 压暗层。正文直接压在背景上，所以比 Folia 的 0.35 重得多 -->
    <div class="absolute inset-0" :style="{ backgroundColor: SCRIM, opacity: SCRIM_OPACITY }" />
  </div>
</template>
