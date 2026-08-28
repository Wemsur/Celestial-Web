<script setup lang="ts">
import Stage from '@/components/Stage.vue'
import Tilt from '@/components/Tilt.vue'
import heroImage from '@/assets/images/hero.webp'
import { mix, phase, round, smooth } from '@/lib/ease'
import { narrow } from '@/lib/viewport'

/**
 * 首屏：只有产品名与一张大图。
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
      <h1
        class="scroll-driven m-0 text-center font-semibold text-contrast"
        style="font-size: 2.5rem; line-height: 1.08; letter-spacing: -0.03em"
        :style="titleStyle(p)"
      >
        Celestial Launcher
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
    </div>

    <!-- ── 宽版 ───────────────────────────────────────────────────────── -->
    <div v-else class="absolute inset-0 flex flex-col items-center" style="padding-top: 9rem">
      <!-- 产品名 -->
      <h1
        class="scroll-driven m-0 text-center font-semibold text-contrast"
        style="font-size: 5.5rem; line-height: 1; letter-spacing: -0.03em"
        :style="titleStyle(p)"
      >
        Celestial Launcher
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
    </div>
  </Stage>
</template>
