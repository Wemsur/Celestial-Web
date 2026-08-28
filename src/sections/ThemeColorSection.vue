<script setup lang="ts">
import Copy from '@/components/Copy.vue'
import HueDriver from '@/components/HueDriver.vue'
import MobileStack from '@/components/MobileStack.vue'
import Reveal from '@/components/Reveal.vue'
import Stage from '@/components/Stage.vue'
import Tilt from '@/components/Tilt.vue'
import HueSlider from '@/components/launcher/HueSlider.vue'
import { mix, phase, round, smooth } from '@/lib/ease'
import { DEFAULT_BRAND_HUE } from '@/lib/theme'
import { narrow } from '@/lib/viewport'

/**
 * 自定义主题色
 *
 * 色相条复刻自启动器外观设置页；这里它是真的在工作：
 * 滚动进度算出的色相经 HueDriver 写回 documentElement 的 --brand-hue，
 * 整站的强调色、按钮、选中态、以及流体背景因此实时改色。
 *
 * 起点取 lib/theme 的 DEFAULT_BRAND_HUE，也就是启动器的默认色相
 * （apps/app-frontend/src/composables/use-theme.ts），同时是本站 :root 里
 * --brand-hue 的值 —— 所以这一节开始时颜色与刚装好的启动器一致。
 * 从它单调升到滑块右端 360，中途不回头：色相往回走会让人以为滚错方向了。
 *
 * 滑块走到最右端之后就停在那里（`hueOf` 在 p=0.9 之后恒为 360），
 * 但**驱动全站的值换成 0** —— 色相环上 360° 与 0° 是同一个颜色，
 * 所以画面上什么都不会跳，只是把「已经绕完一整圈、回到起点」这件事
 * 落实到数值上。下一节 BackgroundSection 接着从 0 涨回默认色相，
 * 于是整趟旅程是一个闭环：默认色 → 绕满一圈 → 回到默认色。
 */
const HUE_FROM = DEFAULT_BRAND_HUE
const HUE_TO = 360

/** 滑块显示用：单调升到 360 就停住。 */
const hueOf = (p: number) => round(mix(HUE_FROM, HUE_TO, smooth(phase(p, 0.12, 0.9))), 2)

/** 驱动全站用：到了最右端（正好 360）换成等价的 0。取模只在端点上生效。 */
const drivenHue = (p: number) => hueOf(p) % 360
</script>

<template>
  <Stage :length="520" v-slot="{ p }">
    <!-- 写回 --brand-hue。p=1 之后交出控制权，让下一节接手 -->
    <HueDriver :hue="drivenHue(p)" :active="p < 1" />

    <!-- ── 窄版 ─────────────────────────────────────────────────────────
         宽版让色相条从左边缘出画（滑块在右侧、始终看得见）。竖屏做不到：
         一屏只有 24rem，把 34rem 的滑条切掉一截，滑块要么被裁掉要么挤在边上。
         所以这里整条缩到 23rem 完整放进屏内 —— 这一节要让人看清的是
         「滑块在走、整站颜色跟着变」，滑块本身不能出画。 -->
    <MobileStack
      v-if="narrow"
      :p="p"
      eyebrow="自定义主题色"
      title="整个界面跟着一条滑块走"
      body="主题色不是几块固定色板，而是一整条色相环。选定的色相会渗透进界面的每一层：强调色、按钮、进度条、选中态、卡片底色，全部由同一个变量派生。"
      note="这一节的色相条正在实时改写本页的主题色 —— 你现在看到的强调色就是它的输出。"
      :visual-in="0.14"
      :gap="3"
      bleed
    >
      <Tilt :p="p" :y="-5" :x="4" :drift="0.8" origin="50% 50%">
        <div style="transform: scale(0.68); transform-origin: 50% 50%">
          <HueSlider :hue="hueOf(p)" />
        </div>
      </Tilt>
    </MobileStack>

    <!-- ── 宽版 ───────────────────────────────────────────────────────── -->
    <template v-else>
      <!-- 文案靠右：色相条从左边缘出画，文字贴右缘，两者不抢位置 -->
      <div class="absolute" style="right: 4rem; top: 12rem; width: 33rem">
        <Reveal :p="p" :in-end="0.12" :out-start="0.9">
          <Copy
            eyebrow="自定义主题色"
            title="整个界面跟着一条滑块走"
            body="主题色不是几块固定色板，而是一整条色相环。选定的色相会渗透进界面的每一层：强调色、按钮、进度条、选中态、卡片底色，全部由同一个变量派生。"
            note="这一节的色相条正在实时改写本页的主题色 —— 你现在看到的强调色就是它的输出。"
            align="right"
            :measure="33"
          />
        </Reveal>
      </div>

      <!-- 色相条：向左出画，只保留右侧大部分，滑块始终在可见范围内 -->
      <div class="absolute" style="left: -14rem; top: 38rem">
        <Reveal :p="p" :in-end="0.14" :out-start="0.9" :distance="1.2">
          <Tilt :p="p" :y="-5" :x="4" :drift="0.8" origin="0% 50%">
            <div style="transform: scale(2.6); transform-origin: 0% 50%">
              <HueSlider :hue="hueOf(p)" />
            </div>
          </Tilt>
        </Reveal>
      </div>
    </template>
  </Stage>
</template>
