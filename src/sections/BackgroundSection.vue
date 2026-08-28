<script setup lang="ts">
import BackgroundWheel from '@/components/BackgroundWheel.vue'
import Copy from '@/components/Copy.vue'
import HueDriver from '@/components/HueDriver.vue'
import MobileStack from '@/components/MobileStack.vue'
import Reveal from '@/components/Reveal.vue'
import Stage from '@/components/Stage.vue'
import Tilt from '@/components/Tilt.vue'
import BackgroundDropZone from '@/components/launcher/BackgroundDropZone.vue'
import bg1 from '@/assets/images/background-1.webp'
import bg2 from '@/assets/images/background-2.webp'
import bg3 from '@/assets/images/background-3.webp'
import bg4 from '@/assets/images/background-4.webp'
import bg5 from '@/assets/images/background-5.webp'
import bg6 from '@/assets/images/background-6.webp'
import bg7 from '@/assets/images/background-7.webp'
import bg8 from '@/assets/images/background-8.webp'
import bg9 from '@/assets/images/background-9.webp'
import { mix, phase, round, smooth } from '@/lib/ease'
import { DEFAULT_BRAND_HUE } from '@/lib/theme'
import { narrow } from '@/lib/viewport'

/**
 * 自定义背景
 *
 * 中央是 3D 滚轮：数张实际换背景后的界面沿圆弧排开，滚动即换图。
 * 右上角是外观设置页的拖放框复刻件，故意向右出画。
 *
 * 这一节还负责把色相收回来。上一节 ThemeColorSection 把滑块推到最右端后
 * 把值换成了等价的 0，这里从 0 涨回 DEFAULT_BRAND_HUE，于是整站配色
 * 回到「刚装好的启动器」那个样子 —— 后面的节讲的都不是主题色，
 * 停在一个随机色相上会让人以为那才是产品的默认外观。
 * 本节没有色相条，所以这段变化只体现在界面配色和流体背景上。
 */
const images = [bg1, bg2, bg3, bg4, bg5, bg6, bg7, bg8, bg9]

/** 拖放框在滚轮开始转起来之前先高亮一下，示意「图片被拖进来了」 */
const highlighted = (p: number) => smooth(phase(p, 0.1, 0.2)) - smooth(phase(p, 0.24, 0.34)) > 0.5

/** 色相回归：0 → 默认色相。放在前半段走完，后半段专心看滚轮。 */
const hueOf = (p: number) => round(mix(0, DEFAULT_BRAND_HUE, smooth(phase(p, 0.04, 0.4))), 2)
</script>

<template>
  <Stage :length="680" v-slot="{ p }">
    <!-- 接过上一节交出来的色相：p>0 才接管，避免和它同时抢 --brand-hue -->
    <HueDriver :hue="hueOf(p)" :active="p > 0" />

    <!-- ── 窄版 ─────────────────────────────────────────────────────────
         滚轮留下（它是这一节唯一的动作，而且转起来在竖屏里同样清楚），
         按 22rem 宽重排，整组高度 18rem。
         拖放框在窄版**不渲染**：文案 + 滚轮已经占满一屏的纵向余量，
         再塞一个 32rem 宽的框只能缩到看不清里面写了什么，
         而「拖一张图进去」这件事文案已经说明了。 -->
    <MobileStack
      v-if="narrow"
      :p="p"
      eyebrow="自定义背景"
      title="把启动器定义成你想要的样子"
      body="拖一张图片进设置页就能替换整个应用背景，JPG、PNG、WEBP 多种格式支持。背景和主题色互不干扰，界面层次依然清楚。"
      note="背景图片保存在本地，不会上传到任何地方。"
      :text-in="0.1"
      :text-out="0.92"
      :visual-in="0.14"
      :visual-out="0.92"
      bleed
    >
      <div style="width: 100%; height: 18rem">
        <BackgroundWheel :p="p" :images="images" :width="22" :radius="19" :step="29" />
      </div>
    </MobileStack>

    <!-- ── 宽版 ───────────────────────────────────────────────────────── -->
    <template v-else>
      <!-- 左上文案 -->
      <div class="absolute" style="left: 4rem; top: 6rem">
        <Reveal :p="p" :in-end="0.1" :out-start="0.92">
          <Copy
            eyebrow="自定义背景"
            title="把启动器定义成你想要的样子"
            body="拖一张图片进设置页就能替换整个应用背景，JPG、PNG、WEBP 多种格式支持。背景和主题色互不干扰，界面层次依然清楚。"
            note="背景图片保存在本地，不会上传到任何地方。"
            :measure="30"
          />
        </Reveal>
      </div>

      <!-- 右上：拖放框，向右出画 -->
      <div class="absolute" style="left: 62rem; top: 4rem">
        <Reveal :p="p" :in-end="0.12" :out-start="0.92" :distance="1.2">
          <Tilt :p="p" :y="-9" :x="4" :drift="0.9" origin="0% 0%">
            <div style="transform: scale(1.5); transform-origin: 0% 0%">
              <BackgroundDropZone :highlighted="highlighted(p)" :preview="images[0]" />
            </div>
          </Tilt>
        </Reveal>
      </div>

      <!-- 中下：3D 滚轮 -->
      <div class="absolute" style="left: 0; right: 0; top: 21rem; bottom: 0">
        <Reveal class="h-full w-full" :p="p" :in-end="0.14" :out-start="0.92" :distance="1.4">
          <BackgroundWheel :p="p" :images="images" :width="50" :radius="42" :step="29" />
        </Reveal>
      </div>
    </template>
  </Stage>
</template>
