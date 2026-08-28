<script setup lang="ts">
import Copy from '@/components/Copy.vue'
import Stage from '@/components/Stage.vue'
import Tilt from '@/components/Tilt.vue'
import FolderCopyDemo from '@/components/launcher/FolderCopyDemo.vue'
import image1 from '@/assets/images/folder-truth-1.webp'
import image2 from '@/assets/images/folder-truth-2.webp'
import { floatY, phase, round, smooth, window01 } from '@/lib/ease'

/**
 * 文件夹即真相
 *
 * 左侧先是文案，文案隐去后原地换成资源管理器里的复制动画；
 * 复制出的 26.2 (1) 出现时，右侧的图 2（同一界面，多一个实例）
 * 在与图 1 完全相同的位置叠加淡入。
 */
const DEMO_FROM = 0.42
const DEMO_TO = 0.86

const textStyle = (p: number) => ({
  opacity: String(round(Math.min(smooth(phase(p, 0, 0.07)), 1 - smooth(phase(p, 0.32, 0.42))))),
  transform: `translate3d(0, ${round(-2.4 * smooth(phase(p, 0.32, 0.42)), 3)}rem, 0)`,
})

const demoStyle = (p: number) => ({
  opacity: String(round(Math.min(smooth(phase(p, 0.42, 0.5)), 1 - smooth(phase(p, 0.95, 1))))),
})

/** 图 1 常驻；图 2 在 26.2 (1) 浮现的同一段区间里升起透明度 */
const frameStyle = (p: number) => ({
  opacity: String(round(window01(p, 0.07, 0.95))),
  transform: `translate3d(0, ${round(floatY(p, 0.07, 0.95, 1.4), 3)}rem, 0)`,
})
const image2Style = (p: number) => ({ opacity: String(round(smooth(phase(p, 0.6, 0.74)))) })

const demoP = (p: number) => phase(p, DEMO_FROM, DEMO_TO)
</script>

<template>
  <Stage :length="640" v-slot="{ p }">
    <!-- 左侧：文案 → 复制动画，共用同一块位置 -->
    <div class="absolute" style="left: 4rem; top: 15rem; width: 44rem; height: 26rem">
      <div class="scroll-driven absolute left-0 top-0" :style="textStyle(p)">
        <Copy
          eyebrow="文件夹即真相"
          title="复制一个文件夹，就多了一个实例"
          body="实例的全部状态都写在它自己的目录里。想再开一份存档，在资源管理器里 Ctrl+C、Ctrl+V 就够了：Celestial 会把新目录当成一个独立实例，不必在启动器里再登记一次。"
          note="反过来也成立 —— 删掉文件夹，实例就消失，不留残留记录。"
          :measure="31"
        />
      </div>

      <div class="scroll-driven absolute left-0" style="top: 1rem" :style="demoStyle(p)">
        <Tilt :p="p" :y="-6" :x="4" :drift="0.8" origin="0% 0%">
          <div style="transform: scale(1.62); transform-origin: 0% 0%">
            <FolderCopyDemo :p="demoP(p)" />
          </div>
        </Tilt>
      </div>
    </div>

    <!-- 右侧：图 1 与图 2 严格同位叠加。
         倾斜角随滚动单向扫过（-16°→-1° / 9°→-5°），与左侧的复制动作同向。
         perspective 取 58rem（约等于 52rem 图宽） -->
    <div class="scroll-driven absolute" style="left: 47rem; top: 13rem" :style="frameStyle(p)">
      <Tilt :p="p" :y="-16" :y-to="-1" :x="9" :x-to="-5" :perspective="58" origin="50% 50%">
        <div
          class="relative overflow-hidden rounded-2xl border border-solid border-surface-5 bg-surface-2"
          style="width: 52rem; box-shadow: 0 2.5rem 5rem rgb(0 0 0 / 0.55)"
        >
          <img :src="image1" alt="" class="block h-auto w-full" draggable="false" />
          <img
            :src="image2"
            alt=""
            class="scroll-driven absolute inset-0 block h-auto w-full"
            draggable="false"
            :style="image2Style(p)"
          />
        </div>
      </Tilt>
    </div>
  </Stage>
</template>
