<script setup lang="ts">
import Copy from '@/components/Copy.vue'
import MobileStack from '@/components/MobileStack.vue'
import Reveal from '@/components/Reveal.vue'
import ScrubVideo from '@/components/ScrubVideo.vue'
import Stage from '@/components/Stage.vue'
import Tilt from '@/components/Tilt.vue'
import poster from '@/assets/images/placeholder.webp'
import videoSrc from '@/assets/video/migration.mp4'
import { narrow } from '@/lib/viewport'

/**
 * 兼容 .minecraft / 无缝迁移
 *
 * 展示元素是一段演示视频：不自动播放、无任何控件，
 * 播放位置完全等于滚动进度（见 ScrubVideo）。
 *
 * 视频和图片一样走 import，由 Vite 产出带 hash 的文件；
 * 缺失时构建就会报错，而不是上线后静默退回占位图。
 */
</script>

<template>
  <Stage :length="600" v-slot="{ p }">
    <!-- ── 窄版 ─────────────────────────────────────────────────────────
         这一节的展示物本身就是「随滚动播放」，那个动作在竖屏里同样成立，
         所以只把视频缩到一屏宽（27rem，略微出画）放在文案下方。 -->
    <MobileStack
      v-if="narrow"
      :p="p"
      eyebrow="兼容 .minecraft"
      title="直接用你现在的 .minecraft"
      body="不需要导出、导入，也不需要重建实例。把已有的 .minecraft 或任意整合包目录交给 Celestial，存档、模组、资源包与配置按原样被识别，路径和文件结构保持不动。"
      note="从任何一个启动器迁移，PCL,HMCL,官方启动器，轻而易举"
      bleed
    >
      <Tilt :p="p" :y="-14" :y-to="-2" :x="7" :x-to="-3" :perspective="30" origin="50% 50%">
        <div style="width: 27rem">
          <ScrubVideo :p="p" :src="videoSrc" :poster="poster" :from="0.16" :to="0.86" />
        </div>
      </Tilt>
    </MobileStack>

    <!-- ── 宽版 ───────────────────────────────────────────────────────── -->
    <template v-else>
      <!-- 左侧文案 -->
      <div class="absolute" style="left: 4rem; top: 17rem">
        <Reveal :p="p" :in-end="0.12" :out-start="0.9">
          <Copy
            eyebrow="兼容 .minecraft"
            title="直接用你现在的 .minecraft"
            body="不需要导出、导入，也不需要重建实例。把已有的 .minecraft 或任意整合包目录交给 Celestial，存档、模组、资源包与配置按原样被识别，路径和文件结构保持不动。"
            note="从任何一个启动器迁移，PCL,HMCL,官方启动器，轻而易举"
            :measure="31"
          />
        </Reveal>
      </div>

      <!-- 视频：向右出画，只露出左侧大部分。
           倾斜角随滚动单向扫过（-17°→-2° / 9°→-4°），像被慢慢转正对着人。
           perspective 取 70rem（约等于 66rem 图宽），左近右远看得出来 -->
      <div class="absolute" style="left: 43rem; top: 11rem">
        <Reveal :p="p" :in-end="0.14" :out-start="0.9" :distance="1.4">
          <Tilt :p="p" :y="-17" :y-to="-2" :x="9" :x-to="-4" :perspective="70" origin="0% 50%">
            <div style="width: 66rem">
              <ScrubVideo :p="p" :src="videoSrc" :poster="poster" :from="0.16" :to="0.86" />
            </div>
          </Tilt>
        </Reveal>
      </div>
    </template>
  </Stage>
</template>
