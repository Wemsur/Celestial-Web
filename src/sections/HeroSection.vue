<script setup lang="ts">
import Stage from '@/components/Stage.vue'
import Tilt from '@/components/Tilt.vue'
import Wordmark from '@/components/Wordmark.vue'
import DownloadButton from '@/components/DownloadButton.vue'
import heroImage from '@/assets/images/hero.webp'
import { mix, phase, round, smooth } from '@/lib/ease'
import { narrow } from '@/lib/viewport'

/**
 * 首屏：产品名、一张大图，加一个下载按钮。
 *
 * 首屏在 p=0 时必须已经完全可见（不能先渐显），
 * 因此这里不用 Reveal，而是自己写「1 → 渐隐」的曲线。
 */
function fade(p: number, start: number, end: number, distance: number) {
  const o = smooth(phase(p, start, end))
  return {
    opacity: String(round(1 - o)),
    transform: `translate3d(0, ${round(mix(0, -distance, o), 3)}rem, 0)`,
  }
}

/** 位移距离按版式给：窄版一屏只有 24rem 宽、52rem 高，
 *  宽版那几 rem 的上浮在这里会显得整块内容窜出去。 */
const titleStyle = (p: number) => fade(p, 0.52, 0.8, narrow.value ? 1.8 : 3.2)
const imageStyle = (p: number) => fade(p, 0.68, 0.96, narrow.value ? 2.4 : 4.5)

/** 按钮的淡出窗口卡在标题和图之间：先名字走、再按钮走、最后图翻走。
 *  按钮不能留到最后 —— 画面上只剩一个孤零零的按钮会很奇怪。 */
const ctaStyle = (p: number) => fade(p, 0.56, 0.84, narrow.value ? 2.1 : 3.8)

/** 主图翻转到 90°（完全侧过去、看不见了）的那一刻，正好也是淡出结束的 0.96。
 *  所以喂给 Tilt 的进度按 0→0.96 归一化，而不是直接用 p。 */
const IMAGE_GONE = 0.96
const flipP = (p: number) => phase(p, 0, IMAGE_GONE)
</script>

<template>
  <Stage :length="360" v-slot="{ p }">
    <!-- ── 窄版 ─────────────────────────────────────────────────────────
         同一件事：产品名 + 一张大图。只是改成垂直居中，图宽 26rem ——
         比一屏的 24rem 略宽，左右各溢出一点，仍然是「继续往下还有内容」的暗示，
         只不过竖屏里这个暗示落在左右而不是底边。 -->
    <div v-if="narrow" class="absolute inset-0 flex flex-col items-center justify-center">
      <h1 class="scroll-driven m-0 text-contrast" :style="titleStyle(p)">
        <Wordmark :width="21" />
      </h1>

      <div class="scroll-driven mt-9" :style="imageStyle(p)">
        <Tilt :p="flipP(p)" :y="0" :x="6" :x-to="90" :drift="0.8" :perspective="30" origin="50% 0%">
          <div
            class="overflow-hidden rounded-2xl border border-solid border-surface-5 bg-surface-2"
            style="width: 26rem; box-shadow: 0 1.5rem 3rem rgb(0 0 0 / 0.6)"
          >
            <img
              :src="heroImage"
              alt="Celestial Launcher 主界面"
              class="block h-auto w-full"
              draggable="false"
            />
          </div>
        </Tilt>
      </div>

      <!-- 下载按钮：窄版跟在图后面走正常流，一屏还有余量（整组约 25rem / 42rem 预算） -->
      <div class="scroll-driven mt-8" :style="ctaStyle(p)">
        <DownloadButton elevated />
      </div>
    </div>

    <!-- ── 宽版 ───────────────────────────────────────────────────────── -->
    <div v-else class="absolute inset-0 flex flex-col items-center" style="padding-top: 9rem">
      <!-- 产品名：花体字标。是 SVG 轮廓而不是活字体，理由见 Wordmark.vue。
           `<h1>` 留着（`aria-label` 在 svg 上），所以文档结构与可读文本都还在。 -->
      <h1 class="scroll-driven m-0 text-contrast" :style="titleStyle(p)">
        <Wordmark :width="46" />
      </h1>

      <!-- 主图：底部刻意出画，制造「继续往下还有内容」的纵深。
           随滚动绕顶边向上翻（rotateX 6° → 90°），翻到完全侧过去的一刻正好淡完。
           perspective 取 72rem（略大于图宽 68rem），近大远小才看得出来是在转而不是被压扁。 -->
      <div class="scroll-driven mt-16" :style="imageStyle(p)">
        <Tilt
          :p="flipP(p)"
          :y="0"
          :x="6"
          :x-to="90"
          :drift="0.8"
          :perspective="72"
          origin="50% 0%"
        >
          <div
            class="overflow-hidden rounded-2xl border border-solid border-surface-5 bg-surface-2"
            style="width: 68rem; box-shadow: 0 3rem 6rem rgb(0 0 0 / 0.6)"
          >
            <img :src="heroImage" alt="Celestial Launcher 主界面" class="block h-auto w-full" draggable="false" />
          </div>
        </Tilt>
      </div>

      <!-- 下载按钮：浮在主图上、画面纵向 73% 处（41 / 56.25rem）。
           绝对定位而不是跟在图后面 —— 图是刻意出画的，正常流里的下一个兄弟会掉到屏幕外。
           外层只负责水平居中，淡出的 translate3d 写在内层：两者都是 transform，同一个
           元素上会互相覆盖。 -->
      <div class="absolute left-1/2 flex -translate-x-1/2" style="top: 41rem">
        <div class="scroll-driven" :style="ctaStyle(p)">
          <DownloadButton elevated />
        </div>
      </div>
    </div>
  </Stage>
</template>
