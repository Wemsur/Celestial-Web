<script setup lang="ts">
import Copy from '@/components/Copy.vue'
import MobileStack from '@/components/MobileStack.vue'
import Reveal from '@/components/Reveal.vue'
import Stage from '@/components/Stage.vue'
import Tilt from '@/components/Tilt.vue'
import NavTabsReplica from '@/components/launcher/NavTabsReplica.vue'
import { narrow } from '@/lib/viewport'

/**
 * 多版本库
 *
 * 复刻件：库切换器（NavTabs）。构图上它从画布左侧出画，
 * 随滚动向右变长，新库在腾出的空间里由模糊渐清晰。
 */
const tabs = [
  { label: '全部实例' },
  { label: '主线存档', appear: [0.2, 0.36] as [number, number] },
  { label: '模组开发', appear: [0.34, 0.5] as [number, number] },
  { label: '联机测试', appear: [0.46, 0.62] as [number, number] },
  { label: '1.7.10 老版本', appear: [0.56, 0.72] as [number, number] },
]
</script>

<template>
  <Stage :length="500" v-slot="{ p }">
    <!-- ── 窄版 ─────────────────────────────────────────────────────────
         宽版是「切换器从左侧出画、向右变长」，这个动作本身与视口宽窄无关，
         所以窄版保留它：复刻件按原生尺寸（约 30rem，比一屏的 24rem 宽）
         左对齐摆放，长出来的那截伸到屏幕右侧之外 —— 还是同一句话，
         「版本库会一直往右长」。 -->
    <MobileStack
      v-if="narrow"
      :p="p"
      eyebrow="多版本库"
      title="一个启动器，多个互不打扰的实例库"
      body="把实例按用途分进不同的版本库：主线存档、模组开发、联机测试各自成栏。顶栏的分类会随版本库增长，切换分类就切换整片实例列表。"
      note="加入版本库只是登记一个已经存在的文件夹 —— 不迁移、不重命名、不移动任何文件。"
      bleed
    >
      <div class="w-full" style="padding-left: 1.5rem">
        <Tilt :p="p" :y="-7" :x="3" :drift="1" origin="0% 50%">
          <NavTabsReplica :p="p" :tabs="tabs" :slide-to="2" :slide-at="[0.66, 0.8]" />
        </Tilt>
      </div>
    </MobileStack>

    <!-- ── 宽版 ───────────────────────────────────────────────────────── -->
    <template v-else>
      <!-- 右侧文案 -->
      <div class="absolute" style="left: 58rem; top: 13rem">
        <Reveal :p="p" :in-end="0.14" :out-start="0.88">
          <Copy
            eyebrow="多版本库"
            title="一个启动器，多个互不打扰的实例库"
            body="把实例按用途分进不同的版本库：主线存档、模组开发、联机测试各自成栏。顶栏的分类会随版本库增长，切换分类就切换整片实例列表。"
            note="加入版本库只是登记一个已经存在的文件夹 —— 不迁移、不重命名、不移动任何文件。"
            :measure="34"
          />
        </Reveal>
      </div>

      <!-- 库切换器：以启动器原生尺寸构建，再整体放大呈现 -->
      <div class="absolute" style="left: -13rem; top: 33rem">
        <Reveal :p="p" :in-end="0.12" :out-start="0.9" :distance="1.2">
          <Tilt :p="p" :y="-7" :x="3" :drift="1" origin="0% 50%">
            <div style="transform: scale(2.35); transform-origin: 0% 50%">
              <NavTabsReplica :p="p" :tabs="tabs" :slide-to="2" :slide-at="[0.66, 0.8]" />
            </div>
          </Tilt>
        </Reveal>
      </div>
    </template>
  </Stage>
</template>
