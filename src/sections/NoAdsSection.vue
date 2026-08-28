<script setup lang="ts">
import Copy from '@/components/Copy.vue'
import MobileStack from '@/components/MobileStack.vue'
import Reveal from '@/components/Reveal.vue'
import SplitCompare from '@/components/SplitCompare.vue'
import Stage from '@/components/Stage.vue'
import Tilt from '@/components/Tilt.vue'
import adsCelestial from '@/assets/images/ads-celestial.webp'
import adsModrinth from '@/assets/images/ads-modrinth.webp'
import { narrow } from '@/lib/viewport'

/**
 * 无广告
 *
 * 同一视窗左右对比：分割线随滚动从左扫到右，
 * 左侧是 Celestial Launcher（无广告），右侧是 Modrinth App（有广告位）。
 */
</script>

<template>
  <Stage :length="600" v-slot="{ p }">
    <!-- ── 窄版 ─────────────────────────────────────────────────────────
         「分割线随滚动扫过」这个动作与视口宽窄无关，原样保留，
         只把图收到 25rem（略微出画）并让角标与手柄走 compact 尺寸 ——
         否则 rem 是绝对的，角标会占掉画面小一半，把要对比的界面本身糊住。
         角标文字也缩短：25rem 宽放不下「Celestial Launcher · 无广告」一行。 -->
    <MobileStack
      v-if="narrow"
      :p="p"
      eyebrow="无广告"
      title="界面里没有一个广告位"
      body="上游在启动器界面内放了推广位。Celestial 把它整块移除：首页、实例页、内容浏览页都不再出现推广内容，腾出来的空间还给实例列表本身。"
      note="移除的只是启动器内置的推广位，不影响正常浏览与下载 Modrinth 上的模组与整合包。"
      :text-in="0.1"
      :text-out="0.92"
      :visual-in="0.14"
      :visual-out="0.92"
      bleed
    >
      <Tilt :p="p" :y="0" :x="4" :drift="0.6" origin="50% 0%">
        <div style="width: 25rem">
          <SplitCompare
            :p="p"
            :left="adsCelestial"
            :right="adsModrinth"
            left-label="Celestial"
            right-label="Modrinth App"
            :from="0.2"
            :to="0.84"
            compact
          />
        </div>
      </Tilt>
    </MobileStack>

    <!-- ── 宽版 ───────────────────────────────────────────────────────── -->
    <template v-else>
      <div class="absolute" style="left: 4rem; top: 5rem">
        <Reveal :p="p" :in-end="0.1" :out-start="0.92">
          <Copy
            eyebrow="无广告"
            title="界面里没有一个广告位"
            body="上游在启动器界面内放了推广位。Celestial 把它整块移除：首页、实例页、内容浏览页都不再出现推广内容，腾出来的空间还给实例列表本身。"
            note="移除的只是启动器内置的推广位，不影响正常浏览与下载 Modrinth 上的模组与整合包。"
            :measure="42"
          />
        </Reveal>
      </div>

      <!-- 对比图：向下出画 -->
      <div class="absolute" style="left: 14rem; top: 22rem">
        <Reveal :p="p" :in-end="0.14" :out-start="0.92" :distance="1.4">
          <Tilt :p="p" :y="0" :x="4" :drift="0.6" origin="50% 0%">
            <div style="width: 76rem">
              <SplitCompare
                :p="p"
                :left="adsCelestial"
                :right="adsModrinth"
                :from="0.2"
                :to="0.84"
              />
            </div>
          </Tilt>
        </Reveal>
      </div>
    </template>
  </Stage>
</template>
